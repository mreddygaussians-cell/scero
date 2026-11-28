import { v4 as uuidv4 } from 'uuid'
import { aiJson, aiText } from './ai'

/* ---------------- Business Resilience: BCP & DR Plans, BIA, Tabletop ---------------- */

export const IMPACT_KEYS = ['financial', 'operational', 'legal', 'reputational', 'customer']
export const SCENARIOS = ['Ransomware attack', 'Cloud region outage', 'Customer data breach', 'Critical vendor failure', 'Office or site loss', 'Key staff unavailable']

export function biaTier(p) {
  const maxImpact = Math.max(...IMPACT_KEYS.map(k => Number(p.impacts?.[k] || 0)))
  const rto = Number(p.rto || 0)
  if (maxImpact >= 5 || (rto > 0 && rto <= 4)) return 'Tier 1 Critical'
  if (maxImpact >= 4 || (rto > 0 && rto <= 24)) return 'Tier 2 High'
  if (maxImpact >= 3 || (rto > 0 && rto <= 72)) return 'Tier 3 Medium'
  return 'Tier 4 Low'
}
export function enrichBia(p) {
  const vals = IMPACT_KEYS.map(k => Number(p.impacts?.[k] || 0))
  const impactScore = Math.round((vals.reduce((a, b) => a + b, 0) / IMPACT_KEYS.length) * 20)
  const warnings = []
  if (Number(p.rto) > Number(p.mtpd)) warnings.push('RTO is longer than the maximum tolerable downtime')
  if (Number(p.rpo) > Number(p.rto) * 2 && Number(p.rto) > 0) warnings.push('RPO looks loose compared with the RTO')
  return { ...p, tier: biaTier(p), impactScore, warnings }
}

const now = () => new Date().toISOString()
const day = (offset = 0) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10)

function seedBia(orgId) {
  const rows = [
    { process: 'Customer platform (SaaS production)', department: 'Engineering', owner: 'David Chen', description: 'Hosted application that every customer logs into.', dependencies: ['AWS prod-db-cluster', 'Okta', 'Cloudflare'], vendors: ['Amazon Web Services'], impacts: { financial: 5, operational: 5, legal: 4, reputational: 5, customer: 5 }, mtpd: 8, rto: 4, rpo: 1, minStaff: 4, peak: 'Month end, Black Friday' },
    { process: 'Payments and billing', department: 'Finance', owner: 'Marcus Vance', description: 'Invoicing, card collection and revenue recognition.', dependencies: ['Stripe', 'NetSuite'], vendors: ['Stripe'], impacts: { financial: 5, operational: 3, legal: 4, reputational: 3, customer: 4 }, mtpd: 24, rto: 8, rpo: 4, minStaff: 2, peak: 'First 5 days of each month' },
    { process: 'Customer support desk', department: 'Customer Success', owner: 'Aria Montgomery', description: 'Ticketing, chat and phone support for customers.', dependencies: ['Zendesk', 'Google Workspace'], vendors: ['Zendesk'], impacts: { financial: 3, operational: 4, legal: 2, reputational: 4, customer: 4 }, mtpd: 24, rto: 12, rpo: 24, minStaff: 3, peak: 'Weekdays 9am to 6pm' },
    { process: 'Payroll', department: 'People', owner: 'Marcus Vance', description: 'Monthly salary processing and statutory filings.', dependencies: ['Workday'], vendors: ['Workday'], impacts: { financial: 3, operational: 2, legal: 4, reputational: 3, customer: 1 }, mtpd: 120, rto: 72, rpo: 24, minStaff: 1, peak: 'Last week of month' },
    { process: 'Source code and CI/CD', department: 'Engineering', owner: 'Alex Morgan', description: 'Repositories, build pipelines and release tooling.', dependencies: ['GitHub', 'core-git-repositories'], vendors: ['GitHub'], impacts: { financial: 2, operational: 4, legal: 1, reputational: 2, customer: 3 }, mtpd: 72, rto: 24, rpo: 24, minStaff: 2, peak: 'Release days' },
    { process: 'Internal email and collaboration', department: 'IT', owner: 'Elena Rostova', description: 'Email, calendar, documents and chat for all staff.', dependencies: ['Google Workspace', 'Slack'], vendors: ['Google'], impacts: { financial: 2, operational: 3, legal: 1, reputational: 1, customer: 2 }, mtpd: 48, rto: 24, rpo: 24, minStaff: 1, peak: 'None' },
  ]
  return rows.map((r, i) => ({ id: `BIA-00${i + 1}`, org_id: orgId, status: i < 4 ? 'Approved' : 'In Review', lastReviewed: day(-40 - i * 7), createdAt: now(), ...r }))
}

