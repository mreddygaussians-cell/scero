'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Toaster, toast } from 'sonner'
import {
  ArrowLeft, BookMarked, CheckCircle2, Clock, Download, GraduationCap,
  Lock, LogIn, Power, Search, ShieldCheck, AlertTriangle
} from 'lucide-react'
import { requestApi } from '@/lib/scero/staticApi'
import { getRoleMeta, normalizeRole } from '@/lib/scero/modules'
import { API, SceroMark } from '@/components/scero/admin/AdminShell'

function StatusPill({ status }) {
  const s = (status || '').toLowerCase()
  const cls = s.includes('compliant') || s.includes('pass') || s.includes('complete')
    ? 'pill-green'
    : s.includes('overdue') || s.includes('fail')
      ? 'pill-red'
      : 'pill-amber'
  return <span className={`status-pill ${cls}`}>{status}</span>
}

export default function TrainingsModulePage() {
  const [auth, setAuth] = useState(null)
  const [ready, setReady] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [view, setView] = useState('academy') // 'academy' | 'compliance'
  const [trainings, setTrainings] = useState([])
  const [policy, setPolicy] = useState(null)
  const [search, setSearch] = useState('')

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
            .catch(() => {
              setAuth(null)
              window.localStorage.removeItem('scero_auth')
            })
            .finally(() => setReady(true))
          return
        }
      }
    } catch { }
    setReady(true)
  }, [])

  const loadCompliance = useCallback(async () => {
    if (!token) return
    try {
      const [trs, pols] = await Promise.all([api('/trainings'), api('/policies')])
      setTrainings(Array.isArray(trs) ? trs : [])
      setPolicy((pols || []).find(p => p.module === 'TRAIN') || null)
    } catch { }
  }, [api, token])

  useEffect(() => {
    if (token) loadCompliance()
  }, [token, loadCompliance])

  // Listen for course completions posted from Awareness Academy iframe
  useEffect(() => {
    if (!token) return
    const onMsg = async (ev) => {
      if (ev.origin !== window.location.origin) return
      const data = ev.data
      if (!data || data.type !== 'scero_training_complete') return
      try {
        await api('/trainings/complete', {
          method: 'POST',
          body: JSON.stringify({
            courseId: data.courseId,
            title: data.title,
            category: data.category,
            score: data.score,
            passed: !!data.passed,
            watched: !!data.watched,
            doneOn: data.doneOn,
          }),
        })
        await loadCompliance()
        if (data.passed) {
          toast.success(`Completed "${data.title}" (${data.score ?? 100}%)`, {
            description: 'Synced to Scero Training Compliance Matrix & HR-06.',
          })
        }
      } catch { }
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [token, api, loadCompliance])

  const doLogin = async () => {
    if (!email.trim() || !password) { toast.error('Email and password are required'); return }
    setBusy(true)
    try {
      const data = await requestApi(API, '/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      })
      setAuth(data)
      window.localStorage.setItem('scero_auth', JSON.stringify(data))
      toast.success(`Signed in as ${data.user.name}`)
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

  const stats = useMemo(() => {
    const total = trainings.length
    const compliant = trainings.filter(t => t.status === 'Compliant').length
    const overdue = trainings.filter(t => t.status === 'Overdue').length
    const pending = trainings.filter(t => t.status === 'Pending' || t.status === 'In Progress').length
    const pct = total ? Math.round((compliant / total) * 100) : 0
    return { total, compliant, overdue, pending, pct }
  }, [trainings])

  const filteredTrainings = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return trainings
    return trainings.filter(t =>
      [t.empId, t.name, t.email, t.course, t.status].some(v => String(v || '').toLowerCase().includes(q))
    )
  }, [trainings, search])

  const exportCsv = () => {
    const headers = ['Employee ID', 'Name', 'Email', 'Course', 'Assigned Date', 'Due Date', 'Completion Date', 'Score', 'Status']
    const rows = trainings.map(t => [
      t.empId || '', t.name || '', t.email || '', t.course || '',
      t.assignedDate || '', t.dueDate || '', t.completionDate || '',
      t.score != null ? `${t.score}%` : '', t.status || ''
    ])
    const csv = [headers, ...rows].map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `scero-training-compliance-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Training compliance CSV exported')
  }

  if (!ready) {
    return <div className="scero-root min-h-screen flex items-center justify-center text-sm text-[#86868b]">Loading Scero Trainings · Awareness Academy…</div>
  }

  if (!auth) {
    return (
      <div className="scero-root min-h-screen relative overflow-hidden">
        <Toaster theme="light" position="top-right" richColors />
        <div className="hero-aura" />
        <div className="absolute inset-0 bg-grid bg-grid-fade" />
        <a href="/" className="fixed top-5 left-5 z-30 text-[#6e6e73] hover:text-[#1d1d1f] flex items-center gap-1.5 text-sm font-medium">
          <ArrowLeft size={16} /> Back to Scero
        </a>
        <div className="relative z-10 min-h-screen flex flex-col items-center justify-center py-16 px-5">
          <div className="flex items-center gap-2.5 mb-2">
            <SceroMark size={34} />
            <span className="text-[1.6rem] font-bold tracking-tight text-[#1d1d1f]">scero <span className="brand-word">Trainings</span></span>
          </div>
          <p className="text-sm text-[#6e6e73] mb-7 text-center max-w-md">Sign in to access Awareness Academy courses, interactive security drills, certificates &amp; compliance tracking</p>
          <div className="card-a p-7 w-full max-w-[440px]">
            <h1 className="text-lg font-semibold text-[#1d1d1f]">Sign in to Employee Trainings</h1>
            <p className="text-xs text-[#6e6e73] mt-0.5 mb-5">Sign in with your work email and password</p>
            <div className="space-y-3">
              <div><label className="field-label">Work Email</label><input className="field" type="email" placeholder="you@company.com" value={email} onChange={e => setEmail(e.target.value)} /></div>
              <div><label className="field-label">Password</label><input type="password" className="field" placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === 'Enter' && doLogin()} /></div>
            </div>
            <button disabled={busy} onClick={doLogin} className="btn-blue w-full justify-center mt-5">
              <LogIn size={16} /> {busy ? 'Authenticating…' : 'Open Awareness Academy'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  const role = normalizeRole(auth.user?.role)
  const roleMeta = getRoleMeta(role)
  const effectiveApps = Array.isArray(auth.effectiveApps) ? auth.effectiveApps : (auth.user?.effectiveApps || [])
  const hasAccess = role === 'platform_admin' || effectiveApps.includes('train')

  if (!hasAccess) {
    return (
      <div className="scero-root min-h-screen flex items-center justify-center p-6 bg-[#f5f5f7]">
        <Toaster theme="light" position="top-right" richColors />
        <div className="card-a p-8 max-w-md text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#fdeceb] mx-auto flex items-center justify-center mb-4">
            <Lock size={22} className="text-[#c0392b]" />
          </div>
          <h1 className="text-lg font-bold text-[#1d1d1f]">Employee Trainings Access Required</h1>
          <p className="text-sm text-[#6e6e73] mt-2">
            Your account ({auth.user.email}) does not currently have access to the Employee Trainings module. Request access from your organization administrator.
          </p>
          <div className="mt-6 flex justify-center">
            <a href="/?os=1" className="btn-blue !py-2 !px-4 !text-xs">Back to Scero OS</a>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="scero-root min-h-screen flex flex-col bg-[#f5f5f7]">
      <Toaster theme="light" position="top-right" richColors />

      {/* Scero Frosted Top Navigation Bar */}
      <header className="nav-blur sticky top-0 z-40 h-16 px-4 md:px-6 flex items-center justify-between gap-3 border-b border-[#e5e5ea]">
        <div className="flex items-center gap-3 min-w-0">
          <a href="/?os=1" className="btn-outline !py-1.5 !px-3 !text-xs hidden sm:inline-flex" title="Back to Scero OS Launchpad">
            <ArrowLeft size={13} /> Scero OS
          </a>
          <div className="h-5 w-px bg-[#e5e5ea] hidden sm:block" />
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl grad-amber flex items-center justify-center shadow-sm shrink-0">
              <GraduationCap size={16} className="text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[0.98rem] font-bold text-[#1d1d1f] tracking-tight truncate">Employee Trainings</span>
                <span className="chip hidden md:inline">AWARENESS ACADEMY</span>
              </div>
              <div className="text-[11px] text-[#86868b] truncate">{auth.org?.name || 'Organization'}</div>
            </div>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center bg-[#f2f4f7] p-1 rounded-full border border-[#e5e5ea]">
          <button
            onClick={() => setView('academy')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition flex items-center gap-1.5 ${
              view === 'academy' ? 'bg-white text-[#0064e0] shadow-sm' : 'text-[#515154] hover:text-[#1d1d1f]'
            }`}
          >
            <GraduationCap size={13} /> Awareness Academy
          </button>
          <button
            onClick={() => { setView('compliance'); loadCompliance() }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition flex items-center gap-1.5 ${
              view === 'compliance' ? 'bg-white text-[#0064e0] shadow-sm' : 'text-[#515154] hover:text-[#1d1d1f]'
            }`}
          >
            <ShieldCheck size={13} /> Compliance Matrix ({stats.pct}%)
          </button>
        </div>

        {/* User Pill & Sign Out */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-2 bg-white border border-[#e5e5ea] rounded-full pl-1.5 pr-2.5 py-1">
            <div className="w-7 h-7 rounded-full grad-brand flex items-center justify-center text-[10px] font-bold text-white">
              {(auth.user.name || 'U').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
            </div>
            <div className="hidden sm:block leading-tight">
              <div className="text-xs font-semibold text-[#1d1d1f] max-w-[130px] truncate">{auth.user.name}</div>
              <div className="text-[9px] uppercase tracking-wide text-[#86868b]">{roleMeta.short}</div>
            </div>
            <button onClick={onLogout} title="Sign out" className="ml-1 text-[#86868b] hover:text-[#c0392b] transition"><Power size={14} /></button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className={view === 'academy' ? 'flex-1 flex flex-col min-h-0' : 'hidden'}>
        <iframe
          src="/awareness-academy/index.html"
          title="Scero Awareness Academy"
          className="w-full flex-1 border-0 bg-white"
          style={{ minHeight: 'calc(100vh - 4rem)' }}
          allow="clipboard-write; autoplay"
        />
      </div>

      {view === 'compliance' && (
        <main className="flex-1 p-5 md:p-8 max-w-6xl w-full mx-auto space-y-6">
          <div className="flex items-start justify-between gap-4 flex-wrap pb-4 border-b border-[#e5e5ea]">
            <div>
              <h1 className="text-xl font-bold text-[#1d1d1f] tracking-tight">Training Compliance Matrix &amp; Audit Evidence</h1>
              <p className="text-sm text-[#6e6e73] mt-1">
                Live sync with Awareness Academy quiz completions, SOC 2 CC2.2 / ISO 27001 A.6.3 (`TRN-01`–`TRN-03`), and Scero HR `HR-06`.
              </p>
            </div>
            <button onClick={exportCsv} className="btn-outline !py-2 !px-3.5 !text-xs">
              <Download size={14} /> Export CSV Evidence
            </button>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            <div className="card-plain bg-white p-4 rounded-2xl">
              <div className="text-[0.72rem] uppercase tracking-wide text-[#86868b] font-semibold flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-[#0064e0]" /> Compliance Rate
              </div>
              <div className="text-[1.75rem] font-bold text-[#1d1d1f] mt-1.5">{stats.pct}%</div>
            </div>
            <div className="card-plain bg-white p-4 rounded-2xl">
              <div className="text-[0.72rem] uppercase tracking-wide text-[#86868b] font-semibold flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-[#1a7f4b]" /> Completed
              </div>
              <div className="text-[1.75rem] font-bold text-[#1a7f4b] mt-1.5">{stats.compliant}</div>
            </div>
            <div className="card-plain bg-white p-4 rounded-2xl">
              <div className="text-[0.72rem] uppercase tracking-wide text-[#86868b] font-semibold flex items-center gap-1.5">
                <Clock size={14} className="text-[#b26a00]" /> Pending / In Progress
              </div>
              <div className="text-[1.75rem] font-bold text-[#b26a00] mt-1.5">{stats.pending}</div>
            </div>
            <div className="card-plain bg-white p-4 rounded-2xl">
              <div className="text-[0.72rem] uppercase tracking-wide text-[#86868b] font-semibold flex items-center gap-1.5">
                <AlertTriangle size={14} className="text-[#c0392b]" /> Overdue
              </div>
              <div className="text-[1.75rem] font-bold text-[#c0392b] mt-1.5">{stats.overdue}</div>
            </div>
          </div>

          {/* Compliance Records Table */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="search-wrap w-full max-w-xs">
                <Search size={15} />
                <input className="field !py-2" placeholder="Search employee, course, status…" value={search} onChange={e => setSearch(e.target.value)} />
              </div>
              <span className="text-xs text-[#86868b]">{filteredTrainings.length} of {trainings.length} records</span>
            </div>
            <div className="card-plain bg-white overflow-hidden rounded-2xl">
              <div className="overflow-x-auto scero-scroll">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Course</th>
                      <th>Assigned</th>
                      <th>Due Date</th>
                      <th>Completed</th>
                      <th>Score</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTrainings.map((t, i) => (
                      <tr key={t.id || i}>
                        <td>
                          <div className="font-semibold text-[#1d1d1f]">{t.name}</div>
                          <div className="text-xs text-[#86868b]">{t.email || t.empId}</div>
                        </td>
                        <td className="font-medium text-[#1d1d1f]">{t.course}</td>
                        <td className="text-xs text-[#6e6e73]">{t.assignedDate || '—'}</td>
                        <td className="text-xs text-[#6e6e73]">{t.dueDate || '—'}</td>
                        <td className="text-xs text-[#6e6e73]">{t.completionDate || '—'}</td>
                        <td className="font-mono text-xs text-[#0064e0]">{t.score != null ? `${t.score}%` : '—'}</td>
                        <td><StatusPill status={t.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Governing Training Policy Clauses */}
          {policy && (
            <div className="card-plain bg-white p-5 rounded-2xl space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#eef4ff] flex items-center justify-center">
                  <BookMarked size={16} className="text-[#0064e0]" />
                </div>
                <div>
                  <div className="text-sm font-bold text-[#1d1d1f]">{policy.title} ({policy.id} · {policy.version})</div>
                  <div className="text-xs text-[#6e6e73]">{policy.desc}</div>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                {(policy.clauses || []).map(c => (
                  <div key={c.id} className="border border-[#e5e5ea] rounded-xl p-3.5 bg-[#fafafa]">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-mono text-xs font-semibold text-[#0064e0]">{c.id}</span>
                      <StatusPill status={c.reviewStatus || 'Pending Review'} />
                    </div>
                    <div className="text-xs font-semibold text-[#1d1d1f]">{c.title}</div>
                    <p className="text-[11px] text-[#6e6e73] mt-1 leading-relaxed">{c.reqText}</p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {(c.fw || []).map(f => <span key={f} className="fw-badge fw-soc">{f}</span>)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      )}
    </div>
  )
}
