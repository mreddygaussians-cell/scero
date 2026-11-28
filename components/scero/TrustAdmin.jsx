'use client'
import { useEffect, useState, useCallback } from 'react'
import { toast } from 'sonner'
import { BadgeCheck, ExternalLink, Copy, Check, X, Plus, Trash2, Sparkles, Loader2, Globe, Inbox, MessageSquare, FileText, Pencil, Eye } from 'lucide-react'
import { Header, Metrics, Pill, Modal, Field, Empty, Tabs } from './ui'

const SCHEMAS = {
  docs: { label: 'Documents', item: 'document', fields: [['title', 'Title', 'text'], ['category', 'Category', 'select', ['Policy', 'Audit report', 'Certificate', 'Questionnaire', 'Whitepaper', 'Legal']], ['access', 'Who can open it', 'select', ['public', 'restricted']], ['updated', 'Last updated', 'date'], ['desc', 'Short description', 'text'], ['body', 'Document content', 'textarea']], cols: [['title', 'Title'], ['category', 'Category'], ['access', 'Access'], ['updated', 'Updated']] },
  certs: { label: 'Certifications', item: 'certification', fields: [['name', 'Name', 'text'], ['scope', 'Scope', 'text'], ['status', 'Status', 'select', ['Certified', 'In progress', 'Planned']], ['issued', 'Issued', 'date'], ['renewal', 'Valid until or target date', 'date']], cols: [['name', 'Name'], ['status', 'Status'], ['renewal', 'Valid until']] },
  products: { label: 'Products', item: 'product', fields: [['name', 'Name', 'text'], ['group', 'Group', 'text'], ['desc', 'Description', 'textarea'], ['topics', 'Topics', 'pairs']], cols: [['name', 'Name'], ['group', 'Group'], ['topics', 'Topics']] },
  subprocessors: { label: 'Subprocessors', item: 'subprocessor', fields: [['name', 'Company', 'text'], ['purpose', 'Purpose', 'text'], ['location', 'Location', 'text']], cols: [['name', 'Company'], ['purpose', 'Purpose'], ['location', 'Location']] },
  updates: { label: 'Updates', item: 'update', fields: [['date', 'Date', 'date'], ['title', 'Title', 'text'], ['body', 'Details', 'textarea']], cols: [['date', 'Date'], ['title', 'Title']] },
  faqs: { label: 'FAQ', item: 'question', fields: [['q', 'Question', 'text'], ['a', 'Answer', 'textarea']], cols: [['q', 'Question']] },
}

export function TrustAdmin({ api, isAuditor, initialTab = 'overview' }) {
  const [data, setData] = useState(null)
  const [tab, setTab] = useState(initialTab)
  const load = useCallback(async () => { try { setData(await api('/trust')) } catch (e) { toast.error('Load failed', { description: e.message }) } }, [api])
  useEffect(() => { load() }, [load])
  if (!data) return <div className="text-sm text-[#86868b]">Loading Trust Center…</div>
  const c = data.center
  const pendReq = data.requests.filter(r => r.status === 'pending').length
  const pendQ = data.questions.filter(q => !q.answer).length
  const url = typeof window !== 'undefined' ? `${window.location.origin}/trust/${c.slug}` : `/trust/${c.slug}`
  const update = async (patch, msg = 'Saved') => { try { const r = await api('/trust', { method: 'PUT', body: JSON.stringify(patch) }); setData({ ...data, center: r }); toast.success(msg) } catch (e) { toast.error('Save failed', { description: e.message }) } }
  return (<>
    <Header icon={BadgeCheck} title="Trust Center" sub="A public, branded page that shows customers your commitments, certifications and security documents. Restricted reports are shared only after you approve an access request." right={<div className="flex gap-2 flex-wrap"><a href={`/trust/${c.slug}`} target="_blank" rel="noreferrer" className="btn-outline !py-2 !px-4 !text-sm" data-testid="trust-view-public"><Eye size={14} /> View public page</a>{!isAuditor && <button data-testid="trust-publish-toggle" onClick={() => update({ status: c.status === 'live' ? 'draft' : 'live' }, c.status === 'live' ? 'Trust Center unpublished' : 'Trust Center is live')} className={c.status === 'live' ? 'btn-dark !py-2 !px-4 !text-sm' : 'btn-blue !py-2 !px-4 !text-sm'}>{c.status === 'live' ? 'Unpublish' : 'Publish'}</button>}</div>} />
    <Tabs value={tab} onChange={setTab} tabs={[['overview', 'Overview'], ['requests', 'Access requests', pendReq], ['questions', 'Questions', pendQ], ['commitments', 'Commitments'], ['docs', 'Documents'], ['certs', 'Certifications'], ['products', 'Products'], ['subprocessors', 'Subprocessors'], ['updates', 'Updates'], ['faqs', 'FAQ'], ['brand', 'Branding'], ['questionnaire', 'AI questionnaire']]} />
    {tab === 'overview' && <TrustOverview c={c} data={data} url={url} isAuditor={isAuditor} update={update} setTab={setTab} />}
    {tab === 'requests' && <Requests api={api} data={data} isAuditor={isAuditor} reload={load} slug={c.slug} />}
    {tab === 'questions' && <Questions api={api} data={data} isAuditor={isAuditor} reload={load} />}
    {tab === 'commitments' && <Commitments c={c} catalog={data.catalog} categories={data.categories} isAuditor={isAuditor} update={update} />}
    {SCHEMAS[tab] && <ListEditor key={tab} col={tab} c={c} api={api} isAuditor={isAuditor} onChange={(center) => setData({ ...data, center })} />}
    {tab === 'brand' && <Brand c={c} isAuditor={isAuditor} update={update} />}
    {tab === 'questionnaire' && <Questionnaire api={api} />}
  </>)
}

