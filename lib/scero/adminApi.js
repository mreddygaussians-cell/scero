import { v4 as uuidv4 } from 'uuid'
import {
  ALL_MODULE_IDS,
  PLAN_TIERS,
  calculateSubscriptionBilling,
  computeEffectiveApps,
  getModuleMeta,
  normalizeRole,
} from './modules.js'
import { hashPassword } from './hash.js'

const now = () => new Date().toISOString()
const today = () => new Date().toISOString().slice(0, 10)
const day = (offset = 0) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10)
const stripId = (doc) => { if (!doc) return doc; const { _id, ...rest } = doc; return rest }

function makeOrgBilling(plan, enabledModules, cycle, seatLimit, paymentStatus, billingEmail, renewalDate, paymentMethod = 'Corporate Invoice') {
  return {
    cycle,
    seatLimit,
    paymentStatus,
    paymentMethod,
    billingEmail,
    renewalDate,
    ...calculateSubscriptionBilling(plan, enabledModules, cycle, seatLimit),
  }
}

function safeUser(u, org, groups) {
  const effectiveApps = computeEffectiveApps(u, org, groups)
  const grp = groups.find(g => g.id === u.groupId) || null
  return {
    id: u.id,
    org_id: u.org_id,
    email: u.email,
    name: u.name,
    title: u.title || '',
    role: normalizeRole(u.role),
    status: u.status || 'active',
    mfaEnabled: u.mfaEnabled !== false,
    groupId: u.groupId || null,
    groupName: grp?.name || null,
    managerId: u.managerId || null,
    apps: Array.isArray(u.apps) ? u.apps : null,
    effectiveApps,
    attestedPolicies: u.attestedPolicies || [],
    lastLogin: u.lastLogin || null,
    createdAt: u.createdAt || null,
  }
}

