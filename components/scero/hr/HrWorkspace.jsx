'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  LayoutDashboard, Briefcase, GitBranch, UserMinus, Users, Network, Calendar,
  Award, DollarSign, Scale, BookMarked, ShieldCheck, X, Power, LayoutGrid,
  Eye, Maximize2, Minimize2,
} from 'lucide-react'
import { SceroMark } from '@/components/scero/admin/AdminShell'
import { Copilot } from '@/components/scero/Copilot'
import { getRoleMeta, normalizeRole } from '@/lib/scero/modules'
import { HrDashboardView } from './HrDashboardView'
import { HrHiringView } from './HrHiringView'
import { HrOnboardingView } from './HrOnboardingView'
import { HrOrgChartView } from './HrPeopleAndOrgView'
import { HrAbsencesView } from './HrAbsencesView'
import { HrPayrollView } from './HrPayrollView'
import { HrGovernanceView } from './HrGovernanceView'
import {
  HrEmployeeRegisterView,
  HrOffboardingTunnelView,
  HrPerformanceReviewsView,
  HrPolicyTunnelView,
  HrComplianceDashboardView,
} from './HrPdfModulesView'

export function HrWorkspace({ auth, api, onLogout }) {
  const [activeModule, setActiveModule] = useState(null) // null = HR tile hub | moduleId = floating popup open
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
      toast.error('Failed to load Scero HR & ATS', { description: e.message })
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

  const decideLeave = async (id, decision) => {
    try {
      await api(`/hr/leaves/${id}/decide`, { method: 'POST', body: JSON.stringify({ decision }) })
      toast.success(decision === 'approve' ? 'Leave approved' : 'Leave rejected')
      await load()
    } catch (e) { toast.error(e.message) }
  }

  const approveRoleChange = async (id) => {
    try {
      await api(`/hr/role-changes/${id}/approve`, { method: 'POST' })
      toast.success('Role change approved')
      await load()
    } catch (e) { toast.error(e.message) }
  }

  const m = data?.metrics

  /* Full Real-Time HR & ATS Suite — Operational HR modules + Dedicated Separate HR Policy & HR Compliance modules */
  const internalModules = [
    { id: 'dashboard', short: 'Dashboard', label: 'HR Dashboard', badge: 'OVERVIEW', grad: 'grad-brand', icon: LayoutDashboard },
    { id: 'hiring', short: 'Talent Acq.', label: 'Talent Acquisition', badge: 'HIRING · JD & CV', grad: 'grad-indigo', icon: Briefcase },
    { id: 'onboarding', short: 'Onboarding', label: 'Onboarding Pipeline', badge: '12-STOP S-FLOW', grad: 'grad-pink', icon: GitBranch },
    { id: 'offboarding', short: 'Offboarding', label: 'Offboarding Pipeline', badge: '7-STOP S-FLOW', grad: 'grad-crimson', icon: UserMinus },
    { id: 'register', short: 'People', label: 'Employee Register', badge: 'STAFF DIRECTORY', grad: 'grad-blue', icon: Users },
    { id: 'orgchart', short: 'Org Chart', label: 'Org Hierarchy', badge: 'REPORTING TREE', grad: 'grad-purple', icon: Network },
    { id: 'absences', short: 'Absences', label: 'Absences & Leave', badge: 'LEAVE CALENDAR', grad: 'grad-emerald', icon: Calendar },
    { id: 'reviews', short: 'Reviews', label: 'Performance Reviews', badge: 'APPRAISALS', grad: 'grad-sky', icon: Award },
    { id: 'payroll', short: 'Payroll', label: 'Payroll', badge: 'COMPENSATION', grad: 'grad-amber', icon: DollarSign },
    { id: 'governance', short: 'Governance', label: 'HR Governance', badge: 'ROLE & CONDUCT', grad: 'grad-orange', icon: Scale },
    { id: 'policies', short: 'HR Policy', label: 'HR Policies', badge: 'SEPARATE POLICY', grad: 'grad-teal', icon: BookMarked },
    { id: 'compliance', short: 'Compliance', label: 'HR Compliance', badge: 'SEPARATE AUDIT', grad: 'grad-cyan', icon: ShieldCheck },
  ]

  const openModule = (id) => {
    setActiveModule(id === 'people' ? 'register' : id)
  }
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
                scero <span className="brand-word">HR &amp; ATS</span>
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#eef4ff] text-[#0064e0] border border-[#d4e4fb]">
                People &amp; Talent Operations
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
                onClick={() => openModule('register')}
                className="hidden md:flex items-center gap-2 bg-white/95 border border-[#e5e5ea] rounded-full px-3.5 py-1.5 text-xs font-semibold text-[#1d1d1f] shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-[#0064e0] transition"
              >
                <span className="w-2 h-2 rounded-full bg-[#1a7f4b]" />
                {m.totalHeadcount} Active Staff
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

      {/* Main HR & ATS Clean Tile Launchpad */}
      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-5 pt-14 pb-20 flex flex-col justify-center">
        <div className="text-center mb-11">
          <div className="flex justify-center mb-3"><SceroMark size={44} /></div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#1d1d1f]">
            scero <span className="brand-word">HR &amp; ATS</span>
          </h1>
          <p className="text-[#86868b] mt-1.5 text-sm">
            {auth?.org?.name || 'Organization'} · Talent Acquisition, S-Curve Onboarding &amp; Offboarding, People, Absences, Payroll, Policies &amp; Compliance
          </p>
        </div>

        {loading || !data ? (
          <div className="text-center text-sm text-[#86868b] py-12">Loading Scero HR &amp; ATS…</div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-x-6 gap-y-9 justify-items-center">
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
            {/* Floating Popup Header Bar */}
            <div className="shrink-0 px-5 py-3.5 md:px-7 md:py-4 border-b border-[#e5e5ea]/80 bg-white/80 backdrop-blur-md flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 shrink-0">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#e5e5ea] shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                  <SceroMark size={20} />
                  <span className="text-sm font-bold text-[#1d1d1f] tracking-tight">HR &amp; ATS</span>
                </div>
              </div>

              {/* Center Floating Pill Switcher */}
              <nav className="hidden lg:flex items-center gap-0.5 bg-white/95 border border-[#e5e5ea] rounded-full p-1 shadow-[0_2px_8px_-3px_rgba(15,23,42,0.07)] overflow-x-auto max-w-[72%] scero-scroll">
                {internalModules.map(mod => {
                  const isAct = activeModule === mod.id
                  return (
                    <button
                      key={mod.id}
                      onClick={() => setActiveModule(mod.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                        isAct
                          ? 'bg-[#1d1d1f] text-white shadow-sm'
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
                  <option key={mod.id} value={mod.id}>{mod.label}</option>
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

            {/* Popup Scrollable Body */}
            <div className="flex-1 overflow-y-auto scero-scroll px-5 py-6 md:px-8 md:py-7" key={activeModule}>
              {activeModule === 'dashboard' && (
                <HrDashboardView
                  data={data}
                  auth={auth}
                  onNavigate={openModule}
                  onDecideLeave={decideLeave}
                  onApproveRoleChange={approveRoleChange}
                  onQuickNewHire={openNewHire}
                  isAuditor={isAuditor}
                />
              )}
              {activeModule === 'hiring' && (
                <HrHiringView
                  data={data}
                  api={api}
                  reload={load}
                  onGoOnboarding={() => setActiveModule('onboarding')}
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
              {activeModule === 'orgchart' && (
                <HrOrgChartView data={data} api={api} reload={load} isAuditor={isAuditor} />
              )}
              {activeModule === 'absences' && (
                <HrAbsencesView data={data} api={api} reload={load} isAuditor={isAuditor} />
              )}
              {activeModule === 'reviews' && (
                <HrPerformanceReviewsView data={data} api={api} reload={load} isAuditor={isAuditor} />
              )}
              {activeModule === 'payroll' && (
                <HrPayrollView data={data} api={api} reload={load} isAuditor={isAuditor} />
              )}
              {activeModule === 'governance' && (
                <HrGovernanceView data={data} api={api} reload={load} isAuditor={isAuditor} />
              )}
              {activeModule === 'policies' && (
                <HrPolicyTunnelView data={data} api={api} reload={load} isAuditor={isAuditor} />
              )}
              {activeModule === 'compliance' && (
                <HrComplianceDashboardView data={data} api={api} reload={load} isAuditor={isAuditor} />
              )}
            </div>
          </div>
        </div>
      )}

      <Copilot api={api} context={`Scero HR & ATS > ${activeMeta ? activeMeta.label : 'HR Suite Hub'}`} />
    </div>
  )
}
