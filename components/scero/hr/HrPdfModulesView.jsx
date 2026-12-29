'use client'

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  Users, Search, Download, Upload, Plus, CheckCircle2, AlertTriangle, Clock,
  X, UserMinus, Award, BookMarked, ShieldCheck, ArrowRight, Bell, Pencil,
  FileText, ExternalLink, Network, Camera, Check, Sparkles, Mail,
} from 'lucide-react'
import { Header, Metrics, Pill, Modal, Field, Empty } from '@/components/scero/ui'
import {
  HR_DEPARTMENTS,
  HR_CONTROLS_CATALOG,
  OFFBOARDING_TUNNEL_STEPS,
  PERFORMANCE_REVIEW_TUNNEL_STEPS,
  ORG_CHART_TUNNEL_STEPS,
  HR_POLICY_TUNNEL_STEPS,
  HR_COMPLIANCE_TUNNEL_STEPS,
} from '@/lib/scero/hrCatalog'
import { HrWorkflowTunnel } from './HrWorkflowTunnel'
import { HrOrgChartView } from './HrPeopleAndOrgView'

/* ============================================================================
   MODULE 1 · EMPLOYEE REGISTER (Slide 4 — 1 Master Record Every Module Reads From)
   ============================================================================ */
export function HrEmployeeRegisterView({ data, api, reload, onNewHire, onNavigate, isAuditor }) {
  const [search, setSearch] = useState('')
  const [dept, setDept] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [managerFilter, setManagerFilter] = useState('all')
  const [selRow, setSelRow] = useState(null)
  const [showAddEmp, setShowAddEmp] = useState(false)
  const [editEmp, setEditEmp] = useState(null)
  const [busy, setBusy] = useState(false)
  const [empForm, setEmpForm] = useState({
    name: '', email: '', role: '', department: 'Engineering',
    managerId: '', hireDate: new Date().toISOString().slice(0, 10),
    location: 'India (Hybrid)', employmentType: 'Full-Time', baseSalary: '90000', bgvStatus: 'Verified',
  })

  const saveNewEmployee = async () => {
    if (!empForm.name.trim() || !empForm.email.trim()) {
      toast.error('Employee name and work email are required')
      return
    }
    setBusy(true)
    try {
      await api('/hr/employees', { method: 'POST', body: JSON.stringify({ ...empForm, baseSalary: Number(empForm.baseSalary || 0) }) })
      toast.success(`Added ${empForm.name} to Employee Register`, { description: 'Synced with Org Chart, Payroll, Trainings & ServiceDesk directory.' })
      setShowAddEmp(false)
      setEmpForm({ name: '', email: '', role: '', department: 'Engineering', managerId: '', hireDate: new Date().toISOString().slice(0, 10), location: 'India (Hybrid)', employmentType: 'Full-Time', baseSalary: '90000', bgvStatus: 'Verified' })
      reload && (await reload())
    } catch (e) { toast.error('Could not add employee', { description: e.message }) }
    finally { setBusy(false) }
  }

  const saveEditEmployee = async () => {
    if (!editEmp?.id) return
    setBusy(true)
    try {
      await api(`/hr/employees/${editEmp.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: editEmp.name, email: editEmp.email, role: editEmp.role,
          department: editEmp.department, managerId: editEmp.managerId || null,
          location: editEmp.location, status: editEmp.status, bgvStatus: editEmp.bgvStatus,
          baseSalary: Number(editEmp.baseSalary || 0),
        }),
      })
      toast.success(`Updated ${editEmp.name}`)
      setEditEmp(null)
      setSelRow(null)
      reload && (await reload())
    } catch (e) { toast.error(e.message) }
    finally { setBusy(false) }
  }

  const importCsvEmployees = async (ev) => {
    const file = ev.target.files?.[0]
    ev.target.value = ''
    if (!file) return
    try {
      const text = await file.text()
      const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
      if (lines.length < 2) { toast.error('CSV needs a header row and at least 1 employee row'); return }
      const headers = lines[0].split(',').map(h => h.replace(/^"|"$/g, '').trim().toLowerCase())
      const idxOf = (...keys) => headers.findIndex(h => keys.some(k => h.includes(k)))
      const iName = idxOf('name'), iEmail = idxOf('email'), iRole = idxOf('title', 'role'), iDept = idxOf('dept', 'department'), iHire = idxOf('hire', 'start'), iSal = idxOf('salary', 'base')
      if (iName < 0 || iEmail < 0) { toast.error('CSV must contain Name and Email columns'); return }
      const parsed = lines.slice(1).map(line => {
        const cols = line.split(',').map(c => c.replace(/^"|"$/g, '').trim())
        return {
          name: cols[iName], email: cols[iEmail],
          role: iRole >= 0 ? cols[iRole] : 'Team Member',
          department: iDept >= 0 ? cols[iDept] : 'General',
          hireDate: iHire >= 0 && cols[iHire] ? cols[iHire] : new Date().toISOString().slice(0, 10),
          baseSalary: iSal >= 0 && cols[iSal] ? Number(cols[iSal].replace(/[^0-9.]/g, '')) || 85000 : 85000,
        }
      }).filter(r => r.name && r.email)
      const res = await api('/hr/employees/bulk', { method: 'POST', body: JSON.stringify({ employees: parsed }) })
      toast.success(`Imported ${res.imported} employee(s) into Employee Register`)
      reload && (await reload())
    } catch (e) { toast.error('CSV import failed', { description: e.message }) }
  }

  const rows = data.registerRows || []
  const depts = useMemo(() => Array.from(new Set(rows.map(r => r.department).filter(Boolean))).sort(), [rows])
  const managers = useMemo(() => Array.from(new Set(rows.map(r => r.managerName).filter(Boolean))).sort(), [rows])

  const filtered = useMemo(() => {
    return rows.filter(r => {
      if (dept !== 'all' && r.department !== dept) return false
      if (statusFilter !== 'all' && r.status !== statusFilter) return false
      if (managerFilter !== 'all' && r.managerName !== managerFilter) return false
      if (search && !`${r.id} ${r.name} ${r.email || ''} ${r.role || ''} ${r.department || ''}`.toLowerCase().includes(search.toLowerCase())) return false
      return true
    })
  }, [rows, dept, statusFilter, managerFilter, search])

  const exportCsv = () => {
    const header = ['Emp ID', 'Name', 'Email', 'Job Title', 'Department', 'Manager', 'Hire Date', 'Status', 'Controls']
    const lines = filtered.map(r => [r.id, `"${r.name}"`, r.email || '', `"${r.role || ''}"`, r.department || '', `"${r.managerName || ''}"`, r.hireDate || '', r.status, `"${r.controlsLabel}"`].join(','))
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `scero-employee-register-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success(`Exported ${filtered.length} employee records`)
  }

  const totalCount = rows.length
  const activeCount = rows.filter(r => r.status === 'Active').length
  const onboardingCount = rows.filter(r => r.status === 'Onboarding').length
  const offboardingCount = rows.filter(r => r.status === 'Offboarding').length

  return (
    <div className="space-y-5">
      <Header
        icon={Users}
        title="Employee Register"
        sub="Master record of all staff — every Scero HR workflow tunnel (Onboarding, Offboarding, Reviews, Org Chart, Policies, Compliance & Payroll) reads from this single register."
        right={
          <div className="flex items-center gap-2 flex-wrap">
            <button onClick={exportCsv} className="btn-outline !py-2 !px-3.5 !text-xs bg-white"><Download size={13} /> Export</button>
            {!isAuditor && api && (
              <>
                <label className="btn-outline !py-2 !px-3.5 !text-xs bg-white cursor-pointer mb-0">
                  <Upload size={13} /> Import CSV
                  <input type="file" accept=".csv,text/csv" className="hidden" onChange={importCsvEmployees} />
                </label>
                <button onClick={() => setShowAddEmp(true)} className="btn-outline !py-2 !px-3.5 !text-xs bg-white !border-[#0064e0] !text-[#0064e0]">
                  <Plus size={13} /> Add Existing Staff
                </button>
              </>
            )}
            {!isAuditor && <button onClick={onNewHire} className="btn-blue !py-2 !px-4 !text-xs"><Plus size={14} /> New Hire Request</button>}
          </div>
        }
      />

      {/* Exact 4 KPI Summary Cards from Slide 4 */}
      <Metrics items={[
        { label: 'Total Employees', value: totalCount, icon: Users },
        { label: 'Active', value: activeCount, color: 'text-[#1a7f4b]', icon: CheckCircle2 },
        { label: 'Onboarding', value: onboardingCount, color: 'text-[#0064e0]', icon: Sparkles },
        { label: 'Offboarding', value: offboardingCount, color: offboardingCount ? 'text-[#b76e00]' : 'text-[#1d1d1f]', icon: UserMinus },
      ]} />

      {/* Exact Filter Bar from Slide 4 */}
      <div className="flex items-center gap-2.5 flex-wrap">
        <div className="search-wrap flex-1 min-w-[220px]">
          <Search size={14} />
          <input className="field !py-2 text-xs" placeholder="Search by name, employee ID or email" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="field !w-40 !py-2 text-xs" value={dept} onChange={e => setDept(e.target.value)}>
          <option value="all">Department: All</option>
          {depts.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <select className="field !w-36 !py-2 text-xs" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="all">Status: All</option>
          {['Active', 'Onboarding', 'Offboarding', 'Inactive'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="field !w-44 !py-2 text-xs" value={managerFilter} onChange={e => setManagerFilter(e.target.value)}>
          <option value="all">Manager: All</option>
          {managers.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
      </div>

      {/* Master Employee Table */}
      <div className="card-plain bg-white rounded-2xl overflow-hidden">
        <div className="overflow-x-auto scero-scroll">
          <table className="tbl">
            <thead>
              <tr>
                <th>Emp ID</th>
                <th>Name</th>
                <th>Job title</th>
                <th>Department</th>
                <th>Manager</th>
                <th>Hire date</th>
                <th>Status</th>
                <th>Controls</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(r => {
                const isAllDone = r.controlsLabel === '8/8 done'
                const isWarn = r.controlsLabel?.includes('due') || r.controlsLabel?.includes('steps')
                return (
                  <tr key={r.id} className="clickable" onClick={() => setSelRow(r)}>
                    <td className="font-mono text-xs text-[#6e6e73]">{r.id}</td>
                    <td>
                      <div className="font-semibold text-xs text-[#1d1d1f]">{r.name}</div>
                      <div className="text-[10.5px] text-[#86868b]">{r.email}</div>
                    </td>
                    <td className="text-xs text-[#424245]">{r.role}</td>
                    <td className="text-xs text-[#424245]">{r.department}</td>
                    <td className="text-xs text-[#424245]">{r.managerName}</td>
                    <td className="text-xs font-mono text-[#6e6e73]">{r.hireDate || '—'}</td>
                    <td><Pill status={r.status} /></td>
                    <td>
                      <span className={`text-xs font-bold ${isAllDone ? 'text-[#0f2e5a]' : isWarn ? 'text-[#b76e00]' : 'text-[#1d1d1f]'}`}>
                        {r.controlsLabel}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3 border-t border-[#f0f0f2] bg-[#fafbfc] flex items-center justify-between text-xs text-[#6e6e73]">
          <span>Showing {filtered.length} of {rows.length} employees</span>
          <span className="text-[#0064e0] font-medium">Click a row to open the full profile and evidence ›</span>
        </div>
      </div>

      {/* Full Employee Profile & HR-01..HR-08 Evidence Drawer */}
      {selRow && (
        <>
          <div className="drill-overlay" onClick={() => setSelRow(null)} />
          <aside className="drill-panel !max-w-xl scero-scroll">
            <div className="px-5 py-4 border-b border-[#e5e5ea] sticky top-0 bg-white/95 backdrop-blur z-10 flex items-center justify-between gap-3">
              <div>
                <div className="text-[10.5px] font-mono font-bold text-[#0064e0]">{selRow.id} · {selRow.status}</div>
                <div className="font-bold text-base text-[#1d1d1f]">{selRow.name}</div>
                <div className="text-xs text-[#6e6e73]">{selRow.role} · {selRow.department}</div>
              </div>
              <button onClick={() => setSelRow(null)} className="win-btn !w-8 !h-8"><X size={17} /></button>
            </div>
            <div className="p-5 space-y-5">
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="card-flat p-3 rounded-xl"><div className="text-[10px] uppercase text-[#86868b] font-semibold">Email</div><div className="font-medium text-[#1d1d1f] mt-0.5 truncate">{selRow.email}</div></div>
                <div className="card-flat p-3 rounded-xl"><div className="text-[10px] uppercase text-[#86868b] font-semibold">Reporting Manager</div><div className="font-medium text-[#1d1d1f] mt-0.5">{selRow.managerName}</div></div>
                <div className="card-flat p-3 rounded-xl"><div className="text-[10px] uppercase text-[#86868b] font-semibold">Hire Date</div><div className="font-mono text-[#1d1d1f] mt-0.5">{selRow.hireDate || '—'}</div></div>
                <div className="card-flat p-3 rounded-xl"><div className="text-[10px] uppercase text-[#86868b] font-semibold">Controls Status</div><div className="font-bold text-[#0064e0] mt-0.5">{selRow.controlsLabel}</div></div>
              </div>

              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#515154] mb-2.5">HR Controls Evidence (HR-01 to HR-08)</div>
                <div className="space-y-2">
                  {HR_CONTROLS_CATALOG.map(ctrl => {
                    const st = selRow.controlsDetail?.[ctrl.id] || 'Pending'
                    return (
                      <div key={ctrl.id} className="p-3 rounded-xl bg-white border border-[#e5e5ea] flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] font-bold text-[#0064e0]">{ctrl.id}</span>
                            <span className="text-xs font-semibold text-[#1d1d1f] truncate">{ctrl.title}</span>
                          </div>
                          <div className="text-[11px] text-[#86868b] mt-0.5">{ctrl.module} · {ctrl.frequency}</div>
                        </div>
                        <span className={`status-pill shrink-0 ${st === 'Complete' ? 'pill-green' : st === 'Overdue' ? 'pill-red' : 'pill-amber'}`}>{st}</span>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                {!isAuditor && api && selRow.status !== 'Onboarding' && (
                  <button
                    onClick={() => {
                      const raw = (data.employees || []).find(e => e.id === selRow.id)
                      setEditEmp({
                        id: selRow.id, name: selRow.name, email: selRow.email || '',
                        role: selRow.role || '', department: selRow.department || 'Engineering',
                        managerId: raw?.managerId || '', location: raw?.location || 'India (Hybrid)',
                        status: selRow.status || 'Active', bgvStatus: raw?.bgvStatus || 'Verified',
                        baseSalary: raw?.baseSalary ?? 90000,
                      })
                    }}
                    className="btn-outline !py-2 !px-3.5 !text-xs"
                  >
                    <Pencil size={13} /> Edit Profile
                  </button>
                )}
                {selRow.status === 'Onboarding' && (
                  <button onClick={() => { setSelRow(null); onNavigate('onboarding') }} className="btn-blue !py-2 !px-3.5 !text-xs">Open Onboarding Tunnel →</button>
                )}
                {selRow.status === 'Offboarding' && (
                  <button onClick={() => { setSelRow(null); onNavigate('offboarding') }} className="btn-blue !py-2 !px-3.5 !text-xs">Open Offboarding Tunnel →</button>
                )}
                <button onClick={() => { setSelRow(null); onNavigate('compliance') }} className="btn-outline !py-2 !px-3.5 !text-xs">View on Compliance Dashboard</button>
              </div>
            </div>
          </aside>
        </>
      )}

      {/* Modal: Add Existing Employee (Day-1 Client Onboarding) */}
      {showAddEmp && (
        <Modal
          title="Add Existing Employee to Register"
          onClose={() => setShowAddEmp(false)}
          footer={
            <>
              <button onClick={() => setShowAddEmp(false)} className="btn-outline !py-2 !text-xs">Cancel</button>
              <button disabled={busy} onClick={saveNewEmployee} className="btn-blue !py-2 !px-4 !text-xs">
                <Plus size={13} /> {busy ? 'Saving…' : 'Add to Register'}
              </button>
            </>
          }
        >
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Full Name*"><input className="field" placeholder="e.g. Rohan Verma" value={empForm.name} onChange={e => setEmpForm({ ...empForm, name: e.target.value })} /></Field>
            <Field label="Work Email*"><input className="field" type="email" placeholder="rohan@company.com" value={empForm.email} onChange={e => setEmpForm({ ...empForm, email: e.target.value })} /></Field>
            <Field label="Job Title"><input className="field" placeholder="e.g. Senior Backend Engineer" value={empForm.role} onChange={e => setEmpForm({ ...empForm, role: e.target.value })} /></Field>
            <Field label="Department">
              <select className="field" value={empForm.department} onChange={e => setEmpForm({ ...empForm, department: e.target.value })}>
                {HR_DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </Field>
            <Field label="Reporting Manager">
              <select className="field" value={empForm.managerId} onChange={e => setEmpForm({ ...empForm, managerId: e.target.value })}>
                <option value="">None / Top Level</option>
                {(data.employees || []).map(e => <option key={e.id} value={e.id}>{e.name} ({e.id})</option>)}
              </select>
            </Field>
            <Field label="Hire Date"><input type="date" className="field" value={empForm.hireDate} onChange={e => setEmpForm({ ...empForm, hireDate: e.target.value })} /></Field>
            <Field label="Location"><input className="field" value={empForm.location} onChange={e => setEmpForm({ ...empForm, location: e.target.value })} /></Field>
            <Field label="Annual Base Salary"><input type="number" className="field" value={empForm.baseSalary} onChange={e => setEmpForm({ ...empForm, baseSalary: e.target.value })} /></Field>
          </div>
        </Modal>
      )}

      {/* Modal: Edit Employee Profile */}
      {editEmp && (
        <Modal
          title={`Edit Profile · ${editEmp.id}`}
          onClose={() => setEditEmp(null)}
          footer={
            <>
              <button onClick={() => setEditEmp(null)} className="btn-outline !py-2 !text-xs">Cancel</button>
              <button disabled={busy} onClick={saveEditEmployee} className="btn-blue !py-2 !px-4 !text-xs">{busy ? 'Saving…' : 'Save Changes'}</button>
            </>
          }
        >
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Full Name"><input className="field" value={editEmp.name} onChange={e => setEditEmp({ ...editEmp, name: e.target.value })} /></Field>
            <Field label="Work Email"><input className="field" value={editEmp.email} onChange={e => setEditEmp({ ...editEmp, email: e.target.value })} /></Field>
            <Field label="Job Title"><input className="field" value={editEmp.role} onChange={e => setEditEmp({ ...editEmp, role: e.target.value })} /></Field>
            <Field label="Department">
              <select className="field" value={editEmp.department} onChange={e => setEditEmp({ ...editEmp, department: e.target.value })}>
                {HR_DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </Field>
            <Field label="Reporting Manager">
              <select className="field" value={editEmp.managerId} onChange={e => setEditEmp({ ...editEmp, managerId: e.target.value })}>
                <option value="">None / Top Level</option>
                {(data.employees || []).filter(e => e.id !== editEmp.id).map(e => <option key={e.id} value={e.id}>{e.name} ({e.id})</option>)}
              </select>
            </Field>
            <Field label="Status">
              <select className="field" value={editEmp.status} onChange={e => setEditEmp({ ...editEmp, status: e.target.value })}>
                <option>Active</option><option>Offboarding</option><option>Inactive</option>
              </select>
            </Field>
            <Field label="BGV Status">
              <select className="field" value={editEmp.bgvStatus} onChange={e => setEditEmp({ ...editEmp, bgvStatus: e.target.value })}>
                <option>Verified</option><option>Pending</option><option>In Progress</option>
              </select>
            </Field>
            <Field label="Annual Base Salary"><input type="number" className="field" value={editEmp.baseSalary} onChange={e => setEditEmp({ ...editEmp, baseSalary: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
    </div>
  )
}

/* ============================================================================
   MODULE 3 · OFFBOARDING PIPELINE (7-Stop S-Curve Metro Flowchart — Real-Time Exit Workflow)
   ============================================================================ */
const OFFBOARD_NODE_POS = {
  1: { x: 130, y: 110, label: ['Exit notice', '& initiation'] },
  2: { x: 350, y: 110, label: ['Manager handover', '& KT plan'] },
  3: { x: 570, y: 110, label: ['IT & access', 'revocation (24h)'] },
  4: { x: 790, y: 110, label: ['Laptop & asset', 'return'] },
  5: { x: 720, y: 275, label: ['Exit interview', '& NDA sign-off'] },
  6: { x: 460, y: 275, label: ['Final payroll', '& FnF settlement'] },
  7: { x: 200, y: 275, label: ['Relieving letter', '& clean exit'] },
}

const OFFBOARD_STAGES = [
  { stop: 1, title: 'Exit notice & initiation', owner: 'HR & Manager', line: '#e11d74', sla: 'Day 1', actions: ['Log resignation or separation notice with last working day', 'Notify reporting manager & payroll coordinator', 'Open active offboarding checklist'] },
  { stop: 2, title: 'Manager handover & KT plan', owner: 'Manager', line: '#e11d74', sla: 'Week 1', actions: ['Assign ownership for active projects, docs & repositories', 'Complete peer knowledge transfer sessions', 'Confirm manager handover sign-off'] },
  { stop: 3, title: 'IT & access revocation (24h)', owner: 'IT / SecOps', line: '#7c3aed', sla: 'Last Day (≤24h)', actions: ['Disable corporate email, SSO & MFA sessions', 'Revoke GitHub, AWS, VPN & SaaS app tokens', 'Transfer shared drive ownership to manager'] },
  { stop: 4, title: 'Laptop & asset return', owner: 'IT / Admin', line: '#7c3aed', sla: 'Last Day', actions: ['Collect company laptop, charger & security keys', 'Deactivate office access badge & parking pass', 'Update hardware status in Asset Register'] },
  { stop: 5, title: 'Exit interview & NDA sign-off', owner: 'HR', line: '#1a7f4b', sla: 'Last Week', actions: ['Conduct structured exit feedback interview', 'Re-confirm post-employment NDA & confidentiality obligations', 'Archive exit notes securely'] },
  { stop: 6, title: 'Final payroll & FnF settlement', owner: 'Finance & Payroll', line: '#1a7f4b', sla: '≤15 Days', actions: ['Compute prorated final salary & accrued leave encashment', 'Reconcile expense claims & reimbursements', 'Approve full-and-final payout'] },
  { stop: 7, title: 'Relieving letter & clean exit', owner: 'HR', line: '#1a7f4b', sla: 'Complete', actions: ['Issue official Relieving & Experience Letter', 'Update Employee Register status to Exited', 'Archive complete exit packet'] },
]

export function HrOffboardingTunnelView({ data, api, reload, isAuditor }) {
  const [selectedStop, setSelectedStop] = useState(1)
  const [filterStop, setFilterStop] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [busy, setBusy] = useState(false)
  const [offForm, setOffForm] = useState({
    empId: data.employees.find(e => e.status === 'Active')?.id || '',
    trigger: 'Resignation',
    reason: '',
    exitDate: '',
    handoverPlan: '',
  })

  const list = data.offboardings || []
  const stepCounts = {}
  list.filter(o => o.status !== 'Compliant').forEach(o => { stepCounts[o.stage] = (stepCounts[o.stage] || 0) + 1 })
  const visible = filterStop ? list.filter(o => o.stage === filterStop) : list
  const activeStage = OFFBOARD_STAGES.find(s => s.stop === selectedStop) || OFFBOARD_STAGES[0]

  const createOffboarding = async () => {
    const emp = data.employees.find(e => e.id === offForm.empId)
    if (!emp) { toast.error('Select an active employee'); return }
    setBusy(true)
    try {
      await api('/hr/offboarding', {
        method: 'POST',
        body: JSON.stringify({
          empId: emp.id,
          empName: emp.name,
          department: emp.department,
          trigger: offForm.trigger,
          reason: offForm.reason || offForm.trigger,
          exitDate: offForm.exitDate,
          handoverPlan: offForm.handoverPlan,
        }),
      })
      toast.warning(`Offboarding workflow started for ${emp.name}`)
      setShowModal(false)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const advance = async (off) => {
    setBusy(true)
    try {
      const next = Math.min(7, Number(off.stage || 1) + 1)
      await api(`/hr/offboarding/${off.id}`, { method: 'PUT', body: JSON.stringify({ stage: next }) })
      toast.success(next >= 7 ? `Offboarding completed for ${off.empName} · Relieving letter issued` : `${off.empName} moved to Step ${next}: ${OFFBOARD_STAGES[next - 1]?.title}`)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  return (
    <div className="space-y-5">
      <Header
        icon={UserMinus}
        title="Offboarding Pipeline"
        sub="Real-time employee separation workflow — track handovers, 24h IT access revocation, asset return, exit interview, FnF settlement & relieving letters."
        right={!isAuditor && <button onClick={() => setShowModal(true)} className="btn-blue !py-2 !px-4 !text-xs"><Plus size={14} /> Start Offboarding</button>}
      />

      {/* Real-Time S-Shaped Metro Line Offboarding Flowchart */}
      <div className="bg-white rounded-2xl border border-[#e5e5ea] p-5 space-y-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-4 flex-wrap text-xs">
            <span className="font-bold text-[#1d1d1f]">7-Stop S-Curve Offboarding Flow</span>
            <span className="inline-flex items-center gap-1.5 text-[#515154]"><span className="w-2.5 h-2.5 rounded-full bg-[#e11d74]" /> Exit &amp; Handover</span>
            <span className="inline-flex items-center gap-1.5 text-[#515154]"><span className="w-2.5 h-2.5 rounded-full bg-[#7c3aed]" /> IT &amp; Assets</span>
            <span className="inline-flex items-center gap-1.5 text-[#515154]"><span className="w-2.5 h-2.5 rounded-full bg-[#1a7f4b]" /> Settlement &amp; Exit</span>
          </div>
          {filterStop && (
            <button onClick={() => setFilterStop(null)} className="text-xs font-semibold text-[#0064e0] hover:underline">
              Showing Stop {filterStop} only · Clear filter
            </button>
          )}
        </div>

        <div className="w-full overflow-x-auto scero-scroll">
          <svg viewBox="0 0 960 355" className="w-full min-w-[680px] h-auto select-none">
            {/* Top row track: 1 -> 2 (pink), 2 -> 4 (purple) */}
            <path d="M 130 110 L 350 110" stroke="#e11d74" strokeWidth="7" strokeLinecap="round" fill="none" />
            <path d="M 350 110 L 790 110" stroke="#7c3aed" strokeWidth="7" strokeLinecap="round" fill="none" />
            {/* S-Curve right turn from Stop 4 (790,110) down and around to Stop 5 (720,275) */}
            <path d="M 790 110 C 905 110, 905 275, 720 275" stroke="#7c3aed" strokeWidth="7" strokeLinecap="round" fill="none" />
            {/* Bottom row track right-to-left: 5 -> 7 (green) */}
            <path d="M 720 275 L 200 275" stroke="#1a7f4b" strokeWidth="7" strokeLinecap="round" fill="none" />

            {/* Direction arrows */}
            <polygon points="246,110 236,104 236,116" fill="#e11d74" />
            <polygon points="466,110 456,104 456,116" fill="#7c3aed" />
            <polygon points="686,110 676,104 676,116" fill="#7c3aed" />
            <polygon points="584,275 594,269 594,281" fill="#1a7f4b" />
            <polygon points="324,275 334,269 334,281" fill="#1a7f4b" />

            {/* Stop nodes 1..7 */}
            {OFFBOARD_STAGES.map(st => {
              const pos = OFFBOARD_NODE_POS[st.stop]
              const count = stepCounts[st.stop] || 0
              const isSel = selectedStop === st.stop
              return (
                <g
                  key={st.stop}
                  transform={`translate(${pos.x}, ${pos.y})`}
                  className="cursor-pointer"
                  onClick={() => { setSelectedStop(st.stop); setFilterStop(prev => (prev === st.stop ? null : st.stop)) }}
                >
                  {isSel && <circle r="27" fill={st.line} opacity="0.14" />}
                  <circle r="20" fill={isSel ? st.line : '#ffffff'} stroke={st.line} strokeWidth="4" />
                  <text textAnchor="middle" dy="5" fontSize="13" fontWeight="700" fill={isSel ? '#ffffff' : '#1d1d1f'}>{st.stop}</text>
                  {count > 0 && (
                    <g transform="translate(17, -17)">
                      <circle r="10" fill="#c0392b" />
                      <text textAnchor="middle" dy="3.5" fontSize="10" fontWeight="700" fill="#ffffff">{count}</text>
                    </g>
                  )}
                  <text y="36" textAnchor="middle" fontSize="11.5" fontWeight={isSel ? '700' : '600'} fill="#1d1d1f">
                    {pos.label.map((line, i) => <tspan key={i} x="0" dy={i === 0 ? 0 : 14}>{line}</tspan>)}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>

        {/* Selected Stop Action Details */}
        <div className="p-4 rounded-xl bg-[#f7f9fc] border border-[#e5e5ea] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full text-white" style={{ background: activeStage.line }}>Stop {activeStage.stop} of 7</span>
              <span className="text-sm font-bold text-[#1d1d1f]">{activeStage.title}</span>
              <span className="chip">Owner: {activeStage.owner}</span>
              <span className="chip">SLA: {activeStage.sla}</span>
            </div>
            <ul className="text-xs text-[#515154] flex flex-wrap gap-x-5 gap-y-1 list-disc pl-4">
              {activeStage.actions.map((a, i) => <li key={i}>{a}</li>)}
            </ul>
          </div>
          <div className="text-xs font-semibold text-[#6e6e73] shrink-0">
            {stepCounts[activeStage.stop] || 0} active at Stop {activeStage.stop}
          </div>
        </div>
      </div>

      {/* Active Offboardings Board */}
      <div className="space-y-3.5">
        {!visible.length ? (
          <Empty text={filterStop ? `No departing employees currently at Stop ${filterStop}.` : 'No active offboardings. Click "Start Offboarding" when an employee gives notice.'} />
        ) : visible.map(o => {
          const curStep = OFFBOARD_STAGES[Math.min(6, Math.max(0, (o.stage || 1) - 1))]
          return (
            <div key={o.id} className="bg-white rounded-2xl border border-[#e5e5ea] p-5 space-y-4">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-[#0064e0]">{o.id}</span>
                    <span className="font-bold text-sm text-[#1d1d1f]">{o.empName}</span>
                    <Pill status={o.status === 'Compliant' ? 'Clean Exit' : `Stop ${o.stage}/7 · ${curStep?.title}`} />
                    {o.relievingLetterRef && <span className="chip font-mono">{o.relievingLetterRef}</span>}
                  </div>
                  <div className="text-xs text-[#6e6e73] mt-1">
                    {o.department} · Exit Type: {o.trigger} · Last Working Day: <strong className="text-[#1d1d1f]">{o.exitDate}</strong> · IT Access: <strong>{o.revocationStatus}</strong>
                  </div>
                </div>
                {!isAuditor && o.stage < 7 && (
                  <button disabled={busy} onClick={() => advance(o)} className="btn-blue !py-1.5 !px-3.5 !text-xs">
                    Complete Stop {o.stage} → Stop {o.stage + 1} <ArrowRight size={12} />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {OFFBOARD_STAGES.map(st => {
                  const done = st.stop <= (o.stage || 1)
                  return (
                    <div key={st.stop} className="text-center">
                      <div className={`h-2 rounded-full mb-1 ${done ? 'bg-[#1a7f4b]' : 'bg-[#ececed]'}`} />
                      <div className={`text-[10px] leading-tight ${done ? 'text-[#1d1d1f] font-semibold' : 'text-[#86868b]'}`}>{st.stop}. {st.title.split(' ')[0]}</div>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      {showModal && (
        <Modal
          title="Start Employee Offboarding · Stop 1 of 7"
          onClose={() => setShowModal(false)}
          footer={
            <>
              <button onClick={() => setShowModal(false)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={createOffboarding} className="btn-blue !py-2 !text-sm">Start Offboarding</button>
            </>
          }
        >
          <div className="space-y-3">
            <Field label="Employee*">
              <select className="field" value={offForm.empId} onChange={e => setOffForm({ ...offForm, empId: e.target.value })}>
                {data.employees.filter(e => e.status === 'Active').map(e => <option key={e.id} value={e.id}>{e.id} · {e.name} ({e.department})</option>)}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Exit Type"><select className="field" value={offForm.trigger} onChange={e => setOffForm({ ...offForm, trigger: e.target.value })}><option>Resignation</option><option>Termination</option><option>Contract End</option><option>Retirement</option></select></Field>
              <Field label="Last Working Day"><input type="date" className="field" value={offForm.exitDate} onChange={e => setOffForm({ ...offForm, exitDate: e.target.value })} /></Field>
            </div>
            <Field label="Reason"><input className="field" placeholder="Brief reason for separation" value={offForm.reason} onChange={e => setOffForm({ ...offForm, reason: e.target.value })} /></Field>
            <Field label="Knowledge Handover Plan"><textarea className="field !h-20 resize-none text-xs" placeholder="Owner of accounts, documents & repositories…" value={offForm.handoverPlan} onChange={e => setOffForm({ ...offForm, handoverPlan: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
    </div>
  )
}

/* ============================================================================
   MODULE 4 · PERFORMANCE REVIEWS TUNNEL (Slide 7 — 7 Steps · Proves HR-07)
   ============================================================================ */
export function HrPerformanceReviewsView({ data, api, reload, isAuditor }) {
  const [selectedStep, setSelectedStep] = useState(null)
  const [selRev, setSelRev] = useState(null)
  const [showCycleModal, setShowCycleModal] = useState(false)
  const [cycleForm, setCycleForm] = useState({ name: `Annual Performance Review ${new Date().getFullYear()}`, period: 'Annual', dueDate: '' })
  const [draft, setDraft] = useState({})
  const [busy, setBusy] = useState(false)

  const reviews = data.performanceReviews || []
  const stepCounts = {}
  reviews.forEach(r => { stepCounts[r.step] = (stepCounts[r.step] || 0) + 1 })
  const visible = selectedStep ? reviews.filter(r => r.step === selectedStep) : reviews

  const openRev = (r) => {
    setSelRev(r)
    setDraft({
      goals: r.goals || '',
      selfRating: r.selfRating || 4,
      selfComments: r.selfComments || '',
      managerRating: r.managerRating || 4,
      managerComments: r.managerComments || '',
      calibratedRating: r.calibratedRating || r.managerRating || 4,
      outcomeAction: r.outcomeAction || 'Development Plan Logged',
    })
  }

  const launchCycle = async () => {
    setBusy(true)
    try {
      await api('/hr/reviews/cycles', { method: 'POST', body: JSON.stringify(cycleForm) })
      toast.success(`Launched cycle "${cycleForm.name}" for all active employees`)
      setShowCycleModal(false)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const saveAndAdvance = async (nextStep) => {
    if (!selRev) return
    setBusy(true)
    try {
      const upd = await api(`/hr/reviews/${selRev.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...draft, step: nextStep }),
      })
      toast.success(nextStep >= 6 ? `${selRev.empName} signed off — HR-07 evidenced!` : `${selRev.empName} moved to Step ${nextStep}/7`)
      setSelRev(upd)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const signedCount = reviews.filter(r => r.step >= 6).length

  return (
    <div className="space-y-5">
      <Header
        icon={Award}
        title="Performance Reviews Tunnel"
        sub="From review cycle launch to a signed evaluation — 7 guided checkpoints automatically generating HR-07 (Annual performance evaluations) evidence."
        right={!isAuditor && <button onClick={() => setShowCycleModal(true)} className="btn-blue !py-2 !px-4 !text-xs"><Plus size={14} /> Launch Annual Cycle</button>}
      />

      <HrWorkflowTunnel
        steps={PERFORMANCE_REVIEW_TUNNEL_STEPS}
        activeStep={selectedStep}
        stepCounts={stepCounts}
        onSelectStep={(s) => setSelectedStep(prev => (prev === s ? null : s))}
        completionTitle="REVIEW COMPLETE"
        completionRatio={`${signedCount} / ${reviews.length}`}
        completionDesc="Every in-scope employee evaluated and signed off."
        completionBadge="HR-07 evidenced"
      />

      <div className="card-plain bg-white rounded-2xl overflow-hidden">
        <div className="overflow-x-auto scero-scroll">
          <table className="tbl">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Manager</th>
                <th>Cycle</th>
                <th>Current Step</th>
                <th>Self / Mgr / Calibrated</th>
                <th>HR-07 Sign-off</th>
                <th className="!text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {visible.map(r => {
                const st = PERFORMANCE_REVIEW_TUNNEL_STEPS[Math.min(6, Math.max(0, (r.step || 1) - 1))]
                return (
                  <tr key={r.id} className="clickable" onClick={() => openRev(r)}>
                    <td>
                      <div className="font-semibold text-xs text-[#1d1d1f]">{r.empName}</div>
                      <div className="text-[11px] text-[#86868b]">{r.department} · {r.role}</div>
                    </td>
                    <td className="text-xs">{r.managerName}</td>
                    <td className="text-xs text-[#6e6e73]">{r.cycleName}</td>
                    <td><span className="status-pill pill-blue">{r.step}/7 · {st?.title}</span></td>
                    <td className="text-xs font-mono">
                      {r.selfRating || '—'} / {r.managerRating || '—'} / <strong>{r.calibratedRating || '—'}</strong>
                    </td>
                    <td>
                      <Pill status={r.step >= 6 ? 'Signed (HR-07)' : 'Pending'} />
                    </td>
                    <td className="text-right" onClick={e => e.stopPropagation()}>
                      <button onClick={() => openRev(r)} className="btn-outline !py-1 !px-2.5 !text-[11px]">
                        {r.step >= 7 ? 'View' : 'Advance →'}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 7-Step Evaluation Drawer */}
      {selRev && (
        <>
          <div className="drill-overlay" onClick={() => setSelRev(null)} />
          <aside className="drill-panel !max-w-xl scero-scroll">
            <div className="px-5 py-4 border-b border-[#e5e5ea] sticky top-0 bg-white/95 backdrop-blur z-10 flex items-center justify-between">
              <div>
                <div className="text-[10.5px] font-bold uppercase text-[#0064e0]">Step {selRev.step}/7 · {selRev.cycleName}</div>
                <div className="font-bold text-base text-[#1d1d1f]">{selRev.empName}</div>
                <div className="text-xs text-[#6e6e73]">Manager: {selRev.managerName} · {selRev.department}</div>
              </div>
              <button onClick={() => setSelRev(null)} className="win-btn !w-8 !h-8"><X size={17} /></button>
            </div>
            <div className="p-5 space-y-4">
              <Field label="Step 2 · Goals & KPIs Confirmed">
                <textarea className="field !h-16 resize-none text-xs" disabled={isAuditor} value={draft.goals} onChange={e => setDraft({ ...draft, goals: e.target.value })} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Step 3 · Self Rating (1–5)">
                  <input type="number" min="1" max="5" className="field text-xs" disabled={isAuditor} value={draft.selfRating} onChange={e => setDraft({ ...draft, selfRating: Number(e.target.value) })} />
                </Field>
                <Field label="Step 4 · Manager Rating (1–5)">
                  <input type="number" min="1" max="5" className="field text-xs" disabled={isAuditor} value={draft.managerRating} onChange={e => setDraft({ ...draft, managerRating: Number(e.target.value) })} />
                </Field>
              </div>
              <Field label="Step 3 · Employee Self-Assessment Notes">
                <textarea className="field !h-16 resize-none text-xs" disabled={isAuditor} value={draft.selfComments} onChange={e => setDraft({ ...draft, selfComments: e.target.value })} />
              </Field>
              <Field label="Step 4 · Manager Evaluation Comments">
                <textarea className="field !h-16 resize-none text-xs" disabled={isAuditor} value={draft.managerComments} onChange={e => setDraft({ ...draft, managerComments: e.target.value })} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Step 5 · Calibrated Rating (1–5)">
                  <input type="number" min="1" max="5" className="field text-xs" disabled={isAuditor} value={draft.calibratedRating} onChange={e => setDraft({ ...draft, calibratedRating: Number(e.target.value) })} />
                </Field>
                <Field label="Step 7 · Actions Logged">
                  <input className="field text-xs" disabled={isAuditor} value={draft.outcomeAction} onChange={e => setDraft({ ...draft, outcomeAction: e.target.value })} />
                </Field>
              </div>
              {selRev.employeeSignedAt && (
                <div className="p-3 rounded-xl bg-[#e3f6ec] border border-[#b7e4c7] text-xs text-[#1a7f4b] font-semibold">
                  ✓ Step 6 1:1 Review acknowledged & signed by employee on {selRev.employeeSignedAt} (HR-07 evidenced)
                </div>
              )}
              {!isAuditor && selRev.step < 7 && (
                <button disabled={busy} onClick={() => saveAndAdvance(selRev.step + 1)} className="btn-blue w-full justify-center !py-2.5 !text-xs">
                  Save & Advance to Step {selRev.step + 1}/7 ({PERFORMANCE_REVIEW_TUNNEL_STEPS[selRev.step]?.title}) <ArrowRight size={13} />
                </button>
              )}
            </div>
          </aside>
        </>
      )}

      {showCycleModal && (
        <Modal
          title="Launch Annual Performance Review Cycle (Step 1)"
          onClose={() => setShowCycleModal(false)}
          footer={
            <>
              <button onClick={() => setShowCycleModal(false)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={launchCycle} className="btn-blue !py-2 !text-sm">Launch Cycle</button>
            </>
          }
        >
          <div className="space-y-3">
            <Field label="Cycle Name"><input className="field" value={cycleForm.name} onChange={e => setCycleForm({ ...cycleForm, name: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Period"><input className="field" value={cycleForm.period} onChange={e => setCycleForm({ ...cycleForm, period: e.target.value })} /></Field>
              <Field label="Target Sign-off Date"><input type="date" className="field" value={cycleForm.dueDate} onChange={e => setCycleForm({ ...cycleForm, dueDate: e.target.value })} /></Field>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

/* ============================================================================
   MODULE 5 · ORGANIZATION CHART TUNNEL (Slide 8 — 7 Steps · Proves HR-02)
   ============================================================================ */
export function HrOrgChartTunnelView({ data, api, reload, isAuditor }) {
  const [showVacModal, setShowVacModal] = useState(false)
  const [vacForm, setVacForm] = useState({ title: '', department: 'Engineering', reportsToId: data.employees?.[0]?.id || 'EMP-001', targetQuarter: 'Q1 2027' })
  const [busy, setBusy] = useState(false)

  const meta = data.orgChartMeta || { tunnelStep: 6, vacancies: [], deptSignoffs: [], snapshots: [] }
  const activeEmps = (data.employees || []).filter(e => e.status === 'Active')
  const missingManagers = activeEmps.filter(e => !e.managerId && e.id !== 'EMP-001')

  const addVacancy = async () => {
    if (!vacForm.title.trim()) { toast.error('Position title required'); return }
    setBusy(true)
    try {
      await api('/hr/orgchart/vacancies', { method: 'POST', body: JSON.stringify(vacForm) })
      toast.success(`Added planned position: ${vacForm.title}`)
      setShowVacModal(false)
      setVacForm({ title: '', department: 'Engineering', reportsToId: data.employees?.[0]?.id || 'EMP-001', targetQuarter: 'Q1 2027' })
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const signOffDept = async (department) => {
    setBusy(true)
    try {
      await api('/hr/orgchart/signoff', { method: 'POST', body: JSON.stringify({ department }) })
      toast.success(`${department} structure confirmed by department head`)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const publishChart = async () => {
    setBusy(true)
    try {
      await api('/hr/orgchart/publish', { method: 'POST', body: JSON.stringify({}) })
      toast.success('Live Organization Chart published to all staff (HR-02 evidenced)')
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const takeSnapshot = async () => {
    setBusy(true)
    try {
      await api('/hr/orgchart/snapshot', { method: 'POST', body: JSON.stringify({ label: `Quarterly Audit Snapshot (${new Date().toISOString().slice(0, 10)})` }) })
      toast.success('Quarterly Org Chart snapshot archived for audits!')
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  return (
    <div className="space-y-5">
      <Header
        icon={Network}
        title="Organization Chart Tunnel"
        sub="From Employee Register data to a live, department-confirmed reporting structure with quarterly audit snapshots (HR-02)."
        right={
          !isAuditor && (
            <div className="flex items-center gap-2 flex-wrap">
              <button onClick={() => setShowVacModal(true)} className="btn-outline !py-2 !px-3 !text-xs bg-white"><Plus size={13} /> Planned Role</button>
              <button disabled={busy} onClick={publishChart} className="btn-outline !py-2 !px-3 !text-xs bg-white"><Check size={13} className="text-[#1a7f4b]" /> Publish (HR-02)</button>
              <button disabled={busy} onClick={takeSnapshot} className="btn-blue !py-2 !px-3.5 !text-xs"><Camera size={13} /> Quarterly Snapshot</button>
            </div>
          )
        }
      />

      <HrWorkflowTunnel
        steps={ORG_CHART_TUNNEL_STEPS}
        completedUpTo={meta.tunnelStep || 6}
        completionTitle="CHART CURRENT"
        completionRatio={`${meta.tunnelStep || 6} / 7`}
        completionDesc="Every employee placed, every line confirmed."
        completionBadge="Live org chart"
      />

      {/* Department Sign-offs (Step 4) + Planned Roles (Step 3) + Quarterly Snapshots (Step 7) */}
      <div className="grid md:grid-cols-3 gap-3.5">
        <div className="bg-white rounded-2xl border border-[#e5e5ea] p-4 space-y-2.5">
          <div className="text-xs font-bold text-[#1d1d1f]">Step 4 · Department Head Sign-offs</div>
          <div className="space-y-1.5">
            {(meta.deptSignoffs || []).map(d => (
              <div key={d.department} className="flex items-center justify-between text-xs p-2 rounded-xl bg-[#f7f8fa]">
                <span className="font-medium text-[#1d1d1f]">{d.department}</span>
                {d.signedOff ? (
                  <span className="text-[#1a7f4b] font-semibold">✓ Confirmed</span>
                ) : !isAuditor ? (
                  <button onClick={() => signOffDept(d.department)} className="text-[#0064e0] font-semibold hover:underline">Confirm</button>
                ) : <span className="text-[#b76e00]">Pending</span>}
              </div>
            ))}
          </div>
          {missingManagers.length > 0 && (
            <div className="text-[11px] text-[#b76e00] font-medium">⚠ {missingManagers.length} employee(s) missing manager assignment</div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-[#e5e5ea] p-4 space-y-2.5">
          <div className="text-xs font-bold text-[#1d1d1f]">Step 3 · Vacant / Planned Positions ({(meta.vacancies || []).length})</div>
          <div className="space-y-1.5">
            {(meta.vacancies || []).map(v => (
              <div key={v.id} className="p-2 rounded-xl bg-[#eef4ff]/60 border border-[#cfe1ff] text-xs">
                <div className="font-semibold text-[#1d1d1f]">{v.title}</div>
                <div className="text-[11px] text-[#6e6e73]">{v.department} · Target {v.targetQuarter}</div>
              </div>
            ))}
            {!(meta.vacancies || []).length && <div className="text-xs text-[#86868b]">No open planned roles</div>}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#e5e5ea] p-4 space-y-2.5">
          <div className="text-xs font-bold text-[#1d1d1f]">Step 7 · Quarterly Audit Snapshots ({(meta.snapshots || []).length})</div>
          <div className="space-y-1.5">
            {(meta.snapshots || []).slice(0, 3).map(s => (
              <div key={s.id} className="p-2 rounded-xl bg-[#f7f8fa] text-xs">
                <div className="font-semibold text-[#1d1d1f]">{s.label}</div>
                <div className="text-[11px] text-[#6e6e73]">{s.date} · {s.headcount} staff · {s.departments} depts</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live Interactive Tree */}
      <HrOrgChartView data={data} api={api} reload={reload} isAuditor={isAuditor} />

      {showVacModal && (
        <Modal
          title="Add Vacant / Planned Position"
          onClose={() => setShowVacModal(false)}
          footer={
            <>
              <button onClick={() => setShowVacModal(false)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={addVacancy} className="btn-blue !py-2 !text-sm">Add Role</button>
            </>
          }
        >
          <div className="space-y-3">
            <Field label="Position Title*"><input className="field" placeholder="e.g. Staff Security Engineer" value={vacForm.title} onChange={e => setVacForm({ ...vacForm, title: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Department"><select className="field" value={vacForm.department} onChange={e => setVacForm({ ...vacForm, department: e.target.value })}>{HR_DEPARTMENTS.map(d => <option key={d}>{d}</option>)}</select></Field>
              <Field label="Target Quarter"><input className="field" value={vacForm.targetQuarter} onChange={e => setVacForm({ ...vacForm, targetQuarter: e.target.value })} /></Field>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

/* ============================================================================
   MODULE 6 · HR POLICY TUNNEL (Slide 9 — InfoSec, AUP, BYOD & Handbook · HR-04/HR-05)
   ============================================================================ */
export function HrPolicyTunnelView({ data, api, reload, isAuditor }) {
  const [selDoc, setSelDoc] = useState(null)
  const [showNew, setShowNew] = useState(false)
  const [form, setForm] = useState({ title: '', version: 'v1.0', owner: 'HR & CISO', controls: ['HR-04'], summary: '' })
  const [busy, setBusy] = useState(false)

  const docs = data.policyDocs || []
  const activeEmps = (data.employees || []).filter(e => e.status === 'Active')
  const stepCounts = {}
  docs.forEach(d => { stepCounts[d.tunnelStep || 1] = (stepCounts[d.tunnelStep || 1] || 0) + 1 })

  const advanceDoc = async (doc) => {
    setBusy(true)
    try {
      const upd = await api(`/hr/policy-docs/${doc.id}/advance`, { method: 'POST', body: JSON.stringify({}) })
      toast.success(`"${doc.title}" advanced to Step ${upd.tunnelStep}/7 (${upd.status})`)
      if (selDoc?.id === doc.id) setSelDoc(upd)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const ackForEmp = async (doc, empId) => {
    setBusy(true)
    try {
      const upd = await api(`/hr/policy-docs/${doc.id}/acknowledge`, { method: 'POST', body: JSON.stringify({ empId }) })
      toast.success('Employee e-signature timestamp recorded!')
      setSelDoc(upd)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const sendReminder = async (doc) => {
    setBusy(true)
    try {
      const upd = await api(`/hr/policy-docs/${doc.id}/remind`, { method: 'POST', body: JSON.stringify({}) })
      toast.success(`Automated reminders sent to pending employees for "${doc.title}"`)
      if (selDoc?.id === doc.id) setSelDoc(upd)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const draftNew = async () => {
    if (!form.title.trim()) { toast.error('Policy title required'); return }
    setBusy(true)
    try {
      await api('/hr/policy-docs', { method: 'POST', body: JSON.stringify(form) })
      toast.success(`Drafted policy "${form.title}" (Step 1/7)`)
      setShowNew(false)
      setForm({ title: '', version: 'v1.0', owner: 'HR & CISO', controls: ['HR-04'], summary: '' })
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  return (
    <div className="space-y-5">
      <Header
        icon={BookMarked}
        title="HR Policy Tunnel"
        sub="From draft policy to every employee's e-signed acknowledgement — InfoSec, Acceptable Use, BYOD (HR-04) & Employee Handbook (HR-05) with annual renewal."
        right={!isAuditor && <button onClick={() => setShowNew(true)} className="btn-blue !py-2 !px-4 !text-xs"><Plus size={14} /> Draft Policy</button>}
      />

      <HrWorkflowTunnel
        steps={HR_POLICY_TUNNEL_STEPS}
        stepCounts={stepCounts}
        completionTitle="POLICY ACKNOWLEDGED"
        completionRatio="7 / 7"
        completionDesc="Current version signed by every employee in scope."
        completionBadge="HR-04 & HR-05 met"
      />

      <div className="grid md:grid-cols-2 gap-4">
        {docs.map(doc => {
          const signedCount = (doc.acknowledgements || []).filter(a => activeEmps.some(e => e.id === a.empId)).length
          const total = Math.max(1, activeEmps.length)
          const pct = Math.round((signedCount / total) * 100)
          const st = HR_POLICY_TUNNEL_STEPS[Math.min(6, Math.max(0, (doc.tunnelStep || 1) - 1))]
          return (
            <div key={doc.id} className="bg-white rounded-2xl border border-[#e5e5ea] p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {(doc.controls || []).map(c => <span key={c} className="px-2 py-0.5 rounded-md bg-[#eef4ff] text-[#0064e0] font-mono text-[10.5px] font-bold">{c}</span>)}
                      <span className="font-mono text-xs text-[#6e6e73]">{doc.version}</span>
                    </div>
                    <h3 className="font-bold text-base text-[#1d1d1f] mt-1">{doc.title}</h3>
                  </div>
                  <span className={`status-pill ${pct === 100 ? 'pill-green' : 'pill-amber'}`}>{signedCount}/{activeEmps.length} signed</span>
                </div>
                <p className="text-xs text-[#6e6e73] mt-1.5 leading-relaxed">{doc.summary}</p>
                <div className="mt-3">
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="font-semibold text-[#0064e0]">Step {doc.tunnelStep}/7 · {st?.title}</span>
                    <span className="text-[#6e6e73]">{pct}% acknowledged</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#f0f0f2] overflow-hidden">
                    <div className={`h-full ${pct === 100 ? 'bg-[#1a7f4b]' : 'bg-[#0064e0]'}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              </div>
              <div className="pt-3 border-t border-[#f0f0f2] flex items-center justify-between gap-2 flex-wrap text-xs">
                <span className="text-[#86868b]">Annual review: <strong className="text-[#1d1d1f]">{doc.nextAnnualReview}</strong></span>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => setSelDoc(doc)} className="btn-outline !py-1 !px-2.5 !text-[11px]">Acknowledgements</button>
                  {!isAuditor && signedCount < activeEmps.length && (
                    <button disabled={busy} onClick={() => sendReminder(doc)} className="btn-outline !py-1 !px-2.5 !text-[11px]"><Bell size={11} /> Remind</button>
                  )}
                  {!isAuditor && doc.tunnelStep < 7 && (
                    <button disabled={busy} onClick={() => advanceDoc(doc)} className="btn-blue !py-1 !px-2.5 !text-[11px]">Step {doc.tunnelStep + 1} →</button>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Employee E-Signature Roster Drawer */}
      {selDoc && (
        <>
          <div className="drill-overlay" onClick={() => setSelDoc(null)} />
          <aside className="drill-panel !max-w-xl scero-scroll">
            <div className="px-5 py-4 border-b border-[#e5e5ea] sticky top-0 bg-white/95 backdrop-blur z-10 flex items-center justify-between">
              <div>
                <div className="text-[10.5px] font-mono font-bold text-[#0064e0]">{(selDoc.controls || []).join(', ')} · {selDoc.version}</div>
                <div className="font-bold text-base text-[#1d1d1f]">{selDoc.title} — E-Signatures</div>
              </div>
              <button onClick={() => setSelDoc(null)} className="win-btn !w-8 !h-8"><X size={17} /></button>
            </div>
            <div className="p-5 space-y-3">
              {activeEmps.map(emp => {
                const ack = (selDoc.acknowledgements || []).find(a => a.empId === emp.id)
                return (
                  <div key={emp.id} className="p-3 rounded-xl bg-white border border-[#e5e5ea] flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-semibold text-[#1d1d1f]">{emp.name} <span className="font-mono text-[#86868b] font-normal">({emp.id})</span></div>
                      <div className="text-[11px] text-[#6e6e73]">{emp.department} · {ack ? `E-signed on ${ack.signedAt}` : 'Awaiting acknowledgement'}</div>
                    </div>
                    {ack ? (
                      <span className="status-pill pill-green">✓ Signed</span>
                    ) : !isAuditor ? (
                      <button disabled={busy} onClick={() => ackForEmp(selDoc, emp.id)} className="btn-blue !py-1 !px-2.5 !text-[11px]">Record E-Sign</button>
                    ) : <span className="status-pill pill-amber">Pending</span>}
                  </div>
                )
              })}
            </div>
          </aside>
        </>
      )}

      {showNew && (
        <Modal
          title="Draft New HR Policy (Step 1 of 7)"
          onClose={() => setShowNew(false)}
          footer={
            <>
              <button onClick={() => setShowNew(false)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={draftNew} className="btn-blue !py-2 !text-sm">Save Draft</button>
            </>
          }
        >
          <div className="space-y-3">
            <Field label="Policy Title*"><input className="field" placeholder="e.g. Remote Work Security Policy" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Version"><input className="field" value={form.version} onChange={e => setForm({ ...form, version: e.target.value })} /></Field>
              <Field label="Maps To Control">
                <select className="field" value={form.controls[0]} onChange={e => setForm({ ...form, controls: [e.target.value] })}>
                  <option value="HR-04">HR-04 · Policy acknowledgement</option>
                  <option value="HR-05">HR-05 · Employee Handbook</option>
                </select>
              </Field>
            </div>
            <Field label="Policy Summary"><textarea className="field !h-20 resize-none text-xs" value={form.summary} onChange={e => setForm({ ...form, summary: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
    </div>
  )
}

/* ============================================================================
   MODULE 7 · HR COMPLIANCE DASHBOARD (Slide 10 — 7-Step Tunnel + 8/8 HR Controls)
   ============================================================================ */
export function HrComplianceDashboardView({ data, api, reload, isAuditor }) {
  const [tab, setTab] = useState('controls') // controls | matrix | gaps | reviews
  const [selControl, setSelControl] = useState(null)
  const [reviewNotes, setReviewNotes] = useState('')
  const [showExcModal, setShowExcModal] = useState(null)
  const [excJustification, setExcJustification] = useState('')
  const [busy, setBusy] = useState(false)

  const breakdown = data.controlBreakdown || []
  const gaps = data.complianceGaps || []
  const exceptions = data.complianceExceptions || []
  const employees = data.employees || []
  const hrControls = data.hrControls || []
  const greenControls = breakdown.filter(c => c.status === 'Complete').length

  const sendAlerts = async (controlId) => {
    setBusy(true)
    try {
      await api('/hr/compliance/remind', { method: 'POST', body: JSON.stringify({ controlId }) })
      toast.success('Compliance alert reminders dispatched to owners & managers')
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const logException = async () => {
    if (!showExcModal || !excJustification.trim()) { toast.error('Justification is required'); return }
    setBusy(true)
    try {
      await api('/hr/compliance/exceptions', {
        method: 'POST',
        body: JSON.stringify({
          controlId: showExcModal.controlId,
          empId: showExcModal.empId,
          empName: showExcModal.empName,
          justification: excJustification,
        }),
      })
      toast.success(`Exception logged for ${showExcModal.controlId} (${showExcModal.empName})`)
      setShowExcModal(null)
      setExcJustification('')
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const certifySemiAnnual = async (nextStatus) => {
    if (!selControl) return
    setBusy(true)
    try {
      const res = await api(`/controls/${selControl.id}/review`, {
        method: 'POST',
        body: JSON.stringify({ reviewStatus: nextStatus, reviewNotes }),
      })
      toast.success(`${selControl.id} marked "${nextStatus}" (synced with Compliance Hub)`)
      setSelControl(prev => prev ? { ...prev, ...res.control } : null)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const exportAuditPack = () => {
    const pack = {
      exportedAt: new Date().toISOString(),
      standard: 'Scero HR Controls HR-01 to HR-08',
      controlsSummary: breakdown,
      semiAnnualReviews: hrControls,
      openGaps: gaps,
      loggedExceptions: exceptions,
      employeeEvidenceMatrix: employees.map(e => ({ id: e.id, name: e.name, department: e.department, status: e.status, controls: e.controlsDetail })),
    }
    const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `scero-hr-audit-evidence-pack-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Audit evidence pack exported for HR-01 to HR-08!')
  }

  return (
    <div className="space-y-5">
      <Header
        icon={ShieldCheck}
        title="HR Compliance Dashboard"
        sub="Live evidence across all 8 HR controls (HR-01 to HR-08), per employee and per control — synced with the platform-wide Compliance Hub."
        right={
          <div className="flex items-center gap-2 flex-wrap">
            {!isAuditor && gaps.length > 0 && (
              <button disabled={busy} onClick={() => sendAlerts('HR-ALL')} className="btn-outline !py-2 !px-3 !text-xs bg-white"><Mail size={13} /> Send Alerts</button>
            )}
            <a href="/modules/hub/" target="_blank" rel="noopener noreferrer" className="btn-outline !py-2 !px-3 !text-xs bg-white">
              <ExternalLink size={13} /> Global Compliance Hub
            </a>
            <button onClick={exportAuditPack} className="btn-blue !py-2 !px-3.5 !text-xs"><Download size={13} /> Export Audit Pack</button>
          </div>
        }
      />

      <HrWorkflowTunnel
        steps={HR_COMPLIANCE_TUNNEL_STEPS}
        completedUpTo={gaps.length === 0 ? 7 : 4}
        completionTitle="AUDIT READY"
        completionRatio={`${greenControls} / 8`}
        completionDesc="All eight HR controls green, with evidence on file."
        completionBadge="Controls met"
      />

      {/* Sub-view switcher */}
      <div className="inline-flex bg-[#ececed] p-1 rounded-xl gap-1 flex-wrap">
        {[
          ['controls', `8 HR Controls (HR-01–HR-08)`],
          ['matrix', `Per-Employee Matrix (${employees.length})`],
          ['gaps', `Gaps & Exceptions (${gaps.length})`],
          ['reviews', `6-Month Hub Sign-off (${data.hrCompliance?.passed || 0}/${data.hrCompliance?.total || 8})`],
        ].map(([k, l]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${tab === k ? 'bg-white text-[#1d1d1f] shadow-sm' : 'text-[#6e6e73] hover:text-[#1d1d1f]'}`}
          >
            {l}
          </button>
        ))}
      </div>

      {/* TAB 1: LIVE 8 CONTROLS GRID */}
      {tab === 'controls' && (
        <div className="grid md:grid-cols-2 gap-3.5">
          {breakdown.map(c => (
            <div key={c.id} className="bg-white rounded-2xl border border-[#e5e5ea] p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-[#0f4c9c] text-white font-mono text-xs font-bold">{c.id}</span>
                    <span className="font-bold text-sm text-[#1d1d1f]">{c.title}</span>
                  </div>
                  <span className={`status-pill shrink-0 ${c.status === 'Complete' ? 'pill-green' : c.status === 'Overdue' ? 'pill-red' : 'pill-amber'}`}>
                    {c.status}
                  </span>
                </div>
                <p className="text-xs text-[#6e6e73] mt-1.5">{c.detail}</p>
              </div>
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="text-[#515154] font-medium">{c.complete}/{c.total} complete · {c.pending} pending · {c.overdue} overdue</span>
                  <span className="font-bold text-[#0064e0]">{c.pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-[#f0f0f2] overflow-hidden">
                  <div className={`h-full ${c.overdue > 0 ? 'bg-[#c0392b]' : c.pct === 100 ? 'bg-[#1a7f4b]' : 'bg-[#0064e0]'}`} style={{ width: `${c.pct}%` }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: PER-EMPLOYEE × PER-CONTROL MATRIX */}
      {tab === 'matrix' && (
        <div className="card-plain bg-white rounded-2xl overflow-hidden">
          <div className="overflow-x-auto scero-scroll">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Employee</th>
                  {HR_CONTROLS_CATALOG.map(c => <th key={c.id} className="font-mono text-center">{c.id}</th>)}
                </tr>
              </thead>
              <tbody>
                {employees.map(emp => (
                  <tr key={emp.id}>
                    <td className="whitespace-nowrap">
                      <div className="font-semibold text-xs text-[#1d1d1f]">{emp.name}</div>
                      <div className="text-[10.5px] text-[#86868b]">{emp.department}</div>
                    </td>
                    {HR_CONTROLS_CATALOG.map(c => {
                      const st = emp.controlsDetail?.[c.id] || 'Pending'
                      return (
                        <td key={c.id} className="text-center">
                          <span className={`inline-block w-6 h-6 rounded-full text-[11px] font-bold leading-6 ${
                            st === 'Complete' ? 'bg-[#e3f6ec] text-[#1a7f4b]' : st === 'Overdue' ? 'bg-[#fdeceb] text-[#c0392b]' : 'bg-[#fef3e0] text-[#b76e00]'
                          }`} title={`${emp.name} · ${c.id}: ${st}`}>
                            {st === 'Complete' ? '✓' : st === 'Overdue' ? '!' : '·'}
                          </span>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: GAPS FLAGGED & EXCEPTIONS LOGGED */}
      {tab === 'gaps' && (
        <div className="space-y-4">
          {!gaps.length ? (
            <Empty text="Zero open HR compliance gaps — all employees meet HR-01 through HR-08!" />
          ) : (
            <div className="card-plain bg-white rounded-2xl overflow-hidden">
              <div className="overflow-x-auto scero-scroll">
                <table className="tbl">
                  <thead><tr><th>Control</th><th>Employee</th><th>Owner</th><th>Reason</th><th>Status</th><th className="!text-right">HR Follow-up</th></tr></thead>
                  <tbody>
                    {gaps.map(g => (
                      <tr key={g.id}>
                        <td className="font-mono text-xs font-bold text-[#0064e0]">{g.controlId}</td>
                        <td className="text-xs font-semibold text-[#1d1d1f]">{g.empName} <span className="text-[#86868b] font-normal">({g.department})</span></td>
                        <td className="text-xs">{g.owner}</td>
                        <td className="text-xs text-[#515154]">{g.reason}</td>
                        <td><span className={`status-pill ${g.status === 'Overdue' ? 'pill-red' : 'pill-amber'}`}>{g.status}</span></td>
                        <td className="text-right">
                          {!isAuditor && (
                            <button onClick={() => setShowExcModal(g)} className="btn-outline !py-1 !px-2.5 !text-[11px]">Log Exception</button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {exceptions.length > 0 && (
            <div className="bg-white rounded-2xl border border-[#e5e5ea] p-4 space-y-2">
              <div className="text-xs font-bold text-[#1d1d1f]">Logged Exceptions ({exceptions.length})</div>
              {exceptions.map(ex => (
                <div key={ex.id} className="p-3 rounded-xl bg-[#f7f8fa] text-xs flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <span className="font-mono font-bold text-[#0064e0]">{ex.controlId}</span> · <strong>{ex.empName}</strong>: {ex.justification}
                  </div>
                  <span className="text-[11px] text-[#86868b]">By {ex.loggedBy} · Expires {ex.expiresAt}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: SEMI-ANNUAL COMPLIANCE HUB CERTIFICATION */}
      {tab === 'reviews' && (
        <div className="card-plain bg-white rounded-2xl overflow-hidden">
          <div className="px-5 py-3 border-b border-[#ececed] bg-[#fafbfc] text-xs text-[#515154]">
            Semi-annual (6-month) auditor sign-off synced directly to the platform-wide <strong>Compliance Hub</strong>. Controls start as <strong>Pending Review</strong> until certified.
          </div>
          <div className="overflow-x-auto scero-scroll">
            <table className="tbl">
              <thead><tr><th>Control</th><th>Title</th><th>Last Reviewed</th><th>Next 6-Mo Due</th><th>Status</th><th className="!text-right">Action</th></tr></thead>
              <tbody>
                {hrControls.map(c => (
                  <tr key={c.id} className="clickable" onClick={() => { setSelControl(c); setReviewNotes(c.reviewNotes || '') }}>
                    <td className="font-mono text-xs font-bold text-[#0064e0]">{c.id}</td>
                    <td className="text-xs font-semibold text-[#1d1d1f]">{c.title}</td>
                    <td className="text-xs font-mono text-[#6e6e73]">{c.lastReviewedAt || 'Not reviewed'}</td>
                    <td className="text-xs font-mono text-[#6e6e73]">{c.nextReviewDue || '—'}</td>
                    <td><Pill status={c.status} /></td>
                    <td className="text-right"><button className="btn-outline !py-1 !px-2.5 !text-[11px]">Certify</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Log Exception Modal */}
      {showExcModal && (
        <Modal
          title={`Log Exception · ${showExcModal.controlId} (${showExcModal.empName})`}
          onClose={() => setShowExcModal(null)}
          footer={
            <>
              <button onClick={() => setShowExcModal(null)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={logException} className="btn-blue !py-2 !text-sm">Save Exception</button>
            </>
          }
        >
          <Field label="Documented Exception Justification*">
            <textarea className="field !h-24 resize-none text-xs" placeholder="Explain approved temporary waiver & target remediation date…" value={excJustification} onChange={e => setExcJustification(e.target.value)} />
          </Field>
        </Modal>
      )}

      {/* Semi-Annual Control Certification Drawer */}
      {selControl && (
        <>
          <div className="drill-overlay" onClick={() => setSelControl(null)} />
          <aside className="drill-panel scero-scroll">
            <div className="px-5 py-4 border-b border-[#e5e5ea] sticky top-0 bg-white/95 backdrop-blur z-10 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-mono font-bold text-[#0064e0]">{selControl.id} · Semi-Annual Review</div>
                <div className="font-bold text-sm text-[#1d1d1f]">{selControl.title}</div>
              </div>
              <button onClick={() => setSelControl(null)} className="win-btn !w-8 !h-8"><X size={17} /></button>
            </div>
            <div className="p-5 space-y-4">
              <Pill status={selControl.status} />
              <p className="text-xs text-[#515154] leading-relaxed">{selControl.reqText}</p>
              {!isAuditor && (
                <div className="space-y-3">
                  <textarea className="field !h-24 resize-none text-xs" placeholder="Review & evidence notes…" value={reviewNotes} onChange={e => setReviewNotes(e.target.value)} />
                  <div className="flex flex-wrap gap-2">
                    <button disabled={busy} onClick={() => certifySemiAnnual('Passed')} className="btn-blue !py-2 !px-3.5 !text-xs"><CheckCircle2 size={13} /> Certify Passed</button>
                    <button disabled={busy} onClick={() => certifySemiAnnual('In Review')} className="btn-outline !py-2 !px-3 !text-xs">In Review</button>
                    <button disabled={busy} onClick={() => certifySemiAnnual('Needs Evidence')} className="px-3 py-2 rounded-full text-xs font-semibold bg-[#fdeceb] text-[#c0392b]">Needs Evidence</button>
                  </div>
                </div>
              )}
            </div>
          </aside>
        </>
      )}
    </div>
  )
}
