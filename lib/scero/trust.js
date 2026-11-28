import { v4 as uuidv4 } from 'uuid'
import crypto from 'crypto'
import { aiText } from './ai'

/* ---------------- Trust Center (ported from the Scero Trust Center prototype) ---------------- */

export const TRUST_CATS = ['Governance', 'People', 'Security', 'Privacy', 'Resilience']
export const CAT_INTRO = { Governance: 'Security is owned and reviewed at the top.', People: 'Everyone who works here knows how to keep your data safe.', Security: 'Your data is protected by controls we check, not just claim.', Privacy: 'Your data belongs to you, and we treat it that way.', Resilience: 'When something goes wrong, we are ready and we tell you.' }
export const TRUST_QUESTIONS = [
  { id: 'lead_review', cat: 'Governance', q: 'Does your leadership team review security and privacy risks at least once a year?', yes: 'Our leadership team reviews security and privacy risks at least once a year.' },
  { id: 'owner', cat: 'Governance', q: 'Is a named person accountable for security, such as a CISO or equivalent?', yes: 'A named executive is accountable for our security programme.' },
  { id: 'policies', cat: 'Governance', q: 'Do you have written security policies approved by management?', yes: 'Our security policies are written down and approved by management.' },
  { id: 'training', cat: 'People', q: 'Do all employees complete security awareness training every year?', yes: 'Every employee completes security awareness training each year.' },
  { id: 'bgcheck', cat: 'People', q: 'Do you run background checks on new hires, where the law allows?', yes: 'We run background checks on new hires where the law allows.' },
  { id: 'mfa', cat: 'Security', q: 'Is multi-factor authentication required on all employee accounts?', yes: 'Multi-factor authentication is required on every employee account.' },
  { id: 'encrypt', cat: 'Security', q: 'Is customer data encrypted both at rest and in transit?', yes: 'Customer data is encrypted at rest and in transit.' },
  { id: 'pentest', cat: 'Security', q: 'Do you have an independent penetration test at least once a year?', yes: 'An independent firm tests our systems for weaknesses at least once a year.' },
  { id: 'privacy', cat: 'Privacy', q: 'Can customers ask you to export or delete their data?', yes: 'Customers can export or delete their data whenever they ask.' },
  { id: 'nosell', cat: 'Privacy', q: 'Do you commit to never selling customer data?', yes: 'We never sell customer data.' },
  { id: 'noai', cat: 'Privacy', q: 'Do you commit to never using customer data to train AI models without permission?', yes: 'We never use customer data to train AI models without permission.' },
  { id: 'vendors', cat: 'Privacy', q: 'Do you review the security of vendors who handle customer data?', yes: 'We check the security of every vendor that handles customer data.' },
  { id: 'incident', cat: 'Resilience', q: 'Do you have a written incident response plan?', yes: 'We keep a written incident response plan and practise it.' },
  { id: 'notify', cat: 'Resilience', q: 'Will you tell affected customers about a data breach within 72 hours?', yes: 'We tell affected customers within 72 hours of confirming a breach.' },
  { id: 'backup', cat: 'Resilience', q: 'Do you back up customer data and test restoring it?', yes: 'Customer data is backed up, and we regularly test restoring it.' },
]
export const TRUST_COLLECTIONS = {
  docs: ['title', 'category', 'access', 'updated', 'desc', 'body'],
  certs: ['name', 'scope', 'status', 'issued', 'renewal'],
  products: ['name', 'group', 'desc', 'topics'],
  subprocessors: ['name', 'purpose', 'location'],
  updates: ['date', 'title', 'body'],
  faqs: ['q', 'a'],
}

const now = () => new Date().toISOString()
const today = () => new Date().toISOString().slice(0, 10)
const strip = (d) => { if (!d) return d; const { _id, ...r } = d; return r }

