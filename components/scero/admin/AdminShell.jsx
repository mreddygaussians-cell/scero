'use client'

import { useCallback, useEffect, useState } from 'react'
import { Toaster, toast } from 'sonner'
import {
  Users, GraduationCap, KeyRound, Building2, HardDrive, SlidersHorizontal, CalendarClock,
  Lock, Briefcase, GitMerge, Laptop, Smartphone, ShieldAlert, Activity, Workflow,
  BookMarked, ShieldCheck, LifeBuoy, BadgeCheck, Power, Menu, X, LogIn, Fingerprint,
  ArrowLeft, ExternalLink, Layers, ArrowRight, Shield, LayoutGrid
} from 'lucide-react'
import { requestApi } from '@/lib/scero/staticApi'
import { getRoleMeta, normalizeRole } from '@/lib/scero/modules'

export const API = process.env.NEXT_PUBLIC_API_URL || '/api'

export const MODULE_VISUALS = {
  hr: { icon: Users, grad: 'grad-pink' },
  train: { icon: GraduationCap, grad: 'grad-amber' },
  iam: { icon: KeyRound, grad: 'grad-purple' },
  vrm: { icon: Building2, grad: 'grad-teal' },
  bcp: { icon: HardDrive, grad: 'grad-cyan' },
  cfg: { icon: SlidersHorizontal, grad: 'grad-blue' },
  cal: { icon: CalendarClock, grad: 'grad-purple' },
  prv: { icon: Lock, grad: 'grad-emerald' },
  cust: { icon: Briefcase, grad: 'grad-orange' },
  grc: { icon: GitMerge, grad: 'grad-indigo' },
  asset: { icon: Laptop, grad: 'grad-emerald' },
  mdm: { icon: Smartphone, grad: 'grad-amber' },
  vuln: { icon: ShieldAlert, grad: 'grad-crimson' },
  siem: { icon: Activity, grad: 'grad-sky' },
  snow: { icon: Workflow, grad: 'grad-blue' },
  pol: { icon: BookMarked, grad: 'grad-brand' },
  resilience: { icon: LifeBuoy, grad: 'grad-crimson' },
  trust: { icon: BadgeCheck, grad: 'grad-teal' },
  hub: { icon: ShieldCheck, grad: 'grad-brand' },
}

export function ModuleIconTile({ moduleId, size = 'sm', muted = false }) {
  const v = MODULE_VISUALS[moduleId] || { icon: ShieldCheck, grad: 'grad-brand' }
  const Icon = v.icon
  const dims = size === 'lg' ? 'w-12 h-12 rounded-2xl' : size === 'md' ? 'w-9 h-9 rounded-xl' : 'w-7 h-7 rounded-lg'
  const iconSz = size === 'lg' ? 22 : size === 'md' ? 17 : 14
  return (
    <span className={`${dims} ${muted ? 'bg-[#e5e5ea]' : v.grad} inline-flex items-center justify-center shrink-0 shadow-sm`}>
      <Icon size={iconSz} className={muted ? 'text-[#86868b]' : 'text-white'} />
    </span>
  )
}

