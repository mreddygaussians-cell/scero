'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  LayoutDashboard, Building2, GitBranch, AlertTriangle, RefreshCw,
  Power, ShieldCheck, Menu, X, LayoutGrid, ArrowLeft, Eye, Sparkles,
} from 'lucide-react'
import { SceroMark } from '@/components/scero/admin/AdminShell'
import { Copilot } from '@/components/scero/Copilot'
import { getRoleMeta, normalizeRole } from '@/lib/scero/modules'
import { VrmDashboardView } from './VrmDashboardView'
import { VrmDirectoryView } from './VrmDirectoryView'
import { VrmIntakePipelineView } from './VrmIntakePipelineView'
import { VrmAssessmentsView, VrmReviewsView, VrmOffboardingGovernanceView } from './VrmOperationsViews'

export function VrmWorkspace({ auth, api, onLogout }) {
  const [tab, setTab] = useState('dashboard')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [newIntakeSignal, setNewIntakeSignal] = useState(false)

  const role = normalizeRole(auth?.user?.role)
  const isAuditor = role === 'auditor'
  const roleMeta = getRoleMeta(role)
  const initials = (auth?.user?.name || 'SC').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()

  const load = useCallback(async () => {
    try {
      const res = await api('/vrm/overview')
      setData(res)
    } catch (e) {
      toast.error('Failed to load Vendor Management', { description: e.message })
    } finally {
      setLoading(false)
    }
  }, [api])

  useEffect(() => { load() }, [load])

  const requestVendorEvidence = async (v) => {
    try {
      await api(`/vrm/vendors/${v.id}/request-evidence`, { method: 'POST', body: JSON.stringify({}) })
      toast.success('Updated SOC 2 / DPA requested', { description: `Emailed ${v.securityEmail} from support@scero.com` })
      await load()
    } catch (e) { toast.error(e.message) }
  }

  const navGroups = [
    {
      label: 'Overview',
      items: [
        { id: 'dashboard', label: 'VRM Dashboard', icon: LayoutDashboard },
      ],
    },
    {
      label: 'Intake & Diligence',
      items: [
        { id: 'intake', label: 'Intake Pipeline', icon: GitBranch, badge: data?.metrics?.activeIntakes || 0 },
        { id: 'assessments', label: 'Findings & POA&M', icon: AlertTriangle, badge: data?.metrics?.openFindingsCount || 0 },
      ],
    },
    {
      label: 'Portfolio & Lifecycle',
      items: [
        { id: 'directory', label: 'Vendor Registry', icon: Building2, badge: data?.metrics?.activeVendors || 0 },
        { id: 'reviews', label: 'Annual Reviews', icon: RefreshCw, badge: data?.metrics?.expiringCount || 0 },
        { id: 'offboarding', label: 'Offboarding & CoD', icon: Power },
      ],
    },
    {
      label: 'Governance',
      items: [
        { id: 'governance', label: 'VRM Policy & Audit', icon: ShieldCheck },
      ],
    },
  ]

  const flatItems = navGroups.flatMap(g => g.items)
  const goTab = (id) => { setTab(id); setMobileOpen(false) }
  const activeNavLabel = flatItems.find(n => n.id === tab)?.label || 'Vendor Management'

  return (
    <div className="scero-root min-h-screen flex flex-col bg-gradient-to-b from-[#f3f8f8] via-[#f5f5f7] to-[#f5f5f7]">
      {/* Frosted Top Nav (Zero Admin Portal Links) */}
      <header className="nav-blur sticky top-0 z-40 h-16 shrink-0 border-b border-[#e5e5ea]/90">
        <div className="h-full max-w-[1640px] mx-auto px-4 md:px-6 flex items-center gap-3">
          <button onClick={() => setMobileOpen(o => !o)} className="lg:hidden win-btn" aria-label="Toggle menu">
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>

          <a href="/?os=1" className="flex items-center gap-2.5">
            <SceroMark size={28} />
            <div className="flex items-center gap-2">
              <span className="text-[1.2rem] font-bold tracking-tight text-[#1d1d1f]">
                scero <span className="brand-word">VRM</span>
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#e6f7f5] text-[#0f766e] border border-[#b2e5df]">
                Vendor Management
              </span>
            </div>
          </a>

          {auth?.org?.name && (
            <div className="hidden xl:flex items-center gap-2 text-xs text-[#6e6e73] border-l border-[#e5e5ea] pl-3.5 ml-1">
              <span className="font-medium text-[#1d1d1f]">{auth.org.name}</span>
              <span className="text-[#c7c7cc]">/</span>
              <span>{activeNavLabel}</span>
            </div>
          )}

          <div className="ml-auto flex items-center gap-2.5">
            {isAuditor && <span className="status-pill pill-amber"><Eye size={11} /> READ-ONLY</span>}
            {data?.metrics && (
              <div className="hidden md:flex items-center gap-2 bg-white/95 border border-[#e5e5ea] rounded-full px-3.5 py-1.5 text-xs font-semibold text-[#1a7f4b] shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <span className="pulse-dot" /> {data.metrics.vrmComplianceRate}% VRM Compliant
              </div>
            )}
            <a href="/?os=1" className="btn-outline !py-1.5 !px-3.5 !text-xs bg-white/90">
              <LayoutGrid size={13} className="text-[#0064e0]" />
              <span className="hidden sm:inline">All Apps</span>
            </a>
            <div className="hidden md:flex items-center gap-2.5 bg-white border border-[#e5e5ea] rounded-full pl-1.5 pr-3 py-1 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="w-7 h-7 rounded-full grad-teal flex items-center justify-center text-[10px] font-bold text-white shadow-sm">
                {initials}
              </div>
              <div className="leading-tight">
                <div className="text-xs font-semibold text-[#1d1d1f] max-w-[125px] truncate">{auth?.user?.name}</div>
                <div className="text-[9px] uppercase tracking-wider text-[#86868b] font-semibold">{roleMeta.short}</div>
              </div>
            </div>
            <button onClick={onLogout} className="win-btn win-close !w-8 !h-8" title="Sign out">
              <Power size={14} />
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex max-w-[1640px] w-full mx-auto">
        {/* Desktop Grouped Sidebar — internal in-page navigation only */}
        <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-[#e5e5ea]/90 bg-white/95 backdrop-blur-sm px-3.5 py-5 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto scero-scroll">
          <nav className="space-y-5 flex-1">
            {navGroups.map(group => (
              <div key={group.label}>
                <div className="text-[10px] uppercase tracking-[0.11em] text-[#86868b] font-bold px-3 pb-1.5">{group.label}</div>
                <div className="space-y-0.5">
                  {group.items.map(item => {
                    const Icon = item.icon
                    const active = tab === item.id
                    return (
                      <button
                        key={item.id}
                        onClick={() => goTab(item.id)}
                        className={`relative w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[0.85rem] transition-all ${
                          active
                            ? 'bg-[#eef4ff] text-[#0064e0] font-semibold shadow-[inset_0_0_0_1px_rgba(0,100,224,0.14)]'
                            : 'text-[#515154] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]'
                        }`}
                      >
                        {active && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#0064e0]" />}
                        <Icon size={16} className={active ? 'text-[#0064e0]' : 'text-[#86868b]'} />
                        <span className="flex-1 text-left leading-tight">{item.label}</span>
                        {item.badge ? (
                          <span className={`text-[10px] min-w-[20px] h-[20px] px-1.5 rounded-full font-semibold flex items-center justify-center ${
                            active ? 'bg-[#0064e0] text-white' : 'bg-[#f2f2f7] text-[#515154]'
                          }`}>
                            {item.badge}
                          </span>
                        ) : null}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="mt-5 pt-4 border-t border-[#ececed] space-y-2.5">
            {data?.metrics && (
              <div className="p-3 rounded-xl bg-gradient-to-br from-[#f4fbfa] to-[#e6f7f5]/80 border border-[#c6eae5]">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#1d1d1f]">
                  <span className="flex items-center gap-1"><Sparkles size={11} className="text-[#0f766e]" /> SOC 2 Coverage</span>
                  <span className="text-[#1a7f4b]">{data.metrics.soc2Coverage}%</span>
                </div>
                <div className="mt-1.5 h-1.5 rounded-full bg-white overflow-hidden">
                  <div className="h-full rounded-full bg-[#0f766e]" style={{ width: `${data.metrics.soc2Coverage}%` }} />
                </div>
                <div className="mt-1.5 text-[10px] text-[#6e6e73]">SOC 2 CC9.2 · ISO A.5.19..22</div>
              </div>
            )}
            <a href="/?os=1" className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[#6e6e73] hover:text-[#0064e0] hover:bg-[#f5f5f7] transition">
              <ArrowLeft size={13} /> Back to Scero OS
            </a>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-[#0b1220]/40 backdrop-blur-[2px]" onClick={() => setMobileOpen(false)} />
            <aside className="relative w-72 max-w-[85vw] bg-white h-full p-4 flex flex-col shadow-2xl z-10 overflow-y-auto">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#e5e5ea]">
                <div className="flex items-center gap-2"><SceroMark size={24} /><span className="font-bold text-[#1d1d1f]">scero VRM</span></div>
                <button onClick={() => setMobileOpen(false)} className="win-btn"><X size={18} /></button>
              </div>
              <nav className="space-y-4 flex-1">
                {navGroups.map(group => (
                  <div key={group.label}>
                    <div className="text-[10px] uppercase tracking-[0.11em] text-[#86868b] font-bold px-2.5 pb-1">{group.label}</div>
                    <div className="space-y-0.5">
                      {group.items.map(item => {
                        const Icon = item.icon
                        const active = tab === item.id
                        return (
                          <button key={item.id} onClick={() => goTab(item.id)} className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition ${active ? 'bg-[#eef4ff] text-[#0064e0] font-semibold' : 'text-[#515154] hover:bg-[#f5f5f7]'}`}>
                            <Icon size={16} />
                            <span className="flex-1 text-left">{item.label}</span>
                            {item.badge ? <span className="chip">{item.badge}</span> : null}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </nav>
            </aside>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 min-w-0 px-5 py-6 md:px-9 md:py-8 overflow-x-hidden">
          <div className="max-w-[1220px] mx-auto animate-mac-fade" key={tab}>
            {loading || !data ? (
              <div className="bg-white rounded-2xl border border-[#e5e5ea] p-14 text-center text-sm text-[#86868b]">
                Loading Vendor Management…
              </div>
            ) : (
              <>
                {tab === 'dashboard' && (
                  <VrmDashboardView
                    data={data}
                    auth={auth}
                    onNavigate={goTab}
                    onQuickNewIntake={() => { setTab('intake'); setNewIntakeSignal(true) }}
                    onRequestEvidence={requestVendorEvidence}
                    isAuditor={isAuditor}
                  />
                )}
                {tab === 'directory' && (
                  <VrmDirectoryView
                    data={data}
                    api={api}
                    reload={load}
                    isAuditor={isAuditor}
                    onGoOffboarding={() => goTab('offboarding')}
                  />
                )}
                {tab === 'intake' && (
                  <VrmIntakePipelineView
                    data={data}
                    api={api}
                    reload={load}
                    isAuditor={isAuditor}
                    openNewIntakeSignal={newIntakeSignal}
                    onClearSignal={() => setNewIntakeSignal(false)}
                  />
                )}
                {tab === 'assessments' && <VrmAssessmentsView data={data} api={api} reload={load} isAuditor={isAuditor} />}
                {tab === 'reviews' && <VrmReviewsView data={data} api={api} reload={load} isAuditor={isAuditor} />}
                {tab === 'offboarding' && <VrmOffboardingGovernanceView key="off" data={data} api={api} reload={load} isAuditor={isAuditor} defaultTab="offboarding" />}
                {tab === 'governance' && <VrmOffboardingGovernanceView key="pol" data={data} api={api} reload={load} isAuditor={isAuditor} defaultTab="policy" />}
              </>
            )}
          </div>
        </main>
      </div>

      <Copilot api={api} context={`Vendor Management > ${activeNavLabel}`} />
    </div>
  )
}
