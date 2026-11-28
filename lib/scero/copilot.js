import { v4 as uuidv4 } from 'uuid'
import { aiText, COPILOT_SYSTEM, AI_MODEL } from './ai'
import { enrichBia } from './resilience'

async function orgContext(db, orgId) {
  const [org, policies, risks, vendors, trainings, bia, plans, exercises, trust, treqs, tqs] = await Promise.all([
    db.collection('organizations').findOne({ id: orgId }),
    db.collection('policies').find({ org_id: orgId }).toArray(),
    db.collection('risks').find({ org_id: orgId }).toArray(),
    db.collection('vendors').find({ org_id: orgId }).toArray(),
    db.collection('trainings').find({ org_id: orgId }).toArray(),
    db.collection('bia_processes').find({ org_id: orgId }).toArray(),
    db.collection('bcp_plans').find({ org_id: orgId }).toArray(),
    db.collection('tabletop_exercises').find({ org_id: orgId }).toArray(),
    db.collection('trust_centers').findOne({ org_id: orgId }),
    db.collection('trust_requests').find({ org_id: orgId, status: 'pending' }).limit(20).toArray(),
    db.collection('trust_questions').find({ org_id: orgId, answer: '' }).limit(20).toArray(),
  ])
  const docTitle = (id) => (trust?.docs || []).find(d => d.id === id)?.title || id
  let total = 0, enabled = 0
  policies.forEach(p => { total += p.clauses.length; enabled += p.clauses.filter(c => c.enabled).length })
  return [
    `Organisation: ${org?.name || orgId}.`,
    `Compliance: ${total ? Math.round(enabled / total * 100) : 100}% of ${total} policy controls active.`,
    `Policies: ${policies.map(p => `${p.title} ${p.version} (${p.clauses.filter(c => !c.enabled).map(c => c.id + ' carved out').join(', ') || 'all clauses active'})`).join('; ')}.`,
    `Risks: ${risks.map(r => `${r.id} ${r.title} [${r.likelihood}/${r.impact}, ${r.status}]`).join('; ')}.`,
    `Vendors: ${vendors.map(v => `${v.name} tier ${v.tier}, SOC 2 ${v.soc2}`).join('; ')}.`,
    `Training: ${trainings.filter(t => t.status !== 'Compliant').map(t => `${t.name} ${t.status}`).join(', ') || 'all compliant'}.`,
    `BIA: ${bia.map(enrichBia).map(b => `${b.process} ${b.tier} RTO ${b.rto}h RPO ${b.rpo}h`).join('; ')}.`,
    `Plans: ${plans.map(p => `${p.title} ${p.version} ${p.status}, last tested ${p.lastTested || 'never'}`).join('; ')}.`,
    `Tabletop exercises: ${exercises.map(e => `${e.title} ${e.status}${typeof e.score === 'number' ? ' score ' + e.score + '%' : ''}, open findings ${(e.findings || []).filter(f => f.status !== 'Closed').length}`).join('; ')}.`,
    trust ? `Trust Center: ${trust.status} at /trust/${trust.slug}. Certifications: ${(trust.certs || []).map(c => c.name + ' ' + c.status).join(', ')}. Documents: ${(trust.docs || []).map(d => d.title + ' [' + d.access + ']').join(', ')}. Pending access requests: ${treqs.map(r => `${r.company} (${r.email}) wants ${r.docIds.map(docTitle).join(', ')}`).join('; ') || 'none'}. Unanswered visitor questions: ${tqs.map(q => q.question).join('; ') || 'none'}.` : 'Trust Center: not set up.',
  ].join('\n').slice(0, 14000)
}

export async function handleCopilot({ db, path, method, request, auth, orgId, json }) {
  if (path[0] !== 'ai') return null
  const body = method === 'POST' ? await request.json().catch(() => ({})) : {}
  const col = db.collection('ai_messages')

  if (path[1] === 'status' && method === 'GET') return json({ provider: 'gemini', model: AI_MODEL(), configured: !!process.env.EMERGENT_LLM_KEY })

  if (path[1] === 'sessions' && !path[2] && method === 'GET') {
    const rows = await col.aggregate([{ $match: { org_id: orgId, user: auth.email } }, { $sort: { createdAt: 1 } }, { $group: { _id: '$sessionId', first: { $first: '$text' }, last: { $last: '$createdAt' }, count: { $sum: 1 } } }, { $sort: { last: -1 } }, { $limit: 30 }]).toArray()
    return json(rows.map(r => ({ sessionId: r._id, title: String(r.first || '').slice(0, 70), updatedAt: r.last, messages: r.count })))
  }
  if (path[1] === 'sessions' && path[2] && method === 'GET') {
    const rows = await col.find({ org_id: orgId, user: auth.email, sessionId: path[2] }).sort({ createdAt: 1 }).toArray()
    return json(rows.map(m => ({ role: m.role, text: m.text, createdAt: m.createdAt })))
  }

  if (path[1] === 'chat' && method === 'POST') {
    const message = String(body.message || '').trim()
    if (!message) return json({ error: 'Message is required' }, 400)
    if (message.length > 6000) return json({ error: 'Message is too long (max 6000 characters)' }, 400)
    const sessionId = String(body.sessionId || uuidv4()).slice(0, 80)
    const history = (await col.find({ org_id: orgId, user: auth.email, sessionId }).sort({ createdAt: 1 }).limit(40).toArray()).map(m => ({ role: m.role, content: m.text }))
    const ctx = await orgContext(db, orgId)
    let reply
    try {
      reply = await aiText({ sessionId, history, temperature: 0.5, system: `${COPILOT_SYSTEM}\nThe user is ${auth.name} (${auth.role}).${body.context ? ' They are currently looking at: ' + String(body.context).slice(0, 200) + '.' : ''}\n\nORGANISATION CONTEXT (live data from Scero):\n${ctx}`, prompt: message })
    } catch (e) {
      console.error('Copilot failed', e?.message)
      return json({ error: 'Gemini is unavailable right now, please try again shortly' }, 503)
    }
    const t = Date.now()
    await col.insertMany([
      { id: uuidv4(), org_id: orgId, user: auth.email, sessionId, role: 'user', text: message, createdAt: new Date(t) },
      { id: uuidv4(), org_id: orgId, user: auth.email, sessionId, role: 'assistant', text: reply, createdAt: new Date(t + 1) },
    ])
    return json({ sessionId, reply, model: AI_MODEL() })
  }

  // One-shot drafting (policies, emails, summaries). Not stored in chat history.
  if (path[1] === 'draft' && method === 'POST') {
    const prompt = String(body.prompt || '').trim()
    if (!prompt) return json({ error: 'Prompt is required' }, 400)
    const kind = String(body.kind || 'document').slice(0, 60)
    try {
      const text = await aiText({ temperature: 0.35, system: `${COPILOT_SYSTEM}\nYou are drafting a ${kind}. Produce a complete, well-structured draft in plain text with numbered headings. It will be reviewed by a human before use.`, prompt: prompt.slice(0, 8000) })
      return json({ text, kind, model: AI_MODEL() })
    } catch (e) {
      console.error('AI draft failed', e?.message)
      return json({ error: 'Gemini is unavailable right now, please try again shortly' }, 503)
    }
  }
  return json({ error: 'AI route not found' }, 404)
}