export const SceroMark = ({ size = 30, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={`scero-mark ${className}`}>
    <path d="M24 3 L41 9.6 V22.5 C41 32.8 33.6 40.3 24 44 C14.4 40.3 7 32.8 7 22.5 V9.6 Z" fill="#0064e0" />
    <path d="M15 24 l6.2 6.2 L34 17" stroke="#ffffff" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </svg>
)

export function AdminShell({
  portalTitle,
  portalBadge,
  subtitle,
  auth,
  navItems,
  activeTab,
  onTabChange,
  onLogout,
  onOpenOS,
  headerRight,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const roleMeta = getRoleMeta(auth?.user?.role)
  const initials = (auth?.user?.name || 'SC').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()

  const goTab = (id) => {
    onTabChange(id)
    setMobileOpen(false)
  }

  return (
    <div className="scero-root min-h-screen flex flex-col bg-[#f5f5f7]">
      {/* Top Bar — identical Apple-style frosted nav from Scero */}
      <header className="nav-blur sticky top-0 z-40 h-16 shrink-0">
        <div className="h-full max-w-[1600px] mx-auto px-4 md:px-6 flex items-center gap-3">
          <button onClick={() => setMobileOpen(o => !o)} className="lg:hidden win-btn" aria-label="Toggle menu">
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
          <div className="flex items-center gap-2.5">
            <SceroMark size={28} />
            <div className="flex items-center gap-2">
              <span className="text-[1.25rem] font-bold tracking-tight text-[#1d1d1f]">
                scero <span className="brand-word">{portalTitle}</span>
              </span>
              {portalBadge && <span className="chip hidden sm:inline-block">{portalBadge}</span>}
            </div>
          </div>

          {subtitle && (
            <span className="hidden xl:inline-flex items-center gap-1.5 text-xs text-[#6e6e73] border-l border-[#e5e5ea] pl-3 ml-1">
              {subtitle}
            </span>
          )}

          <div className="ml-auto flex items-center gap-2.5">
            {headerRight}
            {onOpenOS && (
              <button
                onClick={() => onOpenOS()}
                className="btn-outline !py-1.5 !px-3.5 !text-xs"
                title="Open Scero OS Workspace"
              >
                <LayoutGrid size={14} className="text-[#0064e0]" />
                <span className="hidden sm:inline">Scero OS</span>
              </button>
            )}
            <div className="hidden md:flex items-center gap-2 bg-white border border-[#e5e5ea] rounded-full pl-1.5 pr-3 py-1">
              <div className="w-6 h-6 rounded-full grad-brand flex items-center justify-center text-[10px] font-bold text-white">
                {initials}
              </div>
              <div className="leading-tight">
                <div className="text-xs font-semibold text-[#1d1d1f]">{auth?.user?.name}</div>
                <div className="text-[9px] uppercase tracking-wider text-[#86868b] font-semibold">{roleMeta.short}</div>
              </div>
            </div>
            <button
              onClick={onLogout}
              className="win-btn win-close !w-auto px-2.5 gap-1.5 text-xs font-medium"
              title="Sign out"
            >
              <Power size={14} />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex-1 flex max-w-[1600px] w-full mx-auto">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-[#e5e5ea] bg-white p-3.5 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto scero-scroll">
          <div className="text-[10px] uppercase tracking-[0.1em] text-[#86868b] font-bold px-3 pt-1 pb-2">
            Navigation
          </div>
          <nav className="space-y-1 flex-1">
            {navItems.map(item => {
              const Icon = item.icon
              const active = activeTab === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => goTab(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[0.86rem] transition ${
                    active
                      ? 'bg-[#e7f1fd] text-[#0064e0] font-semibold'
                      : 'text-[#515154] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]'
                  }`}
                >
                  <Icon size={17} className={active ? 'text-[#0064e0]' : 'text-[#86868b]'} />
                  <span className="flex-1 text-left leading-tight">{item.label}</span>
                  {item.badge ? (
                    <span className="text-[10px] min-w-[20px] h-[20px] px-1.5 rounded-full bg-[#0064e0] text-white font-semibold flex items-center justify-center">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              )
            })}
          </nav>

          {/* Portal quick directory */}
          <div className="mt-4 pt-4 border-t border-[#ececed]">
            <div className="text-[10px] uppercase tracking-[0.1em] text-[#86868b] font-bold px-2 mb-2">
              Admin Portals
            </div>
            <div className="space-y-1 text-xs">
              {[
                ['/admin/hq/', 'Scero HQ (Product)'],
                ['/admin/org/', 'Org Super Admin'],
                ['/admin/manager/', 'Manager Portal'],
                ['/admin/user/', 'User Workspace'],
              ].map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[#6e6e73] hover:text-[#0064e0] hover:bg-[#f5f5f7] transition"
                >
                  <span>{label}</span>
                  <ExternalLink size={11} />
                </a>
              ))}
            </div>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-[#0b1220]/40" onClick={() => setMobileOpen(false)} />
            <aside className="relative w-72 max-w-[85vw] bg-white h-full p-4 flex flex-col shadow-2xl z-10 overflow-y-auto">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#e5e5ea]">
                <div className="flex items-center gap-2"><SceroMark size={24} /><span className="font-bold text-[#1d1d1f]">scero {portalTitle}</span></div>
                <button onClick={() => setMobileOpen(false)} className="win-btn"><X size={18} /></button>
              </div>
              <nav className="space-y-1 flex-1">
                {navItems.map(item => {
                  const Icon = item.icon
                  const active = activeTab === item.id
                  return (
                    <button
                      key={item.id}
                      onClick={() => goTab(item.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition ${
                        active ? 'bg-[#e7f1fd] text-[#0064e0] font-semibold' : 'text-[#515154] hover:bg-[#f5f5f7]'
                      }`}
                    >
                      <Icon size={17} />
                      <span className="flex-1 text-left">{item.label}</span>
                      {item.badge ? <span className="text-[10px] min-w-[20px] h-[20px] px-1.5 rounded-full bg-[#0064e0] text-white font-semibold flex items-center justify-center">{item.badge}</span> : null}
                    </button>
                  )
                })}
              </nav>
            </aside>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 min-w-0 p-5 md:p-8 overflow-x-hidden">
          <div className="max-w-6xl mx-auto animate-mac-fade">{children}</div>
        </main>
      </div>
    </div>
  )
}

/* ============================================================================
   DIRECT ROUTE GUARD & ROLE LOGIN GATE (for /admin/hq, /admin/org, /admin/manager, /admin/user)
   ============================================================================ */
const ROLE_DEMO_ACCOUNTS = {
  platform_admin: [
    { label: 'Scero HQ Platform Admin', email: 'owner@scero.com', tenant: '', desc: 'Manage all clients, modules, super admins & billing' },
  ],
  org_superadmin: [
    { label: 'Gaussians Super Admin (Ananya Rao)', email: 'superadmin@gaussians.com', tenant: 'gaussians', desc: '11 purchased modules · 3 groups · 6 staff' },
    { label: 'Acme Super Admin (Sarah Connor)', email: 'admin@scero.com', tenant: 'acme', desc: 'All 19 modules · Scale plan' },
    { label: 'Northwind Super Admin (Elena Rostova)', email: 'admin@northwind.io', tenant: 'northwind', desc: '6 modules · Growth trial' },
  ],
  manager: [
    { label: 'Gaussians HR Manager (Priya Nair)', email: 'hr.manager@gaussians.com', tenant: 'gaussians', desc: 'HR & People Ops · 4 group modules' },
    { label: 'Gaussians Eng Manager (Rohan Kulkarni)', email: 'eng.manager@gaussians.com', tenant: 'gaussians', desc: 'Cloud & Security · 5 group modules' },
    { label: 'Acme HR Manager (Marcus Vance)', email: 'manager@scero.com', tenant: 'acme', desc: 'HR & Training Governance' },
  ],
  user: [
    { label: 'Aria Montgomery (HR Specialist · Gaussians)', email: 'aria@gaussians.com', tenant: 'gaussians', desc: 'HR & Trainings · 2 open tasks' },
    { label: 'David Chen (Cloud Engineer · Gaussians)', email: 'david@gaussians.com', tenant: 'gaussians', desc: 'IAM, Asset & Resilience' },
    { label: 'Aria Montgomery (Acme User)', email: 'user@scero.com', tenant: 'acme', desc: 'HR & Trainings' },
  ],
}

export function PortalRouteWrapper({ requiredRole, portalName, portalSubtitle, children }) {
  const [auth, setAuth] = useState(null)
  const [ready, setReady] = useState(false)
  const demos = ROLE_DEMO_ACCOUNTS[requiredRole] || []
  const [email, setEmail] = useState(demos[0]?.email || '')
  const [password, setPassword] = useState('scero')
  const [tenant, setTenant] = useState(demos[0]?.tenant || '')
  const [mfa, setMfa] = useState('123456')
  const [busy, setBusy] = useState(false)

  const token = auth?.token || null
  const api = useCallback((path, opts = {}) => requestApi(API, path, opts, token), [token])

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('scero_auth')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (parsed?.token) {
          requestApi(API, '/auth/me', {}, parsed.token)
            .then(fresh => {
              const merged = { ...parsed, ...fresh }
              setAuth(merged)
              window.localStorage.setItem('scero_auth', JSON.stringify(merged))
            })
            .catch(() => setAuth(parsed))
            .finally(() => setReady(true))
          return
        }
      }
    } catch { }
    setReady(true)
  }, [])

  const doLogin = async (customEmail, customTenant) => {
    setBusy(true)
    try {
      const data = await requestApi(API, '/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: customEmail ?? email,
          password,
          mfaToken: mfa,
          tenantSlug: customTenant !== undefined ? customTenant : tenant,
        }),
      })
      setAuth(data)
      window.localStorage.setItem('scero_auth', JSON.stringify(data))
      toast.success(`Signed in as ${data.user.name}`, { description: `${data.org?.name || 'Scero HQ'} · ${getRoleMeta(data.user.role).label}` })
    } catch (e) {
      toast.error('Authentication failed', { description: e.message })
    } finally {
      setBusy(false)
    }
  }

  const onLogout = () => {
    setAuth(null)
    try { window.localStorage.removeItem('scero_auth') } catch { }
  }

  const onOpenOS = (appId) => {
    if (typeof window !== 'undefined') {
      window.location.href = appId ? `/?os=1&app=${encodeURIComponent(appId)}` : '/?os=1'
    }
  }

  if (!ready) {
    return (
      <div className="scero-root min-h-screen flex items-center justify-center text-sm text-[#86868b]">
        Loading {portalName}…
      </div>
    )
  }

  const currentRole = auth ? normalizeRole(auth.user?.role) : null
  const authorized = auth && currentRole === requiredRole

  if (!authorized) {
    return (
      <div className="scero-root min-h-screen relative overflow-hidden">
        <Toaster theme="light" position="top-right" richColors />
        <div className="hero-aura" />
        <div className="absolute inset-0 bg-grid bg-grid-fade" />
        <a href="/" className="fixed top-5 left-5 z-30 text-[#6e6e73] hover:text-[#1d1d1f] flex items-center gap-1.5 text-sm font-medium">
          <ArrowLeft size={16} /> Back to Scero
        </a>
        <a href="/admin/" className="fixed top-5 right-5 z-30 btn-outline !py-1.5 !px-3.5 !text-xs">
          <Layers size={14} className="text-[#0064e0]" /> All 4 Portals
        </a>

        <div className="relative z-10 min-h-screen flex flex-col items-center justify-center py-16 px-5">
          <div className="flex items-center gap-2.5 mb-2">
            <SceroMark size={34} />
            <span className="text-[1.6rem] font-bold tracking-tight text-[#1d1d1f]">
              scero <span className="brand-word">{portalName}</span>
            </span>
          </div>
          <p className="text-sm text-[#6e6e73] mb-7 text-center max-w-md">{portalSubtitle}</p>

          {auth && currentRole !== requiredRole && (
            <div className="card-plain bg-white p-4 mb-4 w-full max-w-[440px] flex items-center justify-between gap-3 border-l-4 border-l-[#ee6b1f]">
              <div className="text-xs text-[#515154]">
                Currently signed in as <strong>{auth.user.name}</strong> ({getRoleMeta(auth.user.role).label}). Sign in with a <strong>{getRoleMeta(requiredRole).label}</strong> account to access this portal.
              </div>
              <a href={getRoleMeta(auth.user.role).portalPath} className="btn-outline !py-1.5 !px-3 !text-xs shrink-0">
                My Portal <ArrowRight size={12} />
              </a>
            </div>
          )}

          <div className="card-a p-7 w-full max-w-[440px]">
            <h1 className="text-lg font-semibold text-[#1d1d1f]">Sign in to {portalName}</h1>
            <p className="text-xs text-[#6e6e73] mt-0.5 mb-5">Role-scoped MFA authentication</p>

            <div className="space-y-3">
              {requiredRole !== 'platform_admin' && (
                <div>
                  <label className="field-label">Organization Slug</label>
                  <input className="field" placeholder="gaussians or acme" value={tenant} onChange={e => setTenant(e.target.value)} />
                </div>
              )}
              <div>
                <label className="field-label">Work Email</label>
                <input className="field" value={email} onChange={e => setEmail(e.target.value)} />
              </div>
              <div>
                <label className="field-label">Password</label>
                <input type="password" className="field" value={password} onChange={e => setPassword(e.target.value)} />
              </div>
              <div>
                <label className="field-label flex items-center gap-1"><Fingerprint size={12} /> MFA Token (6 digits)</label>
                <input className="field tracking-[0.28em]" maxLength={6} value={mfa} onChange={e => setMfa(e.target.value)} />
              </div>
            </div>

            <button disabled={busy} onClick={() => doLogin()} className="btn-blue w-full justify-center mt-5">
              <LogIn size={16} /> {busy ? 'Authenticating…' : `Enter ${portalName}`}
            </button>

            {demos.length > 0 && (
              <div className="mt-5 pt-4 border-t border-[#ececed]">
                <div className="text-[11px] uppercase tracking-wider font-semibold text-[#86868b] mb-2">Quick Demo Credentials (password: scero)</div>
                <div className="space-y-1.5">
                  {demos.map(d => (
                    <button
                      key={d.email}
                      disabled={busy}
                      onClick={() => { setEmail(d.email); setTenant(d.tenant); doLogin(d.email, d.tenant) }}
                      className="w-full text-left px-3 py-2 rounded-xl border border-[#e5e5ea] hover:border-[#0064e0] hover:bg-[#eef4ff]/50 transition flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#1d1d1f] truncate">{d.label}</div>
                        <div className="text-[11px] text-[#6e6e73] truncate">{d.email} · {d.desc}</div>
                      </div>
                      <ArrowRight size={14} className="text-[#0064e0] shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      <Toaster theme="light" position="top-right" richColors />
      {children({ auth, api, onLogout, onOpenOS })}
    </>
  )
}
