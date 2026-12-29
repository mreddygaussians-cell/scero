'use client'

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts'
import {
  DollarSign, CreditCard, Play, CheckCircle2, FileText, Pencil, Download,
  Receipt, Users, ShieldCheck, ArrowRight,
} from 'lucide-react'
import { Header, Metrics, Pill, Modal, Field } from '@/components/scero/ui'
import { PAYROLL_TUNNEL_STEPS } from '@/lib/scero/hrCatalog'
import { HrWorkflowTunnel } from './HrWorkflowTunnel'

const fmtMoney = (n) => `$${Math.round(Number(n || 0)).toLocaleString()}`

function calcMonthly(emp) {
  const base = Number(emp.baseSalary || 0) / 12
  const allowance = Number(emp.allowance || 0) / 12
  const bonus = Number(emp.bonus || 0) / 12
  const gross = base + allowance + bonus
  const tax = gross * (Number(emp.taxRate || 20) / 100)
  const net = gross - tax
  return { base, allowance, bonus, gross, tax, net }
}

export function HrPayrollView({ data, api, reload, isAuditor }) {
  const [editComp, setEditComp] = useState(null)
  const [payslipEmp, setPayslipEmp] = useState(null)
  const [busy, setBusy] = useState(false)

  const activeEmps = data.employees.filter(e => e.status !== 'Exited')
  const curPeriod = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const alreadyRan = data.payrollRuns.some(r => r.period === curPeriod)

  const deptChart = useMemo(() => {
    const map = {}
    activeEmps.forEach(e => {
      const d = e.department || 'General'
      const c = calcMonthly(e)
      if (!map[d]) map[d] = { dept: d.split(' ')[0], gross: 0, net: 0 }
      map[d].gross += Math.round(c.gross)
      map[d].net += Math.round(c.net)
    })
    return Object.values(map)
  }, [activeEmps])

  const runPayroll = async () => {
    if (!window.confirm(`Process ${curPeriod} payroll disbursement for ${activeEmps.length} active employees (Net ${fmtMoney(data.metrics.monthlyNet)})?`)) return
    setBusy(true)
    try {
      const run = await api('/hr/payroll/run', { method: 'POST', body: JSON.stringify({ period: curPeriod }) })
      toast.success(`Payroll ${run.id} processed!`, { description: `Disbursed ${fmtMoney(run.netTotal)} net to ${run.headcount} staff · audit logged` })
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const saveComp = async () => {
    if (!editComp) return
    setBusy(true)
    try {
      await api(`/hr/employees/${editComp.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          baseSalary: Number(editComp.baseSalary),
          allowance: Number(editComp.allowance),
          bonus: Number(editComp.bonus),
          taxRate: Number(editComp.taxRate),
          bankVerified: editComp.bankVerified,
        }),
      })
      toast.success(`Updated compensation for ${editComp.name}`)
      setEditComp(null)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const downloadPayslip = (emp) => {
    const c = calcMonthly(emp)
    const text = [
      `SCERO PAYSLIP · ${curPeriod.toUpperCase()}`,
      `==========================================`,
      `Employee:    ${emp.name} (${emp.id})`,
      `Role:        ${emp.role}`,
      `Department:  ${emp.department}`,
      `Location:    ${emp.location}`,
      `------------------------------------------`,
      `Monthly Base Salary:   ${fmtMoney(c.base)}`,
      `Allowances:            ${fmtMoney(c.allowance)}`,
      `Performance Bonus:     ${fmtMoney(c.bonus)}`,
      `Gross Earnings:        ${fmtMoney(c.gross)}`,
      `Tax & Deductions (${emp.taxRate}%): -${fmtMoney(c.tax)}`,
      `------------------------------------------`,
      `NET PAY DISBURSEMENT:  ${fmtMoney(c.net)}`,
      `Bank Status:           ${emp.bankVerified ? 'Verified Direct Deposit' : 'Pending'}`,
    ].join('\n')
    const blob = new Blob([text], { type: 'text/plain' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `Payslip-${emp.id}-${curPeriod.replace(/\s+/g, '-')}.txt`
    a.click()
    URL.revokeObjectURL(a.href)
    toast.success('Payslip downloaded')
  }

  const advancePayrollStep = async (run) => {
    setBusy(true)
    try {
      const upd = await api(`/hr/payroll/${run.id}/advance`, { method: 'POST', body: JSON.stringify({}) })
      toast.success(upd.tunnelStep >= 7 ? `7/7 Payroll Closed for ${run.period} (Statutory filings archived)` : `${run.period} moved to Step ${upd.tunnelStep}/7: ${PAYROLL_TUNNEL_STEPS[upd.tunnelStep - 1]?.title}`)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const latestRun = data.payrollRuns?.[0] || null

  return (
    <>
      <Header
        icon={DollarSign}
        title="Payroll Tunnel"
        sub="From monthly register inputs to paid salaries and statutory filings — 7 guided checkpoints (Last priority module)."
        right={
          !isAuditor && (
            <div className="flex items-center gap-2 flex-wrap">
              {latestRun && (latestRun.tunnelStep || 7) < 7 && (
                <button disabled={busy} onClick={() => advancePayrollStep(latestRun)} className="btn-outline !py-2 !px-3.5 !text-xs bg-white">
                  Advance Step {latestRun.tunnelStep}/7 <ArrowRight size={12} />
                </button>
              )}
              <button disabled={busy} onClick={runPayroll} className="btn-blue !py-2 !px-4 !text-xs">
                <Play size={13} /> {alreadyRan ? `Start New ${curPeriod} Run` : `Run ${curPeriod} Payroll`}
              </button>
            </div>
          )
        }
      />

      <HrWorkflowTunnel
        steps={PAYROLL_TUNNEL_STEPS}
        completedUpTo={latestRun?.tunnelStep || 7}
        completionTitle="PAYROLL CLOSED"
        completionRatio={`${latestRun?.tunnelStep || 7} / 7`}
        completionDesc="Everyone paid correctly and every filing on record."
        completionBadge="Month closed"
      />

      <Metrics items={[
        { label: 'Monthly Gross Payroll', value: fmtMoney(data.metrics.monthlyGross), icon: DollarSign },
        { label: 'Net Disbursement', value: fmtMoney(data.metrics.monthlyNet), color: 'text-[#1a7f4b]', icon: CreditCard },
        { label: 'Tax & Deductions', value: fmtMoney(data.metrics.monthlyTax), color: 'text-[#b76e00]', icon: Receipt },
        { label: 'Active Payees', value: `${activeEmps.length} staff`, color: 'text-[#0064e0]', icon: Users },
      ]} />

      {/* Payroll Charts Row */}
      <div className="grid lg:grid-cols-2 gap-5 mb-6">
        <div className="card-plain bg-white rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="font-semibold text-sm text-[#1d1d1f]">Monthly Payroll by Department</div>
              <div className="text-xs text-[#86868b]">Gross vs net monthly disbursement per team</div>
            </div>
            <span className="chip">{curPeriod}</span>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptChart} margin={{ top: 5, right: 10, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f2" />
                <XAxis dataKey="dept" tick={{ fontSize: 11, fill: '#86868b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#86868b' }} axisLine={false} tickLine={false} tickFormatter={v => `$${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(v) => fmtMoney(v)} contentStyle={{ borderRadius: 12, border: '1px solid #e5e5ea', fontSize: 12 }} />
                <Bar dataKey="gross" name="Gross" fill="#0064e0" radius={[6, 6, 0, 0]} />
                <Bar dataKey="net" name="Net Pay" fill="#1a7f4b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Payroll Runs Ledger */}
        <div className="card-plain bg-white rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="font-semibold text-sm text-[#1d1d1f]">Payroll Run History</div>
              <div className="text-xs text-[#86868b]">Audited disbursement batches</div>
            </div>
            <span className="status-pill pill-green"><ShieldCheck size={11} /> Tax Compliant</span>
          </div>
          <div className="space-y-2.5 flex-1">
            {data.payrollRuns.slice(0, 4).map(r => (
              <div key={r.id} className="p-3.5 rounded-xl border border-[#ececed] flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-[#1d1d1f]">{r.period} <span className="font-mono text-[#0064e0] font-normal ml-1">{r.id}</span></div>
                  <div className="text-[11px] text-[#86868b] mt-0.5">{r.headcount} employees · Pay Date {r.payDate} · By {r.processedBy}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-[#1a7f4b]">{fmtMoney(r.netTotal)}</div>
                  <Pill status={r.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Employee Compensation & Payslip Table */}
      <div className="card-plain bg-white rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#ececed] flex items-center justify-between flex-wrap gap-2">
          <div>
            <div className="font-semibold text-sm text-[#1d1d1f]">Employee Compensation & Monthly Payslips</div>
            <div className="text-xs text-[#86868b]">Cycle: {curPeriod} · direct deposit & statutory withholdings</div>
          </div>
          <span className="chip">{activeEmps.length} active payees</span>
        </div>
        <div className="overflow-x-auto scero-scroll">
          <table className="tbl">
            <thead>
              <tr><th>Employee</th><th>Monthly Base</th><th>Allowance + Bonus</th><th>Taxes</th><th>Net Pay</th><th>Bank</th><th className="!text-right">Actions</th></tr>
            </thead>
            <tbody>
              {activeEmps.map(e => {
                const c = calcMonthly(e)
                return (
                  <tr key={e.id}>
                    <td>
                      <div className="font-semibold text-[#1d1d1f]">{e.name}</div>
                      <div className="text-[11px] text-[#86868b]">{e.role} · {e.department}</div>
                    </td>
                    <td className="font-medium">{fmtMoney(c.base)}</td>
                    <td className="text-xs text-[#515154]">{fmtMoney(c.allowance + c.bonus)}</td>
                    <td className="text-xs text-[#c0392b]">-{fmtMoney(c.tax)} ({e.taxRate}%)</td>
                    <td className="font-bold text-[#1a7f4b]">{fmtMoney(c.net)}</td>
                    <td><Pill status={e.bankVerified ? 'Verified' : 'Pending'} /></td>
                    <td className="text-right">
                      <div className="inline-flex gap-1.5">
                        <button onClick={() => setPayslipEmp(e)} className="btn-outline !py-1 !px-2.5 !text-[11px]"><FileText size={11} /> Payslip</button>
                        {!isAuditor && <button onClick={() => setEditComp({ ...e })} className="btn-outline !py-1 !px-2 !text-[11px]"><Pencil size={11} /></button>}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: VIEW / EXPORT PAYSLIP */}
      {payslipEmp && (() => {
        const c = calcMonthly(payslipEmp)
        return (
          <Modal
            title={`Payslip · ${payslipEmp.name} (${curPeriod})`}
            onClose={() => setPayslipEmp(null)}
            footer={
              <>
                <button onClick={() => setPayslipEmp(null)} className="btn-outline !py-2 !text-sm">Close</button>
                <button onClick={() => downloadPayslip(payslipEmp)} className="btn-blue !py-2 !text-sm"><Download size={14} /> Download Payslip</button>
              </>
            }
          >
            <div className="space-y-4">
              <div className="card-flat p-4 rounded-xl flex items-center justify-between">
                <div>
                  <div className="font-bold text-[#1d1d1f]">{payslipEmp.name}</div>
                  <div className="text-xs text-[#6e6e73]">{payslipEmp.id} · {payslipEmp.role} · {payslipEmp.department}</div>
                </div>
                <Pill status="Paid" />
              </div>
              <div className="border border-[#ececed] rounded-xl divide-y divide-[#f0f0f2] text-sm">
                <div className="flex justify-between px-4 py-2.5"><span className="text-[#6e6e73]">Monthly Base Salary</span><span className="font-semibold text-[#1d1d1f]">{fmtMoney(c.base)}</span></div>
                <div className="flex justify-between px-4 py-2.5"><span className="text-[#6e6e73]">Allowances</span><span className="font-semibold text-[#1d1d1f]">{fmtMoney(c.allowance)}</span></div>
                <div className="flex justify-between px-4 py-2.5"><span className="text-[#6e6e73]">Performance Bonus (prorated)</span><span className="font-semibold text-[#1d1d1f]">{fmtMoney(c.bonus)}</span></div>
                <div className="flex justify-between px-4 py-2.5 bg-[#fafbfc]"><span className="font-semibold text-[#1d1d1f]">Gross Earnings</span><span className="font-bold text-[#1d1d1f]">{fmtMoney(c.gross)}</span></div>
                <div className="flex justify-between px-4 py-2.5"><span className="text-[#c0392b]">Tax & Statutory Deductions ({payslipEmp.taxRate}%)</span><span className="font-semibold text-[#c0392b]">-{fmtMoney(c.tax)}</span></div>
                <div className="flex justify-between px-4 py-3 bg-[#e3f6ec]/60"><span className="font-bold text-[#1a7f4b]">Net Pay Disbursement</span><span className="text-base font-bold text-[#1a7f4b]">{fmtMoney(c.net)}</span></div>
              </div>
            </div>
          </Modal>
        )
      })()}

      {/* MODAL: EDIT COMPENSATION */}
      {editComp && (
        <Modal
          title={`Edit Compensation · ${editComp.name}`}
          onClose={() => setEditComp(null)}
          footer={
            <>
              <button onClick={() => setEditComp(null)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={saveComp} className="btn-blue !py-2 !text-sm"><CheckCircle2 size={14} /> Save Compensation</button>
            </>
          }
        >
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Annual Base Salary (USD)"><input type="number" className="field" value={editComp.baseSalary} onChange={e => setEditComp({ ...editComp, baseSalary: e.target.value })} /></Field>
            <Field label="Annual Allowances (USD)"><input type="number" className="field" value={editComp.allowance} onChange={e => setEditComp({ ...editComp, allowance: e.target.value })} /></Field>
            <Field label="Annual Bonus (USD)"><input type="number" className="field" value={editComp.bonus} onChange={e => setEditComp({ ...editComp, bonus: e.target.value })} /></Field>
            <Field label="Tax Withholding Rate (%)"><input type="number" min="0" max="55" className="field" value={editComp.taxRate} onChange={e => setEditComp({ ...editComp, taxRate: e.target.value })} /></Field>
          </div>
          <label className="flex items-center gap-2 text-xs text-[#424245] mt-4">
            <input type="checkbox" checked={!!editComp.bankVerified} onChange={e => setEditComp({ ...editComp, bankVerified: e.target.checked })} className="accent-[#0064e0]" />
            Direct deposit bank account verified
          </label>
        </Modal>
      )}
    </>
  )
}
