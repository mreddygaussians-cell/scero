'use client'

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  Users, Network, Search, Plus, LayoutGrid, List, Mail, Phone, MapPin,
  ShieldCheck, Laptop, GraduationCap, DollarSign, X, ZoomIn, ZoomOut,
  ChevronDown, ChevronRight, Building2, Check, UserCog, Power,
} from 'lucide-react'
import { Header, Metrics, Pill, Modal, Field, Empty } from '@/components/scero/ui'
import { HR_DEPARTMENTS, EMPLOYMENT_TYPES } from '@/lib/scero/hrCatalog'

const DEPT_COLORS = {
  Executive: '#1d1d1f',
  'Security & Compliance': '#0064e0',
  'People Operations': '#e11d74',
  Engineering: '#7c3aed',
  'Product & Design': '#ee6b1f',
  'Finance & Legal': '#0d9488',
  'Customer Success': '#1a7f4b',
}
const deptColor = (d) => DEPT_COLORS[d] || '#0064e0'
const initials = (name) => String(name || 'SC').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
const fmtMoney = (n) => `$${Number(n || 0).toLocaleString()}`

/* ============================================================================
   PEOPLE DIRECTORY (HRISELINK SaaS Reference)
   ============================================================================ */
export function HrPeopleView({ data, api, reload, isAuditor, onGoGovernance }) {
  const [view, setView] = useState('table') // table | grid
  const [search, setSearch] = useState('')
  const [deptFilter, setDeptFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selected, setSelected] = useState(null)
  const [editModal, setEditModal] = useState(null)
  const [busy, setBusy] = useState(false)

  const filtered = data.employees.filter(e => {
    if (deptFilter !== 'all' && e.department !== deptFilter) return false
    if (statusFilter !== 'all' && e.status !== statusFilter) return false
    if (search && !`${e.id} ${e.name} ${e.email} ${e.role} ${e.department} ${e.location}`.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const saveEmployee = async () => {
    if (!editModal?.name?.trim() || !editModal?.email?.trim()) { toast.error('Name and email are required'); return }
    setBusy(true)
    try {
      const res = editModal.id
        ? await api(`/hr/employees/${editModal.id}`, { method: 'PUT', body: JSON.stringify(editModal) })
        : await api('/hr/employees', { method: 'POST', body: JSON.stringify(editModal) })
      toast.success(editModal.id ? 'Employee profile updated' : 'Employee added to directory')
      setEditModal(null)
      if (selected?.id === res.id) setSelected(res)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const triggerOffboard = async (emp) => {
    if (!window.confirm(`Initiate 24-hour revocation offboarding pipeline for ${emp.name}?`)) return
    try {
      await api('/hr/offboarding', { method: 'POST', body: JSON.stringify({ empId: emp.id, empName: emp.name, department: emp.department, trigger: 'Separation' }) })
      toast.warning(`Offboarding initiated for ${emp.name}`)
      setSelected(null)
      await reload()
      onGoGovernance && onGoGovernance()
    } catch (e) { toast.error(e.message) }
  }

  const verifiedPct = data.employees.length
    ? Math.round((data.employees.filter(e => e.bgvStatus === 'Verified').length / data.employees.length) * 100)
    : 100

  const empAssets = selected ? data.assets.filter(a => String(a.custodian || '').toLowerCase() === selected.name.toLowerCase()) : []
  const empTrainings = selected ? data.trainings.filter(t => t.empId === selected.id || String(t.name || '').toLowerCase() === selected.name.toLowerCase()) : []

  return (
    <>
      <Header
        icon={Users}
        title="People Management & Directory"
        sub="Authoritative workforce registry synced with Scero Org Hierarchy, Asset Register, LMS Trainings, Payroll and BGV compliance."
        right={
          !isAuditor && (
            <button
              onClick={() => setEditModal({ name: '', email: '', role: '', department: 'Engineering', managerId: 'EMP-001', location: 'Bengaluru, IN', employmentType: 'Full-Time', status: 'Active', phone: '', baseSalary: 115000 })}
              className="btn-blue !py-2 !px-4 !text-xs"
            >
              <Plus size={14} /> Add Employee
            </button>
          )
        }
      />

      <Metrics items={[
        { label: 'Active Staff', value: data.employees.filter(e => e.status === 'Active').length, icon: Users },
        { label: 'Departments', value: new Set(data.employees.map(e => e.department)).size, color: 'text-[#0064e0]', icon: Building2 },
        { label: 'BGV Verified', value: `${verifiedPct}%`, color: 'text-[#1a7f4b]', icon: ShieldCheck },
        { label: 'Full-Time Ratio', value: `${data.employees.length ? Math.round((data.employees.filter(e => e.employmentType === 'Full-Time').length / data.employees.length) * 100) : 100}%`, color: 'text-[#7c3aed]', icon: Users },
      ]} />

      {/* Filter Bar */}
      <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="search-wrap w-64">
            <Search size={14} />
            <input className="field !py-2 text-xs" placeholder="Search name, ID, role, city…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="field !w-48 !py-2 text-xs" value={deptFilter} onChange={e => setDeptFilter(e.target.value)}>
            <option value="all">All Departments</option>
            {HR_DEPARTMENTS.map(d => <option key={d}>{d}</option>)}
          </select>
          <select className="field !w-36 !py-2 text-xs" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="all">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Offboarding">Offboarding</option>
            <option value="Exited">Exited</option>
          </select>
        </div>

        <div className="inline-flex bg-[#ececed] p-1 rounded-xl gap-1">
          <button onClick={() => setView('table')} className={`p-1.5 rounded-lg transition ${view === 'table' ? 'bg-white text-[#1d1d1f] shadow-sm' : 'text-[#6e6e73]'}`} title="Table view"><List size={15} /></button>
          <button onClick={() => setView('grid')} className={`p-1.5 rounded-lg transition ${view === 'grid' ? 'bg-white text-[#1d1d1f] shadow-sm' : 'text-[#6e6e73]'}`} title="Card grid view"><LayoutGrid size={15} /></button>
        </div>
      </div>

      {/* TABLE VIEW */}
      {view === 'table' && (
        <div className="card-plain bg-white rounded-2xl overflow-hidden">
          <div className="overflow-x-auto scero-scroll">
            <table className="tbl">
              <thead><tr><th>Employee</th><th>Department & Role</th><th>Manager</th><th>Location</th><th>BGV / NDA</th><th>Hire Date</th><th>Status</th></tr></thead>
              <tbody>
                {filtered.map(e => (
                  <tr key={e.id} className="clickable" onClick={() => setSelected(e)}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-[11px] font-bold shrink-0" style={{ background: deptColor(e.department) }}>
                          {initials(e.name)}
                        </div>
                        <div>
                          <div className="font-semibold text-[#1d1d1f]">{e.name}</div>
                          <div className="text-xs text-[#86868b]"><span className="font-mono text-[#0064e0]">{e.id}</span> · {e.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="text-xs font-semibold text-[#1d1d1f]">{e.role}</div>
                      <div className="text-[11px] text-[#86868b]">{e.department} · {e.employmentType}</div>
                    </td>
                    <td className="text-xs text-[#515154]">{data.employees.find(m => m.id === e.managerId)?.name || '—'}</td>
                    <td className="text-xs text-[#6e6e73]">{e.location}</td>
                    <td><Pill status={e.bgvStatus === 'Verified' ? 'Compliant' : 'Pending'} /></td>
                    <td className="text-xs text-[#6e6e73]">{e.hireDate}</td>
                    <td><Pill status={e.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CARD GRID VIEW */}
      {view === 'grid' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(e => (
            <div key={e.id} onClick={() => setSelected(e)} className="card-a p-5 cursor-pointer flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-sm" style={{ background: deptColor(e.department) }}>
                    {initials(e.name)}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-[#1d1d1f] truncate">{e.name}</div>
                    <div className="text-xs text-[#6e6e73] truncate">{e.role}</div>
                  </div>
                </div>
                <Pill status={e.status} />
              </div>
              <div className="space-y-1.5 text-xs text-[#6e6e73]">
                <div className="flex items-center justify-between"><span>Department</span><strong className="text-[#1d1d1f]">{e.department}</strong></div>
                <div className="flex items-center justify-between"><span>Location</span><span className="text-[#1d1d1f]">{e.location}</span></div>
                <div className="flex items-center justify-between"><span>Annual PTO Left</span><span className="font-semibold text-[#0064e0]">{e.leaveBalance?.annual ?? 20} days</span></div>
              </div>
              <div className="pt-3 border-t border-[#f0f0f2] flex items-center justify-between text-[11px] text-[#86868b]">
                <span className="font-mono text-[#0064e0]">{e.id}</span>
                <span>Joined {e.hireDate}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* EMPLOYEE PROFILE SLIDE-OVER DRAWER */}
      {selected && (
        <>
          <div className="drill-overlay" onClick={() => setSelected(null)} />
          <aside className="drill-panel scero-scroll">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-[#e5e5ea] sticky top-0 bg-white/95 backdrop-blur z-10">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-xs shrink-0" style={{ background: deptColor(selected.department) }}>
                {initials(selected.name)}
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-[#1d1d1f] truncate">{selected.name}</div>
                <div className="text-xs text-[#86868b] truncate">{selected.id} · {selected.role}</div>
              </div>
              <button onClick={() => setSelected(null)} className="ml-auto text-[#86868b] hover:text-[#1d1d1f]"><X size={18} /></button>
            </div>
            <div className="p-5 space-y-5">
              <div className="flex items-center gap-2 flex-wrap">
                <Pill status={selected.status} />
                <span className="chip">{selected.department}</span>
                <span className="chip">{selected.employmentType}</span>
                <Pill status={selected.bgvStatus === 'Verified' ? 'BGV Verified' : 'BGV Pending'} />
              </div>

              <div className="card-flat p-4 rounded-xl space-y-2 text-xs text-[#424245]">
                <div className="flex items-center gap-2"><Mail size={13} className="text-[#0064e0]" /> {selected.email}</div>
                <div className="flex items-center gap-2"><Phone size={13} className="text-[#0064e0]" /> {selected.phone}</div>
                <div className="flex items-center gap-2"><MapPin size={13} className="text-[#0064e0]" /> {selected.location} · Joined {selected.hireDate}</div>
                <div className="flex items-center gap-2"><Network size={13} className="text-[#0064e0]" /> Reports to: <strong>{data.employees.find(m => m.id === selected.managerId)?.name || 'Board / Executive'}</strong></div>
              </div>

              {/* Leave Balance */}
              <div>
                <div className="field-label">Leave Balances Remaining</div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="card-plain p-3 rounded-xl text-center"><div className="text-lg font-bold text-[#0064e0]">{selected.leaveBalance?.annual ?? 20}d</div><div className="text-[10px] text-[#86868b] uppercase font-semibold">Annual PTO</div></div>
                  <div className="card-plain p-3 rounded-xl text-center"><div className="text-lg font-bold text-[#b76e00]">{selected.leaveBalance?.sick ?? 10}d</div><div className="text-[10px] text-[#86868b] uppercase font-semibold">Sick</div></div>
                  <div className="card-plain p-3 rounded-xl text-center"><div className="text-lg font-bold text-[#0d9488]">{selected.leaveBalance?.wfh ?? 24}d</div><div className="text-[10px] text-[#86868b] uppercase font-semibold">WFH</div></div>
                </div>
              </div>

              {/* Compensation Snapshot */}
              <div className="card-plain p-4 rounded-xl">
                <div className="text-xs font-semibold text-[#1d1d1f] flex items-center gap-1.5 mb-2"><DollarSign size={13} className="text-[#1a7f4b]" /> Compensation Snapshot</div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div><span className="text-[#86868b]">Annual Base:</span> <strong className="text-[#1d1d1f]">{fmtMoney(selected.baseSalary)}</strong></div>
                  <div><span className="text-[#86868b]">Allowances:</span> <strong className="text-[#1d1d1f]">{fmtMoney(selected.allowance)}</strong></div>
                  <div><span className="text-[#86868b]">Annual Bonus:</span> <strong className="text-[#1d1d1f]">{fmtMoney(selected.bonus)}</strong></div>
                  <div><span className="text-[#86868b]">Bank Verified:</span> <strong className="text-[#1a7f4b]">{selected.bankVerified ? 'Yes' : 'Pending'}</strong></div>
                </div>
              </div>

              {/* Synced Assets & LMS Trainings */}
              <div>
                <div className="field-label flex items-center gap-1"><Laptop size={12} /> Assigned Fleet Assets ({empAssets.length})</div>
                {empAssets.length ? empAssets.map(a => (
                  <div key={a.id} className="card-flat p-2.5 rounded-xl text-xs mb-1.5 flex items-center justify-between">
                    <div><strong className="text-[#1d1d1f]">{a.name}</strong><div className="text-[10px] text-[#86868b]">{a.encryption} · {a.mdm}</div></div>
                    <Pill status={a.status} />
                  </div>
                )) : <div className="text-xs text-[#86868b]">No hardware assets mapped yet.</div>}
              </div>

              <div>
                <div className="field-label flex items-center gap-1"><GraduationCap size={12} /> Security LMS Trainings ({empTrainings.length})</div>
                {empTrainings.length ? empTrainings.map((t, i) => (
                  <div key={i} className="card-flat p-2.5 rounded-xl text-xs mb-1.5 flex items-center justify-between gap-2">
                    <div className="min-w-0"><div className="font-medium text-[#1d1d1f] truncate">{t.course}</div><div className="text-[10px] text-[#86868b]">Due {t.dueDate}</div></div>
                    <Pill status={t.status} />
                  </div>
                )) : <div className="text-xs text-[#86868b]">No training assignments yet.</div>}
              </div>

              {!isAuditor && (
                <div className="flex gap-2 pt-3 border-t border-[#ececed]">
                  <button onClick={() => setEditModal({ ...selected })} className="btn-blue flex-1 justify-center !py-2 !text-xs"><UserCog size={13} /> Edit Profile</button>
                  {selected.status === 'Active' && (
                    <button onClick={() => triggerOffboard(selected)} className="btn-outline !py-2 !px-3 !text-xs !text-[#c0392b]"><Power size={13} /> Offboard</button>
                  )}
                </div>
              )}
            </div>
          </aside>
        </>
      )}

      {/* MODAL: ADD / EDIT EMPLOYEE */}
      {editModal && (
        <Modal
          wide
          title={editModal.id ? `Edit Employee · ${editModal.name}` : 'Add Employee to Directory'}
          onClose={() => setEditModal(null)}
          footer={
            <>
              <button onClick={() => setEditModal(null)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={saveEmployee} className="btn-blue !py-2 !text-sm"><Check size={14} /> Save Employee</button>
            </>
          }
        >
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Full Name*"><input className="field" value={editModal.name} onChange={e => setEditModal({ ...editModal, name: e.target.value })} /></Field>
            <Field label="Corporate Email*"><input className="field" value={editModal.email} onChange={e => setEditModal({ ...editModal, email: e.target.value })} /></Field>
            <Field label="Job Title"><input className="field" value={editModal.role} onChange={e => setEditModal({ ...editModal, role: e.target.value })} /></Field>
            <Field label="Department"><select className="field" value={editModal.department} onChange={e => setEditModal({ ...editModal, department: e.target.value })}>{HR_DEPARTMENTS.map(d => <option key={d}>{d}</option>)}</select></Field>
            <Field label="Reporting Manager">
              <select className="field" value={editModal.managerId || ''} onChange={e => setEditModal({ ...editModal, managerId: e.target.value || null })}>
                <option value="">None (Top Executive)</option>
                {data.employees.filter(x => x.id !== editModal.id).map(m => <option key={m.id} value={m.id}>{m.name} ({m.role})</option>)}
              </select>
            </Field>
            <Field label="Employment Type"><select className="field" value={editModal.employmentType} onChange={e => setEditModal({ ...editModal, employmentType: e.target.value })}>{EMPLOYMENT_TYPES.map(t => <option key={t}>{t}</option>)}</select></Field>
            <Field label="Location"><input className="field" value={editModal.location} onChange={e => setEditModal({ ...editModal, location: e.target.value })} /></Field>
            <Field label="Annual Base Salary (USD)"><input type="number" className="field" value={editModal.baseSalary} onChange={e => setEditModal({ ...editModal, baseSalary: Number(e.target.value) })} /></Field>
          </div>
        </Modal>
      )}
    </>
  )
}

/* ============================================================================
   INTERACTIVE ORG HIERARCHY CHART (Organization Chart Dribbble Reference)
   ============================================================================ */
export function HrOrgChartView({ data, api, reload, isAuditor }) {
  const [zoom, setZoom] = useState(1)
  const [search, setSearch] = useState('')
  const [collapsed, setCollapsed] = useState({})
  const [reassignEmp, setReassignEmp] = useState(null)
  const [newMgrId, setNewMgrId] = useState('')
  const [busy, setBusy] = useState(false)

  const employees = data.employees.filter(e => e.status !== 'Exited')
  const roots = employees.filter(e => !e.managerId || !employees.some(m => m.id === e.managerId))

  const countSubtree = (id) => {
    const kids = employees.filter(e => e.managerId === id)
    return kids.reduce((sum, k) => sum + 1 + countSubtree(k.id), 0)
  }

  const saveReassign = async () => {
    if (!reassignEmp) return
    setBusy(true)
    try {
      await api(`/hr/employees/${reassignEmp.id}`, { method: 'PUT', body: JSON.stringify({ managerId: newMgrId || null }) })
      toast.success(`Reporting line updated for ${reassignEmp.name}`)
      setReassignEmp(null)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const TreeNode = ({ emp }) => {
    const reports = employees.filter(e => e.managerId === emp.id)
    const isCollapsed = !!collapsed[emp.id]
    const totalUnder = countSubtree(emp.id)
    const accent = deptColor(emp.department)
    const matches = search && `${emp.name} ${emp.role} ${emp.department}`.toLowerCase().includes(search.toLowerCase())

    return (
      <div className="flex flex-col items-center">
        {/* Node Card */}
        <div
          onClick={() => { setReassignEmp(emp); setNewMgrId(emp.managerId || '') }}
          className={`w-56 bg-white rounded-2xl border p-3.5 shadow-sm hover:shadow-md transition cursor-pointer relative ${
            matches ? 'border-[#0064e0] ring-2 ring-[#0064e0]/25' : 'border-[#e5e5ea] hover:border-[#0064e0]'
          }`}
          style={{ borderTopWidth: 4, borderTopColor: accent }}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white text-xs font-bold shrink-0" style={{ background: accent }}>
              {initials(emp.name)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-[#1d1d1f] truncate">{emp.name}</div>
              <div className="text-[11px] text-[#6e6e73] truncate">{emp.role}</div>
            </div>
          </div>
          <div className="mt-2.5 pt-2 border-t border-[#f2f2f7] flex items-center justify-between text-[10px]">
            <span className="font-semibold" style={{ color: accent }}>{emp.department}</span>
            <span className="text-[#86868b]">{emp.location?.split(',')[0]}</span>
          </div>
          {reports.length > 0 && (
            <button
              onClick={(e) => { e.stopPropagation(); setCollapsed(c => ({ ...c, [emp.id]: !c[emp.id] })) }}
              className="absolute -bottom-3 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-white border border-[#d2d2d7] text-[10px] font-bold text-[#515154] hover:border-[#0064e0] hover:text-[#0064e0] flex items-center gap-0.5 shadow-sm"
            >
              {isCollapsed ? <ChevronRight size={10} /> : <ChevronDown size={10} />}
              {reports.length} {totalUnder > reports.length ? `(${totalUnder})` : ''}
            </button>
          )}
        </div>

        {/* Children Connectors & Row */}
        {reports.length > 0 && !isCollapsed && (
          <div className="flex flex-col items-center">
            <div className="w-px h-7 bg-[#d2d2d7]" />
            <div className="flex items-start gap-5 relative pt-5">
              {reports.length > 1 && (
                <div className="absolute top-0 left-28 right-28 h-px bg-[#d2d2d7]" />
              )}
              {reports.map(child => (
                <div key={child.id} className="flex flex-col items-center relative">
                  <div className="w-px h-5 bg-[#d2d2d7] -mt-5" />
                  <TreeNode emp={child} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <>
      <Header
        icon={Network}
        title="Organization Hierarchy Chart"
        sub="Auto-generated live reporting tree from the People Directory. Click any employee card to inspect or reassign their reporting manager."
        right={
          <div className="flex items-center gap-2 flex-wrap">
            <div className="search-wrap w-52">
              <Search size={14} />
              <input className="field !py-1.5 text-xs" placeholder="Highlight person or dept…" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <div className="inline-flex items-center bg-white border border-[#e5e5ea] rounded-xl p-1 gap-1">
              <button onClick={() => setZoom(z => Math.max(0.65, Number((z - 0.1).toFixed(2))))} className="win-btn !w-7 !h-7"><ZoomOut size={14} /></button>
              <span className="text-xs font-semibold text-[#515154] px-1.5">{Math.round(zoom * 100)}%</span>
              <button onClick={() => setZoom(z => Math.min(1.2, Number((z + 0.1).toFixed(2))))} className="win-btn !w-7 !h-7"><ZoomIn size={14} /></button>
            </div>
          </div>
        }
      />

      {/* Department Legend */}
      <div className="flex flex-wrap gap-3 mb-4 text-xs text-[#515154]">
        {Object.entries(DEPT_COLORS).map(([d, c]) => (
          <span key={d} className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: c }} /> {d}
          </span>
        ))}
      </div>

      {/* Interactive Org Tree Canvas */}
      <div className="card-plain bg-[#fafbfc] rounded-2xl p-8 overflow-x-auto scero-scroll min-h-[540px] bg-grid">
        <div
          className="inline-flex flex-col items-center min-w-full transition-transform origin-top"
          style={{ transform: `scale(${zoom})` }}
        >
          <div className="flex items-start gap-10">
            {roots.map(r => <TreeNode key={r.id} emp={r} />)}
          </div>
        </div>
      </div>

      {/* Reassign Reporting Manager Modal */}
      {reassignEmp && (
        <Modal
          title={`Reporting Line · ${reassignEmp.name}`}
          onClose={() => setReassignEmp(null)}
          footer={
            <>
              <button onClick={() => setReassignEmp(null)} className="btn-outline !py-2 !text-sm">Close</button>
              {!isAuditor && <button disabled={busy} onClick={saveReassign} className="btn-blue !py-2 !text-sm"><Check size={14} /> Save Reporting Line</button>}
            </>
          }
        >
          <div className="space-y-3">
            <div className="card-flat p-3.5 rounded-xl text-xs space-y-1">
              <div className="font-semibold text-sm text-[#1d1d1f]">{reassignEmp.name}</div>
              <div className="text-[#6e6e73]">{reassignEmp.role} · {reassignEmp.department} · {reassignEmp.location}</div>
              <div className="text-[#86868b]">Direct reports: <strong>{employees.filter(e => e.managerId === reassignEmp.id).length}</strong></div>
            </div>
            {!isAuditor && (
              <Field label="Reassign Reporting Manager">
                <select className="field" value={newMgrId} onChange={e => setNewMgrId(e.target.value)}>
                  <option value="">None (Top Executive)</option>
                  {employees.filter(e => e.id !== reassignEmp.id).map(m => (
                    <option key={m.id} value={m.id}>{m.name} — {m.role}</option>
                  ))}
                </select>
              </Field>
            )}
          </div>
        </Modal>
      )}
    </>
  )
}