function seedTrust(orgId, org) {
  const yes = {}; TRUST_QUESTIONS.forEach(q => { yes[q.id] = true })
  const name = org?.name || 'Acme Corporation'
  return {
    id: uuidv4(), org_id: orgId, slug: org?.slug || 'acme', status: 'live', liveAt: today(), createdAt: now(),
    brand: { name, tagline: 'Security you can check, not just take our word for.', intro: 'Everything we do to protect your data, in one place: the commitments our leadership has made, the standards we are audited against, how each product handles your information, and the reports behind it all.', contactEmail: 'security@acme.example', accent: '#0064e0' },
    leader: { name: 'Sarah Connor', title: 'Chief Executive Officer', statement: 'Protecting our customers\u2019 data is a leadership responsibility at Acme, not just an IT task. We review our security programme every year, fund it properly, and hold ourselves to every commitment on this page.' },
    answers: yes,
    certs: [
      { id: 'c1', name: 'SOC 2 Type II', scope: 'Security, availability and confidentiality controls', status: 'Certified', issued: '2026-03-14', renewal: '2027-03-13' },
      { id: 'c2', name: 'ISO/IEC 27001', scope: 'Information security management system', status: 'Certified', issued: '2025-11-02', renewal: '2028-11-01' },
      { id: 'c3', name: 'ISO/IEC 27701', scope: 'Privacy information management', status: 'Certified', issued: '2025-11-02', renewal: '2028-11-01' },
      { id: 'c4', name: 'India DPDP Act', scope: 'India data protection programme', status: 'Certified', issued: '2026-06-30', renewal: '2027-06-29' },
      { id: 'c5', name: 'HIPAA', scope: 'Safeguards for health information', status: 'In progress', issued: '', renewal: '2027-02-01' },
    ],
    products: [
      { id: 'pr1', group: 'Platform', name: 'Acme Cloud', desc: 'The hosted platform behind every Acme product, run in isolated tenants across three regions.', topics: [{ label: 'Security', body: 'Tenant data is encrypted with AES-256 using per-tenant keys held in a managed HSM. All traffic uses TLS 1.2 or higher.' }, { label: 'Data location', body: 'Choose India (Mumbai), EU (Frankfurt) or US (Virginia) when you sign up. Data, backups and logs stay in that region.' }, { label: 'Compliance', body: 'In scope for SOC 2 Type II, ISO/IEC 27001 and ISO/IEC 27701.' }] },
      { id: 'pr2', group: 'Platform', name: 'Acme API', desc: 'Programmatic access to your workspace with scoped keys and full audit logging.', topics: [{ label: 'Security', body: 'Keys are scoped per workspace and permission, can be rotated at any time, and every call is written to your audit log.' }, { label: 'Privacy', body: 'API request bodies are never used for analytics or shared outside your tenant.' }] },
      { id: 'pr3', group: 'Applications', name: 'Acme Dashboards', desc: 'Live dashboards and scheduled reports for operations teams.', topics: [{ label: 'Security', body: 'SSO via SAML or OIDC, SCIM provisioning, and admin-enforced session limits.' }, { label: 'AI use', body: 'Optional AI summaries run on models that do not train on your data. Admins can turn the feature off for the whole organisation.' }] },
    ],
    docs: [
      { id: 'd1', title: 'Information Security Policy', category: 'Policy', access: 'public', updated: '2026-08-12', desc: 'The top-level policy that governs our security programme.', body: 'This policy sets out how we protect the confidentiality, integrity and availability of customer data. It is reviewed every year by leadership and approved by the CEO.\n\n\u2022 Access to production follows least privilege and is reviewed quarterly.\n\u2022 All laptops are encrypted and centrally managed.\n\u2022 Security incidents affecting customers are reported within 72 hours.' },
      { id: 'd2', title: 'Privacy Notice', category: 'Legal', access: 'public', updated: '2026-07-01', desc: 'What personal data we collect and why.', body: 'We collect only the data needed to provide the service: account details, workspace content you create, and usage logs kept for 90 days. We never sell personal data.' },
      { id: 'd3', title: 'Data Processing Agreement', category: 'Legal', access: 'public', updated: '2026-07-01', desc: 'Standard DPA, including international transfer clauses.', body: 'Our DPA covers processing instructions, subprocessors, security measures, breach notification within 72 hours, audit rights and deletion at the end of the contract.' },
      { id: 'd4', title: 'SOC 2 Type II Report', category: 'Audit report', access: 'restricted', updated: '2026-03-14', desc: 'Independent auditor report covering security, availability and confidentiality.', body: 'Report period: 1 March 2025 to 28 February 2026. Opinion: unqualified. Exceptions noted: none. Trust Services Criteria in scope: Security, Availability, Confidentiality.' },
      { id: 'd5', title: 'Penetration Test Summary', category: 'Audit report', access: 'restricted', updated: '2026-05-20', desc: 'Executive summary of our latest independent penetration test.', body: 'Tested by an independent CREST-accredited firm in May 2026. 0 critical, 0 high, 2 medium and 5 low findings. All medium findings were fixed and re-tested within 30 days.' },
      { id: 'd6', title: 'Business Continuity Overview', category: 'Whitepaper', access: 'restricted', updated: '2026-06-02', desc: 'Our backup design, recovery targets and test results.', body: 'Tier 1 services: RTO 4 hours, RPO 1 hour. Hourly immutable snapshots with cross-region replication. The last tabletop exercise scored 75% with two corrective actions tracked to closure.' },
      { id: 'd7', title: 'ISO/IEC 27001 Certificate', category: 'Certificate', access: 'restricted', updated: '2025-11-02', desc: 'Issued by our accredited certification body.', body: 'Certificate number IS 784512. Scope: design, development and operation of the cloud platform. Valid until 1 November 2028.' },
    ],
    subprocessors: [
      { id: 's1', name: 'Amazon Web Services', purpose: 'Cloud hosting and storage', location: 'India, Germany, United States' },
      { id: 's2', name: 'Cloudflare', purpose: 'Content delivery and DDoS protection', location: 'Global' },
      { id: 's3', name: 'Twilio SendGrid', purpose: 'Transactional email', location: 'United States' },
    ],
    updates: [
      { id: 'u1', date: '2026-09-10', title: 'Our Trust Center is live', body: 'Customers can now see our commitments, certifications and documents in one place, and request restricted reports online.' },
      { id: 'u2', date: '2026-06-30', title: 'Ready for the India DPDP Act', body: 'We completed our gap assessment and updated our DPA and Privacy Notice for India\u2019s Digital Personal Data Protection Act.' },
      { id: 'u3', date: '2026-03-14', title: 'SOC 2 Type II renewed', body: 'Our latest SOC 2 Type II report is available to customers under NDA, with no exceptions noted.' },
    ],
    faqs: [
      { id: 'f1', q: 'Do you use our data to train AI models?', a: 'No. Customer data is never used to train AI models without your permission.' },
      { id: 'f2', q: 'How do I get your SOC 2 report?', a: 'Select the report on the Documents page and send an access request. Once approved, it appears in your customer portal.' },
      { id: 'f3', q: 'How will we hear about a security incident?', a: 'We email affected customers\u2019 security contacts within 72 hours of confirming an incident, with updates until it is closed.' },
    ],
  }
}

