'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'next/navigation'
import { Toaster, toast } from 'sonner'
import { ShieldCheck, Lock, FileText, Check, ChevronRight, Sparkles, X, Send, Loader2, Menu, Award, Server, Bell, HelpCircle, Package, Globe, Unlock, Download } from 'lucide-react'
import { RichText } from '@/components/scero/Copilot'

const PAGES = [['overview', 'Overview'], ['compliance', 'Compliance'], ['products', 'Products'], ['documents', 'Documents'], ['subprocessors', 'Subprocessors'], ['updates', 'Updates'], ['faq', 'FAQ']]
const CAT_ICON = { Governance: Award, People: ShieldCheck, Security: Lock, Privacy: Globe, Resilience: Server }
const uid = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()))

async function call(path, opts = {}) {
  const res = await fetch(`/api${path}`, { ...opts, headers: { 'Content-Type': 'application/json' } })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Request failed')
  return data
}
function fmtDate(d) { if (!d) return ''; const x = new Date(d); return isNaN(x) ? d : x.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) }

export default function TrustCenterPage() {
  const { slug } = useParams()
  const [tc, setTc] = useState(null)
  const [err, setErr] = useState('')
  const [page, setPage] = useState('overview')
  const [portal, setPortal] = useState(null)
  const [selected, setSelected] = useState([])
  const [reqOpen, setReqOpen] = useState(false)
  const [doc, setDoc] = useState(null)
  const [menu, setMenu] = useState(false)

  useEffect(() => {
    call(`/public/trust/${slug}`).then(setTc).catch(e => setErr(e.message))
    const token = new URLSearchParams(window.location.search).get('access')
    if (token) call(`/public/trust/${slug}/portal/${token}`).then(p => { setPortal(p); setPage('documents') }).catch(e => toast.error(e.message))
    const h = window.location.hash.slice(1); if (PAGES.some(([k]) => k === h)) setPage(h)
  }, [slug])
  const go = (p) => { setPage(p); setMenu(false); window.history.replaceState(null, '', `#${p}`); window.scrollTo(0, 0) }
  const accent = tc?.brand?.accent || '#0064e0'
  const visible = useMemo(() => tc ? PAGES.filter(([k]) => ['overview', 'compliance', 'documents'].includes(k) || (k === 'products' && tc.products?.length) || (k === 'subprocessors' && tc.subprocessors?.length) || (k === 'updates' && tc.updates?.length) || (k === 'faq' && tc.faqs?.length)) : [], [tc])

  if (err) return <div className="min-h-screen flex items-center justify-center bg-[#f7f8fa] p-6"><div className="text-center"><ShieldCheck size={40} className="mx-auto text-[#86868b]" /><h1 className="mt-4 text-2xl font-bold text-[#1d1d1f]">Trust Center not available</h1><p className="mt-2 text-[#6e6e73]">{err}</p><a href="/" className="inline-block mt-6 text-[#0064e0] font-medium">Go to Scero</a></div></div>
  if (!tc) return <div className="min-h-screen flex items-center justify-center text-[#86868b]"><Loader2 className="animate-spin" /></div>

  const name = tc.brand?.name || 'Company'
  const restricted = (tc.docs || []).filter(d => d.access === 'restricted')
  const granted = new Set((portal?.docs || []).map(d => d.id))
  const openDoc = (d) => { const full = portal?.docs?.find(x => x.id === d.id) || d; if (full.body) setDoc(full); else { setSelected([d.id]); setReqOpen(true) } }
  const Btn = ({ children, onClick, testid, outline }) => <button data-testid={testid} onClick={onClick} className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-full text-sm font-semibold transition whitespace-nowrap" style={outline ? { border: `1.5px solid ${accent}`, color: accent } : { background: accent, color: '#fff' }}>{children}</button>

  return (
    <div className="min-h-screen bg-white text-[#1d1d1f]" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      <Toaster position="top-right" richColors />
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#ececed]">
        <div className="max-w-6xl mx-auto px-4 sm:px-5 h-16 flex items-center gap-3 lg:gap-6">
          <button onClick={() => go('overview')} className="flex items-center gap-2.5 min-w-0" data-testid="tc-home"><span className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold shrink-0" style={{ background: accent }}>{name.trim()[0]}</span><span className="font-bold text-[1.05rem] truncate max-w-[140px] sm:max-w-none">{name}</span><span className="hidden xl:inline text-xs font-semibold uppercase tracking-wide text-[#86868b] border-l border-[#e5e5ea] pl-2.5 whitespace-nowrap">Trust Center</span></button>
          <nav className="hidden lg:flex items-center gap-5 text-sm">{visible.map(([k, l]) => <button key={k} data-testid={`tc-nav-${k}`} onClick={() => go(k)} className="font-medium" style={{ color: page === k ? accent : '#515154' }}>{l}</button>)}</nav>
          <div className="ml-auto flex items-center gap-2 shrink-0">{restricted.length > 0 && !portal && <Btn testid="tc-request-btn" onClick={() => { setSelected([]); setReqOpen(true) }}><Lock size={14} /> <span className="hidden sm:inline">Request access</span><span className="sm:hidden">Request</span></Btn>}{portal && <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-[#e3f6ec] text-[#1a7f4b]" data-testid="tc-portal-badge">Signed in as {portal.company}</span>}<button onClick={() => setMenu(m => !m)} className="lg:hidden shrink-0 w-9 h-9 rounded-lg border border-[#e5e5ea] flex items-center justify-center"><Menu size={17} /></button></div>
        </div>
        {menu && <div className="lg:hidden border-t border-[#ececed] px-5 py-2 flex flex-col">{visible.map(([k, l]) => <button key={k} onClick={() => go(k)} className="text-left py-2 text-sm">{l}</button>)}</div>}
      </header>

      {page === 'overview' && <>
        <section style={{ background: accent }} className="text-white"><div className="max-w-6xl mx-auto px-5 py-16 md:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/75">{name} Trust Center</p>
          <h1 className="mt-3 text-4xl md:text-6xl font-bold tracking-tight max-w-3xl leading-[1.05]">{tc.brand?.tagline || `How ${name} keeps your data safe.`}</h1>
          <p className="mt-5 text-lg text-white/85 max-w-2xl leading-relaxed">{tc.brand?.intro}</p>
          <div className="mt-7 flex gap-3 flex-wrap"><button onClick={() => go('documents')} className="px-5 py-2.5 rounded-full bg-white text-sm font-semibold" style={{ color: accent }}>Browse documents</button><button onClick={() => go('compliance')} className="px-5 py-2.5 rounded-full border border-white/60 text-sm font-semibold">See certifications</button></div>
        </div></section>
        <section className="max-w-6xl mx-auto px-5 -mt-8"><div className="grid grid-cols-2 md:grid-cols-5 gap-3">{(tc.certs || []).map(c => <div key={c.id} className="bg-white rounded-2xl border border-[#ececed] p-4 shadow-sm" data-testid="tc-cert-tile"><Award size={20} style={{ color: c.status === 'Certified' ? accent : '#b76e00' }} /><div className="mt-2 font-semibold text-sm leading-tight">{c.name}</div><div className={`text-xs mt-1 ${c.status === 'Certified' ? 'text-[#1a7f4b]' : 'text-[#b76e00]'}`}>{c.status}</div></div>)}</div></section>
        <section className="max-w-6xl mx-auto px-5 py-16">
          <h2 className="text-3xl font-bold tracking-tight">Our commitments</h2><p className="text-[#6e6e73] mt-2">What our leadership has committed to, in plain language.</p>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">{(tc.categories || []).filter(cat => tc.commitments?.[cat]?.length).map(cat => { const I = CAT_ICON[cat] || ShieldCheck; return (
            <div key={cat} className="rounded-2xl border border-[#ececed] p-6"><div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: accent + '14' }}><I size={20} style={{ color: accent }} /></div><div className="mt-4 font-bold text-lg">{cat}</div><p className="text-sm text-[#6e6e73] mt-1">{tc.catIntro?.[cat]}</p>
              <ul className="mt-4 space-y-2">{tc.commitments[cat].map((x, i) => <li key={i} className="flex gap-2 text-sm"><Check size={16} className="shrink-0 mt-0.5" style={{ color: accent }} />{x}</li>)}</ul></div>) })}</div>
        </section>
        {tc.leader?.statement && <section className="bg-[#f5f6f8]"><div className="max-w-4xl mx-auto px-5 py-16 text-center"><p className="text-2xl md:text-3xl font-semibold leading-snug tracking-tight">&ldquo;{tc.leader.statement}&rdquo;</p><div className="mt-6 font-semibold">{tc.leader.name}</div><div className="text-sm text-[#6e6e73]">{tc.leader.title}, {name}</div></div></section>}
        {tc.updates?.length > 0 && <section className="max-w-6xl mx-auto px-5 py-16"><div className="flex items-end justify-between"><h2 className="text-2xl font-bold">Latest updates</h2><button onClick={() => go('updates')} className="text-sm font-semibold flex items-center gap-1" style={{ color: accent }}>All updates <ChevronRight size={14} /></button></div><div className="grid md:grid-cols-3 gap-4 mt-6">{tc.updates.slice(0, 3).map(u => <div key={u.id} className="rounded-2xl border border-[#ececed] p-5"><div className="text-xs text-[#86868b]">{fmtDate(u.date)}</div><div className="font-semibold mt-1">{u.title}</div><p className="text-sm text-[#6e6e73] mt-2 line-clamp-3">{u.body}</p></div>)}</div></section>}
      </>}

      {page !== 'overview' && <section className="border-b border-[#ececed] bg-[#f7f8fa]"><div className="max-w-6xl mx-auto px-5 py-10"><p className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: accent }}>{name} Trust Center</p><h1 className="text-3xl md:text-4xl font-bold mt-2 tracking-tight">{PAGES.find(p => p[0] === page)?.[1]}</h1></div></section>}

      {page === 'compliance' && <section className="max-w-6xl mx-auto px-5 py-12"><div className="grid md:grid-cols-2 gap-4">{(tc.certs || []).map(c => <div key={c.id} className="rounded-2xl border border-[#ececed] p-6 flex gap-4"><div className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0" style={{ background: c.status === 'Certified' ? accent : '#fff4e0' }}><Award size={24} className={c.status === 'Certified' ? 'text-white' : 'text-[#b76e00]'} /></div><div><div className="font-bold text-lg">{c.name}</div><div className="text-sm text-[#6e6e73]">{c.scope}</div><div className="text-xs mt-2 flex gap-3 flex-wrap"><span className={c.status === 'Certified' ? 'text-[#1a7f4b] font-semibold' : 'text-[#b76e00] font-semibold'}>{c.status}</span>{c.issued && <span className="text-[#86868b]">Issued {fmtDate(c.issued)}</span>}{c.renewal && <span className="text-[#86868b]">{c.status === 'Certified' ? 'Valid until' : 'Target'} {fmtDate(c.renewal)}</span>}</div></div></div>)}</div>
        {(tc.docs || []).filter(d => ['Audit report', 'Certificate'].includes(d.category)).length > 0 && <div className="mt-8 rounded-2xl p-6 flex items-center justify-between gap-4 flex-wrap" style={{ background: accent + '10' }}><div><div className="font-semibold">Need the reports behind these?</div><div className="text-sm text-[#6e6e73]">Audit reports and certificates are available on request.</div></div><Btn onClick={() => go('documents')}>Go to documents</Btn></div>}
      </section>}

      {page === 'products' && <section className="max-w-6xl mx-auto px-5 py-12 space-y-4">{(tc.products || []).map(p => <div key={p.id} className="rounded-2xl border border-[#ececed] p-6"><div className="flex items-center gap-3"><Package size={20} style={{ color: accent }} /><div><div className="text-xs uppercase font-semibold text-[#86868b]">{p.group}</div><div className="font-bold text-lg">{p.name}</div></div></div><p className="text-[#6e6e73] mt-2">{p.desc}</p><div className="grid md:grid-cols-3 gap-3 mt-4">{(p.topics || []).map((t, i) => <div key={i} className="rounded-xl bg-[#f7f8fa] p-4"><div className="text-sm font-semibold">{t.label}</div><div className="text-sm text-[#515154] mt-1">{t.body}</div></div>)}</div></div>)}</section>}

      {page === 'documents' && <section className="max-w-6xl mx-auto px-5 py-12">
        {portal && <div className="mb-6 rounded-2xl p-5 bg-[#e3f6ec] text-sm text-[#065f46]" data-testid="tc-portal">Welcome {portal.name}. You have access to {portal.docs.filter(d => d.access === 'restricted').length} restricted document(s) until {fmtDate(portal.expiresAt)}.</div>}
        <div className="rounded-2xl border border-[#ececed] divide-y divide-[#f0f0f2]">{(tc.docs || []).map(d => { const locked = d.access === 'restricted' && !granted.has(d.id); return (
          <div key={d.id} className="flex items-center gap-4 p-4 md:p-5" data-testid={`tc-doc-${d.id}`}>
            {locked && !portal && <input type="checkbox" aria-label={`Select ${d.title}`} checked={selected.includes(d.id)} onChange={e => setSelected(e.target.checked ? [...selected, d.id] : selected.filter(x => x !== d.id))} />}
            <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: locked ? '#f2f4f7' : accent + '14' }}>{locked ? <Lock size={17} className="text-[#86868b]" /> : <FileText size={17} style={{ color: accent }} />}</div>
            <div className="flex-1 min-w-0"><div className="font-semibold">{d.title}</div><div className="text-sm text-[#6e6e73] truncate">{d.desc}</div><div className="text-xs text-[#86868b] mt-0.5">{d.category} · updated {fmtDate(d.updated)}</div></div>
            <button onClick={() => openDoc(d)} className="text-sm font-semibold shrink-0 flex items-center gap-1" style={{ color: accent }}>{locked ? <><Lock size={13} /> Request</> : <><Unlock size={13} /> Open</>}</button>
          </div>) })}</div>
        {selected.length > 0 && !portal && <div className="sticky bottom-4 mt-4 flex justify-center"><Btn testid="tc-request-selected" onClick={() => setReqOpen(true)}><Lock size={14} /> Request {selected.length} document{selected.length > 1 ? 's' : ''}</Btn></div>}
      </section>}

      {page === 'subprocessors' && <section className="max-w-6xl mx-auto px-5 py-12"><p className="text-[#6e6e73] mb-5">Third parties that process customer data on our behalf.</p><div className="rounded-2xl border border-[#ececed] overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-[#f7f8fa] text-left text-xs uppercase text-[#86868b]"><th className="p-4">Company</th><th className="p-4">Purpose</th><th className="p-4">Location</th></tr></thead><tbody>{tc.subprocessors.map(s => <tr key={s.id} className="border-t border-[#f0f0f2]"><td className="p-4 font-semibold">{s.name}</td><td className="p-4 text-[#515154]">{s.purpose}</td><td className="p-4 text-[#515154]">{s.location}</td></tr>)}</tbody></table></div></section>}

      {page === 'updates' && <section className="max-w-3xl mx-auto px-5 py-12 space-y-6">{tc.updates.map(u => <div key={u.id} className="flex gap-4"><Bell size={18} className="mt-1 shrink-0" style={{ color: accent }} /><div><div className="text-xs text-[#86868b]">{fmtDate(u.date)}</div><div className="font-bold text-lg">{u.title}</div><p className="text-[#515154] mt-1">{u.body}</p></div></div>)}</section>}

      {page === 'faq' && <section className="max-w-3xl mx-auto px-5 py-12"><div className="space-y-3">{tc.faqs.map(f => <details key={f.id} className="rounded-2xl border border-[#ececed] p-5 group"><summary className="font-semibold cursor-pointer flex items-center gap-2 list-none"><HelpCircle size={17} style={{ color: accent }} />{f.q}</summary><p className="text-[#515154] mt-3 pl-7">{f.a}</p></details>)}</div><AskHuman slug={slug} accent={accent} /></section>}

      <footer className="border-t border-[#ececed] mt-10"><div className="max-w-6xl mx-auto px-5 py-8 flex items-center justify-between flex-wrap gap-3 text-sm text-[#86868b]"><span>{tc.brand?.contactEmail ? <>Security questions? <a href={`mailto:${tc.brand.contactEmail}`} style={{ color: accent }}>{tc.brand.contactEmail}</a></> : name}</span><a href="/" className="flex items-center gap-1.5">Trust Center powered by <span className="font-bold text-[#1d1d1f]">scero</span></a></div></footer>

      <AskAI slug={slug} name={name} accent={accent} />
      {reqOpen && <RequestModal slug={slug} accent={accent} docs={restricted} selected={selected} setSelected={setSelected} onClose={() => setReqOpen(false)} onDone={() => { setReqOpen(false); setSelected([]) }} />}
      {doc && <div className="fixed inset-0 z-[80] bg-black/40 flex items-center justify-center p-4" onClick={() => setDoc(null)}><div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}><div className="flex items-center justify-between p-5 border-b border-[#ececed]"><div><div className="text-xs text-[#86868b]">{doc.category} · {fmtDate(doc.updated)}</div><div className="font-bold text-lg">{doc.title}</div></div><button onClick={() => setDoc(null)}><X size={18} /></button></div><div className="p-6 overflow-y-auto whitespace-pre-wrap text-[#424245] leading-relaxed" data-testid="tc-doc-body">{doc.body}</div><div className="p-4 border-t border-[#ececed] flex justify-end"><button onClick={() => { const b = new Blob([`${doc.title}\n\n${doc.body}`], { type: 'text/plain' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = doc.title.replace(/\W+/g, '_') + '.txt'; a.click() }} className="text-sm font-semibold flex items-center gap-1.5" style={{ color: accent }}><Download size={14} /> Download</button></div></div></div>}
    </div>
  )
}