function seedPlans(orgId) {
  return [
    { id: 'PLN-BCP-01', org_id: orgId, type: 'BCP', title: 'Business Continuity Plan', scope: 'All business units, offices and remote staff', owner: 'Sarah Connor', version: 'v2.0', status: 'Approved', rto: 4, rpo: 1, lastTested: day(-75), nextReview: day(290), linkedProcesses: ['BIA-001', 'BIA-002', 'BIA-003'], createdAt: now(), updatedAt: now(),
      sections: [
        { heading: '1. Purpose and scope', body: 'This plan describes how Acme keeps critical business services running, or restores them quickly, after a disruptive event. It covers every office, remote employee and critical supplier.' },
        { heading: '2. Activation criteria', body: 'The plan is activated by the Crisis Lead when a disruption threatens a Tier 1 process for more than 1 hour, or any process beyond its RTO.' },
        { heading: '3. Crisis management team', body: 'Crisis Lead: CEO. Deputy: CISO. Communications: VP People. Technology recovery: Lead System Architect. Each role has a named backup.' },
        { heading: '4. Communication plan', body: 'Staff are alerted through SMS and Slack within 15 minutes. Customers receive a status page update within 30 minutes and email within 2 hours for Tier 1 impact.' },
        { heading: '5. Recovery strategies', body: 'Tier 1 processes fail over to the secondary AWS region. Support moves to remote work with softphones. Billing can run manually for up to 5 days.' },
        { heading: '6. Testing and maintenance', body: 'A tabletop exercise runs every 6 months and the plan is reviewed every 12 months or after any major change.' },
      ] },
    { id: 'PLN-DR-01', org_id: orgId, type: 'DR', title: 'IT Disaster Recovery Plan', scope: 'Production cloud, databases, identity and source code', owner: 'Alex Morgan', version: 'v1.4', status: 'In Review', rto: 4, rpo: 1, lastTested: day(-120), nextReview: day(30), linkedProcesses: ['BIA-001', 'BIA-005'], createdAt: now(), updatedAt: now(),
      sections: [
        { heading: '1. Recovery objectives', body: 'Production platform RTO 4 hours, RPO 1 hour. Source code RTO 24 hours, RPO 24 hours.' },
        { heading: '2. Backup architecture', body: 'Hourly snapshots of prod-postgres-cluster are stored in WORM-locked vaults for 30 days, replicated to a second region.' },
        { heading: '3. Failover runbook', body: 'Declare disaster, freeze deploys, promote the replica database in the secondary region, switch DNS through Cloudflare, verify health checks, then reopen traffic.' },
        { heading: '4. Identity recovery', body: 'Break-glass admin accounts are bound to FIDO2 keys held by the CISO and Lead Architect in separate locations.' },
        { heading: '5. Validation', body: 'After failover the on-call engineer runs the smoke test suite and confirms data integrity against the last snapshot checksum.' },
      ] },
  ]
}

