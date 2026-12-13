'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import {
  ShieldCheck, UserCog, ScrollText, Power, BookMarked, Plus, Check,
  AlertTriangle, CheckCircle2, ArrowRight,
} from 'lucide-react'
import { Header, Metrics, Pill, Modal, Field, Tabs } from '@/components/scero/ui'
import { HR_DEPARTMENTS } from '@/lib/scero/hrCatalog'

const OFFBOARD_STAGES = ['Exit Notice', 'Asset Return', 'Access Revoke', 'Data Handover', 'Final Sign-off']

export function HrGovernanceView({ data, api, reload, isAuditor, initialTab = 'rolechange' }) {
  const [subTab, setSubTab] = useState(initialTab) // rolechange | offboarding | disciplinary | policy
  const [showRoleModal, setShowRoleModal] = useState(false)
  const [showDiscModal, setShowDiscModal] = useState(false)
  const [showOffModal, setShowOffModal] = useState(false)
  const [busy, setBusy] = useState(false)

  const [rcForm, setRcForm] = useState({ empId: data.employees[0]?.id || '', toRole: '', department: 'Engineering', effectiveDate: '', notes: '' })
  const [discForm, setDiscForm] = useState({ subject: '', type: 'Acceptable Use Violation', severity: 'Low', outcome: 'Written Warning' })
  const [offForm, setOffForm] = useState({ empId: data.employees[0]?.id || '', empName: '', department: 'Engineering', trigger: 'Resignation', exitDate: '' })

  const hrPolicy = data.policies?.[0] || null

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

  const toggleClause = async (clauseId, enabled) => {
    if (!hrPolicy || isAuditor) return
    try {
      const res = await api(`/policies/${hrPolicy.id}/clauses/${clauseId}/toggle`, { method: 'POST', body: JSON.stringify({ enabled }) })
      toast[enabled ? 'success' : 'warning'](enabled ? 'Clause activated' : 'Clause carved out', { description: `HR compliance now ${res.policy.compliance.rate}% · audit logged` })
      await reload()
    } catch (e) { toast.error(e.message) }
  }

  return (
    <>
      <Header
        icon={ShieldCheck}
        title="HR Governance, Lifecycle & Compliance"
        sub="Role change RBAC recertification (HR-06), 24-hour exit revocation offboarding (HR-07), disciplinary ledger and live HR policy controls."
      />

      <Tabs
        value={subTab}
        onChange={setSubTab}
        tabs={[
          ['rolechange', 'Role Changes (HR-06)', data.roleChanges.filter(r => r.recertStatus === 'Pending').length],
          ['offboarding', 'Offboarding (HR-07)', data.offboardings.filter(o => o.status !== 'Compliant').length],
          ['disciplinary', 'Disciplinary Ledger'],
          ['policy', `HR Policy & Clauses (${hrPolicy?.compliance?.rate ?? 100}%)`],
        ]}
      />

      {/* ROLE CHANGES (HR-06) */}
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

      {/* OFFBOARDING PIPELINE (HR-07) */}
      {subTab === 'offboarding' && (
        <>
          <div className="flex justify-end mb-4">
            {!isAuditor && <button onClick={() => setShowOffModal(true)} className="btn-blue !py-2 !px-4 !text-xs"><Power size={14} /> Start Offboarding</button>}
          </div>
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
        </>
      )}

      {/* DISCIPLINARY LEDGER */}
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

      {/* LIVE HR POLICY & CLAUSE TELEMETRY */}
      {subTab === 'policy' && hrPolicy && (
        <div className="space-y-4">
          <Metrics items={[
            { label: 'Policy Version', value: hrPolicy.version, icon: BookMarked },
            { label: 'Active Controls', value: `${hrPolicy.compliance.enabled}/${hrPolicy.compliance.total}`, color: 'text-[#1a7f4b]', icon: CheckCircle2 },
            { label: 'Audit Carve-Outs', value: hrPolicy.compliance.disabled, color: hrPolicy.compliance.disabled ? 'text-[#b76e00]' : 'text-[#1d1d1f]', icon: AlertTriangle },
            { label: 'HR Compliance', value: `${hrPolicy.compliance.rate}%`, color: 'text-[#0064e0]', icon: ShieldCheck },
          ]} />
          <div className="space-y-3">
            {hrPolicy.clauses.map(c => (
              <div key={c.id} className={`card-plain p-4 rounded-2xl ${c.enabled ? 'clause-active bg-white' : 'clause-disabled'}`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className={`font-semibold text-sm ${c.enabled ? 'text-[#1d1d1f]' : 'clause-strike'}`}>{c.title}</div>
                    <p className={`text-xs mt-1.5 leading-relaxed ${c.enabled ? 'text-[#6e6e73]' : 'clause-strike'}`}>{c.reqText}</p>
                    <div className="flex gap-1.5 flex-wrap mt-2.5">
                      {c.fw.map(f => <span key={f} className={`fw-badge ${f.startsWith('SOC') ? 'fw-soc' : f.startsWith('ISO') ? 'fw-iso' : 'fw-nist'}`}>{f}</span>)}
                    </div>
                  </div>
                  <button
                    disabled={isAuditor}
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

      {/* MODALS */}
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