function RequestModal({ slug, accent, docs, selected, setSelected, onClose, onDone }) {
  const [f, setF] = useState({ name: '', email: '', company: '', reason: '', ndaAccepted: false })
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const submit = async () => {
    if (!f.name || !f.email || !f.company) { toast.error('Please add your name, work email and company'); return }
    if (!selected.length) { toast.error('Choose at least one document'); return }
    if (!f.ndaAccepted) { toast.error('Please accept the confidentiality terms'); return }
    setBusy(true)
    try { await call(`/public/trust/${slug}/request-access`, { method: 'POST', body: JSON.stringify({ ...f, docIds: selected }) }); setSent(true) } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }
  return <div className="fixed inset-0 z-[80] bg-black/40 flex items-center justify-center p-4" onClick={onClose}><div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
    <div className="flex items-center justify-between p-5 border-b border-[#ececed]"><div className="font-bold text-lg">Request access</div><button onClick={onClose}><X size={18} /></button></div>
    {sent ? <div className="p-8 text-center" data-testid="tc-request-sent"><div className="w-14 h-14 rounded-full mx-auto flex items-center justify-center" style={{ background: accent + '18' }}><Check size={26} style={{ color: accent }} /></div><div className="font-bold text-lg mt-4">Request sent</div><p className="text-[#6e6e73] mt-2 text-sm">The security team will review it and send you a private portal link.</p><button onClick={onDone} className="mt-5 px-5 py-2.5 rounded-full text-white text-sm font-semibold" style={{ background: accent }}>Done</button></div> :
      <div className="p-5 space-y-3">
        <div className="space-y-1.5 max-h-44 overflow-y-auto">{docs.map(d => <label key={d.id} className="flex items-center gap-2.5 text-sm p-2 rounded-lg hover:bg-[#f7f8fa]"><input type="checkbox" checked={selected.includes(d.id)} onChange={e => setSelected(e.target.checked ? [...selected, d.id] : selected.filter(x => x !== d.id))} /><Lock size={13} className="text-[#86868b]" />{d.title}</label>)}</div>
        {[['name', 'Full name'], ['email', 'Work email'], ['company', 'Company']].map(([k, l]) => <div key={k}><label className="text-xs font-semibold text-[#515154]">{l}*</label><input data-testid={`tc-req-${k}`} className="w-full mt-1 px-3 py-2.5 rounded-xl border border-[#e5e5ea] text-sm outline-none focus:border-[#0064e0]" value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} /></div>)}
        <div><label className="text-xs font-semibold text-[#515154]">Why do you need these?</label><textarea className="w-full mt-1 px-3 py-2.5 rounded-xl border border-[#e5e5ea] text-sm h-20 resize-none outline-none" value={f.reason} onChange={e => setF({ ...f, reason: e.target.value })} /></div>
        <label className="flex items-start gap-2 text-xs text-[#515154]"><input data-testid="tc-req-nda" type="checkbox" className="mt-0.5" checked={f.ndaAccepted} onChange={e => setF({ ...f, ndaAccepted: e.target.checked })} />I agree to keep these documents confidential and use them only to evaluate this company&apos;s security.</label>
        <button data-testid="tc-req-submit" disabled={busy} onClick={submit} className="w-full py-3 rounded-full text-white text-sm font-semibold" style={{ background: accent }}>{busy ? 'Sending…' : 'Send request'}</button>
      </div>}
  </div></div>
}

