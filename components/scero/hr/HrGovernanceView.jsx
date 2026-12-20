'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import {
  ShieldCheck, UserCog, ScrollText, Power, BookMarked, Plus, Check,
  AlertTriangle, CheckCircle2, ArrowRight, Clock, ClipboardCheck, X, ExternalLink, Scale,
} from 'lucide-react'
import { Header, Metrics, Pill, Modal, Field, Tabs } from '@/components/scero/ui'
import { HR_DEPARTMENTS } from '@/lib/scero/hrCatalog'

const OFFBOARD_STAGES = ['Exit Notice', 'Asset Return', 'Access Revoke', 'Data Handover', 'Final Sign-off']

/* ============================================================================
   1. DEDICATED OFFBOARDING PIPELINE (HR-07)
   ============================================================================ */
export function HrOffboardingView({ data, api, reload, isAuditor }) {
  const [showOffModal, setShowOffModal] = useState(false)
  const [busy, setBusy] = useState(false)
  const [offForm, setOffForm] = useState({ empId: data.employees[0]?.id || '', empName: '', department: 'Engineering', trigger: 'Resignation', exitDate: '' })

  const inProgress = data.offboardings.filter(o => o.status !== 'Compliant').length
  const completed = data.offboardings.filter(o => o.status === 'Compliant').length

  const createOffboarding = async () => {
    const emp = data.employees.find(e => e.id === offForm.empId)
    const empName = offForm.empName.trim() || emp?.name
    if (!empName) { toast.error('Select or enter employee'); return }
    setBusy(true)
    try {
      await api('/hr/offboarding', { method: 'POST', body: JSON.stringify({ ...offForm, empName, department: emp?.department || offForm.department }) })
      toast.warning(`Offboarding started for ${empName} (24h revocation SLA active)`)
      setShowOffModal(false)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const advanceOffboarding = async (off) => {
    try {
      await api(`/hr/offboarding/${off.id}`, { method: 'PUT', body: JSON.stringify({ stage: off.stage + 1 }) })
      toast.success(`${off.empName} advanced to stage ${Math.min(5, off.stage + 1)}/5`)
      await reload()
    } catch (e) { toast.error(e.message) }
  }

  return (
    <>
      <Header
        icon={Power}
        title="Offboarding Pipeline"
        sub="5-stage employee separation workflow enforcing 24-hour SSO/token revocation, laptop return, and data handover (Clause HR-07)."
        right={!isAuditor && <button onClick={() => setShowOffModal(true)} className="btn-blue !py-2 !px-4 !text-xs"><Power size={14} /> Start Offboarding</button>}
      />

      <Metrics items={[
        { label: 'Active Separations', value: inProgress, color: inProgress ? 'text-[#b76e00]' : 'text-[#1d1d1f]', icon: Clock },
        { label: 'Completed Cleanly', value: completed, color: 'text-[#1a7f4b]', icon: CheckCircle2 },
        { label: 'Revocation SLA', value: '24 hrs', color: 'text-[#0064e0]', icon: ShieldCheck },
        { label: 'Total Records', value: data.offboardings.length, icon: ScrollText },
      ]} />

      <div className="space-y-4">
        {data.offboardings.map(o => (
          <div key={o.id} className="card-plain bg-white rounded-2xl p-5">
            <div className="flex items-start justify-between gap-4 flex-wrap pb-4 border-b border-[#f0f0f2]">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs text-[#0064e0] font-semibold">{o.id}</span>
                  <span className="font-bold text-sm text-[#1d1d1f]">{o.empName}</span>
                  <Pill status={o.status} />
                </div>
                <div className="text-xs text-[#86868b] mt-1">{o.department} · Trigger: {o.trigger} · Exit Date: {o.exitDate} · 24h Revocation SLA: <strong>{o.slaHours}</strong></div>
              </div>
              {!isAuditor && o.stage < 5 && (
                <button onClick={() => advanceOffboarding(o)} className="btn-blue !py-1.5 !px-3.5 !text-xs">
                  Complete Stage {o.stage} <ArrowRight size={12} />
                </button>
              )}
            </div>
            <div className="mt-4 grid grid-cols-5 gap-2">
              {OFFBOARD_STAGES.map((lbl, idx) => {
                const done = idx + 1 <= o.stage
                return (
                  <div key={lbl} className="text-center">
                    <div className={`h-2 rounded-full mb-1.5 ${done ? 'bg-[#1a7f4b]' : 'bg-[#ececed]'}`} />
                    <div className={`text-[11px] font-medium ${done ? 'text-[#1d1d1f]' : 'text-[#86868b]'}`}>{lbl}</div>
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      {showOffModal && (
        <Modal title="Start 24-Hour Offboarding Pipeline" onClose={() => setShowOffModal(false)} footer={<><button onClick={() => setShowOffModal(false)} className="btn-outline !py-2 !text-sm">Cancel</button><button disabled={busy} onClick={createOffboarding} className="btn-blue !py-2 !text-sm">Initiate Offboarding</button></>}>
          <div className="space-y-3">
            <Field label="Select Active Employee"><select className="field" value={offForm.empId} onChange={e => setOffForm({ ...offForm, empId: e.target.value })}>{data.employees.filter(e => e.status === 'Active').map(e => <option key={e.id} value={e.id}>{e.name} ({e.department})</option>)}</select></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Trigger"><select className="field" value={offForm.trigger} onChange={e => setOffForm({ ...offForm, trigger: e.target.value })}><option>Resignation</option><option>Contract End</option><option>Termination</option><option>Internship Completion</option></select></Field>
              <Field label="Exit Date"><input type="date" className="field" value={offForm.exitDate} onChange={e => setOffForm({ ...offForm, exitDate: e.target.value })} /></Field>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}

/* ============================================================================
   2. DEDICATED HR GOVERNANCE (Role Changes HR-06 & Disciplinary Ledger)
   ============================================================================ */
export function HrGovernanceView({ data, api, reload, isAuditor }) {
  const [subTab, setSubTab] = useState('rolechange') // rolechange | disciplinary
  const [showRoleModal, setShowRoleModal] = useState(false)
  const [showDiscModal, setShowDiscModal] = useState(false)
  const [busy, setBusy] = useState(false)

  const [rcForm, setRcForm] = useState({ empId: data.employees[0]?.id || '', toRole: '', department: 'Engineering', effectiveDate: '', notes: '' })
  const [discForm, setDiscForm] = useState({ subject: '', type: 'Acceptable Use Violation', severity: 'Low', outcome: 'Written Warning' })

  const createRoleChange = async () => {
    if (!rcForm.empId || !rcForm.toRole.trim()) { toast.error('Select employee and new role'); return }
    setBusy(true)
    try {
      await api('/hr/role-changes', { method: 'POST', body: JSON.stringify(rcForm) })
      toast.success('Role change & RBAC recertification logged (Clause HR-06)')
      setShowRoleModal(false)
      setRcForm({ empId: data.employees[0]?.id || '', toRole: '', department: 'Engineering', effectiveDate: '', notes: '' })
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const approveRoleChange = async (id) => {
    try {
      await api(`/hr/role-changes/${id}/approve`, { method: 'POST' })
      toast.success('RBAC recertification approved & employee title updated')
      await reload()
    } catch (e) { toast.error(e.message) }
  }

  const createDisciplinary = async () => {
    if (!discForm.subject.trim() || !discForm.type.trim()) { toast.error('Subject and type required'); return }
    setBusy(true)
    try {
      await api('/hr/disciplinary', { method: 'POST', body: JSON.stringify(discForm) })
      toast.success('Disciplinary entry recorded to immutable ledger')
      setShowDiscModal(false)
      setDiscForm({ subject: '', type: 'Acceptable Use Violation', severity: 'Low', outcome: 'Written Warning' })
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const pendingRecert = data.roleChanges.filter(r => r.recertStatus === 'Pending').length

  return (
    <>
      <Header
        icon={Scale}
        title="HR Governance"
        sub="Role change RBAC recertification (Clause HR-06) and immutable disciplinary & policy-enforcement ledger."
      />

      <Metrics items={[
        { label: 'Role Transitions', value: data.roleChanges.length, icon: UserCog },
        { label: 'Pending RBAC Recert', value: pendingRecert, color: pendingRecert ? 'text-[#b76e00]' : 'text-[#1a7f4b]', icon: Clock },
        { label: 'Disciplinary Records', value: data.disciplinary.length, icon: ScrollText },
        { label: 'Open Investigations', value: data.disciplinary.filter(d => d.status !== 'Closed' && d.status !== 'Resolved').length, color: 'text-[#0064e0]', icon: AlertTriangle },
      ]} />

      <Tabs
        value={subTab}
        onChange={setSubTab}
        tabs={[
          ['rolechange', 'Role Changes & Transfers (HR-06)', pendingRecert],
          ['disciplinary', 'Disciplinary Ledger', data.disciplinary.length],
        ]}
      />

      {subTab === 'rolechange' && (
        <>
          <div className="flex justify-end mb-4">
            {!isAuditor && <button onClick={() => setShowRoleModal(true)} className="btn-blue !py-2 !px-4 !text-xs"><Plus size={14} /> Log Role Transition</button>}
          </div>
          <div className="card-plain bg-white rounded-2xl overflow-hidden">
            <div className="overflow-x-auto scero-scroll">
              <table className="tbl">
                <thead><tr><th>Employee</th><th>Previous Role</th><th>New Role</th><th>Effective</th><th>RBAC Recert</th><th className="!text-right">Action</th></tr></thead>
                <tbody>
                  {data.roleChanges.map(r => (
                    <tr key={r.id}>
                      <td><div className="font-semibold text-[#1d1d1f]">{r.empName}</div><div className="text-[11px] text-[#86868b] font-mono">{r.id}</div></td>
                      <td className="text-xs text-[#6e6e73]">{r.fromRole}</td>
                      <td className="text-xs font-semibold text-[#1d1d1f]">{r.toRole}</td>
                      <td className="text-xs">{r.effectiveDate}</td>
                      <td><Pill status={r.recertStatus} /></td>
                      <td className="text-right">
                        {!isAuditor && r.recertStatus === 'Pending' ? (
                          <button onClick={() => approveRoleChange(r.id)} className="btn-blue !py-1 !px-3 !text-[11px]"><Check size={11} /> Approve & Sync</button>
                        ) : <span className="text-xs text-[#1a7f4b] font-medium">Recertified</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {subTab === 'disciplinary' && (
        <>
          <div className="flex justify-end mb-4">
            {!isAuditor && <button onClick={() => setShowDiscModal(true)} className="btn-blue !py-2 !px-4 !text-xs"><Plus size={14} /> Log Incident</button>}
          </div>
          <div className="card-plain bg-white rounded-2xl overflow-hidden">
            <div className="overflow-x-auto scero-scroll">
              <table className="tbl">
                <thead><tr><th>ID</th><th>Subject</th><th>Policy Violation</th><th>Severity</th><th>Outcome</th><th>Date</th><th>Status</th></tr></thead>
                <tbody>
                  {data.disciplinary.map(d => (
                    <tr key={d.id}>
                      <td className="font-mono text-xs text-[#0064e0]">{d.id}</td>
                      <td className="font-semibold text-[#1d1d1f]">{d.subject}</td>
                      <td>{d.type}</td>
                      <td><Pill status={d.severity} /></td>
                      <td className="text-xs text-[#515154]">{d.outcome}</td>
                      <td className="text-xs text-[#86868b]">{d.date}</td>
                      <td><Pill status={d.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {showRoleModal && (
        <Modal title="Log Role Change & Trigger RBAC Recertification" onClose={() => setShowRoleModal(false)} footer={<><button onClick={() => setShowRoleModal(false)} className="btn-outline !py-2 !text-sm">Cancel</button><button disabled={busy} onClick={createRoleChange} className="btn-blue !py-2 !text-sm">Submit</button></>}>
          <div className="space-y-3">
            <Field label="Employee*"><select className="field" value={rcForm.empId} onChange={e => setRcForm({ ...rcForm, empId: e.target.value })}>{data.employees.map(e => <option key={e.id} value={e.id}>{e.name} — {e.role}</option>)}</select></Field>
            <Field label="New Role Title*"><input className="field" value={rcForm.toRole} onChange={e => setRcForm({ ...rcForm, toRole: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Department"><select className="field" value={rcForm.department} onChange={e => setRcForm({ ...rcForm, department: e.target.value })}>{HR_DEPARTMENTS.map(d => <option key={d}>{d}</option>)}</select></Field>
              <Field label="Effective Date"><input type="date" className="field" value={rcForm.effectiveDate} onChange={e => setRcForm({ ...rcForm, effectiveDate: e.target.value })} /></Field>
            </div>
            <Field label="Recertification Notes"><textarea className="field !h-20 resize-none" value={rcForm.notes} onChange={e => setRcForm({ ...rcForm, notes: e.target.value })} /></Field>
          </div>
        </Modal>
      )}

      {showDiscModal && (
        <Modal title="Log Disciplinary Entry" onClose={() => setShowDiscModal(false)} footer={<><button onClick={() => setShowDiscModal(false)} className="btn-outline !py-2 !text-sm">Cancel</button><button disabled={busy} onClick={createDisciplinary} className="btn-blue !py-2 !text-sm">Record Entry</button></>}>
          <div className="space-y-3">
            <Field label="Subject*"><input className="field" placeholder="Employee name or ID" value={discForm.subject} onChange={e => setDiscForm({ ...discForm, subject: e.target.value })} /></Field>
            <Field label="Violation Type*"><input className="field" value={discForm.type} onChange={e => setDiscForm({ ...discForm, type: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Severity"><select className="field" value={discForm.severity} onChange={e => setDiscForm({ ...discForm, severity: e.target.value })}><option>Low</option><option>Medium</option><option>High</option></select></Field>
              <Field label="Outcome"><input className="field" value={discForm.outcome} onChange={e => setDiscForm({ ...discForm, outcome: e.target.value })} /></Field>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}

/* ============================================================================
   3. DEDICATED HR POLICIES (Master POL-HR-01 Document & Clause Scope Toggles)
   ============================================================================ */
export function HrPoliciesView({ data, api, reload, isAuditor }) {
  const hrPolicy = data.policies?.[0] || null

  const toggleClause = async (clauseId, enabled) => {
    if (!hrPolicy || isAuditor) return
    try {
      const res = await api(`/policies/${hrPolicy.id}/clauses/${clauseId}/toggle`, { method: 'POST', body: JSON.stringify({ enabled }) })
      toast[enabled ? 'success' : 'warning'](enabled ? 'Policy clause enabled in scope' : 'Policy clause carved out', {
        description: `${res.policy.compliance.enabled}/${res.policy.compliance.total} clauses active · audit logged`,
      })
      await reload()
    } catch (e) { toast.error(e.message) }
  }

  if (!hrPolicy) {
    return <div className="text-sm text-[#86868b] py-12 text-center">No HR policy document found for this organization.</div>
  }

  return (
    <>
      <Header
        icon={BookMarked}
        title="HR Policies"
        sub={`${hrPolicy.id} · ${hrPolicy.title}. Manage approved HR policy clauses, framework mappings, and scope carve-outs.`}
      />

      <Metrics items={[
        { label: 'Policy ID', value: hrPolicy.id, icon: BookMarked },
        { label: 'Version', value: hrPolicy.version, icon: ScrollText },
        { label: 'Clauses In Scope', value: `${hrPolicy.compliance.enabled}/${hrPolicy.compliance.total}`, color: 'text-[#0064e0]', icon: CheckCircle2 },
        { label: 'Audit Carve-Outs', value: hrPolicy.compliance.disabled, color: hrPolicy.compliance.disabled ? 'text-[#b76e00]' : 'text-[#1d1d1f]', icon: AlertTriangle },
      ]} />

      <div className="card-plain bg-white rounded-2xl p-5 mb-5">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs mb-4">
          <div className="card-flat p-3 rounded-xl"><div className="text-[10px] uppercase text-[#86868b] font-semibold">Effective Date</div><div className="font-semibold text-[#1d1d1f] mt-0.5">{hrPolicy.effectiveDate}</div></div>
          <div className="card-flat p-3 rounded-xl"><div className="text-[10px] uppercase text-[#86868b] font-semibold">Policy Owner</div><div className="font-semibold text-[#1d1d1f] mt-0.5">{hrPolicy.owner}</div></div>
          <div className="card-flat p-3 rounded-xl"><div className="text-[10px] uppercase text-[#86868b] font-semibold">Scope</div><div className="font-semibold text-[#1d1d1f] mt-0.5">{hrPolicy.scope}</div></div>
          <div className="card-flat p-3 rounded-xl"><div className="text-[10px] uppercase text-[#86868b] font-semibold">Review Cadence</div><div className="font-semibold text-[#0064e0] mt-0.5">Semi-Annual (6 mo)</div></div>
        </div>
        <p className="text-sm text-[#515154] leading-relaxed">{hrPolicy.overviewText}</p>
      </div>

      <div className="space-y-3">
        {hrPolicy.clauses.map(c => (
          <div key={c.id} className={`card-plain p-4 rounded-2xl ${c.enabled ? 'clause-active bg-white' : 'clause-disabled'}`}>
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-bold text-[#0064e0]">{c.id}</span>
                  <span className={`font-semibold text-sm ${c.enabled ? 'text-[#1d1d1f]' : 'clause-strike'}`}>{c.title}</span>
                  <Pill status={!c.enabled ? 'Carved-Out' : 'In Scope'} />
                </div>
                <p className={`text-xs mt-1.5 leading-relaxed ${c.enabled ? 'text-[#6e6e73]' : 'clause-strike'}`}>{c.reqText}</p>
                {!c.enabled && (
                  <div className="mt-2 text-[11px] text-[#c0392b] flex items-center gap-1.5">
                    <AlertTriangle size={12} /> Audit carve-out active — excluded from HR Compliance and Compliance Hub scoring.
                  </div>
                )}
                <div className="flex gap-1.5 flex-wrap mt-2.5">
                  {(c.fw || []).map(f => <span key={f} className={`fw-badge ${f.startsWith('SOC') ? 'fw-soc' : f.startsWith('ISO') ? 'fw-iso' : 'fw-nist'}`}>{f}</span>)}
                </div>
              </div>
              <button
                disabled={isAuditor}
                title={c.enabled ? 'Carve out clause' : 'Enable clause in policy scope'}
                onClick={() => toggleClause(c.id, !c.enabled)}
                className={`shrink-0 w-11 h-6 rounded-full relative transition ${c.enabled ? 'bg-[#1a7f4b]' : 'bg-[#d2d2d7]'} disabled:opacity-40`}
              >
                <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${c.enabled ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

/* ============================================================================
   4. DEDICATED HR COMPLIANCE (6-Month Semi-Annual Control Certification)
      Distinct from platform-wide Compliance Hub, yet synced in real time!
   ============================================================================ */
export function HrComplianceView({ data, api, reload, isAuditor }) {
  const [selControl, setSelControl] = useState(null)
  const [reviewNotes, setReviewNotes] = useState('')
  const [busy, setBusy] = useState(false)

  const controls = data.hrControls || []
  const comp = data.hrCompliance || {
    total: controls.length,
    passed: controls.filter(c => c.enabled && c.reviewStatus === 'Passed').length,
    pendingReview: controls.filter(c => c.enabled && (!c.reviewStatus || c.reviewStatus === 'Pending Review')).length,
    inReview: controls.filter(c => c.enabled && c.reviewStatus === 'In Review').length,
    needsEvidence: controls.filter(c => c.enabled && c.reviewStatus === 'Needs Evidence').length,
    disabled: controls.filter(c => !c.enabled).length,
    rate: 0,
  }

  const openControl = (c) => {
    setSelControl(c)
    setReviewNotes(c.reviewNotes || '')
  }

  const submitReview = async (nextStatus) => {
    if (!selControl) return
    setBusy(true)
    try {
      const res = await api(`/controls/${selControl.id}/review`, {
        method: 'POST',
        body: JSON.stringify({ reviewStatus: nextStatus, reviewNotes }),
      })
      toast.success(`HR Control ${selControl.id} marked "${nextStatus}"`, {
        description: `Synced with Unified Compliance Hub · Next 6-month review due ${res.control.nextReviewDue}`,
      })
      setSelControl(prev => prev ? { ...prev, ...res.control } : null)
      await reload()
    } catch (e) {
      toast.error('Review update failed', { description: e.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Header
        icon={ClipboardCheck}
        title="HR Compliance"
        sub="Dedicated HR control verification (HR-01 to HR-07). Controls start as Pending Review on a semi-annual (6-month) review cycle and sync directly to the platform-wide Compliance Hub."
        right={
          <a href="/modules/hub/" target="_blank" rel="noopener noreferrer" className="btn-outline !py-2 !px-3.5 !text-xs">
            <ExternalLink size={13} /> Open Global Compliance Hub
          </a>
        }
      />

      <Metrics items={[
        { label: 'Certified HR Controls', value: `${comp.passed}/${comp.total}`, color: comp.passed === comp.total && comp.total > 0 ? 'text-[#1a7f4b]' : 'text-[#0064e0]', icon: CheckCircle2 },
        { label: 'Pending 6-Mo Review', value: (comp.pendingReview || 0) + (comp.inReview || 0), color: ((comp.pendingReview || 0) + (comp.inReview || 0)) > 0 ? 'text-[#b76e00]' : 'text-[#1a7f4b]', icon: Clock },
        { label: 'Needs Evidence', value: comp.needsEvidence || 0, color: (comp.needsEvidence || 0) > 0 ? 'text-[#c0392b]' : 'text-[#1d1d1f]', icon: AlertTriangle },
        { label: 'HR Compliance Rate', value: `${comp.rate}%`, color: comp.rate >= 80 ? 'text-[#1a7f4b]' : 'text-[#b76e00]', icon: ShieldCheck },
      ]} />

      {/* Semi-Annual Cadence Notice Banner */}
      <div className="card-flat p-4 rounded-2xl mb-5 flex items-center justify-between gap-3 flex-wrap text-xs">
        <div className="flex items-center gap-2.5 text-[#515154]">
          <Clock size={15} className="text-[#0064e0] shrink-0" />
          <span>
            <strong className="text-[#1d1d1f]">Semi-Annual Review Policy:</strong> HR controls are not pre-marked as passing on initial onboarding. Click any control below to inspect evidence and certify its 6-month review.
          </span>
        </div>
        <span className="status-pill pill-blue">Cadence: Every 6 Months</span>
      </div>

      <div className="card-plain bg-white rounded-2xl overflow-hidden">
        <div className="overflow-x-auto scero-scroll">
          <table className="tbl">
            <thead>
              <tr>
                <th>Control</th>
                <th>Requirement</th>
                <th>Frameworks</th>
                <th>Last Reviewed</th>
                <th>Next 6-Mo Due</th>
                <th>Status</th>
                <th className="!text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {controls.map(c => (
                <tr key={c.id} className="clickable" onClick={() => openControl(c)}>
                  <td className="font-mono text-xs font-bold text-[#0064e0]">{c.id}</td>
                  <td>
                    <div className="font-semibold text-[#1d1d1f] text-xs">{c.title}</div>
                    <div className="text-[11px] text-[#86868b] line-clamp-1 max-w-md">{c.reqText}</div>
                  </td>
                  <td>
                    <div className="flex gap-1 flex-wrap max-w-[200px]">
                      {(c.frameworks || []).map(f => <span key={f} className={`fw-badge ${f.startsWith('SOC') ? 'fw-soc' : f.startsWith('ISO') ? 'fw-iso' : 'fw-nist'}`}>{f}</span>)}
                    </div>
                  </td>
                  <td className="text-xs font-mono text-[#6e6e73]">{c.lastReviewedAt || 'Not reviewed'}</td>
                  <td className="text-xs font-mono text-[#6e6e73]">{c.nextReviewDue || '—'}</td>
                  <td><Pill status={c.status} /></td>
                  <td className="text-right" onClick={e => e.stopPropagation()}>
                    <button onClick={() => openControl(c)} className="btn-outline !py-1 !px-2.5 !text-[11px]">
                      {isAuditor ? 'Inspect' : 'Review'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* SEMI-ANNUAL HR CONTROL REVIEW DRAWER */}
      {selControl && (
        <>
          <div className="drill-overlay" onClick={() => setSelControl(null)} />
          <aside className="drill-panel scero-scroll">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-[#e5e5ea] sticky top-0 bg-white/95 backdrop-blur z-10">
              <div className={`w-9 h-9 rounded-xl ${selControl.status === 'Passed' ? 'grad-emerald' : 'grad-blue'} flex items-center justify-center shrink-0`}>
                <ClipboardCheck size={16} className="text-white" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wide text-[#86868b] font-semibold">HR Control · {selControl.id}</div>
                <div className="font-semibold text-[#1d1d1f] truncate">{selControl.title}</div>
              </div>
              <button onClick={() => setSelControl(null)} className="ml-auto text-[#86868b] hover:text-[#1d1d1f]"><X size={18} /></button>
            </div>

            <div className="p-5 space-y-5">
              <div className="flex items-center gap-2 flex-wrap">
                <Pill status={selControl.status} />
                {(selControl.frameworks || []).map(f => <span key={f} className={`fw-badge ${f.startsWith('SOC') ? 'fw-soc' : f.startsWith('ISO') ? 'fw-iso' : 'fw-nist'}`}>{f}</span>)}
              </div>

              <div>
                <div className="field-label">Control Requirement</div>
                <p className="text-sm text-[#424245] leading-relaxed card-plain p-3.5 rounded-xl bg-white">{selControl.reqText}</p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="card-flat p-3 rounded-xl"><div className="text-[10px] uppercase text-[#86868b] font-semibold">Review Cadence</div><div className="font-semibold text-[#1d1d1f] mt-0.5">{selControl.reviewCadence || 'Semi-Annual (6 months)'}</div></div>
                <div className="card-flat p-3 rounded-xl"><div className="text-[10px] uppercase text-[#86868b] font-semibold">Next Review Due</div><div className="font-mono text-[#1d1d1f] mt-0.5">{selControl.nextReviewDue || '—'}</div></div>
                <div className="card-flat p-3 rounded-xl"><div className="text-[10px] uppercase text-[#86868b] font-semibold">Last Reviewed</div><div className="font-mono text-[#1d1d1f] mt-0.5">{selControl.lastReviewedAt || 'Not yet reviewed'}</div></div>
                <div className="card-flat p-3 rounded-xl"><div className="text-[10px] uppercase text-[#86868b] font-semibold">Reviewer</div><div className="text-[#1d1d1f] mt-0.5">{selControl.reviewedBy || 'Awaiting sign-off'}</div></div>
              </div>

              {!isAuditor && selControl.enabled && (
                <div className="card-flat p-4 rounded-2xl space-y-3">
                  <div className="text-sm font-semibold text-[#1d1d1f]">Conduct 6-Month Compliance Review</div>
                  <p className="text-xs text-[#6e6e73]">
                    Changes here are logged to the immutable audit trail and immediately update the global Compliance Hub.
                  </p>
                  <textarea
                    className="field !h-24 resize-none text-xs"
                    placeholder="Document evidence reviewed (e.g., BGV packets verified for Q2 hires, signed NDAs archived, exit revocations audited within 24h)…"
                    value={reviewNotes}
                    onChange={e => setReviewNotes(e.target.value)}
                  />
                  <div className="flex flex-wrap gap-2">
                    <button disabled={busy} onClick={() => submitReview('Passed')} className="btn-blue !py-2 !px-3.5 !text-xs">
                      <CheckCircle2 size={13} /> Certify Passed (6 mo)
                    </button>
                    <button disabled={busy} onClick={() => submitReview('In Review')} className="btn-outline !py-2 !px-3 !text-xs">
                      Mark In Review
                    </button>
                    <button disabled={busy} onClick={() => submitReview('Needs Evidence')} className="px-3 py-2 rounded-full text-xs font-semibold bg-[#fdeceb] text-[#c0392b] hover:opacity-90">
                      Needs Evidence
                    </button>
                    {selControl.reviewStatus !== 'Pending Review' && (
                      <button disabled={busy} onClick={() => submitReview('Pending Review')} className="btn-outline !py-2 !px-3 !text-xs">
                        Reset to Pending
                      </button>
                    )}
                  </div>
                </div>
              )}

              {!selControl.enabled && (
                <div className="p-4 rounded-xl bg-[#fdeceb] border border-[#f5c2c0] text-xs text-[#c0392b]">
                  This control is currently carved out in <strong>HR Policies</strong>. Re-enable it in HR Policies to include it in the 6-month compliance review cycle.
                </div>
              )}
            </div>
          </aside>
        </>
      )}
    </>
  )
}
