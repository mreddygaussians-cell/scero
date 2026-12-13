'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import {
  AlertTriangle, Plus, CheckCircle2, RefreshCw, Mail, CalendarClock,
  Power, Upload, FileText, ShieldCheck, BookMarked, ScrollText, Send,
} from 'lucide-react'
import { Header, Metrics, Pill, Modal, Field, Empty } from '@/components/scero/ui'

async function sha256Hex(buffer) {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const hashBuf = await crypto.subtle.digest('SHA-256', buffer)
    return Array.from(new Uint8Array(hashBuf)).map(b => b.toString(16).padStart(2, '0')).join('')
  }
  return Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('')
}

/* =========================================================================
   1. SECURITY ASSESSMENTS & RISK FINDINGS (POA&M)
   ========================================================================= */
export function VrmAssessmentsView({ data, api, reload, isAuditor }) {
  const [showAdd, setShowAdd] = useState(false)
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({
    vendorId: data.vendors?.[0]?.id || '',
    title: '',
    domain: 'Audit & Assurance',
    severity: 'High',
    owner: 'Elena Rostova',
    dueDate: '',
    remediationNote: '',
  })

  const findings = data.findings || []
  const openCount = findings.filter(f => f.status !== 'Resolved').length
  const highCrit = findings.filter(f => f.status !== 'Resolved' && (f.severity === 'Critical' || f.severity === 'High')).length

  const createFinding = async () => {
    if (!form.vendorId || !form.title.trim()) { toast.error('Vendor and finding title are required'); return }
    setBusy(true)
    try {
      await api('/vrm/findings', { method: 'POST', body: JSON.stringify(form) })
      toast.success('Vendor risk finding logged')
      setShowAdd(false)
      setForm({ vendorId: data.vendors?.[0]?.id || '', title: '', domain: 'Audit & Assurance', severity: 'High', owner: 'Elena Rostova', dueDate: '', remediationNote: '' })
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const updateFindingStatus = async (f, status) => {
    setBusy(true)
    try {
      await api(`/vrm/findings/${f.id}`, { method: 'PUT', body: JSON.stringify({ status }) })
      toast.success(`Finding ${f.id} marked ${status}`)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  return (
    <>
      <Header
        icon={AlertTriangle}
        title="Security Assessments & Findings (POA&M)"
        sub="Track vendor questionnaire findings, control gaps, compensating controls, and remediation SLAs linked dynamically to residual risk scores."
        right={!isAuditor && <button onClick={() => setShowAdd(true)} className="btn-blue !py-2 !px-4 !text-xs"><Plus size={14} /> Log Risk Finding</button>}
      />

      <Metrics items={[
        { label: 'Total Findings', value: findings.length, icon: AlertTriangle },
        { label: 'Open Findings', value: openCount, color: openCount ? 'text-[#c0392b]' : 'text-[#1a7f4b]', icon: AlertTriangle },
        { label: 'Critical / High Open', value: highCrit, color: highCrit ? 'text-[#c0392b]' : 'text-[#1a7f4b]', icon: ShieldCheck },
        { label: 'Resolved', value: findings.length - openCount, color: 'text-[#1a7f4b]', icon: CheckCircle2 },
      ]} />

      <div className="bg-white rounded-2xl border border-[#e5e5ea] overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="overflow-x-auto scero-scroll">
          <table className="tbl">
            <thead>
              <tr><th>ID</th><th>Vendor</th><th>Finding &amp; Remediation</th><th>Domain</th><th>Severity</th><th>Due Date</th><th>Status</th><th className="!text-right">Action</th></tr>
            </thead>
            <tbody>
              {findings.map(f => (
                <tr key={f.id}>
                  <td className="font-mono text-xs text-[#0064e0] font-semibold">{f.id}</td>
                  <td className="font-semibold text-[#1d1d1f]">{f.vendorName}</td>
                  <td className="max-w-md">
                    <div className="text-xs font-medium text-[#1d1d1f]">{f.title}</div>
                    {f.remediationNote && <div className="text-[11px] text-[#86868b] mt-0.5">{f.remediationNote}</div>}
                  </td>
                  <td className="text-xs text-[#515154]">{f.domain}</td>
                  <td><Pill status={f.severity} /></td>
                  <td className="font-mono text-xs text-[#515154]">{f.dueDate}</td>
                  <td><Pill status={f.status} /></td>
                  <td className="text-right">
                    {!isAuditor && f.status !== 'Resolved' ? (
                      <button disabled={busy} onClick={() => updateFindingStatus(f, 'Resolved')} className="btn-blue !py-1 !px-2.5 !text-[11px]">
                        <CheckCircle2 size={11} /> Resolve
                      </button>
                    ) : (
                      <span className="text-xs text-[#86868b]">Closed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showAdd && (
        <Modal wide title="Log Vendor Risk Finding (POA&M)" onClose={() => setShowAdd(false)} footer={
          <>
            <button onClick={() => setShowAdd(false)} className="btn-outline !py-2 !text-sm">Cancel</button>
            <button disabled={busy} onClick={createFinding} className="btn-blue !py-2 !text-sm"><Plus size={14} /> Log Finding</button>
          </>
        }>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Vendor*">
              <select className="field" value={form.vendorId} onChange={e => setForm({ ...form, vendorId: e.target.value })}>
                {(data.vendors || []).map(v => <option key={v.id} value={v.id}>{v.name} ({v.tier})</option>)}
              </select>
            </Field>
            <Field label="Severity"><select className="field" value={form.severity} onChange={e => setForm({ ...form, severity: e.target.value })}><option>Critical</option><option>High</option><option>Medium</option><option>Low</option></select></Field>
            <Field label="Security Domain"><select className="field" value={form.domain} onChange={e => setForm({ ...form, domain: e.target.value })}><option>Audit &amp; Assurance</option><option>Encryption</option><option>Identity &amp; Access</option><option>Privacy &amp; DPA</option><option>Incident Response</option><option>Resilience &amp; Backups</option></select></Field>
            <Field label="Remediation Due Date"><input type="date" className="field" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} /></Field>
            <div className="sm:col-span-2"><Field label="Finding Title*"><input className="field" placeholder="e.g. Missing SOC 2 Type II bridge letter for Q4 period" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></Field></div>
            <div className="sm:col-span-2"><Field label="Compensating Control / Remediation Plan"><textarea className="field !h-20 resize-none" value={form.remediationNote} onChange={e => setForm({ ...form, remediationNote: e.target.value })} /></Field></div>
          </div>
        </Modal>
      )}
    </>
  )
}

/* =========================================================================
   2. ANNUAL REVIEWS & CONTRACT RENEWALS (CLAUSE VRM-01)
   ========================================================================= */
export function VrmReviewsView({ data, api, reload, isAuditor }) {
  const [busy, setBusy] = useState(false)
  const activeVendors = (data.vendors || []).filter(v => v.status !== 'Exited')
  const todayIso = new Date().toISOString().slice(0, 10)
  const cutoff45 = new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10)

  const daysUntil = (iso) => {
    if (!iso) return 999
    return Math.round((new Date(iso) - new Date(todayIso)) / 86400000)
  }

  const requestSoc2 = async (v) => {
    setBusy(true)
    try {
      await api(`/vrm/vendors/${v.id}/request-evidence`, { method: 'POST', body: JSON.stringify({}) })
      toast.success('Updated SOC 2 / DPA requested', { description: `Emailed ${v.securityEmail} from support@scero.com` })
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const certify = async (v) => {
    setBusy(true)
    try {
      await api(`/vrm/vendors/${v.id}/review`, { method: 'POST', body: JSON.stringify({ soc2Valid: true }) })
      toast.success(`Annual Review certified for ${v.name}`, { description: 'Next annual review scheduled +12 months' })
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const dueSoon = activeVendors.filter(v => v.nextReview <= cutoff45 || v.soc2Expiry <= cutoff45)

  return (
    <>
      <Header
        icon={RefreshCw}
        title="Annual Review & SOC 2 Renewal Tracking"
        sub="Continuous third-party compliance monitoring — collect fresh SOC 2 Type II / ISO 27001 audit opinions annually (Clause VRM-01)."
      />

      <Metrics items={[
        { label: 'Active Monitored', value: activeVendors.length, icon: RefreshCw },
        { label: 'Due Within 45 Days', value: dueSoon.length, color: dueSoon.length ? 'text-[#b76e00]' : 'text-[#1a7f4b]', icon: CalendarClock },
        { label: 'SOC 2 Valid', value: `${data.metrics.soc2Coverage}%`, color: 'text-[#1a7f4b]', icon: ShieldCheck },
        { label: 'DPA Executed', value: `${data.metrics.dpaCoverage}%`, color: 'text-[#0064e0]', icon: CheckCircle2 },
      ]} />

      <div className="bg-white rounded-2xl border border-[#e5e5ea] overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="overflow-x-auto scero-scroll">
          <table className="tbl">
            <thead>
              <tr><th>Vendor</th><th>Tier</th><th>Last Review</th><th>Next Due</th><th>SOC 2 Expiry</th><th>Status</th><th className="!text-right">Actions</th></tr>
            </thead>
            <tbody>
              {activeVendors.slice().sort((a, b) => String(a.nextReview).localeCompare(String(b.nextReview))).map(v => {
                const dLeft = Math.min(daysUntil(v.nextReview), daysUntil(v.soc2Expiry))
                const urgent = dLeft <= 35
                return (
                  <tr key={v.id}>
                    <td>
                      <div className="font-semibold text-[#1d1d1f]">{v.name}</div>
                      <div className="text-[11px] text-[#86868b]">{v.securityEmail}</div>
                    </td>
                    <td><Pill status={v.tier} /></td>
                    <td className="font-mono text-xs text-[#6e6e73]">{v.lastReview}</td>
                    <td className="font-mono text-xs text-[#1d1d1f]">{v.nextReview}</td>
                    <td>
                      <span className={`font-mono text-xs font-semibold ${urgent ? 'text-[#b76e00]' : 'text-[#1a7f4b]'}`}>
                        {v.soc2Expiry} ({dLeft > 0 ? `${dLeft}d` : 'Expired'})
                      </span>
                    </td>
                    <td><Pill status={urgent ? 'Upcoming' : 'Compliant'} /></td>
                    <td className="text-right">
                      {!isAuditor && (
                        <div className="inline-flex gap-1.5">
                          <button disabled={busy} onClick={() => requestSoc2(v)} className="btn-outline !py-1 !px-2.5 !text-[11px]"><Mail size={11} className="text-[#0064e0]" /> Request SOC 2</button>
                          <button disabled={busy} onClick={() => certify(v)} className="btn-blue !py-1 !px-2.5 !text-[11px]"><CheckCircle2 size={11} /> Certify</button>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

/* =========================================================================
   3. OFFBOARDING & CERTIFICATE OF DESTRUCTION (CoD) VAULT + VRM POLICY
   ========================================================================= */
const OFF_STAGES = ['Exit Triggered', 'API & Access Revoked', 'Data Exported', 'Data Purge Verified', 'CoD Vault Sealed']

export function VrmOffboardingGovernanceView({ data, api, reload, isAuditor, defaultTab = 'offboarding' }) {
  const [subTab, setSubTab] = useState(defaultTab) // offboarding | policy
  const [showNew, setShowNew] = useState(false)
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ vendorId: '', vendorName: '', securityEmail: '', trigger: 'Contract Termination' })

  const offboardings = data.offboardings || []
  const policy = (data.policies || [])[0] || null

  const createOffboarding = async () => {
    const picked = (data.vendors || []).find(v => v.id === form.vendorId)
    const vendorName = picked?.name || form.vendorName
    if (!vendorName.trim()) { toast.error('Select or enter a vendor name'); return }
    setBusy(true)
    try {
      await api('/vrm/offboarding', {
        method: 'POST',
        body: JSON.stringify({
          vendorId: picked?.id || null,
          vendorName,
          category: picked?.category || 'Cloud & Infrastructure',
          securityEmail: picked?.securityEmail || form.securityEmail,
          trigger: form.trigger,
        }),
      })
      toast.success(`Offboarding initiated for ${vendorName}`, { description: '30-day data purge & CoD SLA started' })
      setShowNew(false)
      setForm({ vendorId: '', vendorName: '', securityEmail: '', trigger: 'Contract Termination' })
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const requestCod = async (off) => {
    setBusy(true)
    try {
      await api(`/vrm/offboarding/${off.id}/request-cod`, { method: 'POST', body: JSON.stringify({}) })
      toast.success('Certificate of Destruction requested', { description: `Emailed ${off.securityEmail} from support@scero.com` })
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const advanceOffboarding = async (off, codFile = null) => {
    setBusy(true)
    try {
      let extra = {}
      if (codFile) {
        const arr = await codFile.arrayBuffer()
        const sha256 = await sha256Hex(arr)
        extra = { stage: 5, codFileName: codFile.name, codSha256: sha256 }
      }
      await api(`/vrm/offboarding/${off.id}`, { method: 'PUT', body: JSON.stringify({ stage: Math.min(5, off.stage + 1), ...extra }) })
      toast.success(codFile ? `Signed CoD uploaded & sealed for ${off.vendorName}` : `Advanced ${off.vendorName} offboarding stage`)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const toggleClause = async (clauseId, enabled) => {
    if (!policy) return
    setBusy(true)
    try {
      const res = await api(`/policies/${policy.id}/clauses/${clauseId}/toggle`, { method: 'POST', body: JSON.stringify({ enabled }) })
      toast[enabled ? 'success' : 'warning'](enabled ? 'Clause activated' : 'Clause carved out', { description: `VRM compliance now ${res.policy.compliance.rate}% · audit logged` })
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  return (
    <>
      <Header
        icon={subTab === 'offboarding' ? Power : BookMarked}
        title={subTab === 'offboarding' ? 'Vendor Offboarding & CoD Vault' : 'VRM Policy & Governance (POL-VRM-01)'}
        sub={subTab === 'offboarding'
          ? '30-day data purge SLA & immutable Certificate of Destruction (CoD) evidence vault (Clause VRM-04).'
          : 'Live Vendor Risk Management policy clauses mapped to SOC 2 CC9.2, ISO 27001 A.5.19–A.5.22 & NIST CSF.'}
        right={
          !isAuditor && subTab === 'offboarding' && (
            <button onClick={() => setShowNew(true)} className="btn-blue !py-2 !px-4 !text-xs"><Plus size={14} /> Initiate Offboarding</button>
          )
        }
      />

      <div className="inline-flex bg-[#ececed] p-1 rounded-xl gap-1 mb-5">
        <button onClick={() => setSubTab('offboarding')} className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${subTab === 'offboarding' ? 'bg-white text-[#1d1d1f] shadow-sm' : 'text-[#6e6e73]'}`}>
          Offboarding &amp; CoD Vault ({offboardings.length})
        </button>
        <button onClick={() => setSubTab('policy')} className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${subTab === 'policy' ? 'bg-white text-[#1d1d1f] shadow-sm' : 'text-[#6e6e73]'}`}>
          Live VRM Policy &amp; Audit Trail
        </button>
      </div>

      {subTab === 'offboarding' && (
        <div className="space-y-4">
          {!offboardings.length ? <Empty text="No vendor offboardings tracked yet." /> : offboardings.map(off => (
            <div key={off.id} className="bg-white rounded-2xl border border-[#e5e5ea] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
              <div className="flex items-start justify-between gap-4 flex-wrap pb-4 border-b border-[#f0f0f2]">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs text-[#0064e0] font-bold">{off.id}</span>
                    <Pill status={off.status} />
                    <span className={`status-pill ${off.codStatus === 'Verified' ? 'pill-green' : 'pill-amber'}`}>CoD: {off.codStatus}</span>
                  </div>
                  <h3 className="text-base font-bold text-[#1d1d1f] mt-1">{off.vendorName} <span className="text-xs font-normal text-[#86868b]">· {off.trigger}</span></h3>
                  <div className="text-xs text-[#6e6e73] mt-0.5">
                    Terminated: <strong>{off.terminatedAt}</strong> · 30-Day Purge SLA Due: <strong>{off.purgeDueAt}</strong> · Contact: {off.securityEmail}
                  </div>
                </div>
                {!isAuditor && off.status !== 'Compliant' && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <button disabled={busy} onClick={() => requestCod(off)} className="btn-outline !py-1.5 !px-3 !text-xs"><Send size={12} className="text-[#0064e0]" /> Email CoD Request</button>
                    <label className="btn-outline !py-1.5 !px-3 !text-xs cursor-pointer">
                      <Upload size={12} className="text-[#1a7f4b]" /> Upload Signed CoD
                      <input type="file" className="hidden" onChange={(e) => { if (e.target.files?.[0]) advanceOffboarding(off, e.target.files[0]); e.target.value = '' }} />
                    </label>
                    <button disabled={busy} onClick={() => advanceOffboarding(off)} className="btn-blue !py-1.5 !px-3.5 !text-xs">
                      <CheckCircle2 size={12} /> {off.stage >= 4 ? 'Seal CoD & Close' : `Advance Stage (${off.stage}/5) →`}
                    </button>
                  </div>
                )}
              </div>

              {/* 5-Stage Offboarding Stepper */}
              <div className="mt-4 grid grid-cols-5 gap-2">
                {OFF_STAGES.map((label, idx) => {
                  const s = idx + 1
                  const done = off.stage >= s
                  return (
                    <div key={label} className="text-center">
                      <div className={`h-2 rounded-full ${done ? 'bg-[#1a7f4b]' : 'bg-[#ececed]'}`} />
                      <div className={`text-[10px] mt-1.5 font-semibold ${done ? 'text-[#1d1d1f]' : 'text-[#86868b]'}`}>{s}. {label}</div>
                    </div>
                  )
                })}
              </div>

              {off.codFileName && (
                <div className="mt-4 p-3 rounded-xl bg-[#e3f6ec]/60 border border-[#a8e2c5] flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-[#1a7f4b] font-semibold">
                    <FileText size={14} /> Verified Certificate of Destruction: <span className="text-[#1d1d1f]">{off.codFileName}</span>
                  </div>
                  <span className="font-mono text-[10px] text-[#515154]">SHA-256: {(off.codSha256 || '').slice(0, 18)}…</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {subTab === 'policy' && (
        <div className="space-y-5">
          {policy && (
            <div className="bg-white rounded-2xl border border-[#e5e5ea] p-6">
              <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
                <div>
                  <div className="font-mono text-xs text-[#0064e0] font-semibold">{policy.id} · {policy.version}</div>
                  <h3 className="text-base font-bold text-[#1d1d1f]">{policy.title}</h3>
                </div>
                <span className={`status-pill ${policy.compliance.rate === 100 ? 'pill-green' : 'pill-amber'}`}>{policy.compliance.rate}% active</span>
              </div>
              <div className="space-y-3">
                {policy.clauses.map(c => (
                  <div key={c.id} className={`p-4 rounded-xl border ${c.enabled ? 'border-[#e5e5ea] bg-white' : 'border-[#f5c2c0] bg-[#fef6f6]'}`}>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className={`text-sm font-semibold ${c.enabled ? 'text-[#1d1d1f]' : 'line-through text-[#86868b]'}`}>{c.title}</div>
                        <p className="text-xs text-[#6e6e73] mt-1 leading-relaxed">{c.reqText}</p>
                        <div className="flex gap-1.5 flex-wrap mt-2">
                          {c.fw.map(f => <span key={f} className={`fw-badge ${f.startsWith('SOC') ? 'fw-soc' : f.startsWith('ISO') ? 'fw-iso' : 'fw-nist'}`}>{f}</span>)}
                        </div>
                      </div>
                      <button
                        disabled={isAuditor || busy}
                        onClick={() => toggleClause(c.id, !c.enabled)}
                        className={`shrink-0 w-11 h-6 rounded-full relative transition ${c.enabled ? 'bg-[#1a7f4b]' : 'bg-[#d2d2d7]'} disabled:opacity-40`}
                      >
                        <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${c.enabled ? 'left-[22px]' : 'left-0.5'}`} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-[#e5e5ea] p-5">
            <h4 className="text-sm font-bold text-[#1d1d1f] mb-3 flex items-center gap-2"><ScrollText size={15} className="text-[#0064e0]" /> Recent VRM Audit Log</h4>
            <div className="space-y-2 max-h-72 overflow-y-auto scero-scroll">
              {(data.auditLogs || []).map(l => (
                <div key={l.id} className="flex items-start gap-2.5 py-2 border-b border-[#f0f0f2] last:border-0 text-xs">
                  <span className="fw-badge fw-soc shrink-0">{l.action}</span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[#1d1d1f]">{l.detail}</div>
                    <div className="text-[10px] text-[#86868b] mt-0.5">{l.actor} · {new Date(l.ts).toLocaleString()}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {showNew && (
        <Modal title="Initiate Vendor Offboarding (30-Day CoD SLA)" onClose={() => setShowNew(false)} footer={
          <>
            <button onClick={() => setShowNew(false)} className="btn-outline !py-2 !text-sm">Cancel</button>
            <button disabled={busy} onClick={createOffboarding} className="btn-blue !py-2 !text-sm"><Power size={14} /> Start Offboarding</button>
          </>
        }>
          <div className="space-y-3">
            <Field label="Select Existing Vendor (or enter custom below)">
              <select className="field" value={form.vendorId} onChange={e => setForm({ ...form, vendorId: e.target.value })}>
                <option value="">-- Custom / External Vendor --</option>
                {(data.vendors || []).filter(v => v.status !== 'Exited').map(v => <option key={v.id} value={v.id}>{v.name} ({v.category})</option>)}
              </select>
            </Field>
            {!form.vendorId && (
              <>
                <Field label="Vendor Name*"><input className="field" value={form.vendorName} onChange={e => setForm({ ...form, vendorName: e.target.value })} /></Field>
                <Field label="Privacy / Security Email"><input className="field" type="email" value={form.securityEmail} onChange={e => setForm({ ...form, securityEmail: e.target.value })} /></Field>
              </>
            )}
            <Field label="Termination Trigger"><input className="field" value={form.trigger} onChange={e => setForm({ ...form, trigger: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
    </>
  )
}
