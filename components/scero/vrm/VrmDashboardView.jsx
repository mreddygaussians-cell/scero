'use client'

import { useMemo } from 'react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell,
} from 'recharts'
import {
  Building2, ShieldCheck, GitBranch, AlertTriangle, FileCheck2, DollarSign,
  ArrowRight, Sparkles, Mail, Clock, Plus, RefreshCw, CheckCircle2, Trash2,
} from 'lucide-react'
import { Pill } from '@/components/scero/ui'
import { VRM_INTAKE_LINES, VRM_TIERS, getVrmStageMeta } from '@/lib/scero/vrmCatalog'

const fmtMoney = (n) => `$${Number(n || 0).toLocaleString()}`

export function VrmDashboardView({ data, auth, onNavigate, onQuickNewIntake, onRequestEvidence, isAuditor }) {
  const m = data.metrics
  const firstName = (auth?.user?.name || 'Admin').split(' ')[0]
  const todayFormatted = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })

  const activeVendors = useMemo(() => (data.vendors || []).filter(v => v.status !== 'Exited'), [data.vendors])

  const tierChart = useMemo(() => {
    return VRM_TIERS.map(t => ({
      tier: t.label,
      count: activeVendors.filter(v => v.tier === t.id).length,
      color: t.color,
    }))
  }, [activeVendors])

  const categoryBreakdown = useMemo(() => {
    const map = {}
    activeVendors.forEach(v => {
      const c = v.category || 'Other'
      map[c] = (map[c] || 0) + 1
    })
    return Object.entries(map).sort((a, b) => b[1] - a[1])
  }, [activeVendors])

  const intakeByLine = useMemo(() => {
    const active = (data.intakes || []).filter(i => i.status === 'In Progress')
    return [
      { key: 'discovery', count: active.filter(i => i.currentStop <= 2).length },
      { key: 'diligence', count: active.filter(i => i.currentStop >= 3 && i.currentStop <= 4).length },
      { key: 'approval', count: active.filter(i => i.currentStop >= 5).length },
    ]
  }, [data.intakes])

  const expiringVendors = useMemo(() => {
    const cutoff = new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10)
    return activeVendors.filter(v => (v.soc2Expiry && v.soc2Expiry <= cutoff) || (v.nextReview && v.nextReview <= cutoff))
  }, [activeVendors])

  const openFindings = (data.findings || []).filter(f => f.status !== 'Resolved')

  const heroKpis = [
    {
      label: 'Active Vendors',
      value: m.activeVendors,
      meta: `${m.criticalHigh} Critical / High`,
      metaTone: 'text-[#0064e0] bg-[#eef4ff]',
      icon: Building2,
      iconBg: 'bg-[#eef4ff] text-[#0064e0]',
      target: 'directory',
    },
    {
      label: 'Active VRM Intakes',
      value: m.activeIntakes,
      meta: '6-stop metro flow',
      metaTone: 'text-[#7c3aed] bg-[#f3ecff]',
      icon: GitBranch,
      iconBg: 'bg-[#f3ecff] text-[#7c3aed]',
      target: 'intake',
    },
    {
      label: 'SOC 2 & DPA Coverage',
      value: `${m.soc2Coverage}%`,
      meta: `DPA ${m.dpaCoverage}% executed`,
      metaTone: 'text-[#1a7f4b] bg-[#e3f6ec]',
      icon: FileCheck2,
      iconBg: 'bg-[#e3f6ec] text-[#1a7f4b]',
      target: 'reviews',
    },
    {
      label: 'Annual Vendor Spend',
      value: fmtMoney(m.totalAnnualSpend),
      meta: `Avg Risk ${m.avgRiskScore}/100`,
      metaTone: m.avgRiskScore > 55 ? 'text-[#b76e00] bg-[#fef3e0]' : 'text-[#1a7f4b] bg-[#e3f6ec]',
      icon: DollarSign,
      iconBg: 'bg-[#e6f7f5] text-[#0f766e]',
      target: 'directory',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Executive Welcome Hero Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-white to-[#e6f7f5] border border-[#e5e5ea] p-6 md:p-7 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)]">
        <div className="flex items-start justify-between gap-5 flex-wrap">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0f766e] mb-1.5">
              <Sparkles size={13} />
              <span>{auth?.org?.name || 'Scero Organization'}</span>
              <span className="text-[#c7c7cc]">·</span>
              <span className="text-[#6e6e73] font-medium">{todayFormatted}</span>
            </div>
            <h1 className="text-[1.65rem] md:text-[1.85rem] font-bold text-[#1d1d1f] tracking-tight leading-tight">
              Third-Party Risk Command, {firstName}
            </h1>
            <p className="text-sm text-[#6e6e73] mt-1.5 max-w-2xl leading-relaxed">
              Full-lifecycle Vendor Risk Management — 6-stop intake diligence with automated <span className="text-[#1d1d1f] font-medium">support@scero.com</span> security questionnaires, SOC 2/DPA evidence vault, annual reviews & 30-day Certificate of Destruction tracking.
            </p>
          </div>
          {!isAuditor && (
            <div className="flex items-center gap-2.5 flex-wrap">
              <button onClick={() => onNavigate('assessments')} className="btn-outline !py-2.5 !px-4 !text-xs bg-white">
                <AlertTriangle size={14} className="text-[#b76e00]" /> Findings ({m.openFindingsCount})
              </button>
              <button onClick={() => onNavigate('reviews')} className="btn-outline !py-2.5 !px-4 !text-xs bg-white">
                <RefreshCw size={14} className="text-[#0064e0]" /> Annual Reviews
              </button>
              <button onClick={onQuickNewIntake} className="btn-blue !py-2.5 !px-4 !text-xs shadow-sm">
                <Plus size={14} /> New Vendor Intake
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 4-Column Hero KPI Grid */}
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
              <div className="mt-4 text-[1.8rem] font-bold text-[#1d1d1f] tracking-tight leading-none">{k.value}</div>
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
        <button onClick={() => onNavigate('reviews')} className="bg-white rounded-2xl px-4 py-3.5 border border-[#e5e5ea] hover:border-[#0064e0] transition flex items-center justify-between text-left">
          <div>
            <div className="text-[11px] font-semibold text-[#86868b] uppercase tracking-wide">Expiring SOC 2 / Reviews</div>
            <div className="text-xl font-bold text-[#b76e00] mt-0.5">{m.expiringCount}</div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-[#fef3e0] flex items-center justify-center"><Clock size={16} className="text-[#b76e00]" /></div>
        </button>
        <button onClick={() => onNavigate('assessments')} className="bg-white rounded-2xl px-4 py-3.5 border border-[#e5e5ea] hover:border-[#0064e0] transition flex items-center justify-between text-left">
          <div>
            <div className="text-[11px] font-semibold text-[#86868b] uppercase tracking-wide">Open Findings (POA&M)</div>
            <div className="text-xl font-bold text-[#c0392b] mt-0.5">{m.openFindingsCount}</div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-[#fdeceb] flex items-center justify-center"><AlertTriangle size={16} className="text-[#c0392b]" /></div>
        </button>
        <button onClick={() => onNavigate('intake')} className="bg-white rounded-2xl px-4 py-3.5 border border-[#e5e5ea] hover:border-[#0064e0] transition flex items-center justify-between text-left">
          <div>
            <div className="text-[11px] font-semibold text-[#86868b] uppercase tracking-wide">Automated Emails Sent</div>
            <div className="text-xl font-bold text-[#0064e0] mt-0.5">{m.emailsSentCount}</div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-[#eef4ff] flex items-center justify-center"><Mail size={16} className="text-[#0064e0]" /></div>
        </button>
        <button onClick={() => onNavigate('offboarding')} className="bg-white rounded-2xl px-4 py-3.5 border border-[#e5e5ea] hover:border-[#0064e0] transition flex items-center justify-between text-left">
          <div>
            <div className="text-[11px] font-semibold text-[#86868b] uppercase tracking-wide">CoD Vault Verified</div>
            <div className="text-xl font-bold text-[#1a7f4b] mt-0.5">{m.codVerifiedCount}</div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-[#e3f6ec] flex items-center justify-center"><CheckCircle2 size={16} className="text-[#1a7f4b]" /></div>
        </button>
      </div>

      {/* Main Analytics + 6-Stop Intake Snapshot */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#e5e5ea] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex items-start justify-between gap-3 mb-5 flex-wrap">
            <div>
              <h3 className="font-bold text-[0.98rem] text-[#1d1d1f]">Vendor Risk Tier Distribution</h3>
              <p className="text-xs text-[#86868b] mt-0.5">Active third-party subprocessors & vendors by risk criticality</p>
            </div>
            <span className="status-pill pill-green">{m.vrmComplianceRate}% VRM Policy</span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={tierChart} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f2" vertical={false} />
                <XAxis dataKey="tier" tick={{ fontSize: 12, fill: '#515154', fontWeight: 600 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#86868b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 14, border: '1px solid #e5e5ea', fontSize: 12 }} />
                <Bar dataKey="count" name="Vendors" radius={[10, 10, 0, 0]} maxBarSize={56}>
                  {tierChart.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 6-Stop Intake Pipeline Snapshot */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#e5e5ea] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col">
          <div className="flex items-center justify-between mb-1">
            <h3 className="font-bold text-[0.98rem] text-[#1d1d1f]">6-Stop VRM Intake Pipeline</h3>
            <button onClick={() => onNavigate('intake')} className="text-xs font-semibold text-[#0064e0] hover:underline flex items-center gap-0.5">
              Open map <ArrowRight size={12} />
            </button>
          </div>
          <p className="text-xs text-[#86868b] mb-4">Active vendor diligence across Discovery, Diligence & Approval lines</p>

          <div className="space-y-3 mb-4">
            {intakeByLine.map(({ key, count }) => {
              const line = VRM_INTAKE_LINES[key]
              const pct = m.activeIntakes ? Math.round((count / m.activeIntakes) * 100) : 0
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
                    <div className="h-full rounded-full transition-all" style={{ width: `${Math.max(count ? 18 : 0, pct)}%`, background: line.color }} />
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-auto pt-3.5 border-t border-[#f0f0f2] space-y-2">
            {(data.intakes || []).filter(i => i.status === 'In Progress').slice(0, 3).map(it => {
              const st = getVrmStageMeta(it.currentStop)
              const ln = VRM_INTAKE_LINES[st.line]
              return (
                <button
                  key={it.id}
                  onClick={() => onNavigate('intake')}
                  className="w-full text-left p-2.5 rounded-xl bg-[#fafbfc] hover:bg-[#eef4ff]/70 border border-[#ececed] hover:border-[#c6dcf7] transition flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#1d1d1f] truncate">{it.vendorName}</div>
                    <div className="text-[11px] text-[#86868b] truncate">Stop {it.currentStop}/6 · {st.title}</div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0" style={{ background: ln.light, color: ln.color }}>
                    {it.currentStop}/6
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Bottom 3-Column Operations Grid */}
      <div className="grid lg:grid-cols-3 gap-5">
        {/* Expiring SOC 2 & Annual Reviews */}
        <div className="bg-white rounded-2xl border border-[#e5e5ea] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="font-bold text-sm text-[#1d1d1f]">Upcoming Renewals & SOC 2</h3>
            <button onClick={() => onNavigate('reviews')} className="text-xs font-semibold text-[#0064e0] hover:underline">All Reviews →</button>
          </div>
          <div className="space-y-2.5">
            {expiringVendors.length ? expiringVendors.slice(0, 4).map(v => (
              <div key={v.id} className="p-3 rounded-xl bg-[#fef8ed] border border-[#f5dfa8]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#1d1d1f]">{v.name}</span>
                  <Pill status={v.tier} />
                </div>
                <div className="text-[11px] text-[#7a4b00] mt-1">
                  SOC 2 expires: <strong>{v.soc2Expiry}</strong> · Next review: <strong>{v.nextReview}</strong>
                </div>
                {!isAuditor && (
                  <button onClick={() => onRequestEvidence(v)} className="mt-2 btn-outline !py-1 !px-2.5 !text-[11px] bg-white">
                    <Mail size={11} className="text-[#0064e0]" /> Request Updated SOC 2
                  </button>
                )}
              </div>
            )) : (
              <div className="text-xs text-[#6e6e73] py-6 text-center">No SOC 2 reports or annual reviews expiring within 45 days.</div>
            )}
          </div>
        </div>

        {/* Open Vendor Risk Findings */}
        <div className="bg-white rounded-2xl border border-[#e5e5ea] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="font-bold text-sm text-[#1d1d1f]">Open Risk Findings (POA&M)</h3>
            <button onClick={() => onNavigate('assessments')} className="text-xs font-semibold text-[#0064e0] hover:underline">Manage →</button>
          </div>
          <div className="space-y-2.5">
            {openFindings.length ? openFindings.slice(0, 4).map(f => (
              <div key={f.id} className="p-3 rounded-xl bg-[#f8f9fb] border border-[#ececed]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#1d1d1f]">{f.vendorName}</span>
                  <Pill status={f.severity} />
                </div>
                <div className="text-[11px] text-[#515154] mt-1 line-clamp-2">{f.title}</div>
                <div className="text-[10px] text-[#86868b] mt-1">Owner: {f.owner} · Due: {f.dueDate}</div>
              </div>
            )) : (
              <div className="text-xs text-[#6e6e73] py-6 text-center">All vendor security findings are resolved.</div>
            )}
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="bg-white rounded-2xl border border-[#e5e5ea] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="font-bold text-sm text-[#1d1d1f]">Portfolio by Category</h3>
            <button onClick={() => onNavigate('directory')} className="text-xs font-semibold text-[#0064e0] hover:underline">Registry →</button>
          </div>
          <div className="space-y-3">
            {categoryBreakdown.map(([cat, count]) => {
              const pct = activeVendors.length ? Math.round((count / activeVendors.length) * 100) : 0
              return (
                <div key={cat}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-[#1d1d1f] font-medium truncate">{cat}</span>
                    <span className="text-[#86868b] shrink-0"><strong className="text-[#1d1d1f]">{count}</strong> ({pct}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#f2f4f7] overflow-hidden">
                    <div className="h-full rounded-full bg-[#0f766e]" style={{ width: `${pct}%` }} />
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
