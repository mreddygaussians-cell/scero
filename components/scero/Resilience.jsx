'use client'
import { useEffect, useState, useCallback } from 'react'
import { toast } from 'sonner'
import {
  LifeBuoy, FileText, Activity, Swords, Sparkles, Plus, CheckCircle2, AlertTriangle, Clock, Play,
  ChevronRight, ChevronLeft, Trash2, Download, Target, Users, ShieldCheck, Loader2, Flag, Pencil
} from 'lucide-react'
import { Header, Metrics, Pill, Modal, Field, Empty } from './ui'

const IMPACTS = [['financial', 'Financial'], ['operational', 'Operational'], ['legal', 'Legal / regulatory'], ['reputational', 'Reputational'], ['customer', 'Customer']]
const SCENARIOS = ['Ransomware attack', 'Cloud region outage', 'Customer data breach', 'Critical vendor failure', 'Office or site loss', 'Key staff unavailable']
const RATINGS = [[0, 'Missed', 'bg-[#fdecea] text-[#c0392b] border-[#f5c6c0]'], [1, 'Partial', 'bg-[#fff4e0] text-[#b76e00] border-[#f5dcae]'], [2, 'Good', 'bg-[#e7f1fd] text-[#0b6fd1] border-[#c6dcf7]'], [3, 'Excellent', 'bg-[#e3f6ec] text-[#1a7f4b] border-[#bfe6d0]']]
const heat = (v) => ['#f2f4f7', '#e3f6ec', '#d4edda', '#fff4e0', '#fde2c4', '#f9c5bd'][v] || '#f2f4f7'

function useLoad(api, path) {
  const [data, setData] = useState(null)
  const load = useCallback(async () => { try { setData(await api(path)) } catch (e) { toast.error('Load failed', { description: e.message }) } }, [api, path])
  useEffect(() => { load() }, [load])
  return [data, load, setData]
}
function download(name, text) {
  const blob = new Blob([text], { type: 'text/plain' })
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); URL.revokeObjectURL(a.href)
}

/* ---------------- Overview ---------------- */
export function ResilienceOverview({ api, onNavigate }) {
  const [sum] = useLoad(api, '/resilience/summary')
  const [bia] = useLoad(api, '/resilience/bia')
  const [ex] = useLoad(api, '/resilience/exercises')
  const [plans] = useLoad(api, '/resilience/plans')
  if (!sum || !bia || !ex || !plans) return <div className="text-sm text-[#86868b]">Loading resilience posture…</div>
  const tiers = ['Tier 1 Critical', 'Tier 2 High', 'Tier 3 Medium', 'Tier 4 Low'].map(t => [t, bia.filter(b => b.tier === t).length])
  const findings = ex.flatMap(e => (e.findings || []).filter(f => f.status !== 'Closed').map(f => ({ ...f, ex: e.title })))
  return (<>
    <Header icon={LifeBuoy} title="Business Resilience" sub="Continuity and disaster recovery readiness, driven by your business impact analysis and proven through tabletop exercises (ISO 22301, SOC 2 A1, NIST CSF RC)." />
    <Metrics items={[{ label: 'Critical processes', value: `${sum.tier1}/${sum.processes}`, icon: Activity, color: 'text-[#c0392b]' }, { label: 'Approved plans', value: `${sum.approvedPlans}/${sum.plans}`, icon: FileText, color: 'text-[#1a7f4b]' }, { label: 'Avg exercise score', value: sum.avgScore == null ? 'n/a' : `${sum.avgScore}%`, icon: Target, color: 'text-[#0b6fd1]' }, { label: 'Open findings', value: sum.openFindings, icon: Flag, color: sum.openFindings ? 'text-[#b76e00]' : 'text-[#1a7f4b]' }]} />
    <div className="grid md:grid-cols-3 gap-4">
      <div className="card-plain bg-white rounded-2xl p-5">
        <div className="font-semibold text-sm text-[#1d1d1f] mb-3">Process criticality</div>
        {tiers.map(([t, n]) => (<div key={t} className="mb-2.5"><div className="flex justify-between text-xs text-[#6e6e73] mb-1"><span>{t}</span><span>{n}</span></div><div className="h-2 rounded bg-[#f2f4f7]"><div className="h-2 rounded" style={{ width: `${bia.length ? n / bia.length * 100 : 0}%`, background: t.startsWith('Tier 1') ? '#c0392b' : t.startsWith('Tier 2') ? '#ee6b1f' : t.startsWith('Tier 3') ? '#0b6fd1' : '#1a7f4b' }} /></div></div>))}
        <button onClick={() => onNavigate('bia')} className="text-xs text-[#0064e0] mt-2 flex items-center gap-1">Open BIA <ChevronRight size={12} /></button>
      </div>
      <div className="card-plain bg-white rounded-2xl p-5">
        <div className="font-semibold text-sm text-[#1d1d1f] mb-3">Plans</div>
        {plans.map(p => (<div key={p.id} className="flex items-center justify-between py-2 border-b border-[#f0f0f2] last:border-0 text-sm"><div><div className="font-medium text-[#1d1d1f]">{p.title}</div><div className="text-xs text-[#86868b]">{p.type} · {p.version} · tested {p.lastTested || 'never'}</div></div><Pill status={p.status} /></div>))}
        <button onClick={() => onNavigate('plans')} className="text-xs text-[#0064e0] mt-2 flex items-center gap-1">Open plans <ChevronRight size={12} /></button>
      </div>
      <div className="card-plain bg-white rounded-2xl p-5">
        <div className="font-semibold text-sm text-[#1d1d1f] mb-3">Exercises</div>
        {ex.slice(0, 4).map(e => (<div key={e.id} className="flex items-center justify-between py-2 border-b border-[#f0f0f2] last:border-0 text-sm"><div><div className="font-medium text-[#1d1d1f]">{e.title}</div><div className="text-xs text-[#86868b]">{e.scenarioType} · {e.scheduledFor}{typeof e.score === 'number' ? ` · ${e.score}%` : ''}</div></div><Pill status={e.status} /></div>))}
        <button onClick={() => onNavigate('tabletop')} className="text-xs text-[#0064e0] mt-2 flex items-center gap-1">Open exercises <ChevronRight size={12} /></button>
      </div>
    </div>
    <div className="card-plain bg-white rounded-2xl p-5 mt-4">
      <div className="font-semibold text-sm text-[#1d1d1f] mb-3">Open corrective actions</div>
      {findings.length ? findings.map(f => (<div key={f.id} className="flex items-start gap-2.5 py-2 border-b border-[#f0f0f2] last:border-0 text-sm"><AlertTriangle size={15} className="text-[#b76e00] mt-0.5 shrink-0" /><div className="flex-1"><div className="text-[#1d1d1f]">{f.text}</div><div className="text-xs text-[#86868b]">{f.ex} · {f.owner} · due {f.dueDate}</div></div></div>)) : <div className="text-sm text-[#6e6e73]">No open findings.</div>}
    </div>
  </>)
}