function TrustOverview({ c, data, url, isAuditor, update, setTab }) {
  const [copied, setCopied] = useState(false)
  const [slug, setSlug] = useState(c.slug)
  const copy = () => { navigator.clipboard?.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500) }
  const commitments = Object.values(c.answers || {}).filter(Boolean).length
  return (<>
    <Metrics items={[{ label: 'Status', value: c.status === 'live' ? 'Live' : 'Draft', icon: Globe, color: c.status === 'live' ? 'text-[#1a7f4b]' : 'text-[#b76e00]' }, { label: 'Commitments', value: `${commitments}/${data.catalog.length}`, icon: BadgeCheck }, { label: 'Documents', value: (c.docs || []).length, icon: FileText, color: 'text-[#0b6fd1]' }, { label: 'Pending requests', value: data.requests.filter(r => r.status === 'pending').length, icon: Inbox, color: 'text-[#c0392b]' }]} />
    <div className="grid md:grid-cols-2 gap-4">
      <div className="card-plain bg-white rounded-2xl p-5">
        <div className="font-semibold text-sm text-[#1d1d1f] mb-3">Public address</div>
        <div className="flex gap-2"><input readOnly className="field !py-2 font-mono text-xs" value={url} data-testid="trust-url" /><button onClick={copy} className="btn-outline !py-2 !px-3">{copied ? <Check size={14} /> : <Copy size={14} />}</button><a href={url} target="_blank" rel="noreferrer" className="btn-outline !py-2 !px-3"><ExternalLink size={14} /></a></div>
        {!isAuditor && <div className="flex gap-2 mt-3 items-end"><Field label="Change address" className="flex-1"><input className="field !py-2" value={slug} onChange={e => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))} /></Field><button onClick={() => update({ slug }, 'Address updated')} className="btn-outline !py-2 !text-sm">Save</button></div>}
        <p className="text-xs text-[#86868b] mt-3">{c.status === 'live' ? `Live since ${c.liveAt}. Anyone with the link can see public content.` : 'Draft. Only your team can see it inside Scero until you publish.'}</p>
      </div>
      <div className="card-plain bg-white rounded-2xl p-5">
        <div className="font-semibold text-sm text-[#1d1d1f] mb-3">Needs your attention</div>
        {[...data.requests.filter(r => r.status === 'pending').map(r => ({ k: 'r' + r.id, t: `${r.company} requested ${r.docIds.length} document(s)`, s: r.email, go: 'requests' })), ...data.questions.filter(q => !q.answer).map(q => ({ k: 'q' + q.id, t: q.question, s: q.email, go: 'questions' }))].slice(0, 6).map(x => (
          <button key={x.k} onClick={() => setTab(x.go)} className="w-full text-left py-2 border-b border-[#f0f0f2] last:border-0"><div className="text-sm text-[#1d1d1f] line-clamp-2">{x.t}</div><div className="text-xs text-[#86868b]">{x.s}</div></button>
        ))}
        {!data.requests.some(r => r.status === 'pending') && !data.questions.some(q => !q.answer) && <div className="text-sm text-[#6e6e73]">All caught up.</div>}
      </div>
    </div>
  </>)
}

