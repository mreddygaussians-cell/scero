'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  Users, GitBranch, UserMinus, Award, Network, BookMarked, ShieldCheck,
  DollarSign, X, Power, LayoutGrid, Eye, Maximize2, Minimize2,
} from 'lucide-react'
import { SceroMark } from '@/components/scero/admin/AdminShell'
import { Copilot } from '@/components/scero/Copilot'
import { getRoleMeta, normalizeRole } from '@/lib/scero/modules'
import { HrOnboardingView } from './HrOnboardingView'
import { HrPayrollView } from './HrPayrollView'
import {
  HrEmployeeRegisterView,
  HrOffboardingTunnelView,
  HrPerformanceReviewsView,
  HrOrgChartTunnelView,
  HrPolicyTunnelView,
  HrComplianceDashboardView,
} from './HrPdfModulesView'

export function HrWorkspace({ auth, api, onLogout }) {
  const [activeModule, setActiveModule] = useState(null) // null = 8-tile Launchpad | moduleId = floating popup open
  const [maximized, setMaximized] = useState(false)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [newHireSignal, setNewHireSignal] = useState(false)

  const role = normalizeRole(auth?.user?.role)
  const isAuditor = role === 'auditor'
  const roleMeta = getRoleMeta(role)
  const initials = (auth?.user?.name || 'SC').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()

  const load = useCallback(async () => {
    try {
      const res = await api('/hr/overview')
      setData(res)
    } catch (e) {
      toast.error('Failed to load Scero HR', { description: e.message })
    } finally {
      setLoading(false)
    }
  }, [api])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!activeModule) return
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setActiveModule(null)
        setMaximized(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [activeModule])

  const m = data?.metrics
  const greenControls = (data?.controlBreakdown || []).filter(c => c.status === 'Complete').length

  /* Exact 8 Modules from Scero HR Product Overview (Slide 3) — Build order: Core HR first, Payroll last */
  const internalModules = [
    {
      id: 'register',
      num: '1',
      short: 'Register',
      label: 'Employee Register',
      badge: 'MASTER RECORD',
      grad: 'grad-blue',
      icon: Users,
    },
    {
      id: 'onboarding',
      num: '2',
      short: 'Onboarding',
      label: 'Onboarding',
      badge: 'NEW HIRE · 7 STEPS',
      grad: 'grad-brand',
      icon: GitBranch,
    },
    {
      id: 'offboarding',
      num: '3',
      short: 'Offboarding',
      label: 'Offboarding',
      badge: 'EXIT · 7 STEPS',
      grad: 'grad-crimson',
      icon: UserMinus,
    },
    {
      id: 'reviews',
      num: '4',
      short: 'Reviews',
      label: 'Performance Reviews',
      badge: 'ANNUAL · HR-07',
      grad: 'grad-indigo',
      icon: Award,
    },
    {
      id: 'orgchart',
      num: '5',
      short: 'Org Chart',
      label: 'Organization Chart',
      badge: 'REPORTING · HR-02',
      grad: 'grad-purple',
      icon: Network,
    },
    {
      id: 'policies',
      num: '6',
      short: 'HR Policy',
      label: 'HR Policy',
      badge: 'HR-04 & HR-05',
      grad: 'grad-teal',
      icon: BookMarked,
    },
    {
      id: 'compliance',
      num: '7',
      short: 'Compliance',
      label: 'HR Compliance Dashboard',
      badge: 'HR-01 TO HR-08',
      grad: 'grad-cyan',
      icon: ShieldCheck,
    },
    {
      id: 'payroll',
      num: '8',
      short: 'Payroll',
      label: 'Payroll',
      badge: 'LAST PRIORITY',
      grad: 'grad-amber',
      icon: DollarSign,
    },
  ]

  const openModule = (id) => setActiveModule(id)
  const closePopup = () => { setActiveModule(null); setMaximized(false) }
  const openNewHire = () => { setActiveModule('onboarding'); setNewHireSignal(true) }

  const activeMeta = internalModules.find(item => item.id === activeModule) || null

  return (
    <div className="scero-root min-h-screen flex flex-col relative overflow-x-hidden bg-gradient-to-b from-[#f4f7fc] via-[#f5f5f7] to-[#f5f5f7]">
      <div className="pointer-events-none fixed inset-0 bg-grid bg-grid-fade opacity-70" />
      <div className="pointer-events-none fixed orb-soft orb-blue" style={{ width: 520, height: 520, top: -180, left: -160 }} />
      <div className="pointer-events-none fixed orb-soft orb-orange" style={{ width: 420, height: 420, bottom: -180, right: -140 }} />

      {/* Frosted Top Navigation */}
      <header className="nav-blur sticky top-0 z-30 h-16 shrink-0 border-b border-[#e5e5ea]/90">
        <div className="h-full max-w-7xl mx-auto px-5 md:px-8 flex items-center gap-3">
          <a href="/?os=1" className="flex items-center gap-2.5">
            <SceroMark size={28} />
            <div className="flex items-center gap-2">
              <span className="text-[1.2rem] font-bold tracking-tight text-[#1d1d1f]">
                scero <span className="brand-word">HR</span>
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#eef4ff] text-[#0064e0] border border-[#d4e4fb]">
                8 Modules · HR-01 to HR-08
              </span>
            </div>
          </a>

          {auth?.org?.name && (
            <span className="hidden md:inline-flex items-center text-xs text-[#6e6e73] border-l border-[#e5e5ea] pl-3 ml-1 font-medium">
              {auth.org.name}
            </span>
          )}

          <div className="ml-auto flex items-center gap-2.5">
            {isAuditor && <span className="status-pill pill-amber"><Eye size={11} /> READ-ONLY</span>}
            {m && (
              <button
                onClick={() => openModule('compliance')}
                className={`hidden md:flex items-center gap-2 bg-white/95 border border-[#e5e5ea] rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-[#0064e0] transition ${
                  greenControls === 8 ? 'text-[#1a7f4b]' : 'text-[#b76e00]'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${greenControls === 8 ? 'bg-[#1a7f4b]' : 'bg-[#e0902a]'}`} />
                {greenControls}/8 HR Controls Green
              </button>
            )}
            <a href="/?os=1" className="btn-outline !py-1.5 !px-3.5 !text-xs bg-white/90">
              <LayoutGrid size={13} className="text-[#0064e0]" />
              <span className="hidden sm:inline">All Apps</span>
            </a>
            <div className="hidden sm:flex items-center gap-2 bg-white border border-[#e5e5ea] rounded-full pl-1.5 pr-3 py-1">
              <div className="w-7 h-7 rounded-full grad-brand flex items-center justify-center text-[10px] font-bold text-white">
                {initials}
              </div>
              <div className="leading-tight">
                <div className="text-xs font-semibold text-[#1d1d1f] max-w-[120px] truncate">{auth?.user?.name}</div>
                <div className="text-[9px] uppercase tracking-wider text-[#86868b] font-semibold">{roleMeta.short}</div>
              </div>
            </div>
            <button onClick={onLogout} className="win-btn win-close !w-8 !h-8" title="Sign out">
              <Power size={14} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Scero HR 8-Module Launchpad (Clean Tiles Only — Exact Scero OS Style) */}
      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-5 pt-16 pb-20 flex flex-col justify-center">
        <div className="text-center mb-12">
          <div className="flex justify-center mb-3"><SceroMark size={44} /></div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#1d1d1f]">
            scero <span className="brand-word">HR</span>
          </h1>
          <p className="text-[#86868b] mt-1.5 text-sm">
            {auth?.org?.name || 'Organization'} · 8 modules · 8 HR controls (HR-01 to HR-08) · 1 shared Employee Register
          </p>
        </div>

        {loading || !data ? (
          <div className="text-center text-sm text-[#86868b] py-12">Loading Scero HR…</div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-10 justify-items-center">
            {internalModules.map(mod => {
              const Icon = mod.icon
              return (
                <button
                  key={mod.id}
                  onClick={() => openModule(mod.id)}
                  className="app-item flex flex-col items-center gap-2.5 group"
                >
                  <div className={`app-icon-tile ${mod.grad}`}>
                    <Icon size={34} className="text-white" strokeWidth={1.8} />
                  </div>
                  <span className="text-[0.84rem] font-medium text-[#1d1d1f] text-center leading-tight">
                    {mod.label}
                  </span>
                  <span className="chip">{mod.badge}</span>
                </button>
              )
            })}
          </div>
        )}
      </main>

      {/* ===================== FLOATING CREXTIO-STYLE POPUP WINDOW ===================== */}
      {activeModule && data && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center transition-all ${
            maximized ? 'p-2 md:p-3' : 'p-3 sm:p-6 md:p-10'
          } bg-[#1c2333]/38 backdrop-blur-[6px]`}
          onClick={closePopup}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`relative flex flex-col overflow-hidden bg-gradient-to-br from-[#ffffff] via-[#fbfcfe] to-[#eef4ff]/85 border border-white/80 shadow-[0_36px_100px_-22px_rgba(15,23,42,0.48)] animate-mac-fade transition-all ${
              maximized
                ? 'w-full h-full rounded-2xl'
                : 'w-full max-w-[1280px] h-[88vh] max-h-[880px] rounded-[28px]'
            }`}
          >
            {/* Floating Popup Header Bar (Pill Switcher + Top-Right × Close Button) */}
            <div className="shrink-0 px-5 py-3.5 md:px-7 md:py-4 border-b border-[#e5e5ea]/80 bg-white/80 backdrop-blur-md flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 shrink-0">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#e5e5ea] shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                  <SceroMark size={20} />
                  <span className="text-sm font-bold text-[#1d1d1f] tracking-tight">Scero HR</span>
                </div>
              </div>

              {/* Center Floating Pill Switcher across all 8 modules */}
              <nav className="hidden lg:flex items-center gap-0.5 bg-white/95 border border-[#e5e5ea] rounded-full p-1 shadow-[0_2px_8px_-3px_rgba(15,23,42,0.07)] overflow-x-auto max-w-[70%] scero-scroll">
                {internalModules.map(mod => {
                  const isAct = activeModule === mod.id
                  return (
                    <button
                      key={mod.id}
                      onClick={() => setActiveModule(mod.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                        isAct
                          ? 'bg-[#0f2e5a] text-white shadow-sm'
                          : 'text-[#515154] hover:text-[#1d1d1f] hover:bg-[#f5f5f7]'
                      }`}
                    >
                      {mod.short}
                    </button>
                  )
                })}
              </nav>

              <select
                className="lg:hidden field !py-1.5 !w-auto text-xs font-semibold bg-white"
                value={activeModule}
                onChange={(e) => setActiveModule(e.target.value)}
              >
                {internalModules.map(mod => (
                  <option key={mod.id} value={mod.id}>{mod.num}. {mod.label}</option>
                ))}
              </select>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setMaximized(v => !v)}
                  title={maximized ? 'Restore popup size' : 'Expand popup'}
                  className="w-9 h-9 rounded-full bg-white border border-[#e5e5ea] hover:bg-[#f5f5f7] text-[#515154] hover:text-[#1d1d1f] flex items-center justify-center transition shadow-sm"
                >
                  {maximized ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
                </button>
                <button
                  onClick={closePopup}
                  title="Close window (Esc)"
                  aria-label="Close popup"
                  className="w-9 h-9 rounded-full bg-white border border-[#e5e5ea] hover:bg-[#fdeceb] hover:border-[#f5c2c0] text-[#1d1d1f] hover:text-[#c0392b] flex items-center justify-center transition shadow-sm"
                >
                  <X size={18} strokeWidth={2.3} />
                </button>
              </div>
            </div>

            {/* Popup Scrollable Body — All 8 Scero HR Modules */}
            <div className="flex-1 overflow-y-auto scero-scroll px-5 py-6 md:px-8 md:py-7" key={activeModule}>
              {activeModule === 'register' && (
                <HrEmployeeRegisterView
                  data={data}
                  api={api}
                  reload={load}
                  onNewHire={openNewHire}
                  onNavigate={openModule}
                  isAuditor={isAuditor}
                />
              )}
              {activeModule === 'onboarding' && (
                <HrOnboardingView
                  data={data}
                  api={api}
                  reload={load}
                  isAuditor={isAuditor}
                  openNewHireSignal={newHireSignal}
                  onClearSignal={() => setNewHireSignal(false)}
                />
              )}
              {activeModule === 'offboarding' && (
                <HrOffboardingTunnelView data={data} api={api} reload={load} isAuditor={isAuditor} />
              )}
              {activeModule === 'reviews' && (
                <HrPerformanceReviewsView data={data} api={api} reload={load} isAuditor={isAuditor} />
              )}
              {activeModule === 'orgchart' && (
                <HrOrgChartTunnelView data={data} api={api} reload={load} isAuditor={isAuditor} />
              )}
              {activeModule === 'policies' && (
                <HrPolicyTunnelView data={data} api={api} reload={load} isAuditor={isAuditor} />
              )}
              {activeModule === 'compliance' && (
                <HrComplianceDashboardView data={data} api={api} reload={load} isAuditor={isAuditor} />
              )}
              {activeModule === 'payroll' && (
                <HrPayrollView data={data} api={api} reload={load} isAuditor={isAuditor} />
              )}
            </div>
          </div>
        </div>
      )}

      <Copilot api={api} context={`Scero HR > ${activeMeta ? activeMeta.label : '8 Modules Launchpad'}`} />
    </div>
  )
}
