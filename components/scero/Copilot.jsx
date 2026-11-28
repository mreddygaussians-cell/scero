'use client'
import { useEffect, useRef, useState } from 'react'
import { Sparkles, X, Send, Loader2, Plus, History, Copy } from 'lucide-react'
import { toast } from 'sonner'

const uid = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2))
const SUGGEST = ['What are our biggest compliance gaps right now?', 'Summarise our business resilience readiness', 'Draft an acceptable use policy outline', 'What evidence will a SOC 2 auditor ask for on access reviews?']

// Very small, safe markdown renderer: bold, bullets, numbered lists, paragraphs.
export function RichText({ text }) {
  const lines = String(text || '').split('\n')
  const fmt = (s) => s.split(/(\*\*[^*]+\*\*)/g).map((p, i) => p.startsWith('**') && p.endsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : <span key={i}>{p.replace(/^#+\s*/, '')}</span>)
  return <div className="space-y-1.5">{lines.map((l, i) => {
    const t = l.trim()
    if (!t) return null
    if (/^[-*\u2022]\s+/.test(t)) return <div key={i} className="flex gap-2"><span className="text-[#0064e0]">•</span><span>{fmt(t.replace(/^[-*\u2022]\s+/, ''))}</span></div>
    if (/^#+\s/.test(t)) return <div key={i} className="font-semibold text-[#1d1d1f] pt-1">{fmt(t)}</div>
    return <p key={i}>{fmt(t)}</p>
  })}</div>
}

export function Copilot({ api, context }) {
  const [open, setOpen] = useState(false)
  const [sessionId, setSessionId] = useState(null)
  const [msgs, setMsgs] = useState([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [sessions, setSessions] = useState(null)
  const endRef = useRef(null)

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('scero_copilot_session') : null
    const sid = saved || uid()
    setSessionId(sid)
    if (saved) api(`/ai/sessions/${saved}`).then(m => setMsgs(m.map(x => ({ role: x.role, text: x.text })))).catch(() => {})
  }, [api])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, busy, open])

  const send = async (text) => {
    const message = (text ?? input).trim()
    if (!message || busy) return
    setInput(''); setMsgs(m => [...m, { role: 'user', text: message }]); setBusy(true)
    try {
      const r = await api('/ai/chat', { method: 'POST', body: JSON.stringify({ sessionId, message, context }) })
      try { localStorage.setItem('scero_copilot_session', r.sessionId) } catch { }
      setMsgs(m => [...m, { role: 'assistant', text: r.reply }])
    } catch (e) { setMsgs(m => [...m, { role: 'assistant', text: `Sorry, ${e.message}`, error: true }]) } finally { setBusy(false) }
  }
  const newChat = () => { const sid = uid(); setSessionId(sid); setMsgs([]); setSessions(null); try { localStorage.setItem('scero_copilot_session', sid) } catch { } }
  const showHistory = async () => { if (sessions) { setSessions(null); return } try { setSessions(await api('/ai/sessions')) } catch (e) { toast.error(e.message) } }
  const openSession = async (sid) => { setSessionId(sid); setSessions(null); try { localStorage.setItem('scero_copilot_session', sid) } catch { }; const m = await api(`/ai/sessions/${sid}`); setMsgs(m.map(x => ({ role: x.role, text: x.text }))) }

  return (<>
    {!open && <button data-testid="copilot-open" onClick={() => setOpen(true)} className="fixed bottom-5 right-5 z-[60] flex items-center gap-2 px-4 py-3 rounded-full bg-[#0064e0] text-white text-sm font-semibold shadow-[0_12px_30px_-8px_rgba(0,100,224,0.6)] hover:bg-[#0052b8] transition"><Sparkles size={17} /> Ask Scero AI</button>}
    {open && <div data-testid="copilot-panel" className="fixed z-[70] bottom-0 right-0 md:bottom-5 md:right-5 w-full md:w-[420px] h-[85vh] md:h-[620px] bg-white md:rounded-2xl border border-[#e5e5ea] shadow-2xl flex flex-col overflow-hidden">
      <div className="flex items-center gap-2.5 px-4 py-3 bg-[#0064e0] text-white">
        <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center"><Sparkles size={16} /></div>
        <div className="leading-tight flex-1"><div className="font-semibold text-sm">Scero Copilot</div><div className="text-[11px] text-white/75">Powered by Gemini · grounded in your workspace</div></div>
        <button title="History" onClick={showHistory} className="w-8 h-8 rounded-lg hover:bg-white/15 flex items-center justify-center" data-testid="copilot-history"><History size={16} /></button>
        <button title="New chat" onClick={newChat} className="w-8 h-8 rounded-lg hover:bg-white/15 flex items-center justify-center" data-testid="copilot-new"><Plus size={17} /></button>
        <button title="Close" onClick={() => setOpen(false)} className="w-8 h-8 rounded-lg hover:bg-white/15 flex items-center justify-center" data-testid="copilot-close"><X size={17} /></button>
      </div>
      {sessions && <div className="border-b border-[#e5e5ea] max-h-56 overflow-y-auto scero-scroll bg-[#fafafa]">{sessions.length ? sessions.map(s => <button key={s.sessionId} onClick={() => openSession(s.sessionId)} className={`w-full text-left px-4 py-2.5 text-sm border-b border-[#f0f0f2] hover:bg-white ${s.sessionId === sessionId ? 'text-[#0064e0] font-medium' : 'text-[#1d1d1f]'}`}><div className="truncate">{s.title}</div><div className="text-[11px] text-[#86868b]">{s.messages} messages · {String(s.updatedAt).slice(0, 10)}</div></button>) : <div className="p-4 text-sm text-[#86868b]">No past chats yet.</div>}</div>}
      <div className="flex-1 overflow-y-auto scero-scroll p-4 space-y-3 bg-[#f7f8fa]">
        {!msgs.length && <div>
          <div className="text-sm text-[#424245] bg-white rounded-xl p-3.5 border border-[#ececed]">Hi, I can answer questions about your controls, policies, risks and resilience data, and draft documents for you. Try one of these:</div>
          <div className="mt-3 space-y-2">{SUGGEST.map(s => <button key={s} onClick={() => send(s)} className="w-full text-left text-sm px-3.5 py-2.5 rounded-xl bg-white border border-[#e5e5ea] hover:border-[#0064e0] text-[#1d1d1f]">{s}</button>)}</div>
        </div>}
        {msgs.map((m, i) => <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
          <div data-testid={`copilot-msg-${m.role}`} className={`group max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${m.role === 'user' ? 'bg-[#0064e0] text-white rounded-br-md' : m.error ? 'bg-[#fdecea] text-[#c0392b]' : 'bg-white text-[#1d1d1f] border border-[#ececed] rounded-bl-md'}`}>
            {m.role === 'user' ? m.text : <RichText text={m.text} />}
            {m.role === 'assistant' && !m.error && <button onClick={() => { navigator.clipboard?.writeText(m.text); toast.success('Copied') }} className="mt-1.5 text-[11px] text-[#86868b] hover:text-[#0064e0] flex items-center gap-1"><Copy size={11} /> Copy</button>}
          </div></div>)}
        {busy && <div className="flex"><div className="bg-white border border-[#ececed] rounded-2xl px-3.5 py-2.5 text-sm text-[#86868b] flex items-center gap-2"><Loader2 size={14} className="animate-spin" /> Thinking…</div></div>}
        <div ref={endRef} />
      </div>
      <div className="p-3 border-t border-[#e5e5ea] bg-white flex gap-2 items-end">
        <textarea data-testid="copilot-input" rows={1} value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }} placeholder="Ask about compliance, risks, BCP…" className="field !py-2.5 resize-none max-h-28 flex-1" />
        <button data-testid="copilot-send" onClick={() => send()} disabled={busy || !input.trim()} className="w-10 h-10 rounded-xl bg-[#0064e0] text-white flex items-center justify-center disabled:opacity-40 shrink-0"><Send size={16} /></button>
      </div>
    </div>}
  </>)
}