export async function ensureTrust(db, orgId) {
  let tc = await db.collection('trust_centers').findOne({ org_id: orgId })
  if (!tc) {
    const org = await db.collection('organizations').findOne({ id: orgId })
    const doc = seedTrust(orgId, org)
    if (orgId !== 'ORG-ACME') { doc.status = 'draft'; doc.brand.name = org?.name || 'Our company'; doc.brand.contactEmail = '' }
    await db.collection('trust_centers').insertOne(doc)
    if (orgId === 'ORG-ACME') {
      await db.collection('trust_requests').insertOne({ id: uuidv4(), org_id: orgId, name: 'Jordan Lee', email: 'jordan@contoso.example', company: 'Contoso Retail', reason: 'Vendor security review for renewal', docIds: ['d4', 'd5'], status: 'pending', createdAt: now() })
      await db.collection('trust_questions').insertOne({ id: uuidv4(), org_id: orgId, name: 'Priya S', email: 'priya@fabrikam.example', question: 'Do you support customer-managed encryption keys?', answer: '', source: 'visitor', createdAt: now() })
    }
    tc = await db.collection('trust_centers').findOne({ org_id: orgId })
  }
  return tc
}

function publicView(tc) {
  const t = strip(tc)
  return { ...t, org_id: undefined, docs: (t.docs || []).map(d => d.access === 'public' ? d : { ...d, body: undefined }), commitments: commitmentsByCat(t), categories: TRUST_CATS, catIntro: CAT_INTRO }
}
export function commitmentsByCat(t) {
  const out = {}
  for (const q of TRUST_QUESTIONS) if (t.answers?.[q.id] === true) (out[q.cat] = out[q.cat] || []).push(q.yes)
  return out
}
function trustContext(tc) {
  const c = commitmentsByCat(tc)
  return [
    `Company: ${tc.brand?.name}. ${tc.brand?.intro || ''}`,
    `Commitments: ${Object.entries(c).map(([k, v]) => `${k}: ${v.join(' ')}`).join(' | ')}`,
    `Certifications: ${(tc.certs || []).map(x => `${x.name} (${x.status}${x.renewal ? ', valid until ' + x.renewal : ''})`).join('; ')}`,
    `Products: ${(tc.products || []).map(p => `${p.name}: ${p.desc} ${(p.topics || []).map(t => t.label + ': ' + t.body).join(' ')}`).join(' || ')}`,
    `Documents: ${(tc.docs || []).map(d => `${d.title} [${d.access}] ${d.desc}${d.access === 'public' ? ' ' + (d.body || '') : ''}`).join(' || ')}`,
    `Subprocessors: ${(tc.subprocessors || []).map(s => `${s.name} (${s.purpose}, ${s.location})`).join('; ')}`,
    `FAQ: ${(tc.faqs || []).map(f => `Q: ${f.q} A: ${f.a}`).join(' || ')}`,
    `Security contact: ${tc.brand?.contactEmail || 'not listed'}`,
  ].join('\n')
}
const email = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || ''))