function Requests({ api, data, isAuditor, reload, slug }) {
  const [link, setLink] = useState(null)
  const docTitle = (id) => (data.center.docs || []).find(d => d.id === id)?.title || id
  const decide = async (r, decision) => {
    try { const res = await api(`/trust/requests/${r.id}/decide`, { method: 'POST', body: JSON.stringify({ decision }) }); toast.success(decision === 'approve' ? 'Access granted' : 'Request denied'); if (decision === 'approve') setLink(`${window.location.origin}/trust/${res.slug || slug}?access=${res.accessToken}`); reload() } catch (e) { toast.error(e.message) }
  }
  const revoke = async (r) => { try { await api(`/trust/requests/${r.id}/revoke`, { method: 'POST' }); toast.success('Access revoked'); reload() } catch (e) { toast.error(e.message) } }
  if (!data.requests.length) return <Empty text="No access requests yet. Visitors request restricted documents from the public Documents page." />
  return (<>
    <div className="space-y-3">{data.requests.map(r => (
      <div key={r.id} className="card-plain bg-white rounded-2xl p-4" data-testid={`trust-request-${r.id}`}>
        <div className="flex items-start justify-between gap-3 flex-wrap"><div><div className="font-semibold text-[#1d1d1f]">{r.name} · {r.company}</div><div className="text-xs text-[#86868b]">{r.email} · {String(r.createdAt).slice(0, 10)}{r.ndaAccepted ? ' · NDA accepted' : ''}</div></div><Pill status={r.status} /></div>
        {r.reason && <p className="text-sm text-[#424245] mt-2">{r.reason}</p>}
        <div className="flex flex-wrap gap-1.5 mt-2">{r.docIds.map(d => <span key={d} className="chip !text-xs">{docTitle(d)}</span>)}</div>
        {!isAuditor && <div className="flex gap-2 mt-3 flex-wrap">
          {r.status === 'pending' && <><button data-testid={`trust-approve-${r.id}`} onClick={() => decide(r, 'approve')} className="btn-blue !py-1.5 !px-3 !text-xs"><Check size={13} /> Approve</button><button onClick={() => decide(r, 'deny')} className="btn-outline !py-1.5 !px-3 !text-xs"><X size={13} /> Deny</button></>}
          {r.status === 'approved' && <><button onClick={() => setLink(`${window.location.origin}/trust/${slug}?access=${r.accessToken}`)} className="btn-outline !py-1.5 !px-3 !text-xs"><Copy size={13} /> Portal link</button><button onClick={() => revoke(r)} className="btn-outline !py-1.5 !px-3 !text-xs !text-[#c0392b]">Revoke</button><span className="text-xs text-[#86868b] self-center">Expires {String(r.expiresAt).slice(0, 10)}{r.views ? ` · viewed ${r.views}x` : ''}</span></>}
        </div>}
      </div>))}</div>
    {link && <Modal title="Share this portal link" onClose={() => setLink(null)} footer={<button onClick={() => { navigator.clipboard?.writeText(link); toast.success('Copied') }} className="btn-blue !py-2 !text-sm"><Copy size={14} /> Copy link</button>}>
      <p className="text-sm text-[#424245]">Send this private link to the requester. It opens their customer portal with the approved documents and expires in 30 days.</p>
      <input readOnly data-testid="trust-portal-link" className="field mt-3 font-mono text-xs" value={link} />
      <p className="text-xs text-[#86868b] mt-2">Email delivery is not connected yet, so copy and send the link yourself.</p>
    </Modal>}
  </>)
}

