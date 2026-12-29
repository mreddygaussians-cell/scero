/* Real-time Enterprise ITSM & Organization-Wide Ticketing Engine:
   - Anyone-to-anyone ticket creation & assignment across the full org directory
   - Automatic Manager Team Visibility (walks org hierarchy & manager groups) + Workload Rebalancing
   - Live SLA response & resolution timers, pause-on-pending, escalation & Major Incident War Room
   - Public Replies vs Internal Work Notes, Sub-tasks, File Attachments, Watchers & CSAT Ratings
   - Change Advisory Board (CAB) Approvals, Knowledge Base Auto-Deflection & Auto-Routing Rules */

import { DEFAULT_SLA_POLICIES, SERVICE_CATALOG_TEMPLATES, TICKET_TYPES } from './itsmCatalog.js'
import { normalizeRole } from './modules.js'

const uid = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`)
const now = () => new Date().toISOString()
const hoursFromNow = (h) => new Date(Date.now() + h * 3600000).toISOString()
const hoursAgo = (h) => new Date(Date.now() - h * 3600000).toISOString()
const today = () => new Date().toISOString().slice(0, 10)
const clone = (x) => JSON.parse(JSON.stringify(x))

const CLOSED_STATES = new Set(['Resolved', 'Closed'])

function getOrgSlaPolicies(store, orgId) {
  if (!Array.isArray(store.itsm_sla_policies)) store.itsm_sla_policies = []
  let list = store.itsm_sla_policies.filter(p => p.org_id === orgId)
  if (!list.length) {
    list = clone(DEFAULT_SLA_POLICIES).map(p => ({ ...p, id: `SLA-${orgId.slice(-3)}-${p.priority}`, org_id: orgId }))
    store.itsm_sla_policies.push(...list)
  }
  return list
}

function getSlaForPriority(store, orgId, priority) {
  const list = getOrgSlaPolicies(store, orgId)
  return list.find(p => p.priority === priority) || list.find(p => p.priority === 'P3') || DEFAULT_SLA_POLICIES[2]
}

function computeSlaState(ticket) {
  const nowMs = Date.now()
  const createdMs = new Date(ticket.createdAt || now()).getTime()
  const dueMs = new Date(ticket.resolutionDueAt || hoursFromNow(24)).getTime()
  const totalMs = Math.max(60000, dueMs - createdMs)

  if (CLOSED_STATES.has(ticket.status)) {
    const resolvedMs = new Date(ticket.resolvedAt || ticket.updatedAt || now()).getTime()
    const met = resolvedMs <= dueMs
    return {
      state: met ? 'Met' : 'Breached',
      pctUsed: Math.min(100, Math.round(((resolvedMs - createdMs) / totalMs) * 100)),
      remainingMins: Math.round((dueMs - resolvedMs) / 60000),
      paused: false,
    }
  }

  if (ticket.status === 'Pending Info') {
    const elapsedMs = Math.max(0, nowMs - createdMs)
    return {
      state: 'Paused',
      pctUsed: Math.min(95, Math.round((elapsedMs / totalMs) * 100)),
      remainingMins: Math.max(0, Math.round((dueMs - nowMs) / 60000)),
      paused: true,
    }
  }

  const remainingMs = dueMs - nowMs
  const remainingMins = Math.round(remainingMs / 60000)
  const pctUsed = Math.max(0, Math.min(100, Math.round(((nowMs - createdMs) / totalMs) * 100)))
  let state = 'On Track'
  if (remainingMs <= 0) state = 'Breached'
  else if (pctUsed >= 75) state = 'At Risk'

  return { state, pctUsed, remainingMins, paused: false }
}

function buildOrgDirectory(store, orgId, tickets) {
  const byEmail = new Map()
  const empById = new Map()

  const orgEmps = (store.employees || []).filter(e => e.org_id === orgId && e.status !== 'Exited')
  orgEmps.forEach(e => empById.set(e.id, e))

  for (const e of orgEmps) {
    const email = String(e.email || '').toLowerCase().trim()
    if (!email) continue
    const mgr = e.managerId ? empById.get(e.managerId) : null
    byEmail.set(email, {
      id: e.id,
      name: e.name,
      email,
      title: e.role || 'Team Member',
      department: e.department || 'General',
      location: e.location || 'Bengaluru, IN',
      managerId: e.managerId || null,
      managerEmail: mgr?.email ? mgr.email.toLowerCase() : null,
      managerName: mgr?.name || null,
      groupId: null,
      systemRole: 'employee',
    })
  }

  const orgUsers = (store.users || []).filter(u => u.org_id === orgId && u.status !== 'suspended')
  const userById = new Map()
  orgUsers.forEach(u => userById.set(u.id, u))
  const orgGroups = (store.manager_groups || []).filter(g => g.org_id === orgId)

  for (const u of orgUsers) {
    const email = String(u.email || '').toLowerCase().trim()
    if (!email) continue
    const mgrUser = u.managerId ? userById.get(u.managerId) : null
    const grp = orgGroups.find(g => g.id === u.groupId)
    const existing = byEmail.get(email)
    if (existing) {
      existing.userId = u.id
      existing.systemRole = normalizeRole(u.role)
      existing.groupId = u.groupId || existing.groupId
      if (!existing.managerEmail && mgrUser?.email) {
        existing.managerEmail = mgrUser.email.toLowerCase()
        existing.managerName = mgrUser.name
      }
    } else {
      byEmail.set(email, {
        id: u.id,
        userId: u.id,
        name: u.name,
        email,
        title: u.title || 'Workspace Member',
        department: grp?.department || (normalizeRole(u.role) === 'org_superadmin' ? 'Executive' : 'Operations'),
        location: 'Workspace',
        managerId: u.managerId || null,
        managerEmail: mgrUser?.email ? mgrUser.email.toLowerCase() : null,
        managerName: mgrUser?.name || null,
        groupId: u.groupId || null,
        systemRole: normalizeRole(u.role),
      })
    }
  }

  // Enrich live ticket workload counts per person
  const list = Array.from(byEmail.values()).map(person => {
    const assigned = tickets.filter(t => (t.assigneeEmail || '').toLowerCase() === person.email)
    const active = assigned.filter(t => !CLOSED_STATES.has(t.status))
    const resolved = assigned.filter(t => CLOSED_STATES.has(t.status))
    const breached = active.filter(t => computeSlaState(t).state === 'Breached')
    const raised = tickets.filter(t => (t.requesterEmail || '').toLowerCase() === person.email)
    return {
      ...person,
      activeTickets: active.length,
      resolvedTickets: resolved.length,
      breachedTickets: breached.length,
      raisedTickets: raised.length,
    }
  })

  return list.sort((a, b) => a.name.localeCompare(b.name))
}

function resolveManagedTeam(store, orgId, currentUser, directory) {
  const role = normalizeRole(currentUser?.role)
  const myEmail = String(currentUser?.email || '').toLowerCase().trim()
  const me = directory.find(p => p.email === myEmail)

  // Super Admin / Platform Admin oversees the whole org (all members)
  if (role === 'org_superadmin' || role === 'platform_admin') {
    return {
      isOrgWideLeader: true,
      directReports: directory.filter(p => p.email !== myEmail),
      allTeamMembers: directory.filter(p => p.email !== myEmail),
    }
  }

  // Find direct + indirect reports via BOTH managerEmail (employees + users) AND manager_groups
  const managedGroups = (store.manager_groups || []).filter(
    g => g.org_id === orgId && (g.id === currentUser?.groupId || (g.managerIds || []).includes(currentUser?.id))
  )
  const managedGroupIds = new Set(managedGroups.map(g => g.id))

  const directSet = new Set()
  for (const p of directory) {
    if (p.email === myEmail) continue
    if (p.managerEmail && p.managerEmail === myEmail) directSet.add(p.email)
    if (me && p.managerId && p.managerId === me.id) directSet.add(p.email)
    if (role === 'manager' && p.groupId && managedGroupIds.has(p.groupId) && p.systemRole !== 'org_superadmin') {
      directSet.add(p.email)
    }
  }

  // Recursive subtree walk for indirect reports
  const allSet = new Set(directSet)
  let changed = true
  while (changed) {
    changed = false
    for (const p of directory) {
      if (allSet.has(p.email) || p.email === myEmail) continue
      if (p.managerEmail && allSet.has(p.managerEmail)) {
        allSet.add(p.email)
        changed = true
      }
    }
  }

  return {
    isOrgWideLeader: false,
    directReports: directory.filter(p => directSet.has(p.email)),
    allTeamMembers: directory.filter(p => allSet.has(p.email)),
  }
}

const DEMO_ORG_IDS = new Set(['ORG-ACME', 'ORG-GAUSSIANS', 'ORG-NORTHWIND'])

export function seedItsmCleanBaselineForOrg(store, orgId) {
  if (!Array.isArray(store.itsm_tickets)) store.itsm_tickets = []
  if (!Array.isArray(store.itsm_kb)) store.itsm_kb = []
  if (!Array.isArray(store.itsm_sla_policies)) store.itsm_sla_policies = []
  if (!Array.isArray(store.itsm_routing_rules)) store.itsm_routing_rules = []
  getOrgSlaPolicies(store, orgId)
  if (!store.itsm_kb.some(k => k.org_id === orgId)) {
    store.itsm_kb.push(
      { id: `KB-${orgId.slice(-4)}-01`, org_id: orgId, title: 'How to Raise & Track an IT / HR Support Ticket', category: 'Getting Started', tags: ['ticket', 'support', 'sla', 'help'], views: 1, helpfulCount: 1, author: 'Scero ServiceDesk', updatedAt: today(), body: '1. Click New Ticket or pick a Service Catalog template.\n2. Assign directly to any colleague or team lead, or leave unassigned for automatic routing.\n3. Track live SLA timers, comment threads, and sub-tasks in the ticket popup.' },
      { id: `KB-${orgId.slice(-4)}-02`, org_id: orgId, title: 'Reporting Suspected Phishing or Security Incidents (P1)', category: 'Security', tags: ['phishing', 'security', 'incident', 'p1'], views: 1, helpfulCount: 1, author: 'Security Operations', updatedAt: today(), body: '1. Select Security Incident (SEC) and Priority P1 for active threats.\n2. Do not forward suspicious attachments — attach headers or screenshots.\n3. Escalating to P1 automatically opens a Major Incident War Room with stakeholder broadcasts.' }
    )
  }
}

export function ensureItsmCollections(store) {
  if (!Array.isArray(store.itsm_tickets)) store.itsm_tickets = []
  if (!Array.isArray(store.itsm_kb)) store.itsm_kb = []
  if (!Array.isArray(store.itsm_sla_policies)) store.itsm_sla_policies = []
  if (!Array.isArray(store.itsm_routing_rules)) store.itsm_routing_rules = []

  for (const org of store.organizations || []) {
    if (DEMO_ORG_IDS.has(org.id) || org.seedDemo === true) {
      if (!store.itsm_tickets.some(t => t.org_id === org.id)) {
        seedItsmForOrg(store, org.id)
      }
    } else {
      seedItsmCleanBaselineForOrg(store, org.id)
    }
  }
}

export function seedItsmForOrg(store, orgId) {
  if (store.itsm_tickets.some(t => t.org_id === orgId)) return

  getOrgSlaPolicies(store, orgId)

  const orgEmps = (store.employees || []).filter(e => e.org_id === orgId)
  const orgUsers = (store.users || []).filter(u => u.org_id === orgId && u.status !== 'suspended')

  const pickPerson = (idx, fallback) => {
    const e = orgEmps[idx] || orgUsers[idx]
    if (!e) return fallback
    return {
      name: e.name,
      email: String(e.email).toLowerCase(),
      department: e.department || 'Engineering',
    }
  }

  const ceo = pickPerson(0, { name: 'Sarah Connor', email: 'sarah.c@scero.com', department: 'Executive' })
  const ciso = pickPerson(1, { name: 'Elena Rostova', email: 'elena.r@scero.com', department: 'Security & Compliance' })
  const vpHr = pickPerson(2, { name: 'Marcus Vance', email: 'marcus.v@scero.com', department: 'People Operations' })
  const engLead = pickPerson(3, { name: 'Alex Morgan', email: 'alex.m@scero.com', department: 'Engineering' })
  const eng1 = pickPerson(4, { name: 'David Chen', email: 'david.c@scero.com', department: 'Engineering' })
  const hrSpec = pickPerson(5, { name: 'Aria Montgomery', email: 'aria.m@scero.com', department: 'People Operations' })

  // Include org-specific workspace users if present (e.g. Gaussians Priya Nair / Rohan Kulkarni / Aria)
  const gauHrMgr = orgUsers.find(u => u.email.includes('hr.manager')) || vpHr
  const gauEngMgr = orgUsers.find(u => u.email.includes('eng.manager')) || engLead
  const gauUser1 = orgUsers.find(u => u.email.startsWith('aria@')) || hrSpec
  const gauUser2 = orgUsers.find(u => u.email.startsWith('david@')) || eng1

  const seededTickets = [
    {
      id: 'SEC-2026-101',
      org_id: orgId,
      type: 'SEC',
      title: 'Suspicious OAuth app consent alert on corporate Google Workspace',
      description: 'SIEM flagged an unverified third-party OAuth client attempting read access to Drive metadata for 2 sales accounts. Immediate token revocation and IOC inspection required.',
      category: 'Security & Compliance',
      priority: 'P1',
      impact: 'Enterprise-Wide',
      urgency: 'Critical (Work Stopped)',
      status: 'In Progress',
      requesterName: gauUser2.name,
      requesterEmail: gauUser2.email.toLowerCase(),
      requesterDept: 'Engineering',
      assigneeName: ciso.name,
      assigneeEmail: ciso.email.toLowerCase(),
      assigneeDept: 'Security & Compliance',
      watchers: [ceo.email.toLowerCase(), gauEngMgr.email.toLowerCase()],
      linkedAsset: 'AST-002 (AWS Prod Cluster)',
      linkedControl: 'IAM-04',
      warRoom: true,
      warRoomServices: ['Google Workspace SSO', 'Okta Directory', 'CloudTrail SIEM'],
      broadcasts: [
        { id: uid(), author: ciso.name, message: 'OAuth client ID blocked tenant-wide in Google Workspace Admin. Auditing affected tokens now.', ts: hoursAgo(0.5) },
      ],
      requiresApproval: false,
      approvalStatus: 'Not Required',
      approverName: null,
      approverEmail: null,
      rcaNotes: 'Preliminary finding: unapproved Chrome extension triggered OAuth flow. Allowlist enforcement being tightened.',
      subtasks: [
        { id: 'ST-1', text: 'Revoke active OAuth refresh tokens for impacted users', done: true },
        { id: 'ST-2', text: 'Block OAuth client ID across Google Workspace', done: true },
        { id: 'ST-3', text: 'Export SIEM audit trail for SOC 2 CC7.2 evidence', done: false },
      ],
      attachments: [],
      comments: [
        { id: uid(), author: gauUser2.name, authorEmail: gauUser2.email.toLowerCase(), kind: 'public', body: 'Flagged from Datadog SIEM alert #8821. Escalating to Security immediately.', ts: hoursAgo(1.4) },
        { id: uid(), author: ciso.name, authorEmail: ciso.email.toLowerCase(), kind: 'internal', body: 'War Room opened. Checked CrowdStrike sensors — zero endpoint malware detected. Pure OAuth scope issue.', ts: hoursAgo(0.7) },
      ],
      csat: null,
      escalated: true,
      createdAt: hoursAgo(1.5),
      updatedAt: hoursAgo(0.5),
      firstResponseAt: hoursAgo(1.2),
      responseDueAt: hoursAgo(1.0),
      resolutionDueAt: hoursFromNow(2.5),
      resolvedAt: null,
    },
    {
      id: 'REQ-2026-102',
      org_id: orgId,
      type: 'REQ',
      title: 'Provision AWS Staging Read-Only & Okta MFA Group for David Chen',
      description: 'Requesting temporary AWS ap-south-1 staging read-only role and Datadog log viewer access for Q4 performance benchmarking.',
      category: 'Identity & Access (IAM)',
      priority: 'P2',
      impact: 'Single User',
      urgency: 'High (Degraded)',
      status: 'Assigned',
      requesterName: gauUser2.name,
      requesterEmail: gauUser2.email.toLowerCase(),
      requesterDept: 'Engineering',
      assigneeName: gauEngMgr.name,
      assigneeEmail: gauEngMgr.email.toLowerCase(),
      assigneeDept: 'Engineering',
      watchers: [ciso.email.toLowerCase()],
      linkedAsset: 'AST-001 (MacBook Pro 16 M3)',
      linkedControl: 'IAM-01',
      warRoom: false,
      warRoomServices: [],
      broadcasts: [],
      requiresApproval: true,
      approvalStatus: 'Pending',
      approverName: gauEngMgr.name,
      approverEmail: gauEngMgr.email.toLowerCase(),
      rcaNotes: '',
      subtasks: [
        { id: 'ST-1', text: 'Manager approval sign-off', done: false },
        { id: 'ST-2', text: 'Assign AWS IAM ReadOnly group in Okta', done: false },
        { id: 'ST-3', text: 'Verify FIDO2 MFA enforcement', done: false },
      ],
      attachments: [],
      comments: [
        { id: uid(), author: gauUser2.name, authorEmail: gauUser2.email.toLowerCase(), kind: 'public', body: 'Need staging metrics before Thursday release review. Access can auto-expire in 14 days.', ts: hoursAgo(3) },
      ],
      csat: null,
      escalated: false,
      createdAt: hoursAgo(3.2),
      updatedAt: hoursAgo(2.8),
      firstResponseAt: hoursAgo(2.9),
      responseDueAt: hoursAgo(1.2),
      resolutionDueAt: hoursFromNow(4.8),
      resolvedAt: null,
    },
    {
      id: 'CHG-2026-103',
      org_id: orgId,
      type: 'CHG',
      title: 'Roll out hardened Node 20 golden container image to Production EKS',
      description: 'Scheduled CAB change to deploy Cosign-signed node20-golden v2.8 across production API pods, remediating 2 medium OpenSSL advisories.',
      category: 'Cloud & DevOps',
      priority: 'P2',
      impact: 'Enterprise-Wide',
      urgency: 'Normal',
      status: 'In Progress',
      requesterName: engLead.name,
      requesterEmail: engLead.email.toLowerCase(),
      requesterDept: 'Engineering',
      assigneeName: eng1.name,
      assigneeEmail: eng1.email.toLowerCase(),
      assigneeDept: 'Engineering',
      watchers: [ciso.email.toLowerCase(), ceo.email.toLowerCase()],
      linkedAsset: 'AST-002 (Prod EKS Cluster)',
      linkedControl: 'CFG-02',
      warRoom: false,
      warRoomServices: [],
      broadcasts: [],
      requiresApproval: true,
      approvalStatus: 'Approved',
      approverName: ciso.name,
      approverEmail: ciso.email.toLowerCase(),
      changeWindow: `${today()} 22:00 – 23:30 UTC`,
      changeRisk: 'Medium',
      rollbackPlan: 'Revert Helm chart release to revision 42 (automated canary abort if 5xx > 0.5%).',
      rcaNotes: '',
      subtasks: [
        { id: 'ST-1', text: 'Cosign image signature & Trivy zero-CVE check', done: true },
        { id: 'ST-2', text: 'CAB / Security Lead approval obtained', done: true },
        { id: 'ST-3', text: 'Execute canary rollout (10% -> 50% -> 100%)', done: false },
      ],
      attachments: [],
      comments: [
        { id: uid(), author: ciso.name, authorEmail: ciso.email.toLowerCase(), kind: 'public', body: 'CAB Approved. Verified Cosign digest and staging smoke test logs.', ts: hoursAgo(5) },
      ],
      csat: null,
      escalated: false,
      createdAt: hoursAgo(9),
      updatedAt: hoursAgo(4),
      firstResponseAt: hoursAgo(8),
      responseDueAt: hoursAgo(7),
      resolutionDueAt: hoursFromNow(14),
      resolvedAt: null,
    },
    {
      id: 'HRQ-2026-104',
      org_id: orgId,
      type: 'HRQ',
      title: 'Day-1 MacBook Pro & Google Workspace provisioning for Vikramaditya Rao (NH-2026-4AF696)',
      description: 'New hire starting next week in Security & Compliance. Coordinate FileVault-encrypted MacBook Pro 16 M3, Okta account, and HR-04 Day-1 gate verification.',
      category: 'HR & Payroll',
      priority: 'P3',
      impact: 'Single User',
      urgency: 'Normal',
      status: 'In Progress',
      requesterName: gauUser1.name,
      requesterEmail: gauUser1.email.toLowerCase(),
      requesterDept: 'People Operations',
      assigneeName: gauHrMgr.name,
      assigneeEmail: gauHrMgr.email.toLowerCase(),
      assigneeDept: 'People Operations',
      watchers: [ciso.email.toLowerCase()],
      linkedAsset: 'AST-005 (MacBook Pro Pool)',
      linkedControl: 'HR-04',
      warRoom: false,
      warRoomServices: [],
      broadcasts: [],
      requiresApproval: true,
      approvalStatus: 'Pending',
      approverName: gauHrMgr.name,
      approverEmail: gauHrMgr.email.toLowerCase(),
      rcaNotes: '',
      subtasks: [
        { id: 'ST-1', text: 'Confirm Stop 5 BGV clearance in HR Onboarding', done: true },
        { id: 'ST-2', text: 'Enroll MacBook Pro in Jamf Pro CIS Level 1', done: false },
        { id: 'ST-3', text: 'Dispatch welcome kit & courier tracking number', done: false },
      ],
      attachments: [],
      comments: [
        { id: uid(), author: gauUser1.name, authorEmail: gauUser1.email.toLowerCase(), kind: 'public', body: 'Linked to onboarding pipeline ref NH-2026-4AF696. Needs manager sign-off for laptop shipment.', ts: hoursAgo(6) },
      ],
      csat: null,
      escalated: false,
      createdAt: hoursAgo(6.5),
      updatedAt: hoursAgo(5),
      firstResponseAt: hoursAgo(5.5),
      responseDueAt: hoursFromNow(1.5),
      resolutionDueAt: hoursFromNow(17.5),
      resolvedAt: null,
    },
    {
      id: 'INC-2026-105',
      org_id: orgId,
      type: 'INC',
      title: 'Corporate VPN disconnects intermittently on macOS Sequoia after sleep',
      description: 'Multiple engineers report WireGuard/Cloudflare WARP client drops tunnel after laptop wakes from sleep and requires manual reconnect.',
      category: 'IT & Endpoints',
      priority: 'P3',
      impact: 'Department / Team',
      urgency: 'High (Degraded)',
      status: 'Pending Info',
      requesterName: hrSpec.name,
      requesterEmail: hrSpec.email.toLowerCase(),
      requesterDept: 'People Operations',
      assigneeName: eng1.name,
      assigneeEmail: eng1.email.toLowerCase(),
      assigneeDept: 'Engineering',
      watchers: [gauEngMgr.email.toLowerCase()],
      linkedAsset: 'Cloudflare Zero Trust',
      linkedControl: 'CFG-01',
      warRoom: false,
      warRoomServices: [],
      broadcasts: [],
      requiresApproval: false,
      approvalStatus: 'Not Required',
      approverName: null,
      approverEmail: null,
      rcaNotes: '',
      subtasks: [
        { id: 'ST-1', text: 'Collect warp-diag logs from affected MacBooks', done: true },
        { id: 'ST-2', text: 'Test Cloudflare WARP client v2026.5 beta profile', done: false },
      ],
      attachments: [],
      comments: [
        { id: uid(), author: eng1.name, authorEmail: eng1.email.toLowerCase(), kind: 'public', body: 'Could you share your macOS build number? Putting ticket in Pending Info while we wait for logs.', ts: hoursAgo(11) },
      ],
      csat: null,
      escalated: false,
      createdAt: hoursAgo(18),
      updatedAt: hoursAgo(11),
      firstResponseAt: hoursAgo(16),
      responseDueAt: hoursAgo(10),
      resolutionDueAt: hoursFromNow(6),
      resolvedAt: null,
    },
    {
      id: 'INC-2026-106',
      org_id: orgId,
      type: 'INC',
      title: 'Slack approval notifications delayed for Leave Requests',
      description: 'Webhook queue latency peaked for 15 minutes during Monday morning login burst. Re-indexed job worker and confirmed instant delivery.',
      category: 'Cloud & DevOps',
      priority: 'P3',
      impact: 'Department / Team',
      urgency: 'Normal',
      status: 'Resolved',
      requesterName: gauHrMgr.name,
      requesterEmail: gauHrMgr.email.toLowerCase(),
      requesterDept: 'People Operations',
      assigneeName: engLead.name,
      assigneeEmail: engLead.email.toLowerCase(),
      assigneeDept: 'Engineering',
      watchers: [],
      linkedAsset: 'Slack Enterprise Integration',
      linkedControl: null,
      warRoom: false,
      warRoomServices: [],
      broadcasts: [],
      requiresApproval: false,
      approvalStatus: 'Not Required',
      approverName: null,
      approverEmail: null,
      rcaNotes: 'Scaled webhook worker pool from 2 to 4 replicas and added dead-letter retry.',
      subtasks: [
        { id: 'ST-1', text: 'Inspect Slack webhook delivery latency', done: true },
        { id: 'ST-2', text: 'Scale worker pool & verify < 1s delivery', done: true },
      ],
      attachments: [],
      comments: [
        { id: uid(), author: engLead.name, authorEmail: engLead.email.toLowerCase(), kind: 'public', body: 'Resolved! Webhook delivery latency is back down to 140ms.', ts: hoursAgo(20) },
      ],
      csat: { rating: 5, feedback: 'Super fast turnaround — leave alerts are instant now!', ratedAt: hoursAgo(19) },
      escalated: false,
      createdAt: hoursAgo(26),
      updatedAt: hoursAgo(19),
      firstResponseAt: hoursAgo(25),
      responseDueAt: hoursAgo(18),
      resolutionDueAt: hoursAgo(2),
      resolvedAt: hoursAgo(20),
    },
    {
      id: 'REQ-2026-107',
      org_id: orgId,
      type: 'REQ',
      title: 'Update Q4 compliance evidence folder permissions for external audit prep',
      description: 'Grant read-only access to the Q4 SOC 2 evidence repository for People Operations specialists preparing HR-01 through HR-07 attestations.',
      category: 'Security & Compliance',
      priority: 'P4',
      impact: 'Department / Team',
      urgency: 'Low',
      status: 'New',
      requesterName: gauUser1.name,
      requesterEmail: gauUser1.email.toLowerCase(),
      requesterDept: 'People Operations',
      assigneeName: null,
      assigneeEmail: null,
      assigneeDept: null,
      watchers: [gauHrMgr.email.toLowerCase()],
      linkedAsset: 'Scero Evidence Vault',
      linkedControl: 'HR-01',
      warRoom: false,
      warRoomServices: [],
      broadcasts: [],
      requiresApproval: false,
      approvalStatus: 'Not Required',
      approverName: null,
      approverEmail: null,
      rcaNotes: '',
      subtasks: [],
      attachments: [],
      comments: [],
      csat: null,
      escalated: false,
      createdAt: hoursAgo(1),
      updatedAt: hoursAgo(1),
      firstResponseAt: null,
      responseDueAt: hoursFromNow(23),
      resolutionDueAt: hoursFromNow(71),
      resolvedAt: null,
    },
  ]

  store.itsm_tickets.push(...seededTickets)

  // Seed rich Knowledge Base Articles for Smart Self-Service Deflection
  store.itsm_kb.push(
    {
      id: 'KB-101',
      org_id: orgId,
      title: 'Fixing Corporate VPN / Cloudflare WARP Disconnects on macOS',
      category: 'IT & Endpoints',
      tags: ['vpn', 'warp', 'wifi', 'network', 'macos', 'disconnect'],
      summary: 'Reset the Zero Trust client profile and enable persistent wake-reconnect in 3 quick steps.',
      body: '1. Click the Cloudflare WARP icon in the macOS menu bar → Preferences → Account → Re-Authenticate Session.\n2. Ensure "Auto-connect on untrusted Wi-Fi" is enabled.\n3. If issues persist after sleep, run `warp-cli disconnect && warp-cli connect` or submit an IT ticket with your macOS version.',
      views: 148,
      helpfulCount: 34,
      updatedAt: today(),
      author: engLead.name,
    },
    {
      id: 'KB-102',
      org_id: orgId,
      title: 'How to Request AWS, GitHub, or Enterprise SaaS Access (SSO + MFA)',
      category: 'Identity & Access (IAM)',
      tags: ['access', 'aws', 'github', 'okta', 'sso', 'mfa', 'permission', 'license'],
      summary: 'All production and SaaS access requires a Service Request with manager sign-off under Clause IAM-01.',
      body: '1. Open Service Catalog → Software / SaaS Access Request.\n2. Specify the target tool, exact role (Read / Write / Admin), and business justification.\n3. Your direct manager receives an automatic approval card in their My Team queue.\n4. Once approved, Okta SSO provisions access within 4 business hours.',
      views: 215,
      helpfulCount: 52,
      updatedAt: today(),
      author: ciso.name,
    },
    {
      id: 'KB-103',
      org_id: orgId,
      title: 'Reporting Suspicious Emails, Phishing, or Lost Devices Immediately',
      category: 'Security & Compliance',
      tags: ['phishing', 'security', 'suspicious', 'oauth', 'lost laptop', 'breach', 'malware'],
      summary: 'Immediate containment checklist before and after raising a P1 Security Alert ticket.',
      body: '1. Do NOT forward suspicious attachments or click embedded links.\n2. Open a Security Alert (SEC) ticket — it automatically routes as P1 Critical (30-min SLA) to Security & Compliance.\n3. If credentials were entered, immediately rotate your Okta password and alert SecOps so active tokens can be revoked.',
      views: 179,
      helpfulCount: 41,
      updatedAt: today(),
      author: ciso.name,
    },
    {
      id: 'KB-104',
      org_id: orgId,
      title: 'Payslip Downloads, Tax Declarations & Leave Balance Corrections',
      category: 'HR & Payroll',
      tags: ['payroll', 'payslip', 'salary', 'leave', 'pto', 'tax', 'hr'],
      summary: 'Where to download monthly payslips and how to request payroll or leave adjustments.',
      body: '1. Monthly payslips are published on the 28th inside HR Suite → Payroll & Comp.\n2. For bank account updates, tax withholding changes, or leave balance corrections, open an HR & People Query (HRQ) ticket.\n3. People Operations resolves HRQ tickets within 12 business hours.',
      views: 132,
      helpfulCount: 29,
      updatedAt: today(),
      author: vpHr.name,
    },
    {
      id: 'KB-105',
      org_id: orgId,
      title: 'Production Change Advisory (CAB) Checklist & Rollback Standards',
      category: 'Cloud & DevOps',
      tags: ['change', 'cab', 'deploy', 'production', 'migration', 'rollback', 'release'],
      summary: 'Mandatory pre-flight checks required for all P1/P2 production changes.',
      body: '1. Every production deployment requires a Change Request (CHG) linked to a PR with peer review.\n2. Include explicit maintenance window, blast radius, and verified rollback command.\n3. Changes marked High/Enterprise-Wide require CISO or VP Engineering approval in the Change Calendar.',
      views: 94,
      helpfulCount: 22,
      updatedAt: today(),
      author: engLead.name,
    },
  )

  // Seed Auto-Routing Rules
  store.itsm_routing_rules.push(
    { id: 'RUL-01', org_id: orgId, name: 'Security & Phishing Fast-Track', matchKeyword: 'phish, breach, oauth, suspicious, malware', targetCategory: 'Security & Compliance', assignToEmail: ciso.email.toLowerCase(), assignToName: ciso.name, forcePriority: 'P1', enabled: true },
    { id: 'RUL-02', org_id: orgId, name: 'HR & Payroll Routing', matchKeyword: 'payroll, salary, payslip, leave, onboard', targetCategory: 'HR & Payroll', assignToEmail: gauHrMgr.email.toLowerCase(), assignToName: gauHrMgr.name, forcePriority: '', enabled: true },
    { id: 'RUL-03', org_id: orgId, name: 'Cloud & Production Infra Routing', matchKeyword: 'aws, eks, vpn, deploy, production, outage', targetCategory: 'Cloud & DevOps', assignToEmail: gauEngMgr.email.toLowerCase(), assignToName: gauEngMgr.name, forcePriority: '', enabled: true },
  )
}

export function handleItsmStatic({ store, path, method, body, orgId, currentUser, isAuditor, writeAudit, saveStore, ok, fail }) {
  if (path[0] !== 'itsm') return null
  ensureItsmCollections(store)

  const [, section, id, action] = path

  // ---- OVERVIEW (FULL LIVE SNAPSHOT + MANAGER TEAM VISIBILITY + SLA ANALYTICS) ----
  if (section === 'overview' && method === 'GET') {
    const rawTickets = store.itsm_tickets.filter(t => t.org_id === orgId)
    const tickets = rawTickets
      .map(t => ({ ...t, sla: computeSlaState(t) }))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    const directory = buildOrgDirectory(store, orgId, tickets)
    const teamInfo = resolveManagedTeam(store, orgId, currentUser, directory)
    const teamEmailSet = new Set(teamInfo.allTeamMembers.map(m => m.email))
    const myEmail = String(currentUser?.email || '').toLowerCase().trim()

    const myAssigned = tickets.filter(t => (t.assigneeEmail || '').toLowerCase() === myEmail && !CLOSED_STATES.has(t.status))
    const myRaised = tickets.filter(t => (t.requesterEmail || '').toLowerCase() === myEmail)
    const myTeamTickets = tickets.filter(t =>
      teamEmailSet.has((t.assigneeEmail || '').toLowerCase()) ||
      teamEmailSet.has((t.requesterEmail || '').toLowerCase())
    )
    const pendingMyApprovals = tickets.filter(t =>
      t.requiresApproval &&
      t.approvalStatus === 'Pending' &&
      (
        (t.approverEmail || '').toLowerCase() === myEmail ||
        teamInfo.isOrgWideLeader ||
        teamEmailSet.has((t.requesterEmail || '').toLowerCase())
      )
    )

    const openTickets = tickets.filter(t => !CLOSED_STATES.has(t.status))
    const resolvedTickets = tickets.filter(t => CLOSED_STATES.has(t.status))
    const breachedCount = openTickets.filter(t => t.sla.state === 'Breached').length
    const atRiskCount = openTickets.filter(t => t.sla.state === 'At Risk').length
    const slaMetCount = tickets.filter(t => t.sla.state !== 'Breached').length
    const slaComplianceRate = tickets.length ? Math.round((slaMetCount / tickets.length) * 100) : 100
    const warRoomCount = openTickets.filter(t => t.warRoom).length

    const rated = tickets.filter(t => t.csat && typeof t.csat.rating === 'number')
    const csatAvg = rated.length ? Number((rated.reduce((s, t) => s + t.csat.rating, 0) / rated.length).toFixed(1)) : 4.9

    const byType = TICKET_TYPES.map(tt => ({
      type: tt.id,
      label: tt.label,
      count: tickets.filter(t => t.type === tt.id).length,
      open: openTickets.filter(t => t.type === tt.id).length,
      color: tt.color,
    }))

    const byPriority = ['P1', 'P2', 'P3', 'P4'].map(p => ({
      priority: p,
      total: tickets.filter(t => t.priority === p).length,
      open: openTickets.filter(t => t.priority === p).length,
    }))

    const assets = (store.assets || []).filter(a => a.org_id === orgId).map(a => ({ id: a.id, label: `${a.id} (${a.name || a.asset || a.type})` }))
    const controls = (store.policies || []).filter(p => p.org_id === orgId).flatMap(p => (p.clauses || []).map(c => ({ id: c.id, title: c.title, module: p.module })))
    const kbArticles = (store.itsm_kb || []).filter(k => k.org_id === orgId)
    const slaPolicies = getOrgSlaPolicies(store, orgId)
    const routingRules = (store.itsm_routing_rules || []).filter(r => r.org_id === orgId)

    return ok({
      metrics: {
        totalTickets: tickets.length,
        openCount: openTickets.length,
        resolvedCount: resolvedTickets.length,
        myAssignedCount: myAssigned.length,
        myRaisedCount: myRaised.length,
        myTeamCount: myTeamTickets.length,
        pendingApprovalsCount: pendingMyApprovals.length,
        breachedCount,
        atRiskCount,
        slaComplianceRate,
        warRoomCount,
        csatAvg,
        csatResponses: rated.length,
      },
      tickets,
      directory,
      team: {
        isOrgWideLeader: teamInfo.isOrgWideLeader,
        directReports: teamInfo.directReports,
        allTeamMembers: teamInfo.allTeamMembers,
        teamTicketIds: myTeamTickets.map(t => t.id),
        pendingApprovalIds: pendingMyApprovals.map(t => t.id),
      },
      serviceCatalog: SERVICE_CATALOG_TEMPLATES,
      kbArticles,
      slaPolicies,
      routingRules,
      assets,
      controls,
      analytics: { byType, byPriority },
    })
  }

  if (isAuditor && method !== 'GET') fail('Read-only auditor role cannot modify ITSM tickets')

  // ---- TICKETS CRUD & WORKFLOWS ----
  if (section === 'tickets') {
    if (!id && method === 'POST') {
      if (!body.title || !String(body.title).trim()) fail('Ticket subject / title is required')
      const type = TICKET_TYPES.some(t => t.id === body.type) ? body.type : 'REQ'
      const directory = buildOrgDirectory(store, orgId, store.itsm_tickets.filter(t => t.org_id === orgId))
      const me = directory.find(p => p.email === String(currentUser.email).toLowerCase())

      let priority = ['P1', 'P2', 'P3', 'P4'].includes(body.priority) ? body.priority : 'P3'
      let category = body.category || 'IT & Endpoints'
      let assigneeEmail = body.assigneeEmail ? String(body.assigneeEmail).toLowerCase().trim() : null
      let assigneePerson = assigneeEmail ? directory.find(p => p.email === assigneeEmail) : null

      // Auto-routing engine if ticket is left unassigned
      if (!assigneePerson) {
        const hay = `${body.title} ${body.description || ''} ${category}`.toLowerCase()
        const rules = (store.itsm_routing_rules || []).filter(r => r.org_id === orgId && r.enabled)
        const matched = rules.find(r =>
          String(r.matchKeyword || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean).some(kw => hay.includes(kw))
        )
        if (matched) {
          assigneePerson = directory.find(p => p.email === (matched.assignToEmail || '').toLowerCase()) || {
            name: matched.assignToName,
            email: matched.assignToEmail,
            department: matched.targetCategory,
          }
          if (matched.forcePriority) priority = matched.forcePriority
          if (matched.targetCategory && !body.category) category = matched.targetCategory
        }
      }

      const slaPolicy = getSlaForPriority(store, orgId, priority)
      const orgTicketCount = store.itsm_tickets.filter(t => t.org_id === orgId).length
      const ticketId = `${type}-${new Date().getFullYear()}-${String(orgTicketCount + 101).padStart(3, '0')}`
      const createdAt = now()

      const requiresApproval = !!body.requiresApproval || type === 'CHG'
      const approverPerson = requiresApproval
        ? (directory.find(p => p.email === (body.approverEmail || me?.managerEmail || '').toLowerCase()) || directory.find(p => p.systemRole === 'org_superadmin') || null)
        : null

      const subtasks = Array.isArray(body.subtasks)
        ? body.subtasks.filter(Boolean).map((st, idx) => (typeof st === 'string' ? { id: `ST-${idx + 1}`, text: st, done: false } : st))
        : []

      const ticket = {
        id: ticketId,
        org_id: orgId,
        type,
        title: String(body.title).trim(),
        description: String(body.description || '').trim(),
        category,
        priority,
        impact: body.impact || 'Single User',
        urgency: body.urgency || 'Normal',
        status: assigneePerson ? 'Assigned' : 'New',
        requesterName: currentUser.name,
        requesterEmail: String(currentUser.email).toLowerCase(),
        requesterDept: me?.department || 'Operations',
        assigneeName: assigneePerson?.name || null,
        assigneeEmail: assigneePerson?.email || null,
        assigneeDept: assigneePerson?.department || null,
        watchers: Array.isArray(body.watchers) ? body.watchers : [],
        linkedAsset: body.linkedAsset || null,
        linkedControl: body.linkedControl || null,
        warRoom: !!body.warRoom || (type === 'SEC' && priority === 'P1'),
        warRoomServices: Array.isArray(body.warRoomServices) ? body.warRoomServices : [],
        broadcasts: [],
        requiresApproval,
        approvalStatus: requiresApproval ? 'Pending' : 'Not Required',
        approverName: approverPerson?.name || null,
        approverEmail: approverPerson?.email || null,
        changeWindow: body.changeWindow || '',
        changeRisk: body.changeRisk || (type === 'CHG' ? 'Medium' : ''),
        rollbackPlan: body.rollbackPlan || '',
        rcaNotes: '',
        subtasks,
        attachments: Array.isArray(body.attachments) ? body.attachments : [],
        comments: [],
        csat: null,
        escalated: false,
        createdAt,
        updatedAt: createdAt,
        firstResponseAt: null,
        responseDueAt: hoursFromNow((slaPolicy.responseMins || 480) / 60),
        resolutionDueAt: hoursFromNow((slaPolicy.resolutionMins || 1440) / 60),
        resolvedAt: null,
      }

      store.itsm_tickets.unshift(ticket)
      writeAudit(store, orgId, currentUser.email, 'ITSM_TICKET_CREATE', ticket.id, `Created ${ticket.type} (${ticket.priority}) "${ticket.title}"${ticket.assigneeName ? ` -> assigned to ${ticket.assigneeName}` : ''}`)
      saveStore(store)
      return ok({ ...ticket, sla: computeSlaState(ticket) })
    }

    const ticket = store.itsm_tickets.find(t => t.org_id === orgId && t.id === id)
    if (!ticket) fail('Ticket not found')

    if (!action && method === 'DELETE') {
      const idx = store.itsm_tickets.findIndex(t => t.org_id === orgId && t.id === id)
      if (idx < 0) fail('Ticket not found')
      const [removed] = store.itsm_tickets.splice(idx, 1)
      writeAudit(store, orgId, currentUser.email, 'ITSM_TICKET_DELETE', removed.id, `Deleted ticket ${removed.id} ("${removed.title}")`)
      saveStore(store)
      return ok({ deleted: true, id: removed.id })
    }

    if (!action && method === 'PUT') {
      const directory = buildOrgDirectory(store, orgId, store.itsm_tickets.filter(t => t.org_id === orgId))
      const changes = []

      if (body.title !== undefined && String(body.title).trim() && body.title !== ticket.title) {
        ticket.title = String(body.title).trim()
        changes.push('title updated')
      }
      if (body.description !== undefined && body.description !== ticket.description) {
        ticket.description = String(body.description)
        changes.push('description updated')
      }
      if (body.resolutionNotes !== undefined) {
        ticket.resolutionNotes = String(body.resolutionNotes)
      }

      if (body.status && body.status !== ticket.status) {
        ticket.status = body.status
        changes.push(`status -> ${body.status}`)
        if (CLOSED_STATES.has(body.status) && !ticket.resolvedAt) ticket.resolvedAt = now()
        if (!CLOSED_STATES.has(body.status)) ticket.resolvedAt = null
        if (!ticket.firstResponseAt && body.status !== 'New') ticket.firstResponseAt = now()
      }

      if (body.priority && body.priority !== ticket.priority) {
        ticket.priority = body.priority
        const slaPolicy = getSlaForPriority(store, orgId, body.priority)
        const baseMs = new Date(ticket.createdAt).getTime()
        ticket.responseDueAt = new Date(baseMs + (slaPolicy.responseMins || 480) * 60000).toISOString()
        ticket.resolutionDueAt = new Date(baseMs + (slaPolicy.resolutionMins || 1440) * 60000).toISOString()
        changes.push(`priority -> ${body.priority}`)
      }

      if (body.assigneeEmail !== undefined) {
        const nextEmail = body.assigneeEmail ? String(body.assigneeEmail).toLowerCase().trim() : null
        if (!nextEmail) {
          ticket.assigneeName = null
          ticket.assigneeEmail = null
          ticket.assigneeDept = null
          changes.push('unassigned')
        } else {
          const p = directory.find(x => x.email === nextEmail)
          ticket.assigneeName = p?.name || body.assigneeName || nextEmail
          ticket.assigneeEmail = nextEmail
          ticket.assigneeDept = p?.department || 'Operations'
          if (ticket.status === 'New') ticket.status = 'Assigned'
          changes.push(`assigned -> ${ticket.assigneeName}`)
        }
      }

      if (body.category !== undefined) ticket.category = body.category
      if (body.linkedAsset !== undefined) ticket.linkedAsset = body.linkedAsset || null
      if (body.linkedControl !== undefined) ticket.linkedControl = body.linkedControl || null
      if (body.warRoom !== undefined) { ticket.warRoom = !!body.warRoom; changes.push(ticket.warRoom ? 'War Room activated' : 'War Room closed') }
      if (Array.isArray(body.warRoomServices)) ticket.warRoomServices = body.warRoomServices
      if (body.rcaNotes !== undefined) ticket.rcaNotes = String(body.rcaNotes)
      if (body.changeWindow !== undefined) ticket.changeWindow = String(body.changeWindow)
      if (body.changeRisk !== undefined) ticket.changeRisk = String(body.changeRisk)
      if (body.rollbackPlan !== undefined) ticket.rollbackPlan = String(body.rollbackPlan)
      if (Array.isArray(body.watchers)) ticket.watchers = body.watchers

      ticket.updatedAt = now()
      if (changes.length) {
        writeAudit(store, orgId, currentUser.email, 'ITSM_TICKET_UPDATE', ticket.id, `Updated ${ticket.id}: ${changes.join(', ')}`)
      }
      saveStore(store)
      return ok({ ...ticket, sla: computeSlaState(ticket) })
    }

    if (action === 'comments' && method === 'POST') {
      if (!String(body.body || '').trim()) fail('Reply text is required')
      const entry = {
        id: uid(),
        author: currentUser.name,
        authorEmail: String(currentUser.email).toLowerCase(),
        kind: body.kind === 'internal' ? 'internal' : 'public',
        body: String(body.body).trim(),
        ts: now(),
      }
      ticket.comments = ticket.comments || []
      ticket.comments.push(entry)
      if (!ticket.firstResponseAt && entry.kind === 'public' && entry.authorEmail !== ticket.requesterEmail) {
        ticket.firstResponseAt = entry.ts
      }
      ticket.updatedAt = entry.ts
      writeAudit(store, orgId, currentUser.email, entry.kind === 'internal' ? 'ITSM_WORK_NOTE' : 'ITSM_REPLY', ticket.id, `${currentUser.name} posted ${entry.kind} note on ${ticket.id}`)
      saveStore(store)
      return ok({ ...ticket, sla: computeSlaState(ticket) })
    }

    if (action === 'subtasks') {
      ticket.subtasks = ticket.subtasks || []
      if (method === 'POST') {
        if (!String(body.text || '').trim()) fail('Sub-task description required')
        ticket.subtasks.push({ id: `ST-${Date.now().toString().slice(-4)}`, text: String(body.text).trim(), done: false })
      } else if (method === 'PUT') {
        ticket.subtasks = ticket.subtasks.map(st => (st.id === body.subtaskId ? { ...st, done: body.done !== undefined ? !!body.done : !st.done } : st))
      }
      ticket.updatedAt = now()
      saveStore(store)
      return ok({ ...ticket, sla: computeSlaState(ticket) })
    }

    if (action === 'attachments' && method === 'POST') {
      if (!body.fileName) fail('Attachment file name is required')
      ticket.attachments = ticket.attachments || []
      ticket.attachments.push({
        id: `ATT-${Date.now().toString().slice(-5)}`,
        fileName: String(body.fileName).trim(),
        fileSize: Number(body.fileSize || 0),
        mimeType: body.mimeType || 'application/octet-stream',
        dataUrl: body.dataUrl || null,
        uploadedBy: currentUser.name,
        uploadedAt: now(),
      })
      ticket.updatedAt = now()
      writeAudit(store, orgId, currentUser.email, 'ITSM_ATTACHMENT', ticket.id, `${currentUser.name} attached ${body.fileName} to ${ticket.id}`)
      saveStore(store)
      return ok({ ...ticket, sla: computeSlaState(ticket) })
    }

    if (action === 'approve' && method === 'POST') {
      const approve = body.decision === 'approve'
      ticket.approvalStatus = approve ? 'Approved' : 'Rejected'
      ticket.approverName = currentUser.name
      ticket.approverEmail = String(currentUser.email).toLowerCase()
      if (!approve) ticket.status = 'Closed'
      else if (ticket.status === 'New' || ticket.status === 'Assigned') ticket.status = 'In Progress'
      ticket.comments = ticket.comments || []
      ticket.comments.push({
        id: uid(),
        author: currentUser.name,
        authorEmail: String(currentUser.email).toLowerCase(),
        kind: 'public',
        body: `${approve ? '✅ Approved' : '❌ Rejected'} by ${currentUser.name}${body.note ? `: ${body.note}` : ''}`,
        ts: now(),
      })
      ticket.updatedAt = now()
      writeAudit(store, orgId, currentUser.email, approve ? 'ITSM_APPROVED' : 'ITSM_REJECTED', ticket.id, `${currentUser.name} ${approve ? 'approved' : 'rejected'} ${ticket.id}`)
      saveStore(store)
      return ok({ ...ticket, sla: computeSlaState(ticket) })
    }

    if (action === 'escalate' && method === 'POST') {
      const directory = buildOrgDirectory(store, orgId, store.itsm_tickets.filter(t => t.org_id === orgId))
      const assignee = directory.find(p => p.email === (ticket.assigneeEmail || '').toLowerCase())
      const escalationTarget = (assignee?.managerEmail && directory.find(p => p.email === assignee.managerEmail)) || directory.find(p => p.systemRole === 'org_superadmin')
      ticket.escalated = true
      if (ticket.priority === 'P3' || ticket.priority === 'P4') ticket.priority = 'P2'
      else if (ticket.priority === 'P2') ticket.priority = 'P1'
      if (ticket.priority === 'P1') ticket.warRoom = true
      if (escalationTarget) {
        ticket.watchers = Array.from(new Set([...(ticket.watchers || []), escalationTarget.email]))
      }
      ticket.comments = ticket.comments || []
      ticket.comments.push({
        id: uid(),
        author: currentUser.name,
        authorEmail: String(currentUser.email).toLowerCase(),
        kind: 'internal',
        body: `🚨 Escalated to ${ticket.priority}${escalationTarget ? ` · Manager ${escalationTarget.name} notified & added as watcher` : ''}. Reason: ${body.reason || 'SLA / business urgency escalation'}`,
        ts: now(),
      })
      ticket.updatedAt = now()
      writeAudit(store, orgId, currentUser.email, 'ITSM_ESCALATE', ticket.id, `Escalated ${ticket.id} to ${ticket.priority}`)
      saveStore(store)
      return ok({ ...ticket, sla: computeSlaState(ticket) })
    }

    if (action === 'broadcast' && method === 'POST') {
      if (!String(body.message || '').trim()) fail('Broadcast message is required')
      ticket.warRoom = true
      ticket.broadcasts = ticket.broadcasts || []
      ticket.broadcasts.unshift({
        id: uid(),
        author: currentUser.name,
        message: String(body.message).trim(),
        ts: now(),
      })
      ticket.updatedAt = now()
      writeAudit(store, orgId, currentUser.email, 'ITSM_WAR_ROOM_BROADCAST', ticket.id, `War Room broadcast posted on ${ticket.id}`)
      saveStore(store)
      return ok({ ...ticket, sla: computeSlaState(ticket) })
    }

    if (action === 'csat' && method === 'POST') {
      const rating = Math.min(5, Math.max(1, Number(body.rating || 5)))
      ticket.csat = {
        rating,
        feedback: String(body.feedback || '').trim(),
        ratedAt: now(),
      }
      ticket.updatedAt = now()
      writeAudit(store, orgId, currentUser.email, 'ITSM_CSAT', ticket.id, `Requester rated ${ticket.id}: ${rating}/5 stars`)
      saveStore(store)
      return ok({ ...ticket, sla: computeSlaState(ticket) })
    }
  }

  // ---- KNOWLEDGE BASE ----
  if (section === 'kb') {
    if (!id && method === 'POST') {
      if (!body.title || !body.body) fail('Article title and resolution steps are required')
      const article = {
        id: `KB-${store.itsm_kb.filter(k => k.org_id === orgId).length + 101}`,
        org_id: orgId,
        title: String(body.title).trim(),
        category: body.category || 'IT & Endpoints',
        tags: Array.isArray(body.tags) ? body.tags : String(body.tags || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean),
        summary: String(body.summary || body.body).slice(0, 140),
        body: String(body.body).trim(),
        views: 1,
        helpfulCount: 0,
        updatedAt: today(),
        author: currentUser.name,
      }
      store.itsm_kb.unshift(article)
      writeAudit(store, orgId, currentUser.email, 'ITSM_KB_CREATE', article.id, `Published Knowledge Base article "${article.title}"`)
      saveStore(store)
      return ok(article)
    }
    const art = store.itsm_kb.find(k => k.org_id === orgId && k.id === id)
    if (!art) fail('KB article not found')
    if (action === 'helpful' && method === 'POST') {
      art.helpfulCount = (art.helpfulCount || 0) + 1
      art.views = (art.views || 0) + 1
      saveStore(store)
      return ok(art)
    }
  }

  // ---- SLA POLICIES ----
  if (section === 'sla-policies' && method === 'PUT') {
    const list = getOrgSlaPolicies(store, orgId)
    const target = list.find(p => p.priority === body.priority)
    if (!target) fail('SLA policy not found')
    if (body.responseMins) target.responseMins = Math.max(5, Number(body.responseMins))
    if (body.resolutionMins) target.resolutionMins = Math.max(15, Number(body.resolutionMins))
    if (body.escalateAtPct) target.escalateAtPct = Math.min(99, Math.max(50, Number(body.escalateAtPct)))
    writeAudit(store, orgId, currentUser.email, 'ITSM_SLA_UPDATE', target.priority, `Updated ${target.priority} SLA policy (${target.responseMins}m response / ${target.resolutionMins}m resolution)`)
    saveStore(store)
    return ok(target)
  }

  // ---- AUTO-ROUTING RULES ----
  if (section === 'routing-rules') {
    if (!id && method === 'POST') {
      if (!body.name || !body.matchKeyword || !body.assignToEmail) fail('Rule name, keywords, and assignee are required')
      const rule = {
        id: `RUL-${String(store.itsm_routing_rules.filter(r => r.org_id === orgId).length + 1).padStart(2, '0')}`,
        org_id: orgId,
        name: String(body.name).trim(),
        matchKeyword: String(body.matchKeyword).trim(),
        targetCategory: body.targetCategory || 'IT & Endpoints',
        assignToEmail: String(body.assignToEmail).toLowerCase().trim(),
        assignToName: String(body.assignToName || body.assignToEmail).trim(),
        forcePriority: body.forcePriority || '',
        enabled: true,
      }
      store.itsm_routing_rules.push(rule)
      writeAudit(store, orgId, currentUser.email, 'ITSM_RULE_CREATE', rule.id, `Created auto-routing rule "${rule.name}" -> ${rule.assignToName}`)
      saveStore(store)
      return ok(rule)
    }
    if (id && method === 'DELETE') {
      store.itsm_routing_rules = store.itsm_routing_rules.filter(r => !(r.org_id === orgId && r.id === id))
      saveStore(store)
      return ok({ ok: true })
    }
  }

  return null
}
