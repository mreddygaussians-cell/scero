'use client'

import { useCallback, useEffect, useState } from 'react'
import { Toaster, toast } from 'sonner'
import { ArrowLeft, Lock, LogIn } from 'lucide-react'
import { requestApi } from '@/lib/scero/staticApi'
import { normalizeRole } from '@/lib/scero/modules'
import { API, SceroMark } from '@/components/scero/admin/AdminShell'
import { TrainingsWorkspace } from '@/components/scero/trainings/TrainingsWorkspace'

export default function TrainingsModulePage() {
  const [auth, setAuth] = useState(null)
  const [ready, setReady] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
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

  if (!ready) {
    return <div className="scero-root min-h-screen flex items-center justify-center text-sm text-[#86868b]">Loading Scero Employee Trainings &amp; Awareness Academy…</div>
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
          <p className="text-sm text-[#6e6e73] mb-7 text-center max-w-md">Sign in to access Awareness Academy LMS, training campaigns, phishing simulations, certificates &amp; compliance tracking</p>
          <div className="card-a p-7 w-full max-w-[440px]">
            <h1 className="text-lg font-semibold text-[#1d1d1f]">Sign in to Employee Trainings</h1>
            <p className="text-xs text-[#6e6e73] mt-0.5 mb-5">Sign in with your work email and password</p>
            <div className="space-y-3">
              <div><label className="field-label">Work Email</label><input className="field" type="email" placeholder="you@company.com" value={email} onChange={e => setEmail(e.target.value)} /></div>
              <div><label className="field-label">Password</label><input type="password" className="field" placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === 'Enter' && doLogin()} /></div>
            </div>
            <button disabled={busy} onClick={doLogin} className="btn-blue w-full justify-center mt-5">
              <LogIn size={16} /> {busy ? 'Authenticating…' : 'Open Employee Trainings'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  const role = normalizeRole(auth.user?.role)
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
    <>
      <Toaster theme="light" position="top-right" richColors />
      <TrainingsWorkspace auth={auth} api={api} onLogout={onLogout} />
    </>
  )
}