function Questions({ api, data, isAuditor, reload }) {
  const [ans, setAns] = useState({})
  const [busy, setBusy] = useState(null)
  const suggest = async (q) => { setBusy(q.id); try { const r = await api('/trust/ai-answer', { method: 'POST', body: JSON.stringify({ question: q.question }) }); setAns(a => ({ ...a, [q.id]: r.answer })) } catch (e) { toast.error('AI unavailable', { description: e.message }) } finally { setBusy(null) } }
  const send = async (q, publishAsFaq) => { try { await api(`/trust/questions/${q.id}/answer`, { method: 'POST', body: JSON.stringify({ answer: ans[q.id], publishAsFaq }) }); toast.success(publishAsFaq ? 'Answered and added to FAQ' : 'Answer saved'); reload() } catch (e) { toast.error(e.message) } }
  if (!data.questions.length) return <Empty text="No visitor questions yet." />
  return <div className="space-y-3">{data.questions.map(q => (
    <div key={q.id} className="card-plain bg-white rounded-2xl p-4">
      <div className="flex justify-between gap-3"><div className="font-semibold text-[#1d1d1f] flex gap-2"><MessageSquare size={15} className="text-[#0064e0] mt-1 shrink-0" />{q.question}</div><Pill status={q.answer ? 'Answered' : 'Pending'} /></div>
      <div className="text-xs text-[#86868b] mt-1">{q.name} {q.email} · {String(q.createdAt).slice(0, 10)}</div>
      {q.answer ? <p className="text-sm text-[#424245] mt-2 card-flat rounded-xl p-3">{q.answer}</p> : !isAuditor && <>
        <textarea data-testid={`trust-answer-${q.id}`} className="field !h-20 mt-3 resize-none" placeholder="Write an answer" value={ans[q.id] || ''} onChange={e => setAns({ ...ans, [q.id]: e.target.value })} />
        <div className="flex gap-2 mt-2 flex-wrap"><button data-testid={`trust-suggest-${q.id}`} onClick={() => suggest(q)} disabled={busy === q.id} className="btn-outline !py-1.5 !px-3 !text-xs">{busy === q.id ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />} Suggest with AI</button><button disabled={!ans[q.id]} onClick={() => send(q, false)} className="btn-outline !py-1.5 !px-3 !text-xs">Save answer</button><button disabled={!ans[q.id]} onClick={() => send(q, true)} className="btn-blue !py-1.5 !px-3 !text-xs">Answer and add to FAQ</button></div>
      </>}
    </div>))}</div>
}