function seedExercises(orgId) {
  const injects = [
    { title: 'Initial alert', time: 'T+0', description: 'At 02:10 the on-call engineer gets an EDR alert: files on three file servers are being renamed with a .lock extension.', expectedActions: ['Triage and confirm the alert', 'Isolate affected hosts', 'Page the incident commander'] },
    { title: 'Spread to production', time: 'T+45m', description: 'Monitoring shows the primary database is unreachable and a ransom note appears on a jump host.', expectedActions: ['Activate the DR plan', 'Preserve forensic evidence', 'Decide on failover to the secondary region'] },
    { title: 'Customer pressure', time: 'T+2h', description: 'A top-5 customer emails the CEO asking if their data is safe. A journalist tweets about an outage.', expectedActions: ['Use pre-approved status page wording', 'Brief the CEO with facts only', 'Log all external communications'] },
    { title: 'Regulatory clock', time: 'T+6h', description: 'Legal confirms customer personal data may have been accessed.', expectedActions: ['Start the 72 hour breach notification assessment', 'Engage outside counsel and insurer', 'Prepare the regulator notification'] },
  ]
  return [
    { id: 'TTX-001', org_id: orgId, title: 'H1 Ransomware tabletop', scenarioType: 'Ransomware attack', planId: 'PLN-DR-01', facilitator: 'Elena Rostova', participants: ['Sarah Connor', 'Alex Morgan', 'David Chen', 'Marcus Vance'], scheduledFor: day(-60), status: 'Completed', objectives: ['Validate the DR failover decision path', 'Test executive and customer communications', 'Confirm breach notification timelines'],
      injects: injects.map((x, i) => ({ id: uuidv4(), ...x, response: ['Isolated hosts in 12 minutes through CrowdStrike and paged the IC.', 'DR plan activated, failover started at T+70m. Evidence imaging was delayed.', 'CEO used approved wording, but the status page was updated late.', 'Counsel engaged. Notification draft ready at T+20h.'][i], rating: [3, 2, 1, 3][i], notes: '' })),
      currentInject: 4, score: 75, startedAt: day(-60), completedAt: day(-60),
      findings: [{ id: uuidv4(), text: 'Status page update took 50 minutes, target is 30', owner: 'Marcus Vance', dueDate: day(10), status: 'Open' }, { id: uuidv4(), text: 'Forensic imaging runbook missing for cloud hosts', owner: 'David Chen', dueDate: day(-5), status: 'Closed' }],
      aar: 'The team contained the simulated ransomware quickly and followed the DR failover path. Customer communications and forensic evidence handling were the weakest areas. Two corrective actions were raised.', createdAt: now() },
    { id: 'TTX-002', org_id: orgId, title: 'H2 Cloud region outage drill', scenarioType: 'Cloud region outage', planId: 'PLN-BCP-01', facilitator: 'Sarah Connor', participants: ['Elena Rostova', 'Alex Morgan', 'Aria Montgomery'], scheduledFor: day(21), status: 'Planned', objectives: ['Practise regional failover', 'Test support desk continuity'],
      injects: [
        { id: uuidv4(), title: 'Region degraded', time: 'T+0', description: 'AWS reports elevated error rates in the primary region. Latency for customers triples.', expectedActions: ['Confirm impact on Tier 1 services', 'Open an incident bridge'], response: '', rating: null, notes: '' },
        { id: uuidv4(), title: 'Full outage', time: 'T+30m', description: 'The primary region is fully unavailable and AWS gives no recovery estimate.', expectedActions: ['Decide on failover', 'Notify customers through status page'], response: '', rating: null, notes: '' },
        { id: uuidv4(), title: 'Support overload', time: 'T+1h', description: 'Support tickets spike 20x and the support tool is slow.', expectedActions: ['Switch to the backup support process', 'Publish a known-issue macro'], response: '', rating: null, notes: '' },
      ], currentInject: 0, score: null, findings: [], aar: '', createdAt: now() },
  ]
}

export async function ensureResilienceSeed(db, orgId) {
  if (await db.collection('bia_processes').countDocuments({ org_id: orgId }) === 0 && !(await db.collection('module_seeds').findOne({ org_id: orgId, mod: 'resilience' }))) {
    await db.collection('bia_processes').insertMany(seedBia(orgId))
    await db.collection('bcp_plans').insertMany(seedPlans(orgId))
    await db.collection('tabletop_exercises').insertMany(seedExercises(orgId))
    await db.collection('module_seeds').insertOne({ org_id: orgId, mod: 'resilience', at: now() })
  }
}