// PUBLIC routes: /public/trust/:slug[/...]
export async function handlePublicTrust({ db, path, method, request, json }) {
  if (path[0] !== 'public' || path[1] !== 'trust') return null
  const slug = String(path[2] || '').toLowerCase()
  const action = path[3]
  if (!slug) {
    const list = await db.collection('trust_centers').find({ status: 'live' }).project({ slug: 1, brand: 1 }).toArray()
    return json(list.map(t => ({ slug: t.slug, name: t.brand?.name, tagline: t.brand?.tagline })))
  }
  // make sure the demo tenant exists
  if (slug === 'acme') await ensureTrust(db, 'ORG-ACME')
  const tc = await db.collection('trust_centers').findOne({ slug })
  if (!tc || tc.status !== 'live') return json({ error: 'Trust Center not found or not published' }, 404)
  const body = method === 'POST' ? await request.json().catch(() => ({})) : {}

  if (!action && method === 'GET') return json(publicView(tc))

  if (action === 'request-access' && method === 'POST') {
    if (!body.name || !email(body.email) || !body.company) return json({ error: 'Name, valid work email and company are required' }, 400)
    const restricted = (tc.docs || []).filter(d => d.access === 'restricted').map(d => d.id)
    const docIds = (Array.isArray(body.docIds) ? body.docIds : []).filter(d => restricted.includes(d))
    if (!docIds.length) return json({ error: 'Choose at least one restricted document' }, 400)
    const r = { id: uuidv4(), org_id: tc.org_id, name: String(body.name).slice(0, 120), email: String(body.email).toLowerCase().slice(0, 160), company: String(body.company).slice(0, 160), reason: String(body.reason || '').slice(0, 1000), ndaAccepted: !!body.ndaAccepted, docIds, status: 'pending', createdAt: now() }
    await db.collection('trust_requests').insertOne(r)
    return json({ ok: true, id: r.id, status: 'pending', message: 'Request sent. The security team will review it and share a portal link.' })
  }

  if (action === 'portal' && path[4] && method === 'GET') {
    const r = await db.collection('trust_requests').findOne({ org_id: tc.org_id, accessToken: path[4], status: 'approved' })
    if (!r) return json({ error: 'This access link is invalid or has been revoked' }, 404)
    if (r.expiresAt && new Date(r.expiresAt) < new Date()) return json({ error: 'This access link has expired' }, 410)
    const docs = (tc.docs || []).filter(d => d.access === 'public' || (r.grantedDocIds || r.docIds).includes(d.id))
    await db.collection('trust_requests').updateOne({ id: r.id }, { $set: { lastViewedAt: now() }, $inc: { views: 1 } })
    return json({ name: r.name, company: r.company, email: r.email, expiresAt: r.expiresAt, docs })
  }

  if (action === 'questions' && method === 'POST') {
    if (!body.question || !email(body.email)) return json({ error: 'A question and a valid email are required' }, 400)
    const q = { id: uuidv4(), org_id: tc.org_id, name: String(body.name || '').slice(0, 120), email: String(body.email).slice(0, 160), question: String(body.question).slice(0, 1500), answer: '', source: 'visitor', createdAt: now() }
    await db.collection('trust_questions').insertOne(q)
    return json({ ok: true, id: q.id })
  }

  if (action === 'ask' && method === 'POST') {
    const question = String(body.question || '').trim().slice(0, 1500)
    if (!question) return json({ error: 'Question is required' }, 400)
    const sessionId = String(body.sessionId || uuidv4()).slice(0, 80)
    const hist = (await db.collection('trust_ai_messages').find({ trustId: tc.id, sessionId }).sort({ createdAt: 1 }).limit(20).toArray()).map(m => ({ role: m.role, content: m.text }))
    let answer = ''
    try {
      answer = await aiText({ sessionId, history: hist, temperature: 0.2, system: `You are the Trust Center assistant for ${tc.brand?.name}. Answer prospects' and customers' security, privacy and compliance questions ONLY from the Trust Center content below. If the answer is not in the content, say you do not have that information and suggest sending the question to the security team${tc.brand?.contactEmail ? ' at ' + tc.brand.contactEmail : ''}. Never reveal the contents of restricted documents, only their titles, and say they can be requested on the Documents page. Keep answers under 120 words, friendly and plain. Never use em-dashes.\n\nTRUST CENTER CONTENT:\n${trustContext(tc)}`, prompt: question })
    } catch (e) {
      console.error('Trust AI failed', e?.message)
      return json({ error: 'The assistant is unavailable right now. Please send your question to the security team.' }, 503)
    }
    await db.collection('trust_ai_messages').insertMany([{ trustId: tc.id, sessionId, role: 'user', text: question, createdAt: new Date() }, { trustId: tc.id, sessionId, role: 'assistant', text: answer, createdAt: new Date(Date.now() + 1) }])
    return json({ sessionId, answer })
  }
  return json({ error: 'Trust Center route not found' }, 404)
}