function Commitments({ c, catalog, categories, isAuditor, update }) {
  const [ans, setAns] = useState(c.answers || {})
  return (<>
    <p className="text-sm text-[#6e6e73] mb-4">Answer yes only where it is true today. Each yes becomes a plain-language commitment on your public page.</p>
    {categories.map(cat => (<div key={cat} className="mb-5"><div className="text-xs font-semibold uppercase text-[#86868b] mb-2">{cat}</div>
      <div className="card-plain bg-white rounded-2xl divide-y divide-[#f0f0f2]">{catalog.filter(q => q.cat === cat).map(q => (
        <div key={q.id} className="flex items-center justify-between gap-3 p-3.5"><div className="text-sm text-[#1d1d1f]">{q.q}</div>
          <div className="flex gap-1 shrink-0">{[[true, 'Yes'], [false, 'No']].map(([v, l]) => <button key={l} disabled={isAuditor} data-testid={`commit-${q.id}-${l}`} onClick={() => setAns({ ...ans, [q.id]: v })} className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${(ans[q.id] === true) === v ? (v ? 'bg-[#e3f6ec] border-[#bfe6d0] text-[#1a7f4b]' : 'bg-[#f2f4f7] border-[#e5e5ea] text-[#515154]') : 'border-[#e5e5ea] text-[#86868b] bg-white'}`}>{l}</button>)}</div>
        </div>))}</div></div>))}
    {!isAuditor && <button data-testid="commit-save" onClick={() => update({ answers: ans }, 'Commitments updated')} className="btn-blue !py-2 !text-sm">Save commitments</button>}
  </>)
}

function ListEditor({ col, c, api, isAuditor, onChange }) {
  const sc = SCHEMAS[col]
  const [edit, setEdit] = useState(null)
  const rows = c[col] || []
  const save = async () => {
    try {
      const r = edit.id ? await api(`/trust/items/${col}/${edit.id}`, { method: 'PUT', body: JSON.stringify(edit) }) : await api(`/trust/items/${col}`, { method: 'POST', body: JSON.stringify(edit) })
      onChange(r); setEdit(null); toast.success('Saved')
    } catch (e) { toast.error('Save failed', { description: e.message }) }
  }
  const del = async (id) => { if (!window.confirm(`Remove this ${sc.item}?`)) return; try { onChange(await api(`/trust/items/${col}/${id}`, { method: 'DELETE' })); setEdit(null) } catch (e) { toast.error(e.message) } }
  const cell = (r, k) => k === 'topics' ? (r.topics || []).map(t => t.label).join(', ') : k === 'access' || k === 'status' ? <Pill status={r[k]} /> : r[k]
  return (<>
    <div className="flex justify-between items-center mb-3"><div className="text-sm text-[#6e6e73]">{rows.length} {sc.label.toLowerCase()}</div>{!isAuditor && <button data-testid={`trust-add-${col}`} onClick={() => setEdit(Object.fromEntries(sc.fields.map(([k, , t, o]) => [k, t === 'pairs' ? [] : t === 'select' ? o[0] : ''])))} className="btn-blue !py-2 !px-4 !text-sm"><Plus size={14} /> Add {sc.item}</button>}</div>
    {rows.length ? <div className="card-plain bg-white overflow-hidden rounded-2xl"><div className="overflow-x-auto scero-scroll"><table className="tbl"><thead><tr>{sc.cols.map(([, l]) => <th key={l}>{l}</th>)}<th></th></tr></thead>
      <tbody>{rows.map(r => <tr key={r.id} className="clickable" onClick={() => setEdit({ ...r })}>{sc.cols.map(([k], i) => <td key={k} className={i === 0 ? 'font-semibold text-[#1d1d1f]' : ''}>{cell(r, k)}</td>)}<td className="text-right"><Pencil size={13} className="text-[#c7c7cc] inline" /></td></tr>)}</tbody></table></div></div> : <Empty text={`No ${sc.label.toLowerCase()} yet.`} />}
    {edit && <Modal wide={col === 'docs' || col === 'products'} title={edit.id ? `Edit ${sc.item}` : `Add ${sc.item}`} onClose={() => setEdit(null)} footer={<>{edit.id && !isAuditor && <button onClick={() => del(edit.id)} className="btn-outline !py-2 !text-sm !text-[#c0392b] mr-auto"><Trash2 size={14} /> Remove</button>}<button onClick={() => setEdit(null)} className="btn-outline !py-2 !text-sm">Cancel</button>{!isAuditor && <button data-testid="trust-item-save" onClick={save} className="btn-blue !py-2 !text-sm">Save</button>}</>}>
      <div className="space-y-3">{sc.fields.map(([k, l, t, o]) => (
        <Field key={k} label={l}>
          {t === 'textarea' ? <textarea disabled={isAuditor} className="field !h-28 resize-y" value={edit[k] || ''} onChange={e => setEdit({ ...edit, [k]: e.target.value })} />
            : t === 'select' ? <select disabled={isAuditor} className="field" value={edit[k] || o[0]} onChange={e => setEdit({ ...edit, [k]: e.target.value })}>{o.map(x => <option key={x}>{x}</option>)}</select>
            : t === 'pairs' ? <div className="space-y-2">{(edit.topics || []).map((tp, i) => <div key={i} className="flex gap-2"><input className="field !w-40" placeholder="Label" value={tp.label} onChange={e => setEdit({ ...edit, topics: edit.topics.map((x, j) => j === i ? { ...x, label: e.target.value } : x) })} /><input className="field" placeholder="Details" value={tp.body} onChange={e => setEdit({ ...edit, topics: edit.topics.map((x, j) => j === i ? { ...x, body: e.target.value } : x) })} /><button onClick={() => setEdit({ ...edit, topics: edit.topics.filter((_, j) => j !== i) })} className="text-[#86868b]"><Trash2 size={14} /></button></div>)}<button onClick={() => setEdit({ ...edit, topics: [...(edit.topics || []), { label: '', body: '' }] })} className="btn-outline !py-1.5 !text-xs"><Plus size={13} /> Add topic</button></div>
            : <input data-testid={`trust-field-${k}`} disabled={isAuditor} type={t === 'date' ? 'date' : 'text'} className="field" value={edit[k] || ''} onChange={e => setEdit({ ...edit, [k]: e.target.value })} />}
        </Field>))}</div>
    </Modal>}
  </>)
}

function Brand({ c, isAuditor, update }) {
  const [b, setB] = useState(c.brand || {})
  const [l, setL] = useState(c.leader || {})
  return (<div className="grid md:grid-cols-2 gap-4">
    <div className="card-plain bg-white rounded-2xl p-5 space-y-3"><div className="font-semibold text-sm text-[#1d1d1f]">Brand</div>
      <Field label="Company name"><input disabled={isAuditor} className="field" value={b.name || ''} onChange={e => setB({ ...b, name: e.target.value })} /></Field>
      <Field label="Tagline"><input disabled={isAuditor} className="field" value={b.tagline || ''} onChange={e => setB({ ...b, tagline: e.target.value })} /></Field>
      <Field label="Introduction"><textarea disabled={isAuditor} className="field !h-24 resize-none" value={b.intro || ''} onChange={e => setB({ ...b, intro: e.target.value })} /></Field>
      <Field label="Security contact email"><input disabled={isAuditor} className="field" value={b.contactEmail || ''} onChange={e => setB({ ...b, contactEmail: e.target.value })} /></Field>
      <Field label="Accent colour"><div className="flex gap-2 items-center"><input disabled={isAuditor} type="color" value={b.accent || '#0064e0'} onChange={e => setB({ ...b, accent: e.target.value })} className="w-12 h-10 rounded-lg border border-[#e5e5ea]" /><input disabled={isAuditor} className="field font-mono" value={b.accent || ''} onChange={e => setB({ ...b, accent: e.target.value })} /></div></Field>
    </div>
    <div className="card-plain bg-white rounded-2xl p-5 space-y-3"><div className="font-semibold text-sm text-[#1d1d1f]">Leadership statement</div>
      <Field label="Name"><input disabled={isAuditor} className="field" value={l.name || ''} onChange={e => setL({ ...l, name: e.target.value })} /></Field>
      <Field label="Title"><input disabled={isAuditor} className="field" value={l.title || ''} onChange={e => setL({ ...l, title: e.target.value })} /></Field>
      <Field label="Statement"><textarea disabled={isAuditor} className="field !h-40 resize-none" value={l.statement || ''} onChange={e => setL({ ...l, statement: e.target.value })} /></Field>
      {!isAuditor && <button data-testid="brand-save" onClick={() => update({ brand: b, leader: l }, 'Branding saved')} className="btn-blue !py-2 !text-sm">Save branding</button>}
    </div>
  </div>)
}

function Questionnaire({ api }) {
  const [text, setText] = useState('Do you encrypt customer data at rest?\nHow often do you perform penetration tests?\nDo you have a business continuity plan and how often is it tested?')
  const [rows, setRows] = useState([])
  const [busy, setBusy] = useState(false)
  const run = async () => {
    const qs = text.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 15)
    if (!qs.length) return
    setBusy(true); setRows(qs.map(q => ({ q, a: null })))
    for (let i = 0; i < qs.length; i++) {
      try { const r = await api('/trust/ai-answer', { method: 'POST', body: JSON.stringify({ question: qs[i] }) }); setRows(rs => rs.map((x, j) => j === i ? { ...x, a: r.answer } : x)) }
      catch (e) { setRows(rs => rs.map((x, j) => j === i ? { ...x, a: `Error: ${e.message}` } : x)) }
    }
    setBusy(false)
  }
  const copyAll = () => { navigator.clipboard?.writeText(rows.map(r => `Q: ${r.q}\nA: ${r.a || ''}`).join('\n\n')); toast.success('Copied all answers') }
  return (<>
    <p className="text-sm text-[#6e6e73] mb-3">Paste security questionnaire questions, one per line (up to 15). Gemini drafts each answer from your Trust Center and active policy clauses. Always review before sending.</p>
    <textarea data-testid="questionnaire-input" className="field !h-36 resize-y" value={text} onChange={e => setText(e.target.value)} />
    <div className="flex gap-2 mt-3"><button data-testid="questionnaire-run" onClick={run} disabled={busy} className="btn-blue !py-2 !text-sm">{busy ? <><Loader2 size={14} className="animate-spin" /> Answering…</> : <><Sparkles size={14} /> Draft answers</>}</button>{rows.some(r => r.a) && <button onClick={copyAll} className="btn-outline !py-2 !text-sm"><Copy size={14} /> Copy all</button>}</div>
    <div className="space-y-3 mt-5">{rows.map((r, i) => <div key={i} className="card-plain bg-white rounded-2xl p-4" data-testid={`questionnaire-row-${i}`}><div className="font-semibold text-sm text-[#1d1d1f]">{r.q}</div><div className="text-sm text-[#424245] mt-2 whitespace-pre-wrap">{r.a === null ? <span className="text-[#86868b] flex items-center gap-1.5"><Loader2 size={13} className="animate-spin" /> Drafting…</span> : r.a}</div></div>)}</div>
  </>)
}
