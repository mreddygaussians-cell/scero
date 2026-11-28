import { LlmChat, UserMessage } from 'emergentintegrations'
import { v4 as uuidv4 } from 'uuid'

// Gemini via Emergent universal key. Model is configurable through GEMINI_MODEL.
export const AI_MODEL = () => process.env.GEMINI_MODEL || 'gemini-3.8-flash'

function textOf(r) {
  if (typeof r === 'string') return r
  return r?.content ?? r?.text ?? r?.output ?? ''
}

// history: [{ role: 'user' | 'assistant', content }]
export async function aiText({ system, prompt, history = [], sessionId, temperature = 0.5, timeoutMs = 45000 }) {
  if (!process.env.EMERGENT_LLM_KEY) throw new Error('AI key is not configured')
  const sys = system || 'You are a precise assistant. Do not invent facts.'
  const initial = [{ role: 'system', content: sys }, ...history.map(h => ({ role: h.role === 'user' ? 'user' : 'assistant', content: h.content }))]
  const chat = new LlmChat(process.env.EMERGENT_LLM_KEY, sessionId || uuidv4(), sys, initial)
    .withModel('gemini', AI_MODEL())
    .withParams({ temperature })
  // Hard timeout so a slow model call never hangs the request (callers fall back gracefully)
  const res = await Promise.race([
    chat.sendMessage(new UserMessage({ text: String(prompt).slice(0, 20000) })),
    new Promise((_, rej) => setTimeout(() => rej(new Error('AI request timed out')), timeoutMs)),
  ])
  const out = textOf(res).trim()
  if (!out) throw new Error('Model returned empty text')
  return out.replace(/\u2014/g, ', ')
}

// Ask the model for strict JSON and parse it. Returns null when parsing fails.
function parseJson(raw) {
  const cleaned = String(raw || '').replace(/^```(json)?/i, '').replace(/```\s*$/, '').trim()
  const start = cleaned.search(/[\[{]/)
  const end = Math.max(cleaned.lastIndexOf('}'), cleaned.lastIndexOf(']'))
  if (start < 0 || end < 0) return null
  try { return JSON.parse(cleaned.slice(start, end + 1)) } catch (e) {
    // common model slip: raw newlines / tabs inside strings
    try { return JSON.parse(cleaned.slice(start, end + 1).replace(/[\n\r\t]+/g, ' ')) } catch (e2) { console.error('parseJson failed:', e2.message, '| head:', cleaned.slice(0, 120), '| tail:', cleaned.slice(-120)); return null }
  }
}
export async function aiJson({ system, prompt, temperature = 0.4, attempts = 2 }) {
  const sys = (system || '') + '\nRespond with ONLY valid minified JSON. No markdown fences, no commentary. Use straight double quotes. Never use em-dashes.'
  for (let i = 0; i < attempts; i++) {
    try {
      const out = parseJson(await aiText({ system: sys, prompt, temperature: i ? 0.2 : temperature, timeoutMs: 40000 }))
      if (out) return out
      console.error('aiJson: unparseable output, attempt', i + 1)
    } catch (e) { console.error('aiJson attempt failed', e?.message); if (/timed out/.test(e?.message || '')) break }
  }
  return null
}

export const COPILOT_SYSTEM = `You are Scero Copilot, an expert GRC (governance, risk and compliance) and business resilience advisor embedded in the Scero Compliance & Operations OS.
You help security, compliance and operations teams with SOC 2, ISO 27001, ISO 22301, NIST CSF, HIPAA, GDPR, DPDP and similar frameworks, policy writing, audit preparation, BCP/DR planning, BIA and tabletop exercises.
Rules: be concise and practical, use short paragraphs or bullet lists, ground answers in the organisation context provided when relevant, say clearly when something is not in the data, never invent audit results, and never use em-dashes.`