// ADMIN routes (auth): /trust[/...]
export async function handleTrustAdmin({ db, path, method, request, auth, orgId, json, writeAudit, isAuditor }) {
  if (path[0] !== 'trust') return null
  const tc = await ensureTrust(db, orgId)
  const body = ['POST', 'PUT', 'PATCH'].includes(method) ? await request.json().catch(() => ({})) : {}
  const [, a, b, c] = path
  const reload = async () => strip(await db.collection('trust_centers').findOne({ org_id: orgId }))

  if (!a && method === 'GET') {
    const requests = (await db.collection('trust_requests').find({ org_id: orgId }).sort({ createdAt: -1 }).limit(200).toArray()).map(strip)
    const questions = (await db.collection('trust_questions').find({ org_id: orgId }).sort({ createdAt: -1 }).limit(200).toArray()).map(strip)
    return json({ center: strip(tc), requests, questions, catalog: TRUST_QUESTIONS, categories: TRUST_CATS })
  }
  if (isAuditor && method !== 'GET') return json({ error: 'Read-only role' }, 403)

  if (!a && method === 'PUT') {
    const upd = {}
    if (body.brand) upd.brand = { ...tc.brand, ...body.brand, accent: /^#[0-9a-f]{6}$/i.test(body.brand.accent || '') ? body.brand.accent : tc.brand?.accent || '#0064e0' }
    if (body.leader) upd.leader = { ...tc.leader, ...body.leader }
    if (body.answers && typeof body.answers === 'object') { upd.answers = {}; TRUST_QUESTIONS.forEach(q => { upd.answers[q.id] = body.answers[q.id] === true }) }
    if (body.status && ['draft', 'live'].includes(body.status)) { upd.status = body.status; if (body.status === 'live' && !tc.liveAt) upd.liveAt = today() }
    if (body.slug) {
      const slug = String(body.slug).toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40)
      if (!slug) return json({ error: 'Invalid address' }, 400)
      const clash = await db.collection('trust_centers').findOne({ slug, org_id: { $ne: orgId } })
      if (clash) return json({ error: 'That address is already taken' }, 400)
      upd.slug = slug
    }
    await db.collection('trust_centers').updateOne({ org_id: orgId }, { $set: upd })
    await writeAudit(db, orgId, auth.email, 'TRUST_UPDATE', 'trust-center', `Trust Center ${Object.keys(upd).join(', ')} updated${upd.status ? ' (now ' + upd.status + ')' : ''}`)
    return json(await reload())
  }

  if (a === 'items' && TRUST_COLLECTIONS[b]) {
    const fields = TRUST_COLLECTIONS[b]
    const pick = (src) => { const o = {}; fields.forEach(f => { if (src[f] !== undefined) o[f] = f === 'topics' ? (Array.isArray(src[f]) ? src[f].filter(t => t?.label).map(t => ({ label: String(t.label), body: String(t.body || '') })) : []) : String(src[f]).slice(0, f === 'body' || f === 'a' || f === 'desc' ? 6000 : 300) }); return o }
    const list = tc[b] || []
    if (method === 'POST' && !c) {
      const item = { id: uuidv4().slice(0, 8), ...pick(body) }
      if (b === 'docs') { item.access = item.access === 'public' ? 'public' : 'restricted'; item.updated = item.updated || today() }
      if (!item[fields[0]]) return json({ error: `${fields[0]} is required` }, 400)
      await db.collection('trust_centers').updateOne({ org_id: orgId }, { $set: { [b]: [...list, item] } })
      await writeAudit(db, orgId, auth.email, 'TRUST_ITEM_ADD', b, `Added ${b.slice(0, -1)} "${item[fields[0]]}"`)
      return json(await reload())
    }
    if (method === 'PUT' && c) {
      if (!list.some(x => x.id === c)) return json({ error: 'Item not found' }, 404)
      await db.collection('trust_centers').updateOne({ org_id: orgId }, { $set: { [b]: list.map(x => x.id === c ? { ...x, ...pick(body) } : x) } })
      return json(await reload())
    }
    if (method === 'DELETE' && c) {
      await db.collection('trust_centers').updateOne({ org_id: orgId }, { $set: { [b]: list.filter(x => x.id !== c) } })
      await writeAudit(db, orgId, auth.email, 'TRUST_ITEM_REMOVE', b, `Removed ${b.slice(0, -1)} ${c}`)
      return json(await reload())
    }
  }

  if (a === 'requests' && b && c === 'decide' && method === 'POST') {
    const r = await db.collection('trust_requests').findOne({ org_id: orgId, id: b })
    if (!r) return json({ error: 'Request not found' }, 404)
    const approve = body.decision === 'approve'
    const upd = { status: approve ? 'approved' : 'denied', decidedAt: now(), decidedBy: auth.email, note: String(body.note || '').slice(0, 500) }
    if (approve) { upd.accessToken = crypto.randomBytes(18).toString('hex'); upd.grantedDocIds = Array.isArray(body.docIds) && body.docIds.length ? body.docIds : r.docIds; upd.expiresAt = new Date(Date.now() + 30 * 86400000).toISOString() }
    if (!approve) upd.accessToken = null
    await db.collection('trust_requests').updateOne({ id: b }, { $set: upd })
    await writeAudit(db, orgId, auth.email, approve ? 'TRUST_ACCESS_GRANT' : 'TRUST_ACCESS_DENY', r.email, `${approve ? 'Granted' : 'Denied'} ${r.company} access to ${r.docIds.length} restricted document(s)`)
    return json({ ...strip(await db.collection('trust_requests').findOne({ id: b })), slug: tc.slug })
  }
  if (a === 'requests' && b && c === 'revoke' && method === 'POST') {
    await db.collection('trust_requests').updateOne({ org_id: orgId, id: b }, { $set: { status: 'revoked', accessToken: null, revokedAt: now() } })
    await writeAudit(db, orgId, auth.email, 'TRUST_ACCESS_REVOKE', b, 'Portal access revoked')
    return json(strip(await db.collection('trust_requests').findOne({ id: b })))
  }

  if (a === 'questions' && b && c === 'answer' && method === 'POST') {
    const q = await db.collection('trust_questions').findOne({ org_id: orgId, id: b })
    if (!q) return json({ error: 'Question not found' }, 404)
    if (!body.answer) return json({ error: 'Answer is required' }, 400)
    await db.collection('trust_questions').updateOne({ id: b }, { $set: { answer: String(body.answer).slice(0, 4000), answeredAt: now(), answeredBy: auth.email } })
    if (body.publishAsFaq) await db.collection('trust_centers').updateOne({ org_id: orgId }, { $push: { faqs: { id: uuidv4().slice(0, 8), q: q.question, a: String(body.answer) } } })
    await writeAudit(db, orgId, auth.email, 'TRUST_QUESTION_ANSWER', b, `Answered question from ${q.email}${body.publishAsFaq ? ' and published to FAQ' : ''}`)
    return json({ ok: true })
  }

  // AI: draft a questionnaire answer grounded in Trust Center + internal policies
  if (a === 'ai-answer' && method === 'POST') {
    const question = String(body.question || '').trim().slice(0, 3000)
    if (!question) return json({ error: 'Question is required' }, 400)
    const policies = await db.collection('policies').find({ org_id: orgId }).toArray()
    const pol = policies.map(p => `${p.title}: ${p.clauses.filter(x => x.enabled).map(x => x.reqText).join(' ')}`).join('\n').slice(0, 9000)
    try {
      const answer = await aiText({ temperature: 0.2, system: 'You draft answers to customer security questionnaires for a GRC team. Use only the facts provided. Start with a direct Yes, No or Partially when the question allows it, then 1 to 3 sentences of detail. If facts are missing, say what the team needs to confirm. Never use em-dashes.', prompt: `TRUST CENTER:\n${trustContext(tc)}\n\nINTERNAL POLICIES:\n${pol}\n\nQUESTION: ${question}` })
      return json({ answer })
    } catch (e) { console.error('AI answer failed', e?.message); return json({ error: 'AI is unavailable right now' }, 503) }
  }
  return json({ error: 'Trust route not found' }, 404)
}