const strip = (d) => { if (!d) return d; const { _id, ...r } = d; return r }
const num = (v, d = 0) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : d }
function cleanBia(b) {
  const impacts = {}
  IMPACT_KEYS.forEach(k => { impacts[k] = Math.min(5, Math.max(1, Math.round(num(b.impacts?.[k], 1)))) })
  return {
    process: String(b.process || '').slice(0, 200), department: String(b.department || '').slice(0, 100), owner: String(b.owner || '').slice(0, 100),
    description: String(b.description || '').slice(0, 1000), dependencies: (Array.isArray(b.dependencies) ? b.dependencies : String(b.dependencies || '').split(',')).map(s => String(s).trim()).filter(Boolean).slice(0, 30),
    vendors: (Array.isArray(b.vendors) ? b.vendors : String(b.vendors || '').split(',')).map(s => String(s).trim()).filter(Boolean).slice(0, 30),
    impacts, mtpd: num(b.mtpd, 24), rto: num(b.rto, 8), rpo: num(b.rpo, 4), minStaff: num(b.minStaff, 1), peak: String(b.peak || '').slice(0, 200), status: ['Draft', 'In Review', 'Approved'].includes(b.status) ? b.status : 'Draft',
  }
}
function scoreOf(ex) {
  const rated = (ex.injects || []).filter(i => typeof i.rating === 'number')
  if (!rated.length) return null
  return Math.round(rated.reduce((a, i) => a + i.rating, 0) / (rated.length * 3) * 100)
}

function fallbackSections(type, scope) {
  const base = type === 'DR'
    ? ['Recovery objectives', 'Systems in scope', 'Backup architecture', 'Failover runbook', 'Roles and contacts', 'Validation and return to normal']
    : ['Purpose and scope', 'Activation criteria', 'Crisis management team', 'Communication plan', 'Recovery strategies', 'Testing and maintenance']
  return base.map((h, i) => ({ heading: `${i + 1}. ${h}`, body: `Describe ${h.toLowerCase()} for ${scope || 'the organisation'}.` }))
}

