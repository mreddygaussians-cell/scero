'use client'

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  Calendar, ChevronLeft, ChevronRight, Plus, Check, X, Clock, CalendarOff, Users,
} from 'lucide-react'
import { Header, Metrics, Pill, Modal, Field, Empty } from '@/components/scero/ui'
import { HR_DEPARTMENTS, LEAVE_TYPES } from '@/lib/scero/hrCatalog'

const getLeaveStyle = (type) => LEAVE_TYPES.find(t => t.id === type) || LEAVE_TYPES[0]

export function HrAbsencesView({ data, api, reload, isAuditor }) {
  const nowDate = new Date()
  const [year, setYear] = useState(nowDate.getFullYear())
  const [month, setMonth] = useState(nowDate.getMonth()) // 0-indexed
  const [deptFilter, setDeptFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [showModal, setShowModal] = useState(false)
  const [busy, setBusy] = useState(false)

  const monthStr = `${year}-${String(month + 1).padStart(2, '0')}`
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const monthLabel = new Date(year, month, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const todayIso = new Date().toISOString().slice(0, 10)

  const [form, setForm] = useState({
    empId: data.employees[0]?.id || '',
    type: 'Annual Leave',
    startDate: `${monthStr}-15`,
    endDate: `${monthStr}-17`,
    reason: '',
    autoApprove: false,
  })

  const days = useMemo(() => {
    return Array.from({ length: daysInMonth }, (_, i) => {
      const d = i + 1
      const dt = new Date(year, month, d)
      const dow = dt.getDay()
      const iso = `${monthStr}-${String(d).padStart(2, '0')}`
      return { d, iso, dow, isWeekend: dow === 0 || dow === 6, shortDay: ['S', 'M', 'T', 'W', 'T', 'F', 'S'][dow] }
    })
  }, [year, month, daysInMonth, monthStr])

  const prevMonth = () => {
    if (month === 0) { setYear(y => y - 1); setMonth(11) } else { setMonth(m => m - 1) }
  }
  const nextMonth = () => {
    if (month === 11) { setYear(y => y + 1); setMonth(0) } else { setMonth(m => m + 1) }
  }

  const visibleEmployees = data.employees.filter(e => e.status !== 'Exited' && (deptFilter === 'all' || e.department === deptFilter))
  const visibleLeaves = data.leaves.filter(l => (typeFilter === 'all' || l.type === typeFilter) && l.status !== 'Rejected')

  const getLeaveForCell = (empId, iso) => {
    return visibleLeaves.find(l => l.empId === empId && l.startDate <= iso && l.endDate >= iso)
  }

  const submitLeave = async () => {
    if (!form.empId || !form.startDate || !form.endDate) { toast.error('Select employee and date range'); return }
    if (form.endDate < form.startDate) { toast.error('End date must be on or after start date'); return }
    setBusy(true)
    try {
      await api('/hr/leaves', { method: 'POST', body: JSON.stringify(form) })
      toast.success('Leave / absence logged')
      setShowModal(false)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const decideLeave = async (id, decision) => {
    try {
      await api(`/hr/leaves/${id}/decide`, { method: 'POST', body: JSON.stringify({ decision }) })
      toast.success(decision === 'approve' ? 'Leave approved & balance updated' : 'Leave request rejected')
      await reload()
    } catch (e) { toast.error(e.message) }
  }

  const pendingReqs = data.leaves.filter(l => l.status === 'Pending')
  const approvedThisMonth = data.leaves.filter(l => l.status === 'Approved' && (l.startDate.startsWith(monthStr) || l.endDate.startsWith(monthStr)))
  const totalDaysOff = approvedThisMonth.reduce((s, l) => s + Number(l.days || 0), 0)

  return (
    <>
      <Header
        icon={Calendar}
        title="Absences & Leave Calendar"
        sub="Visual team availability timeline across Annual PTO, Sick Leave, Remote/WFH and Parental absences with live balance deduction."
        right={
          !isAuditor && (
            <button onClick={() => setShowModal(true)} className="btn-blue !py-2 !px-4 !text-xs">
              <Plus size={14} /> Log / Request Absence
            </button>
          )
        }
      />

      <Metrics items={[
        { label: 'Pending Approvals', value: pendingReqs.length, color: pendingReqs.length ? 'text-[#b76e00]' : 'text-[#1a7f4b]', icon: Clock },
        { label: 'Approved This Month', value: approvedThisMonth.length, color: 'text-[#0064e0]', icon: Calendar },
        { label: 'Total Absence Days', value: `${totalDaysOff}d`, icon: CalendarOff },
        { label: 'Team Tracked', value: visibleEmployees.length, color: 'text-[#1a7f4b]', icon: Users },
      ]} />

      {/* Controls & Legend */}
      <div className="card-plain bg-white rounded-2xl p-4 mb-5 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <button onClick={prevMonth} className="win-btn border border-[#e5e5ea]"><ChevronLeft size={16} /></button>
          <span className="text-sm font-bold text-[#1d1d1f] min-w-[140px] text-center">{monthLabel}</span>
          <button onClick={nextMonth} className="win-btn border border-[#e5e5ea]"><ChevronRight size={16} /></button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select className="field !w-44 !py-1.5 text-xs" value={deptFilter} onChange={e => setDeptFilter(e.target.value)}>
            <option value="all">All Departments</option>
            {HR_DEPARTMENTS.map(d => <option key={d}>{d}</option>)}
          </select>
          <select className="field !w-40 !py-1.5 text-xs" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
            <option value="all">All Leave Types</option>
            {LEAVE_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </div>

        <div className="flex items-center gap-3 flex-wrap text-[11px]">
          {LEAVE_TYPES.slice(0, 4).map(t => (
            <span key={t.id} className="inline-flex items-center gap-1.5 font-medium text-[#515154]">
              <span className="w-3 h-3 rounded" style={{ background: t.bg, border: `1.5px solid ${t.color}` }} />
              {t.label}
            </span>
          ))}
        </div>
      </div>

      {/* INTERACTIVE MONTH TIMELINE MATRIX CALENDAR */}
      <div className="card-plain bg-white rounded-2xl overflow-hidden mb-6">
        <div className="overflow-x-auto scero-scroll">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-[#fafbfc] border-b border-[#e5e5ea]">
                <th className="sticky left-0 z-20 bg-[#fafbfc] text-left px-4 py-3 min-w-[190px] border-r border-[#ececed] text-[10px] font-bold uppercase tracking-wider text-[#86868b]">
                  Team Member
                </th>
                {days.map(d => (
                  <th
                    key={d.iso}
                    className={`px-1 py-2 text-center min-w-[30px] border-r border-[#f2f2f7] last:border-0 ${
                      d.iso === todayIso ? 'bg-[#eef4ff] text-[#0064e0]' : d.isWeekend ? 'bg-[#f5f5f7] text-[#b0b0b5]' : 'text-[#515154]'
                    }`}
                  >
                    <div className="text-[9px] font-semibold">{d.shortDay}</div>
                    <div className="text-[11px] font-bold">{d.d}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleEmployees.map(emp => (
                <tr key={emp.id} className="border-b border-[#f0f0f2] last:border-0 hover:bg-[#fafcff]">
                  <td className="sticky left-0 z-10 bg-white px-4 py-2.5 border-r border-[#ececed]">
                    <div className="font-semibold text-[#1d1d1f] truncate max-w-[165px]">{emp.name}</div>
                    <div className="text-[10px] text-[#86868b] truncate max-w-[165px]">{emp.department} · {emp.leaveBalance?.annual ?? 20}d left</div>
                  </td>
                  {days.map(d => {
                    const lv = getLeaveForCell(emp.id, d.iso)
                    const st = lv ? getLeaveStyle(lv.type) : null
                    const isStart = lv && lv.startDate === d.iso
                    const isEnd = lv && lv.endDate === d.iso
                    return (
                      <td
                        key={d.iso}
                        title={lv ? `${emp.name}: ${lv.type} (${lv.status}) · ${lv.startDate} → ${lv.endDate}` : `${emp.name} · Available`}
                        className={`p-0.5 text-center border-r border-[#f5f5f7] last:border-0 ${
                          d.iso === todayIso ? 'bg-[#eef4ff]/50' : d.isWeekend ? 'bg-[#f5f5f7]/70' : ''
                        }`}
                      >
                        {lv && !d.isWeekend && (
                          <div
                            className={`h-6 flex items-center justify-center text-[9px] font-bold ${isStart ? 'rounded-l-md' : ''} ${isEnd ? 'rounded-r-md' : ''} ${lv.status === 'Pending' ? 'border border-dashed' : ''}`}
                            style={{
                              background: st.bg,
                              color: st.color,
                              borderColor: st.color,
                            }}
                          >
                            {isStart ? st.label.slice(0, 3) : ''}
                          </div>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* LEAVE REQUESTS & APPROVALS TABLE */}
      <div className="card-plain bg-white rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#ececed] flex items-center justify-between">
          <div className="font-semibold text-sm text-[#1d1d1f]">Leave & Absence Requests ({data.leaves.length})</div>
          <span className="chip">{pendingReqs.length} awaiting approval</span>
        </div>
        <div className="overflow-x-auto scero-scroll">
          <table className="tbl">
            <thead><tr><th>Employee</th><th>Type</th><th>Date Range</th><th>Duration</th><th>Reason</th><th>Status</th><th className="!text-right">Action</th></tr></thead>
            <tbody>
              {data.leaves.map(lv => (
                <tr key={lv.id}>
                  <td><div className="font-semibold text-[#1d1d1f]">{lv.empName}</div><div className="text-[11px] text-[#86868b]">{lv.department}</div></td>
                  <td><Pill status={lv.type} /></td>
                  <td className="font-mono text-xs text-[#515154]">{lv.startDate} → {lv.endDate}</td>
                  <td className="font-semibold">{lv.days}d</td>
                  <td className="text-xs text-[#6e6e73] max-w-xs truncate">{lv.reason || '—'}</td>
                  <td><Pill status={lv.status} /></td>
                  <td className="text-right">
                    {!isAuditor && lv.status === 'Pending' ? (
                      <div className="inline-flex gap-1.5">
                        <button onClick={() => decideLeave(lv.id, 'approve')} className="btn-blue !py-1 !px-2.5 !text-[11px]"><Check size={11} /> Approve</button>
                        <button onClick={() => decideLeave(lv.id, 'reject')} className="btn-outline !py-1 !px-2.5 !text-[11px] !text-[#c0392b]"><X size={11} /> Reject</button>
                      </div>
                    ) : <span className="text-xs text-[#86868b]">{lv.approver}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: LOG / REQUEST ABSENCE */}
      {showModal && (
        <Modal
          title="Log or Request Leave / Absence"
          onClose={() => setShowModal(false)}
          footer={
            <>
              <button onClick={() => setShowModal(false)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={submitLeave} className="btn-blue !py-2 !text-sm"><Plus size={14} /> Submit</button>
            </>
          }
        >
          <div className="space-y-3">
            <Field label="Employee*">
              <select className="field" value={form.empId} onChange={e => setForm({ ...form, empId: e.target.value })}>
                {data.employees.filter(e => e.status !== 'Exited').map(e => (
                  <option key={e.id} value={e.id}>{e.name} ({e.department} · {e.leaveBalance?.annual ?? 20}d PTO left)</option>
                ))}
              </select>
            </Field>
            <Field label="Absence Type">
              <select className="field" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                {LEAVE_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Start Date*"><input type="date" className="field" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} /></Field>
              <Field label="End Date*"><input type="date" className="field" value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} /></Field>
            </div>
            <Field label="Reason / Coverage Note"><textarea className="field !h-20 resize-none" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} /></Field>
            <label className="flex items-center gap-2 text-xs text-[#424245]">
              <input type="checkbox" checked={form.autoApprove} onChange={e => setForm({ ...form, autoApprove: e.target.checked })} className="accent-[#0064e0]" />
              Pre-approve immediately on team calendar
            </label>
          </div>
        </Modal>
      )}
    </>
  )
}