export async function handleAdminPortals({ db, path, method, request, auth, orgId, json, writeAudit, isAuditor, seedOrgBaseline }) {
  const root = path[0]
  if (!['hq', 'org', 'manager', 'user', 'access-requests', 'tasks'].includes(root)) return null

  const currentUser = await db.collection('users').findOne({ $or: [{ id: auth.sub }, { email: auth.email }] })
  if (!currentUser) return json({ error: 'User not found' }, 401)
  const role = normalizeRole(currentUser.role)
  const isPlatformAdmin = role === 'platform_admin'
  const isOrgSuperAdmin = role === 'org_superadmin'
  const isManager = role === 'manager'
  const isUser = role === 'user'

  const body = ['POST', 'PUT'].includes(method) ? await request.json().catch(() => ({})) : {}

  // ---- SCERO HQ (/hq/*) ----
  if (root === 'hq') {
    if (!isPlatformAdmin) return json({ error: 'Scero HQ Platform Admin access required' }, 403)
    const [, section, id, sub] = path

    if (section === 'overview' && method === 'GET') {
      const [rawOrgs, rawUsers, groups, invoices, requests, leads, auditLogs] = await Promise.all([
        db.collection('organizations').find({}).toArray(),
        db.collection('users').find({}).toArray(),
        db.collection('manager_groups').find({}).toArray(),
        db.collection('invoices').find({}).sort({ issuedAt: -1 }).toArray(),
        db.collection('access_requests').find({ level: 'org_to_hq' }).sort({ createdAt: -1 }).toArray(),
        db.collection('contact_requests').find({}).sort({ createdAt: -1 }).toArray(),
        db.collection('audit_logs').find({}).sort({ ts: -1 }).limit(100).toArray(),
      ])
      const orgs = rawOrgs.map(stripId).map(o => {
        const enabledModules = Array.isArray(o.enabledModules) ? o.enabledModules : [...ALL_MODULE_IDS]
        const orgUsers = rawUsers.filter(u => u.org_id === o.id)
        const billing = o.billing || makeOrgBilling(o.plan || 'Enterprise', enabledModules, 'monthly', 100, 'Paid', `billing@${o.slug}.com`, day(180))
        return {
          ...o,
          enabledModules,
          status: o.status || 'active',
          billing,
          seatsUsed: orgUsers.length,
          superAdmins: orgUsers.filter(u => normalizeRole(u.role) === 'org_superadmin').length,
          managers: orgUsers.filter(u => normalizeRole(u.role) === 'manager').length,
          members: orgUsers.filter(u => normalizeRole(u.role) === 'user').length,
          groupsCount: groups.filter(g => g.org_id === o.id).length,
          complianceRate: 96,
        }
      })
      const totalMrr = orgs.filter(o => o.status !== 'suspended').reduce((s, o) => s + (o.billing?.totalMrr || 0), 0)
      const moduleAdoption = ALL_MODULE_IDS.map(mid => ({ id: mid, label: getModuleMeta(mid).label, count: orgs.filter(o => o.enabledModules.includes(mid)).length }))
      const users = rawUsers.filter(u => normalizeRole(u.role) !== 'platform_admin').map(u => {
        const o = orgs.find(x => x.id === u.org_id)
        return { ...safeUser(u, o, groups), orgName: o?.name || u.org_id }
      })
      return json({
        metrics: {
          totalOrgs: orgs.length,
          activeOrgs: orgs.filter(o => o.status === 'active').length,
          trialOrgs: orgs.filter(o => o.status === 'trial').length,
          suspendedOrgs: orgs.filter(o => o.status === 'suspended').length,
          totalMrr,
          arr: totalMrr * 12,
          totalSeatsUsed: orgs.reduce((s, o) => s + o.seatsUsed, 0),
          pendingUpgrades: requests.filter(r => r.status === 'Pending').length,
          unpaidInvoices: invoices.filter(i => i.status === 'Pending' || i.status === 'Overdue').length,
          newLeads: leads.filter(l => l.status === 'New').length,
        },
        organizations: orgs,
        users,
        invoices: invoices.map(stripId),
        requests: requests.map(stripId),
        leads: leads.map(stripId),
        moduleAdoption,
        auditLogs: auditLogs.map(stripId),
      })
    }

    if (section === 'orgs') {
      if (!id && method === 'POST') {
        if (!body.name || !body.slug) return json({ error: 'Name and slug required' }, 400)
        const slug = String(body.slug).toLowerCase().replace(/[^a-z0-9-]/g, '')
        if (await db.collection('organizations').findOne({ slug })) return json({ error: 'Slug already exists' }, 400)
        const plan = PLAN_TIERS[body.plan] ? body.plan : 'Custom'
        const enabledModules = Array.isArray(body.enabledModules) && body.enabledModules.length
          ? body.enabledModules.filter(m => ALL_MODULE_IDS.includes(m))
          : [...PLAN_TIERS[plan].includedModules]
        const cycle = body.cycle === 'annual' ? 'annual' : 'monthly'
        const seatLimit = Math.max(5, Number(body.seatLimit || PLAN_TIERS[plan].defaultSeats))
        const newOrgId = 'ORG-' + slug.toUpperCase()
        const org = {
          id: newOrgId, name: String(body.name).trim(), slug, industry: body.industry || 'Enterprise Technology',
          region: body.region || 'India (Mumbai)', plan, status: body.status || 'active', enabledModules,
          frameworks: body.frameworks || ['SOC 2 Type II', 'ISO 27001:2022'],
          billing: makeOrgBilling(plan, enabledModules, cycle, seatLimit, body.paymentStatus || 'Paid', body.billingEmail || body.superAdminEmail || `billing@${slug}.com`, day(cycle === 'annual' ? 365 : 30), body.paymentMethod || 'Corporate Invoice'),
          created_at: today(),
        }
        await db.collection('organizations').insertOne(org)
        if (seedOrgBaseline) await seedOrgBaseline(db, newOrgId)
        if (body.superAdminEmail && body.superAdminName) {
          const saEmail = String(body.superAdminEmail).toLowerCase().trim()
          if (!String(body.superAdminPassword || '').trim()) return json({ error: 'Temporary password required for Super Admin' }, 400)
          if (!(await db.collection('users').findOne({ email: saEmail }))) {
            await db.collection('users').insertOne({
              id: uuidv4(), org_id: newOrgId, email: saEmail, passwordHash: hashPassword(saEmail, String(body.superAdminPassword)),
              name: body.superAdminName, title: 'Organization Super Admin', role: 'org_superadmin', status: 'active', mfaEnabled: true, groupId: null, managerId: null, apps: null, attestedPolicies: [], createdAt: today(),
            })
          }
        }
        const invCount = await db.collection('invoices').countDocuments()
        const inv = { id: `INV-2026-${invCount + 101}`, org_id: newOrgId, orgName: org.name, plan: org.plan, amount: org.billing.totalMrr, cycle, period: today().slice(0, 7), status: org.billing.paymentStatus === 'Paid' ? 'Paid' : 'Pending', issuedAt: today(), dueDate: day(15), paidAt: org.billing.paymentStatus === 'Paid' ? today() : null, paymentMethod: org.billing.paymentMethod, items: [{ label: `Scero ${org.plan} Plan (${enabledModules.length} modules)`, amount: org.billing.totalMrr }] }
        await db.collection('invoices').insertOne(inv)
        await writeAudit(db, newOrgId, currentUser.email, 'ORG_PROVISION', slug, `Provisioned "${org.name}" with ${enabledModules.length} modules`)
        return json({ org: stripId(org), invoice: stripId(inv) })
      }
      const org = await db.collection('organizations').findOne({ id })
      if (!org) return json({ error: 'Organization not found' }, 404)
      if (sub === 'modules' && method === 'PUT') {
        const nextMods = Array.from(new Set((body.enabledModules || []).filter(m => ALL_MODULE_IDS.includes(m))))
        const billing = makeOrgBilling(org.plan || 'Custom', nextMods, org.billing?.cycle || 'monthly', org.billing?.seatLimit || 50, org.billing?.paymentStatus || 'Paid', org.billing?.billingEmail || '', org.billing?.renewalDate || day(180))
        await db.collection('organizations').updateOne({ id }, { $set: { enabledModules: nextMods, billing } })
        await db.collection('manager_groups').updateMany({ org_id: id }, { $pull: { allowedModules: { $nin: nextMods } } })
        await writeAudit(db, id, currentUser.email, 'ORG_MODULES_UPDATE', org.slug, `Updated modules (${nextMods.length}/19)`)
        return json(stripId(await db.collection('organizations').findOne({ id })))
      }
      if (sub === 'users' && method === 'POST') {
        const email = String(body.email || '').toLowerCase().trim()
        if (!body.name || !email || !String(body.password || '').trim()) return json({ error: 'Name, email and password required' }, 400)
        if (await db.collection('users').findOne({ email })) return json({ error: 'Email already exists' }, 400)
        const user = { id: uuidv4(), org_id: id, email, passwordHash: hashPassword(email, String(body.password)), name: body.name, title: body.title || 'Organization Super Admin', role: body.role || 'org_superadmin', status: 'active', mfaEnabled: true, groupId: body.groupId || null, managerId: null, apps: body.apps || null, attestedPolicies: [], createdAt: today() }
        await db.collection('users').insertOne(user)
        await writeAudit(db, id, currentUser.email, 'HQ_ALLOT_ACCOUNT', email, `Allotted ${user.role} for ${org.name}`)
        return json(stripId(user))
      }
      if (!sub && method === 'PUT') {
        const plan = body.plan && PLAN_TIERS[body.plan] ? body.plan : (org.plan || 'Custom')
        const enabledModules = Array.isArray(org.enabledModules) ? org.enabledModules : [...ALL_MODULE_IDS]
        const billing = makeOrgBilling(plan, enabledModules, body.cycle || org.billing?.cycle || 'monthly', Number(body.seatLimit || org.billing?.seatLimit || 50), body.paymentStatus || org.billing?.paymentStatus || 'Paid', body.billingEmail ?? org.billing?.billingEmail ?? '', body.renewalDate || org.billing?.renewalDate || day(180))
        await db.collection('organizations').updateOne({ id }, { $set: { ...(body.name ? { name: body.name } : {}), ...(body.status ? { status: body.status } : {}), ...(body.region ? { region: body.region } : {}), plan, billing } })
        return json(stripId(await db.collection('organizations').findOne({ id })))
      }
    }

    if (section === 'invoices') {
      if (!id && method === 'POST') {
        const org = await db.collection('organizations').findOne({ id: body.org_id })
        if (!org) return json({ error: 'Organization not found' }, 404)
        const count = await db.collection('invoices').countDocuments()
        const inv = { id: `INV-2026-${count + 101}`, org_id: org.id, orgName: org.name, plan: org.plan, amount: Number(body.amount || org.billing?.totalMrr || 0), cycle: org.billing?.cycle || 'monthly', period: body.period || today().slice(0, 7), status: body.status || 'Pending', issuedAt: today(), dueDate: body.dueDate || day(15), paidAt: body.status === 'Paid' ? today() : null, paymentMethod: org.billing?.paymentMethod || 'Corporate Invoice', items: [{ label: body.description || `Scero ${org.plan} Subscription`, amount: Number(body.amount || org.billing?.totalMrr || 0) }] }
        await db.collection('invoices').insertOne(inv)
        return json(stripId(inv))
      }
      if (id && method === 'PUT') {
        await db.collection('invoices').updateOne({ id }, { $set: { status: body.status, ...(body.status === 'Paid' ? { paidAt: today() } : {}) } })
        return json(stripId(await db.collection('invoices').findOne({ id })))
      }
    }

    if (section === 'requests' && id && sub === 'decide' && method === 'POST') {
      const req = await db.collection('access_requests').findOne({ id })
      if (!req) return json({ error: 'Request not found' }, 404)
      const approve = body.decision === 'approve'
      await db.collection('access_requests').updateOne({ id }, { $set: { status: approve ? 'Approved' : 'Rejected', reviewerId: currentUser.id, reviewerName: currentUser.name, reviewNote: body.note || '', decidedAt: now() } })
      if (approve && req.moduleId) {
        await db.collection('organizations').updateOne({ id: req.org_id }, { $addToSet: { enabledModules: req.moduleId } })
      }
      return json(stripId(await db.collection('access_requests').findOne({ id })))
    }
  }

  // ---- ORG SUPER ADMIN (/org/*) ----
  if (root === 'org') {
    if (!isOrgSuperAdmin && !isPlatformAdmin) return json({ error: 'Organization Super Admin required' }, 403)
    const [, section, id] = path
    const org = await db.collection('organizations').findOne({ id: orgId })
    if (!org) return json({ error: 'Organization not found' }, 404)
    const enabledModules = Array.isArray(org.enabledModules) ? org.enabledModules : [...ALL_MODULE_IDS]
    const orgObj = { ...stripId(org), enabledModules, status: org.status || 'active', billing: org.billing || makeOrgBilling(org.plan || 'Enterprise', enabledModules, 'monthly', 100, 'Paid', `billing@${org.slug}.com`, day(180)) }

    if (section === 'overview' && method === 'GET') {
      const [rawUsers, rawGroups, requests, tasks, invoices, auditLogs, policies] = await Promise.all([
        db.collection('users').find({ org_id: orgId }).toArray(),
        db.collection('manager_groups').find({ org_id: orgId }).toArray(),
        db.collection('access_requests').find({ org_id: orgId }).sort({ createdAt: -1 }).toArray(),
        db.collection('tasks').find({ org_id: orgId }).sort({ createdAt: -1 }).toArray(),
        db.collection('invoices').find({ org_id: orgId }).sort({ issuedAt: -1 }).toArray(),
        db.collection('audit_logs').find({ org_id: orgId }).sort({ ts: -1 }).limit(80).toArray(),
        db.collection('policies').find({ org_id: orgId }).toArray(),
      ])
      const users = rawUsers.map(u => safeUser(u, orgObj, rawGroups))
      const groups = rawGroups.map(stripId).map(g => ({
        ...g,
        allowedModules: (g.allowedModules || []).filter(m => enabledModules.includes(m)),
        memberCount: users.filter(u => u.groupId === g.id && u.role === 'user').length,
        managers: users.filter(u => u.role === 'manager' && (u.groupId === g.id || (g.managerIds || []).includes(u.id))),
      }))
      const controls = policies.flatMap(p => (p.clauses || []).map(c => ({ id: c.id, title: c.title, module: p.module })))
      return json({ org: orgObj, groups, users, compliance: { overall: 96, totalControls: controls.length, passingControls: controls.length, carvedOut: 0, training: { rate: 80 } }, requests: requests.map(stripId), tasks: tasks.map(stripId), invoices: invoices.map(stripId), auditLogs: auditLogs.map(stripId), controls })
    }

    if (section === 'groups') {
      if (!id && method === 'POST') {
        const grp = { id: `GRP-${uuidv4().slice(0, 6).toUpperCase()}`, org_id: orgId, name: body.name, department: body.department || body.name, description: body.description || '', managerIds: body.managerIds || [], allowedModules: (body.allowedModules || []).filter(m => enabledModules.includes(m)), createdAt: today() }
        await db.collection('manager_groups').insertOne(grp)
        return json(stripId(grp))
      }
      if (id && method === 'PUT') {
        const patch = {}
        if (body.name) patch.name = body.name
        if (body.department !== undefined) patch.department = body.department
        if (body.description !== undefined) patch.description = body.description
        if (Array.isArray(body.allowedModules)) patch.allowedModules = body.allowedModules.filter(m => enabledModules.includes(m))
        if (Array.isArray(body.managerIds)) patch.managerIds = body.managerIds
        await db.collection('manager_groups').updateOne({ org_id: orgId, id }, { $set: patch })
        return json(stripId(await db.collection('manager_groups').findOne({ org_id: orgId, id })))
      }
      if (id && method === 'DELETE') {
        await db.collection('manager_groups').deleteOne({ org_id: orgId, id })
        return json({ ok: true })
      }
    }

    if (section === 'users') {
      if (!id && method === 'POST') {
        const email = String(body.email || '').toLowerCase().trim()
        if (!body.name || !email || !String(body.password || '').trim()) return json({ error: 'Name, email and password required' }, 400)
        if (await db.collection('users').findOne({ email })) return json({ error: 'Email already exists' }, 400)
        const user = { id: uuidv4(), org_id: orgId, email, passwordHash: hashPassword(email, String(body.password)), name: body.name, title: body.title || '', role: body.role || 'user', status: 'active', mfaEnabled: true, groupId: body.groupId || null, managerId: body.managerId || currentUser.id, apps: body.apps || null, attestedPolicies: [], createdAt: today() }
        await db.collection('users').insertOne(user)
        return json(stripId(user))
      }
      if (id && method === 'PUT') {
        const patch = {}
        if (body.name) patch.name = body.name
        if (body.title !== undefined) patch.title = body.title
        if (body.status) patch.status = body.status
        if (body.role) patch.role = body.role
        if (body.groupId !== undefined) patch.groupId = body.groupId
        if (Array.isArray(body.apps)) patch.apps = body.apps.filter(m => enabledModules.includes(m))
        await db.collection('users').updateOne({ org_id: orgId, id }, { $set: patch })
        return json(stripId(await db.collection('users').findOne({ org_id: orgId, id })))
      }
      if (id && method === 'DELETE') {
        await db.collection('users').deleteOne({ org_id: orgId, id })
        return json({ ok: true })
      }
    }
  }

  // ---- MANAGER (/manager/*) ----
  if (root === 'manager') {
    if (!isManager && !isOrgSuperAdmin && !isPlatformAdmin) return json({ error: 'Manager access required' }, 403)
    const [, section, id] = path
    const org = await db.collection('organizations').findOne({ id: orgId })
    if (!org) return json({ error: 'Organization not found' }, 404)
    const enabledModules = Array.isArray(org.enabledModules) ? org.enabledModules : [...ALL_MODULE_IDS]
    const allGroups = (await db.collection('manager_groups').find({ org_id: orgId }).toArray()).map(stripId)
    const managedGroups = isManager ? allGroups.filter(g => g.id === currentUser.groupId || (g.managerIds || []).includes(currentUser.id)) : allGroups
    const managedIds = managedGroups.map(g => g.id)
    const allowedModules = Array.from(new Set(managedGroups.flatMap(g => (g.allowedModules || []).filter(m => enabledModules.includes(m)))))

    if (section === 'overview' && method === 'GET') {
      const [rawUsers, requests, tasks, trainings, policies] = await Promise.all([
        db.collection('users').find({ org_id: orgId }).toArray(),
        db.collection('access_requests').find({ org_id: orgId }).sort({ createdAt: -1 }).toArray(),
        db.collection('tasks').find({ org_id: orgId }).sort({ createdAt: -1 }).toArray(),
        db.collection('trainings').find({ org_id: orgId }).toArray(),
        db.collection('policies').find({ org_id: orgId }).toArray(),
      ])
      const teamUsers = rawUsers.filter(u => normalizeRole(u.role) === 'user' && (managedIds.includes(u.groupId) || u.managerId === currentUser.id)).map(u => safeUser(u, { ...org, enabledModules }, allGroups))
      const controls = policies.flatMap(p => (p.clauses || []).map(c => ({ id: c.id, title: c.title, module: p.module })))
      return json({
        org: { id: org.id, name: org.name, slug: org.slug, plan: org.plan, enabledModules, seatLimit: org.billing?.seatLimit || 50, seatsUsed: rawUsers.length },
        groups: managedGroups,
        allowedModules,
        teamUsers,
        incomingRequests: requests.filter(r => r.level === 'user_to_manager' && managedIds.includes(r.groupId)).map(stripId),
        outgoingRequests: requests.filter(r => r.level === 'manager_to_org' && (r.requesterId === currentUser.id || managedIds.includes(r.groupId))).map(stripId),
        tasks: tasks.filter(t => managedIds.includes(t.groupId) || t.assigneeId === currentUser.id || t.createdById === currentUser.id).map(stripId),
        trainings: trainings.map(stripId).slice(0, 8),
        controls,
      })
    }

    if (section === 'users') {
      if (!id && method === 'POST') {
        const email = String(body.email || '').toLowerCase().trim()
        if (!body.name || !email || !String(body.password || '').trim()) return json({ error: 'Name, email and password required' }, 400)
        if (await db.collection('users').findOne({ email })) return json({ error: 'Email already exists' }, 400)
        const user = { id: uuidv4(), org_id: orgId, email, passwordHash: hashPassword(email, String(body.password)), name: body.name, title: body.title || 'Team Member', role: 'user', status: 'active', mfaEnabled: true, groupId: body.groupId || managedIds[0] || null, managerId: currentUser.id, apps: (body.apps || allowedModules).filter(m => allowedModules.includes(m)), attestedPolicies: [], createdAt: today() }
        await db.collection('users').insertOne(user)
        return json(safeUser(user, { ...org, enabledModules }, allGroups))
      }
      if (id && method === 'PUT') {
        const patch = {}
        if (body.name) patch.name = body.name
        if (body.title !== undefined) patch.title = body.title
        if (body.status) patch.status = body.status
        if (Array.isArray(body.apps)) patch.apps = body.apps.filter(m => allowedModules.includes(m))
        await db.collection('users').updateOne({ org_id: orgId, id }, { $set: patch })
        return json(stripId(await db.collection('users').findOne({ org_id: orgId, id })))
      }
      if (id && method === 'DELETE') {
        await db.collection('users').deleteOne({ org_id: orgId, id })
        return json({ ok: true })
      }
    }
  }

  // ---- USER (/user/*) ----
  if (root === 'user') {
    const [, section, id, action] = path
    const org = await db.collection('organizations').findOne({ id: orgId })
    if (!org) return json({ error: 'Organization not found' }, 404)
    const enabledModules = Array.isArray(org.enabledModules) ? org.enabledModules : [...ALL_MODULE_IDS]
    const allGroups = (await db.collection('manager_groups').find({ org_id: orgId }).toArray()).map(stripId)

    if (section === 'overview' && method === 'GET') {
      const su = safeUser(currentUser, { ...org, enabledModules }, allGroups)
      const group = allGroups.find(g => g.id === currentUser.groupId) || null
      const manager = currentUser.managerId ? await db.collection('users').findOne({ id: currentUser.managerId }) : null
      const [tasks, accessRequests, trainings, policies, recentActivity] = await Promise.all([
        db.collection('tasks').find({ org_id: orgId, assigneeId: currentUser.id }).sort({ createdAt: -1 }).toArray(),
        db.collection('access_requests').find({ org_id: orgId, requesterId: currentUser.id }).sort({ createdAt: -1 }).toArray(),
        db.collection('trainings').find({ org_id: orgId }).toArray(),
        db.collection('policies').find({ org_id: orgId }).toArray(),
        db.collection('audit_logs').find({ org_id: orgId, actor: currentUser.email }).sort({ ts: -1 }).limit(20).toArray(),
      ])
      const groupMods = group ? (group.allowedModules || []).filter(m => enabledModules.includes(m)) : enabledModules
      return json({
        user: su,
        org: { id: org.id, name: org.name, slug: org.slug, plan: org.plan, enabledModules },
        group: group ? { id: group.id, name: group.name, department: group.department, allowedModules: groupMods } : null,
        manager: manager ? { id: manager.id, name: manager.name, email: manager.email, title: manager.title } : null,
        effectiveApps: su.effectiveApps,
        requestableModules: groupMods.filter(m => !su.effectiveApps.includes(m)),
        tasks: tasks.map(stripId),
        accessRequests: accessRequests.map(stripId),
        trainings: trainings.filter(t => t.email === currentUser.email || String(t.name || '').toLowerCase() === currentUser.name.toLowerCase()).map(stripId),
        policies: policies.map(p => ({ id: p.id, module: p.module, title: p.title, version: p.version, effectiveDate: p.effectiveDate, desc: p.desc, attested: (currentUser.attestedPolicies || []).includes(p.id) })),
        recentActivity: recentActivity.map(stripId),
      })
    }
    if (section === 'trainings' && id && action === 'complete' && method === 'POST') {
      await db.collection('trainings').updateOne({ org_id: orgId, id }, { $set: { status: 'Compliant', completionDate: today() } })
      return json({ ok: true })
    }
    if (section === 'policies' && id && action === 'attest' && method === 'POST') {
      await db.collection('users').updateOne({ id: currentUser.id }, { $addToSet: { attestedPolicies: id } })
      return json({ ok: true })
    }
  }

  // ---- SHARED ACCESS REQUESTS (/access-requests) ----
  if (root === 'access-requests') {
    const [, id, sub] = path
    if (!id && method === 'POST') {
      if (isAuditor) return json({ error: 'Read-only' }, 403)
      const level = isOrgSuperAdmin ? 'org_to_hq' : isManager ? 'manager_to_org' : 'user_to_manager'
      const count = await db.collection('access_requests').countDocuments()
      const req = {
        id: `ARQ-${count + 1001}`, org_id: orgId, level, requestType: body.requestType === 'seats' ? 'seats' : 'module',
        requestedSeats: body.requestedSeats || null, requesterId: currentUser.id, requesterName: currentUser.name,
        requesterEmail: currentUser.email, requesterRole: role, groupId: body.groupId || currentUser.groupId || null,
        moduleId: body.moduleId || null, moduleName: body.moduleId ? getModuleMeta(body.moduleId).label : 'Seat Expansion',
        justification: body.justification || '', urgency: body.urgency || 'Normal', status: 'Pending', createdAt: today(), decidedAt: null,
      }
      await db.collection('access_requests').insertOne(req)
      return json(stripId(req))
    }
    if (id && sub === 'decide' && method === 'POST') {
      const req = await db.collection('access_requests').findOne({ id })
      if (!req) return json({ error: 'Request not found' }, 404)
      const approve = body.decision === 'approve'
      await db.collection('access_requests').updateOne({ id }, { $set: { status: approve ? 'Approved' : 'Rejected', reviewerId: currentUser.id, reviewerName: currentUser.name, reviewNote: body.note || '', decidedAt: now() } })
      if (approve && req.moduleId) {
        if (req.level === 'manager_to_org' && req.groupId) await db.collection('manager_groups').updateOne({ id: req.groupId }, { $addToSet: { allowedModules: req.moduleId } })
        if (req.level === 'user_to_manager') await db.collection('users').updateOne({ id: req.requesterId }, { $addToSet: { apps: req.moduleId } })
      }
      return json(stripId(await db.collection('access_requests').findOne({ id })))
    }
  }

  // ---- SHARED TASKS (/tasks) ----
  if (root === 'tasks') {
    const [, id, action] = path
    if (!id && method === 'GET') return json((await db.collection('tasks').find({ org_id: orgId }).sort({ createdAt: -1 }).toArray()).map(stripId))
    if (!id && method === 'POST') {
      if (isAuditor || isUser) return json({ error: 'Permission denied' }, 403)
      const assignee = await db.collection('users').findOne({ org_id: orgId, id: body.assigneeId })
      if (!assignee) return json({ error: 'Assignee not found' }, 404)
      const count = await db.collection('tasks').countDocuments()
      const task = {
        id: `TSK-${count + 2001}`, org_id: orgId, kind: body.kind === 'data_request' ? 'data_request' : 'task',
        title: body.title, description: body.description || '', moduleId: body.moduleId || null, controlId: body.controlId || null,
        priority: body.priority || 'Medium', dueDate: body.dueDate || day(7), assigneeId: assignee.id, assigneeName: assignee.name,
        assigneeEmail: assignee.email, groupId: assignee.groupId || null, createdById: currentUser.id, createdByName: currentUser.name,
        createdByRole: role, requiredArtifact: body.requiredArtifact || '', status: 'Open', submission: null, reviewComment: '', createdAt: today(), updatedAt: today(),
      }
      await db.collection('tasks').insertOne(task)
      return json(stripId(task))
    }
    if (id && action === 'submit' && method === 'POST') {
      await db.collection('tasks').updateOne({ org_id: orgId, id }, { $set: { status: 'Submitted', submission: { notes: body.notes, evidenceRef: body.evidenceRef || '', attested: !!body.attested, submittedAt: today() }, updatedAt: today() } })
      return json(stripId(await db.collection('tasks').findOne({ org_id: orgId, id })))
    }
    if (id && action === 'review' && method === 'POST') {
      await db.collection('tasks').updateOne({ org_id: orgId, id }, { $set: { status: body.decision === 'approve' ? 'Completed' : 'Revision Requested', reviewComment: body.comment || '', updatedAt: today() } })
      return json(stripId(await db.collection('tasks').findOne({ org_id: orgId, id })))
    }
    if (id && !action && method === 'PUT') {
      await db.collection('tasks').updateOne({ org_id: orgId, id }, { $set: { ...(body.status ? { status: body.status } : {}), updatedAt: today() } })
      return json(stripId(await db.collection('tasks').findOne({ org_id: orgId, id })))
    }
    if (id && !action && method === 'DELETE') {
      await db.collection('tasks').deleteOne({ org_id: orgId, id })
      return json({ ok: true })
    }
  }

  return null
}