// Returns a Response or null when the route is not handled here.
export async function handleResilience({ db, path, method, request, auth, orgId, json, writeAudit, isAuditor }) {
  if (path[0] !== 'resilience') return null
  await ensureResilienceSeed(db, orgId)
  const [, res, id, sub, subId] = path
  const body = ['POST', 'PUT', 'PATCH'].includes(method) ? await request.json().catch(() => ({})) : {}
  const ro = () => json({ error: 'Read-only role' }, 403)

  // ---- summary
  if (res === 'summary' && method === 'GET') {
    const bia = (await db.collection('bia_processes').find({ org_id: orgId }).toArray()).map(enrichBia)
    const plans = await db.collection('bcp_plans').find({ org_id: orgId }).toArray()
    const ex = await db.collection('tabletop_exercises').find({ org_id: orgId }).toArray()
    const openFindings = ex.reduce((a, e) => a + (e.findings || []).filter(f => f.status !== 'Closed').length, 0)
    const scored = ex.filter(e => typeof e.score === 'number')
    return json({ processes: bia.length, tier1: bia.filter(b => b.tier.startsWith('Tier 1')).length, warnings: bia.filter(b => b.warnings.length).length, plans: plans.length, approvedPlans: plans.filter(p => p.status === 'Approved').length, exercises: ex.length, completed: ex.filter(e => e.status === 'Completed').length, openFindings, avgScore: scored.length ? Math.round(scored.reduce((a, e) => a + e.score, 0) / scored.length) : null })
  }

  // ---- BIA
  if (res === 'bia') {
    const col = db.collection('bia_processes')
    if (!id && method === 'GET') return json((await col.find({ org_id: orgId }).sort({ id: 1 }).toArray()).map(strip).map(enrichBia))
    if (isAuditor && method !== 'GET') return ro()
    if (!id && method === 'POST') {
      if (!body.process) return json({ error: 'Process name is required' }, 400)
      const count = await col.countDocuments({ org_id: orgId })
      const doc = { id: `BIA-${String(count + 1).padStart(3, '0')}-${uuidv4().slice(0, 4)}`, org_id: orgId, ...cleanBia(body), lastReviewed: day(), createdAt: now() }
      await col.insertOne(doc)
      await writeAudit(db, orgId, auth.email, 'BIA_CREATE', doc.id, `Business impact analysis added for "${doc.process}"`)
      return json(enrichBia(strip(doc)))
    }
    if (id && method === 'PUT') {
      const ex = await col.findOne({ org_id: orgId, id })
      if (!ex) return json({ error: 'Process not found' }, 404)
      const upd = { ...cleanBia({ ...ex, ...body, impacts: { ...ex.impacts, ...(body.impacts || {}) } }), lastReviewed: day() }
      await col.updateOne({ org_id: orgId, id }, { $set: upd })
      await writeAudit(db, orgId, auth.email, 'BIA_UPDATE', id, `BIA updated for "${upd.process}" (${biaTier(upd)})`)
      return json(enrichBia(strip(await col.findOne({ org_id: orgId, id }))))
    }
    if (id && method === 'DELETE') {
      const r = await col.deleteOne({ org_id: orgId, id })
      if (!r.deletedCount) return json({ error: 'Process not found' }, 404)
      await writeAudit(db, orgId, auth.email, 'BIA_DELETE', id, 'BIA record removed')
      return json({ ok: true })
    }
  }

  // ---- Plans
  if (res === 'plans') {
    const col = db.collection('bcp_plans')
    if (!id && method === 'GET') return json((await col.find({ org_id: orgId }).sort({ createdAt: 1 }).toArray()).map(strip))
    if (id && !sub && method === 'GET') { const p = strip(await col.findOne({ org_id: orgId, id })); return p ? json(p) : json({ error: 'Plan not found' }, 404) }
    if (isAuditor && method !== 'GET') return ro()
    if (id === 'ai-draft' && method === 'POST') {
      const type = body.type === 'DR' ? 'DR' : 'BCP'
      const bia = (await db.collection('bia_processes').find({ org_id: orgId }).toArray()).map(enrichBia)
      const picked = Array.isArray(body.processIds) && body.processIds.length ? bia.filter(b => body.processIds.includes(b.id)) : bia
      const ctx = picked.map(b => `- ${b.process} (${b.tier}) owner ${b.owner}, RTO ${b.rto}h, RPO ${b.rpo}h, MTPD ${b.mtpd}h, depends on ${b.dependencies.join(', ')}`).join('\n')
      let sections = null, usedAi = true
      try {
        const out = await aiJson({ system: 'You are a certified business continuity professional (ISO 22301, DRI). You write clear, practical plans.', prompt: `Write a ${type === 'DR' ? 'IT Disaster Recovery Plan' : 'Business Continuity Plan'} for organisation "${body.orgName || 'the organisation'}".\nScope: ${body.scope || 'whole organisation'}.\nExtra guidance: ${body.notes || 'none'}.\nBusiness impact analysis:\n${ctx}\nReturn JSON {"sections":[{"heading":"1. ...","body":"..."}]} with 7 to 9 numbered sections. Each body 60 to 140 words, specific to the processes above, with named roles, timings and RTO/RPO targets.` })
        sections = Array.isArray(out?.sections) ? out.sections.filter(s => s?.heading && s?.body).map(s => ({ heading: String(s.heading).slice(0, 200), body: String(s.body).slice(0, 3000) })) : null
      } catch (e) { console.error('AI plan draft failed', e?.message) }
      if (!sections || !sections.length) { sections = fallbackSections(type, body.scope); usedAi = false }
      const rto = picked.length ? Math.min(...picked.map(b => b.rto)) : 4
      const rpo = picked.length ? Math.min(...picked.map(b => b.rpo)) : 1
      const doc = { id: `PLN-${type}-${uuidv4().slice(0, 6).toUpperCase()}`, org_id: orgId, type, title: body.title || (type === 'DR' ? 'IT Disaster Recovery Plan (AI draft)' : 'Business Continuity Plan (AI draft)'), scope: body.scope || 'Whole organisation', owner: body.owner || auth.name, version: 'v0.1', status: 'Draft', rto, rpo, lastTested: null, nextReview: day(365), linkedProcesses: picked.map(b => b.id), sections, aiGenerated: usedAi, createdAt: now(), updatedAt: now() }
      await col.insertOne(doc)
      await writeAudit(db, orgId, auth.email, 'PLAN_AI_DRAFT', doc.id, `${type} plan drafted ${usedAi ? 'with Gemini AI' : 'from template'} (${sections.length} sections)`)
      return json({ ...strip(doc), usedAi })
    }
    if (!id && method === 'POST') {
      if (!body.title) return json({ error: 'Title is required' }, 400)
      const type = body.type === 'DR' ? 'DR' : 'BCP'
      const doc = { id: `PLN-${type}-${uuidv4().slice(0, 6).toUpperCase()}`, org_id: orgId, type, title: String(body.title).slice(0, 200), scope: body.scope || '', owner: body.owner || auth.name, version: 'v0.1', status: 'Draft', rto: num(body.rto, 4), rpo: num(body.rpo, 1), lastTested: null, nextReview: day(365), linkedProcesses: Array.isArray(body.linkedProcesses) ? body.linkedProcesses : [], sections: Array.isArray(body.sections) && body.sections.length ? body.sections : fallbackSections(type, body.scope), createdAt: now(), updatedAt: now() }
      await col.insertOne(doc)
      await writeAudit(db, orgId, auth.email, 'PLAN_CREATE', doc.id, `${type} plan "${doc.title}" created`)
      return json(strip(doc))
    }
    if (id && sub === 'approve' && method === 'POST') {
      const p = await col.findOne({ org_id: orgId, id }); if (!p) return json({ error: 'Plan not found' }, 404)
      const [maj] = String(p.version || 'v0').replace('v', '').split('.')
      const version = `v${Number(maj || 0) + 1}.0`
      await col.updateOne({ org_id: orgId, id }, { $set: { status: 'Approved', version, approvedBy: auth.name, approvedAt: now(), updatedAt: now() } })
      await writeAudit(db, orgId, auth.email, 'PLAN_APPROVE', id, `Plan "${p.title}" approved as ${version}`)
      return json(strip(await col.findOne({ org_id: orgId, id })))
    }
    if (id && !sub && method === 'PUT') {
      const p = await col.findOne({ org_id: orgId, id }); if (!p) return json({ error: 'Plan not found' }, 404)
      const allowed = ['title', 'scope', 'owner', 'status', 'rto', 'rpo', 'lastTested', 'nextReview', 'linkedProcesses', 'sections']
      const upd = { updatedAt: now() }
      allowed.forEach(k => { if (body[k] !== undefined) upd[k] = body[k] })
      if (upd.status && !['Draft', 'In Review', 'Approved', 'Retired'].includes(upd.status)) delete upd.status
      if (upd.sections && !Array.isArray(upd.sections)) delete upd.sections
      if (upd.status && upd.status !== 'Approved' && p.status === 'Approved') upd.status = 'In Review'
      await col.updateOne({ org_id: orgId, id }, { $set: upd })
      await writeAudit(db, orgId, auth.email, 'PLAN_UPDATE', id, `Plan "${p.title}" edited`)
      return json(strip(await col.findOne({ org_id: orgId, id })))
    }
    if (id && method === 'DELETE') {
      const r = await col.deleteOne({ org_id: orgId, id }); if (!r.deletedCount) return json({ error: 'Plan not found' }, 404)
      await writeAudit(db, orgId, auth.email, 'PLAN_DELETE', id, 'Plan deleted')
      return json({ ok: true })
    }
  }

  // ---- Tabletop exercises
  if (res === 'exercises') {
    const col = db.collection('tabletop_exercises')
    if (!id && method === 'GET') return json((await col.find({ org_id: orgId }).sort({ createdAt: -1 }).toArray()).map(strip))
    if (id && !sub && method === 'GET') { const e = strip(await col.findOne({ org_id: orgId, id })); return e ? json(e) : json({ error: 'Exercise not found' }, 404) }
    if (isAuditor && method !== 'GET') return ro()
    if (!id && method === 'POST') {
      const scenarioType = body.scenarioType || SCENARIOS[0]
      let injects = Array.isArray(body.injects) ? body.injects : []
      let objectives = Array.isArray(body.objectives) ? body.objectives : []
      let usedAi = false
      if (body.useAi) {
        const plan = body.planId ? await db.collection('bcp_plans').findOne({ org_id: orgId, id: body.planId }) : null
        const bia = (await db.collection('bia_processes').find({ org_id: orgId }).toArray()).map(enrichBia).filter(b => b.tier.startsWith('Tier 1') || b.tier.startsWith('Tier 2'))
        try {
          const out = await aiJson({ system: 'You are an expert crisis management and tabletop exercise facilitator (ISO 22301, NIST SP 800-84).', prompt: `Design a tabletop exercise.\nScenario: ${scenarioType}.\nDifficulty: ${body.difficulty || 'Intermediate'}.\nPlan being tested: ${plan ? plan.title + ', RTO ' + plan.rto + 'h, RPO ' + plan.rpo + 'h. Sections: ' + plan.sections.map(s => s.heading).join('; ') : 'general continuity plan'}.\nCritical processes: ${bia.map(b => `${b.process} (RTO ${b.rto}h, depends on ${b.dependencies.join(', ')})`).join('; ')}.\nReturn JSON {"objectives":["..."],"injects":[{"time":"T+0","title":"...","description":"2-3 realistic sentences","expectedActions":["...","...","..."]}]} with 3 objectives and 5 escalating injects.` , temperature: 0.7 })
          if (Array.isArray(out?.injects) && out.injects.length) { injects = out.injects; usedAi = true }
          if (Array.isArray(out?.objectives) && out.objectives.length) objectives = out.objectives
        } catch (e) { console.error('AI scenario failed', e?.message) }
      }
      if (!injects.length) injects = [
        { time: 'T+0', title: 'Event detected', description: `First signs of a ${scenarioType.toLowerCase()} are reported to the on-call team.`, expectedActions: ['Confirm and triage the event', 'Open an incident bridge'] },
        { time: 'T+1h', title: 'Impact grows', description: 'Critical services are now affected and customers start noticing.', expectedActions: ['Activate the continuity plan', 'Notify leadership'] },
        { time: 'T+4h', title: 'Recovery decision', description: 'The RTO for Tier 1 processes is close to being breached.', expectedActions: ['Execute recovery strategy', 'Update customers'] },
      ]
      if (!objectives.length) objectives = ['Validate plan activation', 'Test communications', 'Confirm recovery within RTO']
      const doc = { id: `TTX-${uuidv4().slice(0, 6).toUpperCase()}`, org_id: orgId, title: String(body.title || `${scenarioType} tabletop`).slice(0, 200), scenarioType, planId: body.planId || null, facilitator: body.facilitator || auth.name, participants: (Array.isArray(body.participants) ? body.participants : String(body.participants || '').split(',')).map(s => String(s).trim()).filter(Boolean), scheduledFor: body.scheduledFor || day(14), status: 'Planned', difficulty: body.difficulty || 'Intermediate', objectives: objectives.map(String).slice(0, 8),
        injects: injects.slice(0, 10).map(x => ({ id: uuidv4(), time: String(x.time || ''), title: String(x.title || 'Inject'), description: String(x.description || ''), expectedActions: (x.expectedActions || []).map(String).slice(0, 6), response: '', rating: null, notes: '' })), currentInject: 0, score: null, findings: [], aar: '', aiGenerated: usedAi, createdAt: now() }
      await col.insertOne(doc)
      await writeAudit(db, orgId, auth.email, 'TTX_CREATE', doc.id, `Tabletop "${doc.title}" planned${usedAi ? ' with Gemini-generated injects' : ''}`)
      return json({ ...strip(doc), usedAi })
    }
    const ex = id ? await col.findOne({ org_id: orgId, id }) : null
    if (id && !ex) return json({ error: 'Exercise not found' }, 404)
    if (sub === 'start' && method === 'POST') {
      await col.updateOne({ org_id: orgId, id }, { $set: { status: 'In Progress', startedAt: now(), currentInject: 0 } })
      await writeAudit(db, orgId, auth.email, 'TTX_START', id, `Tabletop "${ex.title}" started`)
      return json(strip(await col.findOne({ org_id: orgId, id })))
    }
    if (sub === 'injects' && subId && method === 'PUT') {
      const injects = ex.injects.map(i => i.id === subId ? { ...i, response: body.response !== undefined ? String(body.response).slice(0, 4000) : i.response, notes: body.notes !== undefined ? String(body.notes).slice(0, 2000) : i.notes, rating: body.rating === null || body.rating === undefined ? i.rating : Math.min(3, Math.max(0, Number(body.rating))) } : i)
      if (!ex.injects.some(i => i.id === subId)) return json({ error: 'Inject not found' }, 404)
      const idx = injects.findIndex(i => i.id === subId)
      const currentInject = body.advance ? Math.min(injects.length, idx + 1) : ex.currentInject
      await col.updateOne({ org_id: orgId, id }, { $set: { injects, currentInject, score: scoreOf({ injects }) } })
      return json(strip(await col.findOne({ org_id: orgId, id })))
    }
    if (sub === 'complete' && method === 'POST') {
      const score = scoreOf(ex) ?? 0
      let aar = '', findings = ex.findings || [], usedAi = false
      try {
        const out = await aiJson({ system: 'You are a crisis management facilitator writing an after-action report.', prompt: `Exercise: ${ex.title} (${ex.scenarioType}). Objectives: ${ex.objectives.join('; ')}.\nInjects and team responses (rating 0 to 3):\n${ex.injects.map(i => `${i.time} ${i.title}: expected ${i.expectedActions.join(', ')}. Response: ${i.response || 'no response recorded'}. Rating: ${i.rating ?? 'not rated'}.`).join('\n')}\nReturn JSON {"summary":"120-180 word after-action summary","findings":["specific corrective action"]} with 2 to 5 findings.` })
        if (out?.summary) { aar = String(out.summary); usedAi = true }
        if (Array.isArray(out?.findings)) findings = [...findings, ...out.findings.slice(0, 5).map(t => ({ id: uuidv4(), text: String(t), owner: ex.facilitator, dueDate: day(30), status: 'Open' }))]
      } catch (e) { console.error('AI AAR failed', e?.message) }
      if (!aar) aar = `Exercise scored ${score}%. ${ex.injects.filter(i => (i.rating ?? 0) < 2).map(i => `Improve response to "${i.title}".`).join(' ')}`.trim()
      await col.updateOne({ org_id: orgId, id }, { $set: { status: 'Completed', completedAt: now(), score, aar, findings, currentInject: ex.injects.length } })
      if (ex.planId) await db.collection('bcp_plans').updateOne({ org_id: orgId, id: ex.planId }, { $set: { lastTested: day() } })
      await writeAudit(db, orgId, auth.email, 'TTX_COMPLETE', id, `Tabletop "${ex.title}" completed with score ${score}%`)
      return json({ ...strip(await col.findOne({ org_id: orgId, id })), usedAi })
    }
    if (sub === 'findings' && method === 'POST') {
      if (!body.text) return json({ error: 'Finding text required' }, 400)
      const f = { id: uuidv4(), text: String(body.text).slice(0, 500), owner: body.owner || ex.facilitator, dueDate: body.dueDate || day(30), status: 'Open' }
      await col.updateOne({ org_id: orgId, id }, { $push: { findings: f } })
      return json(strip(await col.findOne({ org_id: orgId, id })))
    }
    if (sub === 'findings' && subId && method === 'PUT') {
      const findings = (ex.findings || []).map(f => f.id === subId ? { ...f, status: body.status === 'Closed' ? 'Closed' : 'Open' } : f)
      await col.updateOne({ org_id: orgId, id }, { $set: { findings } })
      return json(strip(await col.findOne({ org_id: orgId, id })))
    }
    if (id && !sub && method === 'DELETE') {
      await col.deleteOne({ org_id: orgId, id })
      await writeAudit(db, orgId, auth.email, 'TTX_DELETE', id, 'Tabletop exercise deleted')
      return json({ ok: true })
    }
  }
  return json({ error: 'Resilience route not found' }, 404)
}
