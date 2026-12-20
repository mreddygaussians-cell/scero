'use client'

import { useMemo } from 'react'
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts'
import {
  Users, Briefcase, GitBranch, CalendarOff, DollarSign, ShieldCheck,
  ArrowRight, Check, X, Clock, TrendingUp, CheckCircle2, UserPlus, Sparkles, Mail,
} from 'lucide-react'
import { Pill } from '@/components/scero/ui'
import { ONBOARDING_LINES, getStageMeta } from '@/lib/scero/hrCatalog'

const fmtMoney = (n) => `$${Number(n || 0).toLocaleString()}`

const DEPT_COLORS = ['#0064e0', '#7c3aed', '#0d9488', '#e11d74', '#b76e00', '#1a7f4b']

export function HrDashboardView({ data, auth, onNavigate, onDecideLeave, onApproveRoleChange, onQuickNewHire, isAuditor }) {
  const m = data.metrics
  const firstName = (auth?.user?.name || 'Admin').split(' ')[0]
  const todayFormatted = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })

  const growthData = useMemo(() => {
    const base = Math.max(4, m.totalHeadcount - 4)
    return [
      { month: 'Jul', headcount: base, hires: 1 },
      { month: 'Aug', headcount: base + 1, hires: 1 },
      { month: 'Sep', headcount: base + 2, hires: 2 },
      { month: 'Oct', headcount: base + 3, hires: 1 },
      { month: 'Nov', headcount: m.totalHeadcount - 1, hires: 2 },
      { month: 'Dec', headcount: m.totalHeadcount, hires: m.onboardingActive },
    ]
  }, [m.totalHeadcount, m.onboardingActive])

  const deptBreakdown = useMemo(() => {
    const map = {}
    data.employees.filter(e => e.status !== 'Exited').forEach(e => {
      const d = e.department || 'General'
      map[d] = (map[d] || 0) + 1
    })
    return Object.entries(map).sort((a, b) => b[1] - a[1])
  }, [data.employees])

  const onboardingByLine = useMemo(() => {
    const active = data.onboarding.filter(o => o.status === 'In Progress')
    return [
      { key: 'screening', count: active.filter(o => o.currentStop <= 5).length },
      { key: 'offer', count: active.filter(o => o.currentStop >= 6 && o.currentStop <= 7).length },
      { key: 'access', count: active.filter(o => o.currentStop >= 8 && o.currentStop <= 10).length },
      { key: 'joining', count: active.filter(o => o.currentStop >= 11).length },
    ]
  }, [data.onboarding])

  const pendingLeaves = data.leaves.filter(l => l.status === 'Pending')
  const pendingRoles = data.roleChanges.filter(r => r.recertStatus === 'Pending')
  const upcomingLeaves = data.leaves.filter(l => l.status === 'Approved').slice(0, 5)
  const sentEmailsCount = (data.onboardingEmails || []).length

  const heroKpis = [
    {
      label: 'Active Workforce',
      value: m.totalHeadcount,
      meta: '+18% YoY growth',
      metaTone: 'text-[#1a7f4b] bg-[#e3f6ec]',
      icon: Users,
      iconBg: 'bg-[#eef4ff] text-[#0064e0]',
      target: 'people',
    },
    {
      label: 'Recruitment Pipeline',
      value: m.activeCandidates,
      meta: `${m.openJobs} open roles`,
      metaTone: 'text-[#0064e0] bg-[#eef4ff]',
      icon: Briefcase,
      iconBg: 'bg-[#f3ecff] text-[#7c3aed]',
      target: 'hiring',
    },
    {
      label: 'In Onboarding',
      value: m.onboardingActive,
      meta: `${m.cleanHires} clean hires`,
      metaTone: 'text-[#7c3aed] bg-[#f3ecff]',
      icon: GitBranch,
      iconBg: 'bg-[#fdebf3] text-[#e11d74]',
      target: 'onboarding',
    },
    {
      label: 'Monthly Net Payroll',
      value: fmtMoney(m.monthlyNet),
      meta: `Gross ${fmtMoney(m.monthlyGross)}`,
      metaTone: 'text-[#1a7f4b] bg-[#e3f6ec]',
      icon: DollarSign,
      iconBg: 'bg-[#e3f6ec] text-[#1a7f4b]',
      target: 'payroll',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Executive Welcome Hero Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-white to-[#eef4ff] border border-[#e5e5ea] p-6 md:p-7 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)]">
        <div className="flex items-start justify-between gap-5 flex-wrap">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0064e0] mb-1.5">
              <Sparkles size={13} />
              <span>{auth?.org?.name || 'Scero Organization'}</span>
              <span className="text-[#c7c7cc]">·</span>
              <span className="text-[#6e6e73] font-medium">{todayFormatted}</span>
            </div>
            <h1 className="text-[1.65rem] md:text-[1.85rem] font-bold text-[#1d1d1f] tracking-tight leading-tight">
              Welcome back, {firstName}
            </h1>
            <p className="text-sm text-[#6e6e73] mt-1.5 max-w-2xl leading-relaxed">
              Your real-time workforce command center — hiring velocity, 12-stop compliant onboarding with automated <span className="text-[#1d1d1f] font-medium">support@scero.com</span> dispatch, absences, payroll and HR controls.
            </p>
          </div>
          {!isAuditor && (
            <div className="flex items-center gap-2.5 flex-wrap">
              <button onClick={() => onNavigate('hiring')} className="btn-outline !py-2.5 !px-4 !text-xs bg-white">
                <Briefcase size={14} className="text-[#0064e0]" /> Recruitment
              </button>
              <button onClick={() => onNavigate('payroll')} className="btn-outline !py-2.5 !px-4 !text-xs bg-white">
                <DollarSign size={14} className="text-[#1a7f4b]" /> Payroll Run
              </button>
              <button onClick={onQuickNewHire} className="btn-blue !py-2.5 !px-4 !text-xs shadow-sm">
                <UserPlus size={14} /> New Hire Request
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Elevated 4-Column Hero KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {heroKpis.map(k => {
          const Icon = k.icon
          return (
            <button
              key={k.label}
              onClick={() => onNavigate(k.target)}
              className="group text-left bg-white rounded-2xl p-5 border border-[#e5e5ea] shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:border-[#b8d4f8] hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-14px_rgba(0,100,224,0.18)] transition-all"
            >
              <div className="flex items-center justify-between">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${k.iconBg}`}>
                  <Icon size={18} />
                </div>
                <span className={`text-[10.5px] font-semibold px-2.5 py-0.5 rounded-full ${k.metaTone}`}>
                  {k.meta}
                </span>
              </div>
              <div className="mt-4 text-[1.8rem] font-bold text-[#1d1d1f] tracking-tight leading-none">
                {k.value}
              </div>
              <div className="mt-1.5 flex items-center justify-between text-xs text-[#6e6e73] font-medium">
                <span>{k.label}</span>
                <ArrowRight size={13} className="text-[#c7c7cc] group-hover:text-[#0064e0] group-hover:translate-x-0.5 transition" />
              </div>
            </button>
          )
        })}
      </div>

      {/* Live Operational Pulse Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button onClick={() => onNavigate('absences')} className="bg-white rounded-2xl px-4 py-3.5 border border-[#e5e5ea] hover:border-[#0064e0] transition flex items-center justify-between text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div>
            <div className="text-[11px] font-semibold text-[#86868b] uppercase tracking-wide">Pending Leaves</div>
            <div className="text-xl font-bold text-[#b76e00] mt-0.5">{m.pendingLeaves}</div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-[#fef3e0] flex items-center justify-center"><CalendarOff size={16} className="text-[#b76e00]" /></div>
        </button>
        <button onClick={() => onNavigate('onboarding')} className="bg-white rounded-2xl px-4 py-3.5 border border-[#e5e5ea] hover:border-[#0064e0] transition flex items-center justify-between text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div>
            <div className="text-[11px] font-semibold text-[#86868b] uppercase tracking-wide">Emails Sent</div>
            <div className="text-xl font-bold text-[#0064e0] mt-0.5">{sentEmailsCount}</div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-[#eef4ff] flex items-center justify-center"><Mail size={16} className="text-[#0064e0]" /></div>
        </button>
        <button onClick={() => onNavigate('compliance')} className="bg-white rounded-2xl px-4 py-3.5 border border-[#e5e5ea] hover:border-[#0064e0] transition flex items-center justify-between text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div>
            <div className="text-[11px] font-semibold text-[#86868b] uppercase tracking-wide">HR Compliance (6-Mo)</div>
            <div className={`text-xl font-bold mt-0.5 ${m.hrComplianceRate >= 80 ? 'text-[#1a7f4b]' : 'text-[#b76e00]'}`}>
              {m.hrComplianceRate}% <span className="text-xs font-medium text-[#86868b]">{m.hrPendingReviews ? `(${m.hrPendingReviews} pending)` : 'verified'}</span>
            </div>
          </div>
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${m.hrComplianceRate >= 80 ? 'bg-[#e3f6ec]' : 'bg-[#fef3e0]'}`}><ShieldCheck size={16} className={m.hrComplianceRate >= 80 ? 'text-[#1a7f4b]' : 'text-[#b76e00]'} /></div>
        </button>
        <button onClick={() => onNavigate('payroll')} className="bg-white rounded-2xl px-4 py-3.5 border border-[#e5e5ea] hover:border-[#0064e0] transition flex items-center justify-between text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div>
            <div className="text-[11px] font-semibold text-[#86868b] uppercase tracking-wide">Clean Hires Sealed</div>
            <div className="text-xl font-bold text-[#1d1d1f] mt-0.5">{m.cleanHires}</div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-[#f2f4f7] flex items-center justify-center"><CheckCircle2 size={16} className="text-[#1a7f4b]" /></div>
        </button>
      </div>

      {/* Main Analytics + 12-Stop Onboarding Metro Snapshot */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#e5e5ea] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex items-start justify-between gap-3 mb-5 flex-wrap">
            <div>
              <h3 className="font-bold text-[0.98rem] text-[#1d1d1f]">Workforce Growth & Hiring Velocity</h3>
              <p className="text-xs text-[#86868b] mt-0.5">6-month active headcount progression across all departments</p>
            </div>
            <span className="status-pill pill-green inline-flex items-center gap-1"><TrendingUp size={11} /> +18% YoY</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={growthData} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="hrBlueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0064e0" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#0064e0" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f2" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#86868b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#86868b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 14,
                    border: '1px solid #e5e5ea',
                    boxShadow: '0 10px 25px -8px rgba(15,23,42,0.12)',
                    fontSize: 12,
                  }}
                />
                <Area type="monotone" dataKey="headcount" name="Active Headcount" stroke="#0064e0" strokeWidth={2.75} fill="url(#hrBlueFill)" dot={{ r: 3.5, fill: '#0064e0', strokeWidth: 2, stroke: '#ffffff' }} activeDot={{ r: 5.5 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 12-Stop Onboarding Metro Snapshot */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#e5e5ea] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col">
          <div className="flex items-center justify-between mb-1">
            <h3 className="font-bold text-[0.98rem] text-[#1d1d1f]">Onboarding Metro</h3>
            <button onClick={() => onNavigate('onboarding')} className="text-xs font-semibold text-[#0064e0] hover:underline flex items-center gap-0.5">
              Open map <ArrowRight size={12} />
            </button>
          </div>
          <p className="text-xs text-[#86868b] mb-4">Active hires across the 4 lines</p>

          <div className="space-y-3 mb-4">
            {onboardingByLine.map(({ key, count }) => {
              const line = ONBOARDING_LINES[key]
              const pct = m.onboardingActive ? Math.round((count / m.onboardingActive) * 100) : 0
              return (
                <div key={key}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="flex items-center gap-2 font-medium text-[#1d1d1f]">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ background: line.color }} />
                      {line.label}
                    </span>
                    <span className="font-bold text-[#1d1d1f]">{count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#f2f4f7] overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={{ width: `${Math.max(count ? 16 : 0, pct)}%`, background: line.color }} />
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-auto pt-3.5 border-t border-[#f0f0f2] space-y-2">
            {data.onboarding.filter(o => o.status === 'In Progress').slice(0, 3).map(h => {
              const st = getStageMeta(h.currentStop)
              const ln = ONBOARDING_LINES[st.line]
              const ini = h.name.split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase()
              return (
                <button
                  key={h.id}
                  onClick={() => onNavigate('onboarding')}
                  className="w-full text-left p-2.5 rounded-xl bg-[#fafbfc] hover:bg-[#eef4ff]/70 border border-[#ececed] hover:border-[#c6dcf7] transition flex items-center gap-2.5"
                >
                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0" style={{ background: ln.color }}>
                    {ini}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#1d1d1f] truncate">{h.name}</div>
                    <div className="text-[11px] text-[#86868b] truncate">Stop {h.currentStop} · {st.title}</div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0" style={{ background: ln.light, color: ln.color }}>
                    {h.currentStop}/12
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Bottom 3-Column Operations Grid */}
      <div className="grid lg:grid-cols-3 gap-5">
        {/* Pending Approvals */}
        <div className="bg-white rounded-2xl border border-[#e5e5ea] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="font-bold text-sm text-[#1d1d1f]">Action Center · Approvals</h3>
            <span className="chip">{pendingLeaves.length + pendingRoles.length} open</span>
          </div>
          <div className="space-y-2.5">
            {pendingLeaves.map(lv => (
              <div key={lv.id} className="p-3.5 rounded-xl bg-[#f8f9fb] border border-[#ececed]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#1d1d1f]">{lv.empName}</span>
                  <Pill status={lv.type} />
                </div>
                <div className="text-[11px] text-[#6e6e73] mt-1">{lv.startDate} → {lv.endDate} ({lv.days}d) · {lv.reason}</div>
                {!isAuditor && (
                  <div className="flex gap-1.5 mt-2.5">
                    <button onClick={() => onDecideLeave(lv.id, 'approve')} className="btn-blue !py-1 !px-2.5 !text-[11px]"><Check size={11} /> Approve</button>
                    <button onClick={() => onDecideLeave(lv.id, 'reject')} className="btn-outline !py-1 !px-2.5 !text-[11px] bg-white"><X size={11} /> Reject</button>
                  </div>
                )}
              </div>
            ))}
            {pendingRoles.map(rc => (
              <div key={rc.id} className="p-3.5 rounded-xl bg-[#f8f9fb] border border-[#ececed]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#1d1d1f]">{rc.empName}</span>
                  <span className="fw-badge fw-soc">HR-06</span>
                </div>
                <div className="text-[11px] text-[#6e6e73] mt-1">{rc.fromRole} → <strong className="text-[#1d1d1f]">{rc.toRole}</strong></div>
                {!isAuditor && (
                  <div className="mt-2.5">
                    <button onClick={() => onApproveRoleChange(rc.id)} className="btn-blue !py-1 !px-2.5 !text-[11px]"><Check size={11} /> Certify Role Change</button>
                  </div>
                )}
              </div>
            ))}
            {!pendingLeaves.length && !pendingRoles.length && (
              <div className="text-xs text-[#6e6e73] py-8 text-center">All leave and governance approvals are up to date.</div>
            )}
          </div>
        </div>

        {/* Scheduled Absences */}
        <div className="bg-white rounded-2xl border border-[#e5e5ea] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="font-bold text-sm text-[#1d1d1f]">Scheduled Absences & WFH</h3>
            <button onClick={() => onNavigate('absences')} className="text-xs font-semibold text-[#0064e0] hover:underline">Calendar →</button>
          </div>
          <div className="space-y-1">
            {upcomingLeaves.map(lv => {
              const ini = lv.empName.split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase()
              return (
                <div key={lv.id} className="flex items-center gap-2.5 py-2.5 border-b border-[#f0f0f2] last:border-0">
                  <div className="w-7 h-7 rounded-full bg-[#eef4ff] text-[#0064e0] flex items-center justify-center text-[10px] font-bold shrink-0">
                    {ini}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#1d1d1f] truncate">{lv.empName}</div>
                    <div className="text-[11px] text-[#86868b] flex items-center gap-1"><Clock size={10} /> {lv.startDate} to {lv.endDate} ({lv.days}d)</div>
                  </div>
                  <Pill status={lv.type} />
                </div>
              )
            })}
          </div>
        </div>

        {/* Department Distribution */}
        <div className="bg-white rounded-2xl border border-[#e5e5ea] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="font-bold text-sm text-[#1d1d1f]">Headcount by Department</h3>
            <button onClick={() => onNavigate('people')} className="text-xs font-semibold text-[#0064e0] hover:underline">Directory →</button>
          </div>
          <div className="space-y-3.5">
            {deptBreakdown.map(([dept, count], idx) => {
              const pct = m.totalHeadcount ? Math.round((count / m.totalHeadcount) * 100) : 0
              const color = DEPT_COLORS[idx % DEPT_COLORS.length]
              return (
                <div key={dept}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-[#1d1d1f] font-medium flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full" style={{ background: color }} />
                      {dept}
                    </span>
                    <span className="text-[#86868b]"><strong className="text-[#1d1d1f]">{count}</strong> ({pct}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#f2f4f7] overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