/* ---------------- BIA ---------------- */
const blankBia = { process: '', department: '', owner: '', description: '', dependencies: '', vendors: '', impacts: { financial: 3, operational: 3, legal: 2, reputational: 3, customer: 3 }, mtpd: 24, rto: 8, rpo: 4, minStaff: 1, peak: '', status: 'Draft' }
export function BiaView({ api, isAuditor }) {
  const [rows, load] = useLoad(api, '/resilience/bia')
  const [edit, setEdit] = useState(null)
  const [busy, setBusy] = useState(false)
  const save = async () => {
    if (!edit.process) { toast.error('Process name is required'); return }
    setBusy(true)
    try {
      const payload = { ...edit, dependencies: typeof edit.dependencies === 'string' ? edit.dependencies : edit.dependencies.join(', '), vendors: typeof edit.vendors === 'string' ? edit.vendors : edit.vendors.join(', ') }
      const r = edit.id ? await api(`/resilience/bia/${edit.id}`, { method: 'PUT', body: JSON.stringify(payload) }) : await api('/resilience/bia', { method: 'POST', body: JSON.stringify(payload) })
      toast.success('BIA saved', { description: `${r.process} is ${r.tier}` }); setEdit(null); load()
    } catch (e) { toast.error('Save failed', { description: e.message }) } finally { setBusy(false) }
  }
  const del = async (id) => { if (!window.confirm('Delete this BIA record?')) return; try { await api(`/resilience/bia/${id}`, { method: 'DELETE' }); toast.success('Removed'); setEdit(null); load() } catch (e) { toast.error(e.message) } }
  if (!rows) return <div className="text-sm text-[#86868b]">Loading…</div>
  return (<>
    <Header icon={Activity} title="Business Impact Analysis" sub="Rate the impact of losing each process over time, set recovery objectives, and let Scero assign criticality tiers that drive your BCP and DR plans." right={!isAuditor && <button data-testid="bia-add" onClick={() => setEdit({ ...blankBia })} className="btn-blue !py-2 !px-4 !text-sm"><Plus size={15} /> Add process</button>} />
    <Metrics items={[{ label: 'Processes', value: rows.length, icon: Activity }, { label: 'Tier 1 Critical', value: rows.filter(r => r.tier.startsWith('Tier 1')).length, color: 'text-[#c0392b]', icon: AlertTriangle }, { label: 'Shortest RTO', value: rows.length ? `${Math.min(...rows.map(r => r.rto))}h` : 'n/a', icon: Clock, color: 'text-[#0b6fd1]' }, { label: 'Approved', value: rows.filter(r => r.status === 'Approved').length, icon: CheckCircle2, color: 'text-[#1a7f4b]' }]} />
    <div className="card-plain bg-white overflow-hidden rounded-2xl"><div className="overflow-x-auto scero-scroll">
      <table className="tbl"><thead><tr><th>Process</th><th>Owner</th>{IMPACTS.map(([k, l]) => <th key={k} className="!text-center">{l.split(' ')[0]}</th>)}<th>RTO</th><th>RPO</th><th>MTPD</th><th>Tier</th><th>Status</th></tr></thead>
        <tbody>{rows.map(r => (
          <tr key={r.id} className="clickable" data-testid={`bia-row-${r.id}`} onClick={() => setEdit({ ...r, dependencies: r.dependencies.join(', '), vendors: r.vendors.join(', ') })}>
            <td className="min-w-[220px]"><div className="font-semibold text-[#1d1d1f]">{r.process}</div><div className="text-xs text-[#86868b]">{r.department}{r.warnings?.length ? <span className="text-[#c0392b] ml-1">· {r.warnings[0]}</span> : ''}</div></td>
            <td>{r.owner}</td>
            {IMPACTS.map(([k]) => <td key={k} className="!text-center"><span className="inline-flex w-7 h-7 rounded-md items-center justify-center text-xs font-bold text-[#1d1d1f]" style={{ background: heat(r.impacts?.[k]) }}>{r.impacts?.[k]}</span></td>)}
            <td className="font-semibold">{r.rto}h</td><td>{r.rpo}h</td><td>{r.mtpd}h</td><td><Pill status={r.tier} /></td><td><Pill status={r.status} /></td>
          </tr>))}</tbody></table>
    </div></div>
    <p className="text-xs text-[#86868b] mt-3">Impact scale 1 (minimal) to 5 (severe). Tier 1 when any impact is 5 or RTO is 4 hours or less.</p>
    {edit && (
      <Modal wide title={edit.id ? `Edit ${edit.process}` : 'New business process'} onClose={() => setEdit(null)} footer={<>{edit.id && !isAuditor && <button onClick={() => del(edit.id)} className="btn-outline !py-2 !text-sm !text-[#c0392b] mr-auto"><Trash2 size={14} /> Delete</button>}<button onClick={() => setEdit(null)} className="btn-outline !py-2 !text-sm">Cancel</button>{!isAuditor && <button data-testid="bia-save" disabled={busy} onClick={save} className="btn-blue !py-2 !text-sm">{busy ? 'Saving…' : 'Save'}</button>}</>}>
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Process name*"><input data-testid="bia-process" className="field" value={edit.process} onChange={e => setEdit({ ...edit, process: e.target.value })} /></Field>
          <Field label="Department"><input className="field" value={edit.department} onChange={e => setEdit({ ...edit, department: e.target.value })} /></Field>
          <Field label="Process owner"><input className="field" value={edit.owner} onChange={e => setEdit({ ...edit, owner: e.target.value })} /></Field>
          <Field label="Status"><select className="field" value={edit.status} onChange={e => setEdit({ ...edit, status: e.target.value })}>{['Draft', 'In Review', 'Approved'].map(s => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Description" className="sm:col-span-2"><textarea className="field !h-20 resize-none" value={edit.description} onChange={e => setEdit({ ...edit, description: e.target.value })} /></Field>
          <Field label="System dependencies (comma separated)"><input className="field" value={edit.dependencies} onChange={e => setEdit({ ...edit, dependencies: e.target.value })} /></Field>
          <Field label="Critical vendors (comma separated)"><input className="field" value={edit.vendors} onChange={e => setEdit({ ...edit, vendors: e.target.value })} /></Field>
        </div>
        <div className="mt-5 font-semibold text-sm text-[#1d1d1f]">Impact if this process stops</div>
        <div className="grid sm:grid-cols-2 gap-x-6 gap-y-3 mt-3">
          {IMPACTS.map(([k, l]) => (<div key={k}><div className="flex justify-between text-xs text-[#6e6e73] mb-1"><span>{l}</span><span className="font-bold text-[#1d1d1f]">{edit.impacts[k]} / 5</span></div><input data-testid={`bia-impact-${k}`} type="range" min="1" max="5" value={edit.impacts[k]} onChange={e => setEdit({ ...edit, impacts: { ...edit.impacts, [k]: Number(e.target.value) } })} className="w-full accent-[#0064e0]" /></div>))}
        </div>
        <div className="mt-5 font-semibold text-sm text-[#1d1d1f]">Recovery objectives (hours)</div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
          <Field label="RTO"><input data-testid="bia-rto" type="number" min="0" className="field" value={edit.rto} onChange={e => setEdit({ ...edit, rto: e.target.value })} /></Field>
          <Field label="RPO"><input type="number" min="0" className="field" value={edit.rpo} onChange={e => setEdit({ ...edit, rpo: e.target.value })} /></Field>
          <Field label="Max tolerable downtime"><input type="number" min="0" className="field" value={edit.mtpd} onChange={e => setEdit({ ...edit, mtpd: e.target.value })} /></Field>
          <Field label="Minimum staff"><input type="number" min="0" className="field" value={edit.minStaff} onChange={e => setEdit({ ...edit, minStaff: e.target.value })} /></Field>
          <Field label="Peak periods" className="col-span-2 sm:col-span-4"><input className="field" value={edit.peak} onChange={e => setEdit({ ...edit, peak: e.target.value })} /></Field>
        </div>
        {Number(edit.rto) > Number(edit.mtpd) && <div className="mt-3 text-xs text-[#c0392b] flex items-center gap-1.5"><AlertTriangle size={13} /> RTO is longer than the maximum tolerable downtime.</div>}
      </Modal>
    )}
  </>)
}

/* ---------------- BCP & DR Plans ---------------- */
export function PlansView({ api, isAuditor, orgName }) {
  const [plans, load] = useLoad(api, '/resilience/plans')
  const [bia] = useLoad(api, '/resilience/bia')
  const [open, setOpen] = useState(null)
  const [draft, setDraft] = useState(null)
  const [busy, setBusy] = useState(false)
  const [improving, setImproving] = useState(null)

  const runDraft = async () => {
    setBusy(true)
    try {
      const r = await api('/resilience/plans/ai-draft', { method: 'POST', body: JSON.stringify({ ...draft, orgName }) })
      toast.success(r.usedAi ? 'Plan drafted with Gemini' : 'Template plan created', { description: `${r.sections.length} sections ready for review` })
      setDraft(null); await load(); setOpen(r)
    } catch (e) { toast.error('Draft failed', { description: e.message }) } finally { setBusy(false) }
  }
  const savePlan = async (p, extra = {}) => {
    try { const r = await api(`/resilience/plans/${p.id}`, { method: 'PUT', body: JSON.stringify({ title: p.title, scope: p.scope, owner: p.owner, status: p.status, rto: Number(p.rto), rpo: Number(p.rpo), sections: p.sections, ...extra }) }); toast.success('Plan saved'); setOpen(r); load() } catch (e) { toast.error('Save failed', { description: e.message }) }
  }
  const approve = async (p) => { try { const r = await api(`/resilience/plans/${p.id}/approve`, { method: 'POST' }); toast.success(`Approved as ${r.version}`); setOpen(r); load() } catch (e) { toast.error(e.message) } }
  const del = async (p) => { if (!window.confirm('Delete this plan?')) return; try { await api(`/resilience/plans/${p.id}`, { method: 'DELETE' }); setOpen(null); load() } catch (e) { toast.error(e.message) } }
  const improve = async (i) => {
    setImproving(i)
    try {
      const s = open.sections[i]
      const r = await api('/ai/draft', { method: 'POST', body: JSON.stringify({ kind: `${open.type} plan section`, prompt: `Improve this section of our ${open.title}. Keep the same heading, keep facts, make it more specific and actionable, 80 to 150 words, plain text, no heading in output.\n\nHeading: ${s.heading}\nCurrent text: ${s.body}` }) })
      const sections = open.sections.map((x, j) => j === i ? { ...x, body: r.text.replace(/^#+.*\n/, '').trim() } : x)
      setOpen({ ...open, sections }); toast.success('Section improved with Gemini', { description: 'Review and save to keep it' })
    } catch (e) { toast.error('AI unavailable', { description: e.message }) } finally { setImproving(null) }
  }
  const exportPlan = (p) => download(`${p.title.replace(/\W+/g, '_')}_${p.version}.txt`, `${p.title}\n${p.type} plan · ${p.version} · ${p.status}\nOwner: ${p.owner}\nScope: ${p.scope}\nRTO ${p.rto}h · RPO ${p.rpo}h · Last tested ${p.lastTested || 'never'}\n\n${p.sections.map(s => `${s.heading}\n${s.body}`).join('\n\n')}`)

  if (!plans) return <div className="text-sm text-[#86868b]">Loading…</div>
  return (<>
    <Header icon={FileText} title="BCP & DR Plans" sub="Business continuity and IT disaster recovery plans linked to your BIA, versioned on approval and tested through tabletop exercises." right={!isAuditor && <button data-testid="plan-ai-draft" onClick={() => setDraft({ type: 'BCP', scope: '', notes: '', processIds: [] })} className="btn-blue !py-2 !px-4 !text-sm"><Sparkles size={15} /> Draft with AI</button>} />
    {plans.length ? <div className="grid md:grid-cols-2 gap-4">{plans.map(p => (
      <button key={p.id} data-testid={`plan-card-${p.id}`} onClick={() => setOpen(p)} className="card-a p-5 text-left hover:shadow-md transition">
        <div className="flex items-start justify-between gap-3"><div className="flex items-center gap-3"><div className={`w-11 h-11 rounded-xl flex items-center justify-center text-white text-xs font-bold ${p.type === 'DR' ? 'grad-cyan' : 'grad-crimson'}`}>{p.type}</div><div><div className="font-semibold text-[#1d1d1f]">{p.title}</div><div className="text-xs text-[#86868b]">{p.version} · owner {p.owner}</div></div></div><Pill status={p.status} /></div>
        <div className="grid grid-cols-4 gap-2 mt-4 text-center">{[['RTO', `${p.rto}h`], ['RPO', `${p.rpo}h`], ['Tested', p.lastTested || 'never'], ['Review', p.nextReview || 'n/a']].map(([l, v]) => <div key={l} className="card-flat rounded-xl py-2"><div className="text-[10px] uppercase text-[#86868b] font-semibold">{l}</div><div className="text-xs font-semibold text-[#1d1d1f] mt-0.5">{v}</div></div>)}</div>
        <div className="text-xs text-[#6e6e73] mt-3">{p.sections.length} sections · {p.linkedProcesses?.length || 0} linked processes{p.aiGenerated ? ' · AI drafted' : ''}</div>
      </button>))}</div> : <Empty text="No plans yet. Draft one with AI from your BIA." />}

    {draft && (
      <Modal title="Draft a plan with Gemini" onClose={() => setDraft(null)} footer={<><button onClick={() => setDraft(null)} className="btn-outline !py-2 !text-sm">Cancel</button><button data-testid="plan-ai-generate" disabled={busy} onClick={runDraft} className="btn-blue !py-2 !text-sm">{busy ? <><Loader2 size={14} className="animate-spin" /> Drafting…</> : <><Sparkles size={14} /> Generate draft</>}</button></>}>
        <div className="space-y-3">
          <Field label="Plan type"><div className="flex gap-2">{[['BCP', 'Business Continuity'], ['DR', 'IT Disaster Recovery']].map(([k, l]) => <button key={k} data-testid={`plan-type-${k}`} onClick={() => setDraft({ ...draft, type: k })} className={`flex-1 py-2.5 rounded-xl border text-sm ${draft.type === k ? 'border-[#0064e0] bg-[#eef4ff] text-[#0064e0] font-semibold' : 'border-[#e5e5ea] text-[#515154]'}`}>{l}</button>)}</div></Field>
          <Field label="Scope"><input className="field" placeholder="e.g. Production platform and customer support" value={draft.scope} onChange={e => setDraft({ ...draft, scope: e.target.value })} /></Field>
          <Field label="Processes from your BIA (none selected = all)"><div className="max-h-44 overflow-y-auto scero-scroll border border-[#e5e5ea] rounded-xl p-2">{(bia || []).map(b => (<label key={b.id} className="flex items-center gap-2 text-sm py-1 px-1"><input type="checkbox" checked={draft.processIds.includes(b.id)} onChange={e => setDraft({ ...draft, processIds: e.target.checked ? [...draft.processIds, b.id] : draft.processIds.filter(x => x !== b.id) })} /> <span className="flex-1">{b.process}</span><Pill status={b.tier} /></label>))}</div></Field>
          <Field label="Anything else the plan should cover"><textarea className="field !h-20 resize-none" placeholder="e.g. We have offices in Bengaluru and London, staff work hybrid" value={draft.notes} onChange={e => setDraft({ ...draft, notes: e.target.value })} /></Field>
          <p className="text-xs text-[#86868b]">Gemini writes a draft from your BIA data. It is saved as Draft for your review and approval.</p>
        </div>
      </Modal>
    )}

    {open && (
      <Modal wide title={`${open.title} · ${open.version}`} onClose={() => setOpen(null)} footer={<>
        {!isAuditor && <button onClick={() => del(open)} className="btn-outline !py-2 !text-sm !text-[#c0392b] mr-auto"><Trash2 size={14} /> Delete</button>}
        <button onClick={() => exportPlan(open)} className="btn-outline !py-2 !text-sm"><Download size={14} /> Export</button>
        {!isAuditor && <button data-testid="plan-save" onClick={() => savePlan(open)} className="btn-outline !py-2 !text-sm">Save changes</button>}
        {!isAuditor && open.status !== 'Approved' && <button data-testid="plan-approve" onClick={() => approve(open)} className="btn-blue !py-2 !text-sm"><CheckCircle2 size={14} /> Approve</button>}
      </>}>
        <div className="grid sm:grid-cols-4 gap-3 mb-5">
          <Field label="Title" className="sm:col-span-2"><input className="field" disabled={isAuditor} value={open.title} onChange={e => setOpen({ ...open, title: e.target.value })} /></Field>
          <Field label="Owner"><input className="field" disabled={isAuditor} value={open.owner} onChange={e => setOpen({ ...open, owner: e.target.value })} /></Field>
          <Field label="Status"><select className="field" disabled={isAuditor} value={open.status} onChange={e => setOpen({ ...open, status: e.target.value })}>{['Draft', 'In Review', 'Approved', 'Retired'].map(s => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Scope" className="sm:col-span-2"><input className="field" disabled={isAuditor} value={open.scope} onChange={e => setOpen({ ...open, scope: e.target.value })} /></Field>
          <Field label="RTO (h)"><input type="number" className="field" disabled={isAuditor} value={open.rto} onChange={e => setOpen({ ...open, rto: e.target.value })} /></Field>
          <Field label="RPO (h)"><input type="number" className="field" disabled={isAuditor} value={open.rpo} onChange={e => setOpen({ ...open, rpo: e.target.value })} /></Field>
        </div>
        <div className="space-y-4">{open.sections.map((s, i) => (
          <div key={i} className="card-flat rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2"><input className="field !py-1.5 font-semibold flex-1" disabled={isAuditor} value={s.heading} onChange={e => setOpen({ ...open, sections: open.sections.map((x, j) => j === i ? { ...x, heading: e.target.value } : x) })} />
              {!isAuditor && <button data-testid={`plan-improve-${i}`} onClick={() => improve(i)} disabled={improving !== null} className="btn-outline !py-1.5 !px-3 !text-xs shrink-0">{improving === i ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />} Improve</button>}
              {!isAuditor && <button onClick={() => setOpen({ ...open, sections: open.sections.filter((_, j) => j !== i) })} className="text-[#86868b] hover:text-[#c0392b]"><Trash2 size={14} /></button>}</div>
            <textarea className="field !h-28 resize-y text-sm" disabled={isAuditor} value={s.body} onChange={e => setOpen({ ...open, sections: open.sections.map((x, j) => j === i ? { ...x, body: e.target.value } : x) })} />
          </div>))}
          {!isAuditor && <button onClick={() => setOpen({ ...open, sections: [...open.sections, { heading: `${open.sections.length + 1}. New section`, body: '' }] })} className="btn-outline !py-2 !text-sm"><Plus size={14} /> Add section</button>}
        </div>
        {open.approvedBy && <p className="text-xs text-[#86868b] mt-4">Approved by {open.approvedBy} on {String(open.approvedAt).slice(0, 10)}. Editing an approved plan moves it back to In Review.</p>}
      </Modal>
    )}
  </>)
}

/* ---------------- Tabletop exercises ---------------- */
export function TabletopView({ api, isAuditor, auth }) {
  const [list, load] = useLoad(api, '/resilience/exercises')
  const [plans] = useLoad(api, '/resilience/plans')
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [run, setRun] = useState(null)

  const create = async () => {
    setBusy(true)
    try { const r = await api('/resilience/exercises', { method: 'POST', body: JSON.stringify(form) }); toast.success(r.usedAi ? 'Scenario generated with Gemini' : 'Exercise planned', { description: `${r.injects.length} injects ready` }); setForm(null); load(); setRun(r) }
    catch (e) { toast.error('Could not create', { description: e.message }) } finally { setBusy(false) }
  }
  if (!list) return <div className="text-sm text-[#86868b]">Loading…</div>
  if (run) return <ExerciseRunner api={api} isAuditor={isAuditor} initial={run} onBack={() => { setRun(null); load() }} />
  return (<>
    <Header icon={Swords} title="BCP & DR Tabletop Exercises" sub="Plan scenario-based exercises, step the team through timed injects, score each response and produce an after-action report with tracked corrective actions." right={!isAuditor && <button data-testid="ttx-new" onClick={() => setForm({ title: '', scenarioType: SCENARIOS[0], planId: plans?.[0]?.id || '', difficulty: 'Intermediate', facilitator: auth?.user?.name || '', participants: '', scheduledFor: new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10), useAi: true })} className="btn-blue !py-2 !px-4 !text-sm"><Plus size={15} /> Plan exercise</button>} />
    <Metrics items={[{ label: 'Exercises', value: list.length, icon: Swords }, { label: 'Completed', value: list.filter(e => e.status === 'Completed').length, icon: CheckCircle2, color: 'text-[#1a7f4b]' }, { label: 'Planned', value: list.filter(e => e.status === 'Planned').length, icon: Clock, color: 'text-[#b76e00]' }, { label: 'Open findings', value: list.reduce((a, e) => a + (e.findings || []).filter(f => f.status !== 'Closed').length, 0), icon: Flag, color: 'text-[#c0392b]' }]} />
    {list.length ? <div className="grid md:grid-cols-2 gap-4">{list.map(e => (
      <button key={e.id} data-testid={`ttx-card-${e.id}`} onClick={() => setRun(e)} className="card-a p-5 text-left hover:shadow-md transition">
        <div className="flex items-start justify-between gap-3"><div><div className="font-semibold text-[#1d1d1f]">{e.title}</div><div className="text-xs text-[#86868b] mt-0.5">{e.scenarioType} · {e.scheduledFor} · facilitator {e.facilitator}</div></div><Pill status={e.status} /></div>
        <div className="flex items-center gap-4 mt-4 text-xs text-[#515154]"><span className="flex items-center gap-1"><Play size={12} /> {e.injects.length} injects</span><span className="flex items-center gap-1"><Users size={12} /> {e.participants.length} people</span>{typeof e.score === 'number' && <span className="flex items-center gap-1 font-semibold text-[#0b6fd1]"><Target size={12} /> {e.score}%</span>}{e.aiGenerated && <span className="flex items-center gap-1 text-[#6d28d9]"><Sparkles size={12} /> AI scenario</span>}</div>
      </button>))}</div> : <Empty text="No exercises yet." />}
    {form && (
      <Modal title="Plan a tabletop exercise" onClose={() => setForm(null)} footer={<><button onClick={() => setForm(null)} className="btn-outline !py-2 !text-sm">Cancel</button><button data-testid="ttx-create" disabled={busy} onClick={create} className="btn-blue !py-2 !text-sm">{busy ? <><Loader2 size={14} className="animate-spin" /> {form.useAi ? 'Generating scenario…' : 'Creating…'}</> : 'Create exercise'}</button></>}>
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Title" className="sm:col-span-2"><input data-testid="ttx-title" className="field" placeholder="e.g. Q4 ransomware drill" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Scenario"><select data-testid="ttx-scenario" className="field" value={form.scenarioType} onChange={e => setForm({ ...form, scenarioType: e.target.value })}>{SCENARIOS.map(s => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Plan being tested"><select className="field" value={form.planId} onChange={e => setForm({ ...form, planId: e.target.value })}><option value="">None</option>{(plans || []).map(p => <option key={p.id} value={p.id}>{p.title}</option>)}</select></Field>
          <Field label="Difficulty"><select className="field" value={form.difficulty} onChange={e => setForm({ ...form, difficulty: e.target.value })}>{['Introductory', 'Intermediate', 'Advanced'].map(s => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Date"><input type="date" className="field" value={form.scheduledFor} onChange={e => setForm({ ...form, scheduledFor: e.target.value })} /></Field>
          <Field label="Facilitator"><input className="field" value={form.facilitator} onChange={e => setForm({ ...form, facilitator: e.target.value })} /></Field>
          <Field label="Participants (comma separated)"><input className="field" value={form.participants} onChange={e => setForm({ ...form, participants: e.target.value })} /></Field>
          <label className="sm:col-span-2 flex items-start gap-2.5 card-flat rounded-xl p-3 text-sm cursor-pointer"><input data-testid="ttx-use-ai" type="checkbox" className="mt-1" checked={form.useAi} onChange={e => setForm({ ...form, useAi: e.target.checked })} /><span><span className="font-semibold text-[#1d1d1f] flex items-center gap-1.5"><Sparkles size={14} className="text-[#6d28d9]" /> Generate injects with Gemini</span><span className="text-xs text-[#6e6e73]">Builds 5 escalating, realistic injects from your plan and critical processes.</span></span></label>
        </div>
      </Modal>
    )}
  </>)
}

function ExerciseRunner({ api, isAuditor, initial, onBack }) {
  const [ex, setEx] = useState(initial)
  const [idx, setIdx] = useState(Math.min(initial.currentInject || 0, Math.max(0, initial.injects.length - 1)))
  const [busy, setBusy] = useState(false)
  const [finding, setFinding] = useState('')
  const inj = ex.injects[idx]
  const done = ex.status === 'Completed'
  const live = ex.status === 'In Progress'
  const setLocal = (patch) => setEx({ ...ex, injects: ex.injects.map((x, i) => i === idx ? { ...x, ...patch } : x) })
  const start = async () => { try { setEx(await api(`/resilience/exercises/${ex.id}/start`, { method: 'POST' })); setIdx(0); toast.success('Exercise started') } catch (e) { toast.error(e.message) } }
  const saveInject = async (advance) => {
    try { const r = await api(`/resilience/exercises/${ex.id}/injects/${inj.id}`, { method: 'PUT', body: JSON.stringify({ response: inj.response, rating: inj.rating, notes: inj.notes, advance }) }); setEx(r); if (advance && idx < ex.injects.length - 1) setIdx(idx + 1); else toast.success('Response saved') } catch (e) { toast.error(e.message) }
  }
  const complete = async () => {
    if (!window.confirm('Complete the exercise and generate the after-action report?')) return
    setBusy(true)
    try { await saveInject(false); const r = await api(`/resilience/exercises/${ex.id}/complete`, { method: 'POST' }); setEx(r); toast.success(`Exercise scored ${r.score}%`, { description: r.usedAi ? 'After-action report written by Gemini' : 'After-action report generated' }) } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }
  const addFinding = async () => { if (!finding.trim()) return; try { setEx(await api(`/resilience/exercises/${ex.id}/findings`, { method: 'POST', body: JSON.stringify({ text: finding }) })); setFinding('') } catch (e) { toast.error(e.message) } }
  const toggleFinding = async (f) => { try { setEx(await api(`/resilience/exercises/${ex.id}/findings/${f.id}`, { method: 'PUT', body: JSON.stringify({ status: f.status === 'Closed' ? 'Open' : 'Closed' }) })) } catch (e) { toast.error(e.message) } }
  const del = async () => { if (!window.confirm('Delete this exercise?')) return; await api(`/resilience/exercises/${ex.id}`, { method: 'DELETE' }); onBack() }
  const exportAar = () => download(`${ex.title.replace(/\W+/g, '_')}_AAR.txt`, `AFTER-ACTION REPORT\n${ex.title}\nScenario: ${ex.scenarioType}\nDate: ${ex.scheduledFor} · Facilitator: ${ex.facilitator}\nParticipants: ${ex.participants.join(', ')}\nScore: ${ex.score}%\n\nObjectives\n${ex.objectives.map(o => '- ' + o).join('\n')}\n\nSummary\n${ex.aar}\n\nInjects\n${ex.injects.map(i => `${i.time} ${i.title}\nResponse: ${i.response || 'none'}\nRating: ${i.rating ?? 'n/a'} / 3`).join('\n\n')}\n\nCorrective actions\n${(ex.findings || []).map(f => `- [${f.status}] ${f.text} (${f.owner}, due ${f.dueDate})`).join('\n')}`)

  return (<>
    <button onClick={onBack} className="text-sm text-[#0064e0] flex items-center gap-1 mb-4" data-testid="ttx-back"><ChevronLeft size={15} /> All exercises</button>
    <Header icon={Swords} title={ex.title} sub={`${ex.scenarioType} · ${ex.difficulty || 'Intermediate'} · ${ex.scheduledFor} · facilitator ${ex.facilitator}`} right={<div className="flex items-center gap-2"><Pill status={ex.status} />{typeof ex.score === 'number' && <span className="chip !text-sm font-semibold" data-testid="ttx-score">{ex.score}%</span>}{!isAuditor && ex.status === 'Planned' && <button data-testid="ttx-start" onClick={start} className="btn-blue !py-2 !px-4 !text-sm"><Play size={14} /> Start exercise</button>}{done && <button onClick={exportAar} className="btn-outline !py-2 !text-sm"><Download size={14} /> Report</button>}{!isAuditor && <button onClick={del} className="win-btn" title="Delete"><Trash2 size={14} /></button>}</div>} />
    <div className="card-flat rounded-xl p-4 mb-5"><div className="text-xs font-semibold uppercase text-[#86868b] mb-2">Objectives</div><ul className="space-y-1">{ex.objectives.map((o, i) => <li key={i} className="text-sm text-[#1d1d1f] flex gap-2"><Target size={14} className="text-[#0064e0] mt-0.5 shrink-0" />{o}</li>)}</ul>{ex.participants.length > 0 && <div className="text-xs text-[#6e6e73] mt-3">Participants: {ex.participants.join(', ')}</div>}</div>

    <div className="flex gap-1.5 mb-4 overflow-x-auto scero-scroll pb-1">{ex.injects.map((x, i) => (
      <button key={x.id} data-testid={`ttx-inject-tab-${i}`} onClick={() => setIdx(i)} className={`shrink-0 px-3 py-2 rounded-xl border text-xs text-left ${i === idx ? 'border-[#0064e0] bg-[#eef4ff]' : 'border-[#e5e5ea] bg-white'}`}>
        <div className="font-mono text-[10px] text-[#86868b]">{x.time}</div><div className="font-semibold text-[#1d1d1f] flex items-center gap-1">{typeof x.rating === 'number' && <CheckCircle2 size={12} className="text-[#1a7f4b]" />}{x.title}</div>
      </button>))}</div>

    {inj && <div className="card-a p-6">
      <div className="flex items-center gap-2 text-xs text-[#86868b]"><span className="font-mono">{inj.time}</span> · Inject {idx + 1} of {ex.injects.length}</div>
      <h3 className="text-xl font-bold text-[#1d1d1f] mt-1">{inj.title}</h3>
      <p className="text-[15px] text-[#424245] mt-2 leading-relaxed">{inj.description}</p>
      <div className="mt-4"><div className="text-xs font-semibold uppercase text-[#86868b] mb-2">Expected actions</div><ul className="space-y-1.5">{inj.expectedActions.map((a, i) => <li key={i} className="text-sm text-[#1d1d1f] flex gap-2"><ShieldCheck size={14} className="text-[#1a7f4b] mt-0.5 shrink-0" />{a}</li>)}</ul></div>
      {(live || done) ? <>
        <Field label="What did the team do?" className="mt-5"><textarea data-testid="ttx-response" disabled={isAuditor || done} className="field !h-24 resize-none" placeholder="Record decisions, who acted and how long it took" value={inj.response} onChange={e => setLocal({ response: e.target.value })} /></Field>
        <div className="mt-3"><div className="field-label">Rate the response</div><div className="flex gap-2 flex-wrap">{RATINGS.map(([v, l, c]) => <button key={v} data-testid={`ttx-rate-${v}`} disabled={isAuditor || done} onClick={() => setLocal({ rating: v })} className={`px-3.5 py-2 rounded-xl border text-sm font-medium ${inj.rating === v ? c + ' ring-2 ring-offset-1 ring-[#0064e0]/30' : 'border-[#e5e5ea] text-[#515154] bg-white'}`}>{l}</button>)}</div></div>
        {!done && !isAuditor && <div className="flex justify-between mt-5 gap-2 flex-wrap"><button onClick={() => saveInject(false)} className="btn-outline !py-2 !text-sm">Save</button>{idx < ex.injects.length - 1 ? <button data-testid="ttx-next" onClick={() => saveInject(true)} className="btn-blue !py-2 !text-sm">Save and next inject <ChevronRight size={14} /></button> : <button data-testid="ttx-complete" disabled={busy} onClick={complete} className="btn-blue !py-2 !text-sm">{busy ? <><Loader2 size={14} className="animate-spin" /> Writing report…</> : <><CheckCircle2 size={14} /> Complete exercise</>}</button>}</div>}
      </> : <div className="mt-5 text-sm text-[#6e6e73] card-flat rounded-xl p-3">Start the exercise to record responses and scores.</div>}
    </div>}

    {done && <div className="grid md:grid-cols-2 gap-4 mt-5">
      <div className="card-plain bg-white rounded-2xl p-5"><div className="font-semibold text-sm text-[#1d1d1f] mb-2 flex items-center gap-2"><FileText size={15} className="text-[#0064e0]" /> After-action summary</div><p className="text-sm text-[#424245] leading-relaxed whitespace-pre-wrap" data-testid="ttx-aar">{ex.aar}</p></div>
      <div className="card-plain bg-white rounded-2xl p-5"><div className="font-semibold text-sm text-[#1d1d1f] mb-2 flex items-center gap-2"><Flag size={15} className="text-[#b76e00]" /> Corrective actions</div>
        {(ex.findings || []).map(f => <div key={f.id} className="flex items-start gap-2.5 py-2 border-b border-[#f0f0f2] last:border-0"><button disabled={isAuditor} onClick={() => toggleFinding(f)} className={`mt-0.5 w-4 h-4 rounded border shrink-0 flex items-center justify-center ${f.status === 'Closed' ? 'bg-[#1a7f4b] border-[#1a7f4b]' : 'border-[#c7c7cc]'}`}>{f.status === 'Closed' && <CheckCircle2 size={11} className="text-white" />}</button><div className="flex-1 text-sm"><div className={f.status === 'Closed' ? 'line-through text-[#86868b]' : 'text-[#1d1d1f]'}>{f.text}</div><div className="text-xs text-[#86868b]">{f.owner} · due {f.dueDate}</div></div></div>)}
        {!isAuditor && <div className="flex gap-2 mt-3"><input className="field !py-2" placeholder="Add a corrective action" value={finding} onChange={e => setFinding(e.target.value)} /><button onClick={addFinding} className="btn-outline !py-2 !text-sm"><Plus size={14} /></button></div>}
      </div>
    </div>}
  </>)
}