function AskHuman({ slug, accent }) {
  const [f, setF] = useState({ name: '', email: '', question: '' })
  const [done, setDone] = useState(false)
  const send = async () => { try { await call(`/public/trust/${slug}/questions`, { method: 'POST', body: JSON.stringify(f) }); setDone(true) } catch (e) { toast.error(e.message) } }
  return <div className="mt-10 rounded-2xl p-6 bg-[#f7f8fa]"><div className="font-bold">Didn&apos;t find your answer?</div>{done ? <p className="text-sm text-[#1a7f4b] mt-2" data-testid="tc-question-sent">Thanks, the security team will reply by email.</p> : <div className="grid sm:grid-cols-2 gap-2 mt-3"><input className="px-3 py-2.5 rounded-xl border border-[#e5e5ea] text-sm" placeholder="Name" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /><input className="px-3 py-2.5 rounded-xl border border-[#e5e5ea] text-sm" placeholder="Work email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /><textarea className="sm:col-span-2 px-3 py-2.5 rounded-xl border border-[#e5e5ea] text-sm h-20 resize-none" placeholder="Your question" value={f.question} onChange={e => setF({ ...f, question: e.target.value })} /><button onClick={send} className="sm:col-span-2 py-2.5 rounded-full text-white text-sm font-semibold" style={{ background: accent }}>Ask the security team</button></div>}</div>
}

function AskAI({ slug, name, accent }) {
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState([])
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const sid = useRef(null)
  const end = useRef(null)
  useEffect(() => { sid.current = uid() }, [])
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, busy])
  const ask = async (text) => {
    const question = (text ?? q).trim(); if (!question || busy) return
    setQ(''); setMsgs(m => [...m, { role: 'user', text: question }]); setBusy(true)
    try { const r = await call(`/public/trust/${slug}/ask`, { method: 'POST', body: JSON.stringify({ question, sessionId: sid.current }) }); setMsgs(m => [...m, { role: 'assistant', text: r.answer }]) }
    catch (e) { setMsgs(m => [...m, { role: 'assistant', text: e.message, error: true }]) } finally { setBusy(false) }
  }
  return <>
    {!open && <button data-testid="tc-ask-ai" onClick={() => setOpen(true)} className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-3 rounded-full text-white text-sm font-semibold shadow-lg" style={{ background: accent }}><Sparkles size={16} /> Ask AI</button>}
    {open && <div className="fixed z-[70] bottom-0 right-0 md:bottom-5 md:right-5 w-full md:w-[380px] h-[75vh] md:h-[540px] bg-white md:rounded-2xl border border-[#e5e5ea] shadow-2xl flex flex-col overflow-hidden" data-testid="tc-ai-panel">
      <div className="flex items-center gap-2 px-4 py-3 text-white" style={{ background: accent }}><Sparkles size={16} /><div className="flex-1 leading-tight"><div className="font-semibold text-sm">Ask about {name}</div><div className="text-[11px] text-white/75">AI answers from this Trust Center only</div></div><button onClick={() => setOpen(false)}><X size={17} /></button></div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#f7f8fa]">
        {!msgs.length && <div className="space-y-2">{['Is customer data encrypted?', 'Which certifications do you hold?', 'Where is my data stored?', 'Do you train AI on our data?'].map(s => <button key={s} onClick={() => ask(s)} className="w-full text-left text-sm px-3.5 py-2.5 rounded-xl bg-white border border-[#e5e5ea]">{s}</button>)}</div>}
        {msgs.map((m, i) => <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : ''}`}><div data-testid={`tc-ai-msg-${m.role}`} className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm ${m.role === 'user' ? 'text-white' : m.error ? 'bg-[#fdecea] text-[#c0392b]' : 'bg-white border border-[#ececed]'}`} style={m.role === 'user' ? { background: accent } : undefined}>{m.role === 'user' ? m.text : <RichText text={m.text} />}</div></div>)}
        {busy && <div className="text-sm text-[#86868b] flex items-center gap-2"><Loader2 size={14} className="animate-spin" /> Checking the Trust Center…</div>}
        <div ref={end} />
      </div>
      <div className="p-3 border-t border-[#e5e5ea] flex gap-2"><input data-testid="tc-ai-input" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && ask()} placeholder="Ask a security question" className="flex-1 px-3 py-2.5 rounded-xl border border-[#e5e5ea] text-sm outline-none" /><button data-testid="tc-ai-send" onClick={() => ask()} disabled={busy || !q.trim()} className="w-10 h-10 rounded-xl text-white flex items-center justify-center disabled:opacity-40" style={{ background: accent }}><Send size={15} /></button></div>
      <div className="px-4 pb-2 text-[10px] text-[#86868b] bg-white">AI can make mistakes. Confirm important details with the security team.</div>
    </div>}
  </>
}
