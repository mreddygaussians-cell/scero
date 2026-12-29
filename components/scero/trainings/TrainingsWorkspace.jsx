'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import {
  AlertTriangle, ArrowLeft, Award, BellRing, BookMarked, Calendar, CheckCircle2,
  Clock, Download, FileCheck2, GaugeCircle, GraduationCap, ListChecks, Mail,
  Menu, Pause, Play, Plus, Power, Printer, RefreshCw, Search, Send, ShieldAlert,
  ShieldCheck, Sparkles, Trash2, UserCheck, Users, X
} from 'lucide-react'
import { getRoleMeta, normalizeRole } from '@/lib/scero/modules'
import { SceroMark } from '@/components/scero/admin/AdminShell'

function StatusPill({ status }) {
  const s = String(status || '').toLowerCase()
  const cls = ['compliant', 'complete', 'attested', 'active', 'reported', 'passed', 'clear', 'dispatched'].some(k => s.includes(k))
    ? 'pill-green'
    : ['overdue', 'clicked', 'failed', 'critical'].some(k => s.includes(k))
      ? 'pill-red'
      : ['pending', 'in progress', 'paused', 'opened', 'scheduled'].some(k => s.includes(k))
        ? 'pill-amber'
        : 'pill-blue'
  return <span className={`status-pill ${cls}`}>{status}</span>
}

function Modal({ title, sub, onClose, children, maxWidth = 'max-w-2xl' }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0b1220]/45 backdrop-blur-sm">
      <div className={`bg-white rounded-2xl border border-[#e5e5ea] shadow-2xl w-full ${maxWidth} max-h-[90vh] flex flex-col overflow-hidden`}>
        <div className="px-6 py-4 border-b border-[#e5e5ea] flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#1d1d1f]">{title}</h3>
            {sub && <p className="text-xs text-[#6e6e73] mt-0.5">{sub}</p>}
          </div>
          <button onClick={onClose} className="win-btn shrink-0"><X size={17} /></button>
        </div>
        <div className="p-6 overflow-y-auto scero-scroll">{children}</div>
      </div>
    </div>
  )
}

export function TrainingsWorkspace({ auth, api, onLogout }) {
  const role = normalizeRole(auth.user?.role)
  const roleMeta = getRoleMeta(role)
  const isAdminOrMgr = ['platform_admin', 'org_superadmin', 'manager'].includes(role)
  const isAuditor = role === 'auditor'
  const isLearnerOnly = role === 'user'

  const [tab, setTab] = useState(isLearnerOnly ? 'academy' : 'overview')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  // Modals
  const [showCampaignModal, setShowCampaignModal] = useState(false)
  const [showAssignModal, setShowAssignModal] = useState(false)
  const [showPhishModal, setShowPhishModal] = useState(false)
  const [excuseTarget, setExcuseTarget] = useState(null)
  const [excuseReason, setExcuseReason] = useState('')
  const [certPreview, setCertPreview] = useState(null)

  // Form states
  const [cmpForm, setCmpForm] = useState({
    name: '',
    description: '',
    audienceType: 'all',
    audienceValue: 'All Active Employees',
    courseIds: ['infosec', 'phishing'],
    recurrence: 'Annual',
    dueDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    passMark: 80,
    autoReminders: true,
    escalateManager: true,
  })
  const [assignForm, setAssignForm] = useState({
    courseIds: ['infosec'],
    employeeIds: [],
    department: '',
    dueDate: new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 10),
  })
  const [phishForm, setPhishForm] = useState({
    name: '',
    templateId: 'tpl-payroll',
    department: 'all',
    autoRemedial: true,
  })
  const [busy, setBusy] = useState(false)
  const iframeRef = useRef(null)

  const load = useCallback(async () => {
    try {
      const res = await api('/trainings/dashboard')
      setData(res)
    } catch (e) {
      toast.error('Failed to load Trainings workspace', { description: e.message })
    } finally {
      setLoading(false)
    }
  }, [api])

  useEffect(() => { load() }, [load])

  // Receive completions from Awareness Academy iframe
  useEffect(() => {
    const onMsg = async (ev) => {
      if (ev.origin !== window.location.origin) return
      const d = ev.data
      if (!d || d.type !== 'scero_training_complete') return
      try {
        const r = await api('/trainings/complete', {
          method: 'POST',
          body: JSON.stringify({
            courseId: d.courseId,
            title: d.title,
            category: d.category,
            score: d.score,
            passed: !!d.passed,
            watched: !!d.watched,
            doneOn: d.doneOn,
          }),
        })
        await load()
        if (d.passed) {
          toast.success(`Passed "${d.title}" (${d.score ?? 100}%)`, {
            description: r?.certificate ? `Certificate ${r.certificate.id} issued & synced to HR-06.` : 'Synced to Scero Compliance Matrix & HR-06.',
          })
        }
      } catch { }
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [api, load])

  const openInAcademy = (action) => {
    setTab('academy')
    setTimeout(() => {
      try {
        iframeRef.current?.contentWindow?.postMessage(action, window.location.origin)
      } catch { }
    }, 120)
  }

  const navItems = useMemo(() => {
    if (isLearnerOnly) {
      return [
        { id: 'academy', label: 'Awareness Academy', icon: GraduationCap },
        { id: 'certificates', label: 'My Certificates', icon: Award },
        { id: 'policies', label: 'Policy Attestations', icon: BookMarked },
      ]
    }
    return [
      { id: 'overview', label: 'Overview & Analytics', icon: GaugeCircle },
      { id: 'academy', label: 'Awareness Academy', icon: GraduationCap },
      { id: 'campaigns', label: 'Campaigns & Roster', icon: ListChecks },
      { id: 'phishing', label: 'Phishing Simulations', icon: ShieldAlert },
      { id: 'certificates', label: 'Certificates Vault', icon: Award },
      { id: 'policies', label: 'Policies & Audit Pack', icon: BookMarked },
    ]
  }, [isLearnerOnly])

  const summary = data?.summary || { completionRate: 0, total: 0, compliant: 0, overdue: 0, pending: 0, avgScore: 0, activeCampaigns: 0, certificatesIssued: 0, attestationRate: 0, phishingClickRate: 0, phishingReportRate: 0 }
  const departmentsList = useMemo(() => {
    const s = new Set((data?.employees || []).map(e => e.department).filter(Boolean))
    return Array.from(s)
  }, [data])

  const filteredAssignments = useMemo(() => {
    const list = data?.assignments || []
    const q = search.trim().toLowerCase()
    return list.filter(a => {
      if (statusFilter !== 'All' && a.status !== statusFilter) return false
      if (!q) return true
      return [a.name, a.email, a.department, a.course, a.status, a.control].some(v => String(v || '').toLowerCase().includes(q))
    })
  }, [data, search, statusFilter])

  const visibleCertificates = useMemo(() => {
    const list = data?.certificates || []
    const base = isLearnerOnly
      ? list.filter(c => c.email?.toLowerCase() === auth.user?.email?.toLowerCase())
      : list
    const q = search.trim().toLowerCase()
    if (!q) return base
    return base.filter(c => [c.id, c.name, c.email, c.courseTitle, c.verificationCode].some(v => String(v || '').toLowerCase().includes(q)))
  }, [data, isLearnerOnly, auth.user, search])

  const visibleAttestations = useMemo(() => {
    const list = data?.attestations || []
    if (isLearnerOnly) {
      const mine = list.filter(a => a.email?.toLowerCase() === auth.user?.email?.toLowerCase())
      return mine.length ? mine : list.slice(0, 2)
    }
    return list
  }, [data, isLearnerOnly, auth.user])

  // Actions
  const launchCampaign = async () => {
    if (!cmpForm.name.trim()) { toast.error('Enter a campaign name'); return }
    if (!cmpForm.courseIds.length) { toast.error('Select at least one course'); return }
    setBusy(true)
    try {
      const r = await api('/trainings/campaigns', { method: 'POST', body: JSON.stringify(cmpForm) })
      toast.success(`Campaign "${cmpForm.name}" launched`, { description: `${r.assignmentsCreated} assignment(s) created & synced to Awareness Academy.` })
      setShowCampaignModal(false)
      setCmpForm(prev => ({ ...prev, name: '', description: '' }))
      await load()
    } catch (e) { toast.error('Could not launch campaign', { description: e.message }) }
    finally { setBusy(false) }
  }

  const toggleCampaignStatus = async (cmp) => {
    const next = cmp.status === 'Active' ? 'Paused' : 'Active'
    try {
      await api(`/trainings/campaigns/${cmp.id}`, { method: 'PATCH', body: JSON.stringify({ status: next }) })
      toast.success(`Campaign ${next.toLowerCase()}`)
      await load()
    } catch (e) { toast.error(e.message) }
  }

  const submitAssign = async () => {
    if (!assignForm.courseIds.length) { toast.error('Select at least one course'); return }
    setBusy(true)
    try {
      const r = await api('/trainings/assign', { method: 'POST', body: JSON.stringify(assignForm) })
      toast.success(`Assigned ${r.added} training record(s)`, { description: 'Synced to Awareness Academy My Trainings.' })
      setShowAssignModal(false)
      await load()
    } catch (e) { toast.error('Assignment failed', { description: e.message }) }
    finally { setBusy(false) }
  }

  const sendReminder = async ({ assignmentId, mode, escalateManager = false }) => {
    try {
      const r = await api('/trainings/remind', {
        method: 'POST',
        body: JSON.stringify({ assignmentId, mode, escalateManager }),
      })
      toast.success(`Dispatched ${r.count} SMTP reminder email(s)`, {
        description: escalateManager ? 'Managers copied on escalation notice & logged to audit trail.' : 'Reminder delivery logged to audit trail.',
      })
      await load()
    } catch (e) { toast.error('Reminder failed', { description: e.message }) }
  }

  const updateAssignment = async (id, patch, label) => {
    try {
      await api(`/trainings/${id}`, { method: 'PATCH', body: JSON.stringify(patch) })
      toast.success(label || 'Assignment updated')
      setExcuseTarget(null)
      setExcuseReason('')
      await load()
    } catch (e) { toast.error(e.message) }
  }

  const deleteAssignment = async (id) => {
    try {
      await api(`/trainings/${id}`, { method: 'DELETE' })
      toast.success('Assignment removed')
      await load()
    } catch (e) { toast.error(e.message) }
  }

  const launchPhishing = async () => {
    setBusy(true)
    try {
      const r = await api('/trainings/phishing', { method: 'POST', body: JSON.stringify(phishForm) })
      toast.success(`Phishing drill "${r.name}" launched`, { description: `Sent to ${r.targets.length} employee(s).` })
      setShowPhishModal(false)
      setPhishForm(p => ({ ...p, name: '' }))
      await load()
    } catch (e) { toast.error(e.message) }
    finally { setBusy(false) }
  }

  const remediateClickers = async (simId) => {
    try {
      const r = await api('/trainings/phishing', { method: 'POST', body: JSON.stringify({ action: 'remediate', simId }) })
      if (r.enrolled > 0) {
        toast.success(`Auto-enrolled ${r.enrolled} employee(s) into Phishing & Social Engineering`, { description: '7-day remedial due date assigned & synced to Awareness Academy.' })
      } else {
        toast.info('All clickers in this drill are already enrolled in remedial training.')
      }
      await load()
    } catch (e) { toast.error(e.message) }
  }

  const recordPhishEvent = async (simId, empId, status) => {
    try {
      await api('/trainings/phishing', { method: 'POST', body: JSON.stringify({ action: 'record_event', simId, empId, status }) })
      toast.success(`Recorded "${status}" telemetry`)
      await load()
    } catch (e) { toast.error(e.message) }
  }

  const signAttestation = async (attestationId, policyId) => {
    try {
      await api('/trainings/attest', { method: 'POST', body: JSON.stringify({ attestationId, policyId, signerName: auth.user.name }) })
      toast.success('Policy digitally attested', { description: 'Timestamped signature hash recorded to TRN-03 audit trail.' })
      await load()
    } catch (e) { toast.error(e.message) }
  }

  const rolloutPolicyAttestation = async (policyId) => {
    try {
      const r = await api('/trainings/attest', { method: 'POST', body: JSON.stringify({ action: 'rollout', policyId }) })
      toast.success(r.added > 0 ? `Rolled out policy attestation to ${r.added} employee(s)` : 'All employees already have this policy version assigned')
      await load()
    } catch (e) { toast.error(e.message) }
  }

  const exportCsv = () => {
    const rows = data?.assignments || []
    const headers = ['Employee ID', 'Name', 'Email', 'Department', 'Course', 'Control', 'Assigned', 'Due Date', 'Completed', 'Score', 'Reminders', 'Status', 'Exemption Reason']
    const csv = [headers, ...rows.map(r => [
      r.empId, r.name, r.email, r.department, r.course, r.control, r.assignedDate, r.dueDate,
      r.completionDate || '', r.score != null ? `${r.score}%` : '', r.remindersSent || 0, r.status, r.excuseReason || ''
    ])].map(r => r.map(x => `"${String(x ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `scero-training-compliance-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Exported Training Compliance Matrix CSV')
  }

  const exportAuditPack = () => {
    const pack = {
      exportedAt: new Date().toISOString(),
      organization: auth.org?.name || 'Organization',
      exportedBy: auth.user?.email,
      controls: data?.controls || [],
      summary,
      campaigns: data?.campaigns || [],
      assignments: data?.assignments || [],
      certificates: data?.certificates || [],
      attestations: data?.attestations || [],
      phishingSimulations: data?.phishing || [],
      smtpReminderLog: data?.reminders || [],
    }
    const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `scero-training-audit-pack-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Exported complete CPA Auditor Evidence Pack (JSON)')
  }

  const printCertificate = (cert) => {
    const w = window.open('', '_blank', 'width=920,height=680')
    if (!w) return
    w.document.write(`<!DOCTYPE html><html><head><title>Certificate - ${cert.courseTitle}</title><style>body{margin:0;padding:40px;font-family:Inter,-apple-system,sans-serif;background:#f5f5f7;display:grid;place-items:center;min-height:100vh}.box{background:#fff;border:2px solid #0064e0;border-radius:20px;padding:56px 64px;max-width:780px;width:100%;text-align:center;position:relative;box-shadow:0 20px 50px -24px rgba(15,23,42,.2)}.box:before{content:"";position:absolute;inset:12px;border:1px solid #cce0fa;border-radius:14px;pointer-events:none}.eyebrow{font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#0064e0}h1{font-size:36px;margin:20px 0 8px;color:#1d1d1f;letter-spacing:-.02em}.sub{color:#6e6e73;font-size:14px}.course{font-size:22px;font-weight:700;color:#0064e0;margin:14px 0}.meta{margin-top:26px;padding-top:16px;border-top:1px solid #e5e5ea;display:flex;justify-content:space-between;font-size:12px;color:#6e6e73;flex-wrap:wrap;gap:8px}@media print{body{background:#fff;padding:0}.box{box-shadow:none}}</style></head><body><div class="box"><div class="eyebrow">Scero Compliance OS · Certificate of Completion</div><p class="sub" style="margin-top:18px">This certifies that</p><h1>${cert.name}</h1><p class="sub">${cert.email} · ${auth.org?.name || 'Organization'}</p><p class="sub" style="margin-top:14px">has successfully completed</p><div class="course">${cert.courseTitle}</div><p class="sub">Score: <b>${cert.score}%</b> (Pass mark ${cert.passMark || 80}%) · Issued ${cert.issuedOn} · Valid until ${cert.expiresOn}</p><div class="meta"><span>Certificate ID: <b>${cert.id}</b></span><span>Verification: <b>${cert.verificationCode}</b></span><span>${(cert.frameworks || []).join(' · ')}</span></div></div><script>setTimeout(()=>window.print(),300)<\/script></body></html>`)
    w.document.close()
  }

  return (
    <div className="scero-root min-h-screen flex flex-col bg-[#f5f5f7]">
      {/* Frosted Scero Top Navigation Bar */}
      <header className="nav-blur sticky top-0 z-40 h-16 px-4 md:px-6 flex items-center justify-between gap-3 border-b border-[#e5e5ea]">
        <div className="flex items-center gap-3 min-w-0">
          <button onClick={() => setMobileOpen(true)} className="lg:hidden win-btn"><Menu size={18} /></button>
          <a href="/?os=1" className="btn-outline !py-1.5 !px-3 !text-xs hidden sm:inline-flex">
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
                <span className="chip hidden md:inline">LMS &amp; AWARENESS ACADEMY</span>
              </div>
              <div className="text-[11px] text-[#86868b] truncate">{auth.org?.name || 'Organization'}</div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {!isLearnerOnly && (
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#e5e5ea] text-xs font-medium text-[#1a7f4b]">
              <span className="pulse-dot" /> {summary.completionRate}% compliant
            </div>
          )}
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

      <div className="flex flex-1 min-h-0">
        {/* Left Navigation Sidebar */}
        <aside className="hidden lg:flex flex-col w-60 shrink-0 bg-white border-r border-[#e5e5ea] p-3.5 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto scero-scroll">
          <div className="text-[10px] uppercase tracking-[0.1em] text-[#86868b] font-bold px-2.5 mb-2">
            Training Suite
          </div>
          <nav className="space-y-1 flex-1">
            {navItems.map(item => {
              const Icon = item.icon
              const active = tab === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[0.84rem] transition ${
                    active ? 'bg-[#e7f1fd] text-[#0064e0] font-semibold' : 'text-[#515154] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]'
                  }`}
                >
                  <Icon size={16} className={active ? 'text-[#0064e0]' : 'text-[#86868b]'} />
                  <span className="flex-1 text-left leading-tight">{item.label}</span>
                  {item.id === 'campaigns' && summary.overdue > 0 && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#fdeceb] text-[#c0392b]">{summary.overdue}</span>
                  )}
                </button>
              )
            })}
          </nav>

          {isAdminOrMgr && (
            <div className="mt-4 pt-3 border-t border-[#ececed] space-y-2">
              <button onClick={() => setShowCampaignModal(true)} className="btn-blue w-full justify-center !py-2 !text-xs">
                <Plus size={14} /> Launch Campaign
              </button>
              <button onClick={() => openInAcademy({ type: 'scero_open_view', view: 'studio_gen' })} className="btn-outline w-full justify-center !py-2 !text-xs">
                <Sparkles size={13} /> Policy → Course
              </button>
            </div>
          )}
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-[#0b1220]/40" onClick={() => setMobileOpen(false)} />
            <aside className="relative w-72 max-w-[85vw] bg-white h-full p-4 flex flex-col shadow-2xl z-10">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#e5e5ea]">
                <div className="flex items-center gap-2"><SceroMark size={22} /><span className="font-bold text-sm text-[#1d1d1f]">Employee Trainings</span></div>
                <button onClick={() => setMobileOpen(false)} className="win-btn"><X size={18} /></button>
              </div>
              <nav className="space-y-1 flex-1">
                {navItems.map(item => {
                  const Icon = item.icon
                  return (
                    <button key={item.id} onClick={() => { setTab(item.id); setMobileOpen(false) }} className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm ${tab === item.id ? 'bg-[#e7f1fd] text-[#0064e0] font-semibold' : 'text-[#515154]'}`}>
                      <Icon size={16} /><span>{item.label}</span>
                    </button>
                  )
                })}
              </nav>
            </aside>
          </div>
        )}

        {/* Main Content Pane */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Keep Awareness Academy iframe mounted for uninterrupted narration/state */}
          <div className={tab === 'academy' ? 'flex-1 flex flex-col' : 'hidden'}>
            <iframe
              ref={iframeRef}
              src="/awareness-academy/index.html"
              title="Scero Awareness Academy"
              className="w-full flex-1 border-0 bg-[#f5f5f7]"
              style={{ minHeight: 'calc(100vh - 4rem)' }}
              allow="clipboard-write; autoplay"
            />
          </div>

          {tab !== 'academy' && (
            <main className="flex-1 p-5 md:p-7 max-w-6xl w-full mx-auto space-y-6 animate-mac-fade">
              {loading && !data ? (
                <div className="py-16 text-center text-sm text-[#86868b]">Loading Training Suite…</div>
              ) : (
                <>
                  {/* =================== TAB 1: OVERVIEW & ANALYTICS =================== */}
                  {tab === 'overview' && (
                    <>
                      <div className="flex items-start justify-between gap-4 flex-wrap pb-4 border-b border-[#e5e5ea]">
                        <div>
                          <h1 className="text-[1.4rem] font-bold text-[#1d1d1f] tracking-tight">Training &amp; Security Awareness Overview</h1>
                          <p className="text-xs text-[#6e6e73] mt-1">
                            Organization-wide LMS compliance across 23+ Awareness Academy courses, phishing drills, digital policy attestations &amp; Scero HR-06.
                          </p>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          {isAdminOrMgr && summary.overdue > 0 && (
                            <button onClick={() => sendReminder({ mode: 'overdue', escalateManager: true })} className="btn-outline !py-2 !px-3.5 !text-xs !border-[#f2c6c3] !text-[#c0392b]">
                              <BellRing size={13} /> Nudge All Overdue ({summary.overdue})
                            </button>
                          )}
                          {isAdminOrMgr && (
                            <button onClick={() => setShowCampaignModal(true)} className="btn-blue !py-2 !px-4 !text-xs">
                              <Plus size={14} /> Launch Campaign
                            </button>
                          )}
                          <button onClick={exportAuditPack} className="btn-outline !py-2 !px-3.5 !text-xs">
                            <Download size={13} /> Auditor Pack
                          </button>
                        </div>
                      </div>

                      {/* KPI Row */}
                      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
                        <div className="card-plain bg-white p-4">
                          <div className="text-[11px] uppercase tracking-wide font-semibold text-[#86868b] flex items-center gap-1.5"><ShieldCheck size={13} className="text-[#0064e0]" /> Compliance Rate</div>
                          <div className="text-2xl font-bold text-[#1d1d1f] mt-1.5">{summary.completionRate}%</div>
                          <div className="text-[11px] text-[#6e6e73] mt-0.5">{summary.compliant} of {summary.total} complete</div>
                        </div>
                        <div className="card-plain bg-white p-4">
                          <div className="text-[11px] uppercase tracking-wide font-semibold text-[#86868b] flex items-center gap-1.5"><AlertTriangle size={13} className="text-[#c0392b]" /> Overdue</div>
                          <div className={`text-2xl font-bold mt-1.5 ${summary.overdue ? 'text-[#c0392b]' : 'text-[#1a7f4b]'}`}>{summary.overdue}</div>
                          <div className="text-[11px] text-[#6e6e73] mt-0.5">{summary.pending} pending / active</div>
                        </div>
                        <div className="card-plain bg-white p-4">
                          <div className="text-[11px] uppercase tracking-wide font-semibold text-[#86868b] flex items-center gap-1.5"><Award size={13} className="text-[#1a7f4b]" /> Certificates</div>
                          <div className="text-2xl font-bold text-[#1d1d1f] mt-1.5">{summary.certificatesIssued}</div>
                          <div className="text-[11px] text-[#6e6e73] mt-0.5">Avg quiz score {summary.avgScore}%</div>
                        </div>
                        <div className="card-plain bg-white p-4">
                          <div className="text-[11px] uppercase tracking-wide font-semibold text-[#86868b] flex items-center gap-1.5"><ShieldAlert size={13} className="text-[#b76e00]" /> Phish Report Rate</div>
                          <div className="text-2xl font-bold text-[#1a7f4b] mt-1.5">{summary.phishingReportRate}%</div>
                          <div className="text-[11px] text-[#6e6e73] mt-0.5">Click rate {summary.phishingClickRate}%</div>
                        </div>
                        <div className="card-plain bg-white p-4">
                          <div className="text-[11px] uppercase tracking-wide font-semibold text-[#86868b] flex items-center gap-1.5"><FileCheck2 size={13} className="text-[#0064e0]" /> Policy Attested</div>
                          <div className="text-2xl font-bold text-[#1d1d1f] mt-1.5">{summary.attestationRate}%</div>
                          <div className="text-[11px] text-[#6e6e73] mt-0.5">{summary.activeCampaigns} active campaigns</div>
                        </div>
                      </div>

                      {/* Controls Readiness + Department Breakdown */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                        <div className="card-plain bg-white p-5 space-y-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <h2 className="text-sm font-bold text-[#1d1d1f]">Compliance Controls Readiness</h2>
                              <p className="text-xs text-[#6e6e73]">Live telemetry feeding Scero Compliance Hub &amp; HR-06</p>
                            </div>
                            <span className="chip">SOC 2 / ISO / HR</span>
                          </div>
                          <div className="space-y-3.5">
                            {(data?.controls || []).map(c => (
                              <div key={c.id} className="space-y-1.5">
                                <div className="flex items-center justify-between text-xs">
                                  <div>
                                    <span className="font-mono font-bold text-[#0064e0] mr-2">{c.id}</span>
                                    <span className="font-semibold text-[#1d1d1f]">{c.title}</span>
                                  </div>
                                  <span className="font-semibold text-[#1d1d1f]">{c.pct}%</span>
                                </div>
                                <div className="h-2 bg-[#f0f2f5] rounded-full overflow-hidden">
                                  <div className="h-full rounded-full transition-all" style={{ width: `${c.pct}%`, background: c.pct >= 90 ? '#1a7f4b' : c.pct >= 65 ? '#0064e0' : '#c0392b' }} />
                                </div>
                                <div className="flex justify-between text-[11px] text-[#86868b]">
                                  <span>{c.fw}</span>
                                  <span>{c.done} of {c.total} complete</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="card-plain bg-white p-5 space-y-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <h2 className="text-sm font-bold text-[#1d1d1f]">Department Completion Breakdown</h2>
                              <p className="text-xs text-[#6e6e73]">Track team-by-team progress &amp; overdue risk</p>
                            </div>
                            <button onClick={() => setTab('campaigns')} className="text-xs font-semibold text-[#0064e0] hover:underline">View roster →</button>
                          </div>
                          <div className="space-y-3">
                            {(data?.departments || []).map(d => (
                              <div key={d.department} className="p-3 rounded-xl bg-[#fafbfc] border border-[#ececed]">
                                <div className="flex items-center justify-between text-xs mb-1.5">
                                  <span className="font-semibold text-[#1d1d1f]">{d.department}</span>
                                  <div className="flex items-center gap-2">
                                    {d.overdue > 0 && <span className="status-pill pill-red">{d.overdue} overdue</span>}
                                    <span className="font-bold text-[#1d1d1f]">{d.pct}%</span>
                                  </div>
                                </div>
                                <div className="h-1.5 bg-[#e5e5ea] rounded-full overflow-hidden">
                                  <div className="h-full rounded-full" style={{ width: `${d.pct}%`, background: d.overdue > 0 ? '#b76e00' : '#1a7f4b' }} />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Quick Launch + Recent SMTP Reminder Log */}
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                        <div className="card-plain bg-white p-5 space-y-3">
                          <h2 className="text-sm font-bold text-[#1d1d1f]">Quick Launch Actions</h2>
                          <div className="grid gap-2">
                            <button onClick={() => openInAcademy({ type: 'scero_open_view', view: 'home' })} className="btn-outline w-full justify-between !py-2.5 !px-3.5 !text-xs !rounded-xl">
                              <span className="flex items-center gap-2"><GraduationCap size={14} className="text-[#0064e0]" /> Browse 23+ Narrated Courses</span><span>→</span>
                            </button>
                            {isAdminOrMgr && (
                              <>
                                <button onClick={() => setShowAssignModal(true)} className="btn-outline w-full justify-between !py-2.5 !px-3.5 !text-xs !rounded-xl">
                                  <span className="flex items-center gap-2"><UserCheck size={14} className="text-[#0064e0]" /> Assign Course to Team / Employee</span><span>→</span>
                                </button>
                                <button onClick={() => setShowPhishModal(true)} className="btn-outline w-full justify-between !py-2.5 !px-3.5 !text-xs !rounded-xl">
                                  <span className="flex items-center gap-2"><ShieldAlert size={14} className="text-[#b76e00]" /> Launch Phishing Simulation</span><span>→</span>
                                </button>
                                <button onClick={() => openInAcademy({ type: 'scero_open_view', view: 'studio_gen' })} className="btn-outline w-full justify-between !py-2.5 !px-3.5 !text-xs !rounded-xl">
                                  <span className="flex items-center gap-2"><Sparkles size={14} className="text-[#0064e0]" /> Generate Course from Policy</span><span>→</span>
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="lg:col-span-2 card-plain bg-white p-5 space-y-3">
                          <div className="flex items-center justify-between">
                            <div>
                              <h2 className="text-sm font-bold text-[#1d1d1f]">SMTP Reminder &amp; Escalation Log</h2>
                              <p className="text-xs text-[#6e6e73]">Audited email nudges sent to pending &amp; overdue learners</p>
                            </div>
                            <Mail size={15} className="text-[#86868b]" />
                          </div>
                          <div className="overflow-x-auto">
                            <table className="tbl">
                              <thead><tr><th>Recipient</th><th>Course</th><th>Status</th><th>Dispatched</th></tr></thead>
                              <tbody>
                                {(data?.reminders || []).slice(0, 5).map(r => (
                                  <tr key={r.id}>
                                    <td><div className="font-semibold text-xs">{r.name}</div><div className="text-[11px] text-[#86868b]">{r.email}</div></td>
                                    <td className="text-xs">{r.course}</td>
                                    <td><StatusPill status={r.deliveryStatus} /></td>
                                    <td className="text-xs text-[#6e6e73]">{String(r.sentAt || '').slice(0, 10)}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {/* =================== TAB 2: CAMPAIGNS & ROSTER =================== */}
                  {tab === 'campaigns' && (
                    <>
                      <div className="flex items-start justify-between gap-4 flex-wrap pb-4 border-b border-[#e5e5ea]">
                        <div>
                          <h1 className="text-[1.4rem] font-bold text-[#1d1d1f] tracking-tight">Training Campaigns &amp; Assignment Roster</h1>
                          <p className="text-xs text-[#6e6e73] mt-1">
                            Roll out recurring annual/role-based campaigns, manage exemptions, and dispatch automated SMTP reminders.
                          </p>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          {isAdminOrMgr && (
                            <>
                              <button onClick={() => setShowAssignModal(true)} className="btn-outline !py-2 !px-3.5 !text-xs">
                                <UserCheck size={13} /> Assign Course
                              </button>
                              <button onClick={() => setShowCampaignModal(true)} className="btn-blue !py-2 !px-4 !text-xs">
                                <Plus size={14} /> New Campaign
                              </button>
                            </>
                          )}
                          <button onClick={exportCsv} className="btn-outline !py-2 !px-3.5 !text-xs">
                            <Download size={13} /> Export CSV
                          </button>
                        </div>
                      </div>

                      {/* Campaigns Cards */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {(data?.campaigns || []).map(cmp => {
                          const cmpRows = (data?.assignments || []).filter(a => a.campaignId === cmp.id)
                          const cmpDone = cmpRows.filter(a => a.status === 'Compliant' || a.status === 'Excused').length
                          const cmpPct = cmpRows.length ? Math.round((cmpDone / cmpRows.length) * 100) : 0
                          return (
                            <div key={cmp.id} className="card-plain bg-white p-4 flex flex-col gap-3">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <span className="font-mono text-[11px] font-semibold text-[#0064e0]">{cmp.id}</span>
                                  <h3 className="text-sm font-bold text-[#1d1d1f] mt-0.5 leading-snug">{cmp.name}</h3>
                                </div>
                                <StatusPill status={cmp.status} />
                              </div>
                              <p className="text-xs text-[#6e6e73] leading-relaxed">{cmp.description}</p>
                              <div className="flex flex-wrap gap-1.5 text-[11px]">
                                <span className="chip">{cmp.recurrence}</span>
                                <span className="chip">{cmp.audienceValue}</span>
                                <span className="chip">{(cmp.courseIds || []).length} courses</span>
                                <span className="chip">Due {cmp.dueDate}</span>
                              </div>
                              <div className="mt-auto pt-2 space-y-1.5">
                                <div className="flex justify-between text-xs">
                                  <span className="text-[#6e6e73]">Completion</span>
                                  <span className="font-semibold text-[#1d1d1f]">{cmpPct}% ({cmpDone}/{cmpRows.length || 0})</span>
                                </div>
                                <div className="h-1.5 bg-[#f0f2f5] rounded-full overflow-hidden">
                                  <div className="h-full rounded-full bg-[#0064e0]" style={{ width: `${cmpPct}%` }} />
                                </div>
                                {isAdminOrMgr && (
                                  <div className="flex items-center justify-between pt-2">
                                    <button onClick={() => toggleCampaignStatus(cmp)} className="text-xs font-medium text-[#515154] hover:text-[#1d1d1f] flex items-center gap-1">
                                      {cmp.status === 'Active' ? <><Pause size={12} /> Pause</> : <><Play size={12} /> Resume</>}
                                    </button>
                                    <span className="text-[11px] text-[#86868b]">Pass ≥ {cmp.passMark}%</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>

                      {/* Assignment Roster Table */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-3 flex-wrap">
                          <div className="flex items-center gap-2 flex-wrap">
                            <div className="search-wrap w-64">
                              <Search size={14} />
                              <input className="field !py-1.5 !text-xs" placeholder="Search employee, dept, course…" value={search} onChange={e => setSearch(e.target.value)} />
                            </div>
                            <div className="flex items-center gap-1 bg-white p-1 rounded-full border border-[#e5e5ea]">
                              {['All', 'Compliant', 'Pending', 'Overdue', 'Excused'].map(st => (
                                <button key={st} onClick={() => setStatusFilter(st)} className={`px-2.5 py-1 rounded-full text-xs font-medium transition ${statusFilter === st ? 'bg-[#0064e0] text-white' : 'text-[#515154] hover:text-[#1d1d1f]'}`}>
                                  {st}
                                </button>
                              ))}
                            </div>
                          </div>
                          {isAdminOrMgr && summary.overdue > 0 && (
                            <button onClick={() => sendReminder({ mode: 'overdue', escalateManager: true })} className="btn-outline !py-1.5 !px-3 !text-xs">
                              <BellRing size={13} /> Nudge All Overdue
                            </button>
                          )}
                        </div>

                        <div className="card-plain bg-white overflow-hidden">
                          <div className="overflow-x-auto scero-scroll">
                            <table className="tbl">
                              <thead>
                                <tr>
                                  <th>Employee</th>
                                  <th>Department</th>
                                  <th>Course &amp; Control</th>
                                  <th>Due Date</th>
                                  <th>Score</th>
                                  <th>Status</th>
                                  <th className="text-right">Actions</th>
                                </tr>
                              </thead>
                              <tbody>
                                {filteredAssignments.map(a => (
                                  <tr key={a.id}>
                                    <td>
                                      <div className="font-semibold text-[#1d1d1f] text-xs">{a.name}</div>
                                      <div className="text-[11px] text-[#86868b]">{a.email}</div>
                                    </td>
                                    <td className="text-xs text-[#515154]">{a.department || 'General'}</td>
                                    <td>
                                      <div className="font-medium text-xs text-[#1d1d1f]">{a.course}</div>
                                      <div className="flex items-center gap-2 mt-0.5">
                                        <span className="font-mono text-[10px] text-[#0064e0]">{a.control || 'TRN-01'}</span>
                                        {a.remindersSent > 0 && <span className="text-[10px] text-[#86868b]">{a.remindersSent} reminder(s)</span>}
                                        {a.excuseReason && <span className="text-[10px] text-[#b76e00]">Exempt: {a.excuseReason}</span>}
                                      </div>
                                    </td>
                                    <td className="text-xs text-[#6e6e73]">{a.dueDate || '—'}</td>
                                    <td className="font-mono text-xs text-[#0064e0]">{a.score != null ? `${a.score}%` : '—'}</td>
                                    <td><StatusPill status={a.status} /></td>
                                    <td>
                                      <div className="flex items-center justify-end gap-1.5">
                                        {a.courseId && (
                                          <button onClick={() => openInAcademy({ type: 'scero_open_course', courseId: a.courseId })} className="btn-outline !py-1 !px-2.5 !text-[11px]" title="Open in Awareness Academy">
                                            <Play size={11} /> Play
                                          </button>
                                        )}
                                        {isAdminOrMgr && a.status !== 'Compliant' && a.status !== 'Excused' && (
                                          <>
                                            <button onClick={() => sendReminder({ assignmentId: a.id, escalateManager: a.status === 'Overdue' })} className="btn-outline !py-1 !px-2.5 !text-[11px]" title="Send SMTP reminder">
                                              <Send size={11} /> Nudge
                                            </button>
                                            <button onClick={() => { setExcuseTarget(a); setExcuseReason('') }} className="btn-outline !py-1 !px-2.5 !text-[11px]" title="Mark Excused / Exempt">
                                              Exempt
                                            </button>
                                          </>
                                        )}
                                        {isAdminOrMgr && a.status === 'Excused' && (
                                          <button onClick={() => updateAssignment(a.id, { status: 'Pending', excuseReason: '' }, 'Exemption cleared')} className="btn-outline !py-1 !px-2.5 !text-[11px]">
                                            <RefreshCw size={11} /> Reopen
                                          </button>
                                        )}
                                        {isAdminOrMgr && (
                                          <button onClick={() => deleteAssignment(a.id)} className="win-btn !w-7 !h-7 hover:!text-[#c0392b]" title="Unassign">
                                            <Trash2 size={13} />
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {/* =================== TAB 3: PHISHING SIMULATIONS =================== */}
                  {tab === 'phishing' && (
                    <>
                      <div className="flex items-start justify-between gap-4 flex-wrap pb-4 border-b border-[#e5e5ea]">
                        <div>
                          <h1 className="text-[1.4rem] font-bold text-[#1d1d1f] tracking-tight">Phishing Simulations &amp; Security Drills</h1>
                          <p className="text-xs text-[#6e6e73] mt-1">
                            Run realistic email phishing tests, measure report vs. click rates, and auto-enroll clickers into remedial Awareness Academy training.
                          </p>
                        </div>
                        {isAdminOrMgr && (
                          <button onClick={() => setShowPhishModal(true)} className="btn-blue !py-2 !px-4 !text-xs">
                            <Plus size={14} /> Launch Phishing Drill
                          </button>
                        )}
                      </div>

                      <div className="space-y-4">
                        {(data?.phishing || []).map(sim => {
                          const total = (sim.targets || []).length
                          const clicked = (sim.targets || []).filter(t => t.status === 'Clicked').length
                          const reported = (sim.targets || []).filter(t => t.status === 'Reported').length
                          const unremediated = (sim.targets || []).filter(t => t.status === 'Clicked' && !t.remedialAssigned).length
                          return (
                            <div key={sim.id} className="card-plain bg-white p-5 space-y-4">
                              <div className="flex items-start justify-between gap-4 flex-wrap">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono text-xs font-bold text-[#0064e0]">{sim.id}</span>
                                    <StatusPill status={sim.status} />
                                    <span className="chip">{sim.difficulty} Difficulty</span>
                                  </div>
                                  <h3 className="text-base font-bold text-[#1d1d1f] mt-1">{sim.name}</h3>
                                  <p className="text-xs text-[#6e6e73] mt-0.5">
                                    Lure Subject: <span className="font-medium text-[#1d1d1f]">{sim.templateName}</span> · Spoofed Sender: <code className="text-[11px] bg-[#f5f5f7] px-1.5 py-0.5 rounded">{sim.sender}</code>
                                  </p>
                                </div>
                                <div className="flex items-center gap-2">
                                  {isAdminOrMgr && unremediated > 0 && (
                                    <button onClick={() => remediateClickers(sim.id)} className="btn-blue !py-2 !px-3.5 !text-xs">
                                      <GraduationCap size={13} /> Auto-Enroll {unremediated} Clicker(s) in Remedial Training
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="grid grid-cols-3 gap-3">
                                <div className="p-3 rounded-xl bg-[#fafbfc] border border-[#ececed]">
                                  <div className="text-[11px] uppercase font-semibold text-[#86868b]">Targets Sent</div>
                                  <div className="text-xl font-bold text-[#1d1d1f] mt-0.5">{total}</div>
                                </div>
                                <div className="p-3 rounded-xl bg-[#e3f6ec]/50 border border-[#cdebd9]">
                                  <div className="text-[11px] uppercase font-semibold text-[#1a7f4b]">Reported to SecOps</div>
                                  <div className="text-xl font-bold text-[#1a7f4b] mt-0.5">{reported} ({total ? Math.round(reported / total * 100) : 0}%)</div>
                                </div>
                                <div className="p-3 rounded-xl bg-[#fdeceb]/50 border border-[#f5d0cd]">
                                  <div className="text-[11px] uppercase font-semibold text-[#c0392b]">Clicked Link</div>
                                  <div className="text-xl font-bold text-[#c0392b] mt-0.5">{clicked} ({total ? Math.round(clicked / total * 100) : 0}%)</div>
                                </div>
                              </div>

                              <div className="overflow-x-auto">
                                <table className="tbl">
                                  <thead><tr><th>Employee</th><th>Department</th><th>Result</th><th>Remedial Training</th>{isAdminOrMgr && <th className="text-right">Record Telemetry</th>}</tr></thead>
                                  <tbody>
                                    {(sim.targets || []).map(t => (
                                      <tr key={t.empId}>
                                        <td><div className="font-semibold text-xs">{t.name}</div><div className="text-[11px] text-[#86868b]">{t.email}</div></td>
                                        <td className="text-xs text-[#515154]">{t.department}</td>
                                        <td><StatusPill status={t.status} /></td>
                                        <td className="text-xs">
                                          {t.remedialAssigned ? <span className="status-pill pill-blue">Enrolled (7d SLA)</span> : t.status === 'Clicked' ? <span className="text-[#c0392b] font-medium">Action Needed</span> : <span className="text-[#86868b]">—</span>}
                                        </td>
                                        {isAdminOrMgr && (
                                          <td className="text-right">
                                            <div className="inline-flex gap-1.5">
                                              <button onClick={() => recordPhishEvent(sim.id, t.empId, 'Reported')} className="btn-outline !py-1 !px-2.5 !text-[11px]">Reported</button>
                                              <button onClick={() => recordPhishEvent(sim.id, t.empId, 'Clicked')} className="btn-outline !py-1 !px-2.5 !text-[11px] !text-[#c0392b]">Clicked</button>
                                            </div>
                                          </td>
                                        )}
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </>
                  )}

                  {/* =================== TAB 4: CERTIFICATES VAULT =================== */}
                  {tab === 'certificates' && (
                    <>
                      <div className="flex items-start justify-between gap-4 flex-wrap pb-4 border-b border-[#e5e5ea]">
                        <div>
                          <h1 className="text-[1.4rem] font-bold text-[#1d1d1f] tracking-tight">Certificates Vault &amp; Verification</h1>
                          <p className="text-xs text-[#6e6e73] mt-1">
                            Verifiable completion certificates issued automatically whenever an employee passes an Awareness Academy course.
                          </p>
                        </div>
                        <div className="search-wrap w-64">
                          <Search size={14} />
                          <input className="field !py-1.5 !text-xs" placeholder="Search cert ID, learner, course…" value={search} onChange={e => setSearch(e.target.value)} />
                        </div>
                      </div>

                      {visibleCertificates.length === 0 ? (
                        <div className="card-plain bg-white p-10 text-center space-y-3">
                          <Award size={32} className="mx-auto text-[#0064e0]" />
                          <div className="font-semibold text-[#1d1d1f]">No certificates earned yet</div>
                          <p className="text-xs text-[#6e6e73] max-w-md mx-auto">Complete a course and pass its quiz in Awareness Academy to automatically issue your verifiable Scero Certificate.</p>
                          <button onClick={() => setTab('academy')} className="btn-blue !py-2 !px-4 !text-xs">Open Awareness Academy</button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {visibleCertificates.map(cert => (
                            <div key={cert.id} className="card-plain bg-white p-5 flex flex-col gap-3">
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-10 h-10 rounded-xl bg-[#e7f1fd] flex items-center justify-center shrink-0">
                                    <Award size={19} className="text-[#0064e0]" />
                                  </div>
                                  <div>
                                    <div className="font-mono text-[11px] font-bold text-[#0064e0]">{cert.id}</div>
                                    <h3 className="text-sm font-bold text-[#1d1d1f]">{cert.courseTitle}</h3>
                                  </div>
                                </div>
                                <span className="status-pill pill-green">{cert.score}% Passed</span>
                              </div>
                              <div className="text-xs text-[#515154] grid grid-cols-2 gap-2 pt-1">
                                <div><span className="text-[#86868b] block text-[10px] uppercase font-semibold">Learner</span><b>{cert.name}</b> ({cert.department})</div>
                                <div><span className="text-[#86868b] block text-[10px] uppercase font-semibold">Validity</span>{cert.issuedOn} → {cert.expiresOn}</div>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {(cert.frameworks || []).map(fw => <span key={fw} className="fw-badge fw-soc">{fw}</span>)}
                                <span className="chip">Code: {cert.verificationCode}</span>
                              </div>
                              <div className="pt-2 border-t border-[#f0f0f2] flex items-center justify-end gap-2">
                                <button onClick={() => setCertPreview(cert)} className="btn-outline !py-1.5 !px-3 !text-xs">Preview</button>
                                <button onClick={() => printCertificate(cert)} className="btn-blue !py-1.5 !px-3.5 !text-xs"><Printer size={13} /> Print / PDF</button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}

                  {/* =================== TAB 5: POLICIES & ATTESTATIONS =================== */}
                  {tab === 'policies' && (
                    <>
                      <div className="flex items-start justify-between gap-4 flex-wrap pb-4 border-b border-[#e5e5ea]">
                        <div>
                          <h1 className="text-[1.4rem] font-bold text-[#1d1d1f] tracking-tight">Policy Attestations (`TRN-03`) &amp; Audit Pack</h1>
                          <p className="text-xs text-[#6e6e73] mt-1">
                            Collect legally timestamped employee policy acknowledgements and export audit-ready compliance bundles for SOC 2 &amp; ISO 27001.
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button onClick={exportCsv} className="btn-outline !py-2 !px-3.5 !text-xs"><Download size={13} /> CSV Matrix</button>
                          <button onClick={exportAuditPack} className="btn-blue !py-2 !px-4 !text-xs"><Download size={13} /> Full Audit Pack (JSON)</button>
                        </div>
                      </div>

                      {/* Policy Rollout Cards */}
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
                        {(data?.policyDocs || []).map(doc => (
                          <div key={doc.policyId} className="card-plain bg-white p-4 flex flex-col gap-2.5">
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-[11px] font-bold text-[#0064e0]">{doc.policyId}</span>
                              <span className="chip">{doc.version}</span>
                            </div>
                            <div className="text-xs font-bold text-[#1d1d1f] leading-snug">{doc.policyTitle}</div>
                            <div className="flex flex-wrap gap-1">{doc.frameworks.map(f => <span key={f} className="fw-badge fw-iso">{f}</span>)}</div>
                            <div className="mt-auto pt-2 flex gap-1.5">
                              {isAdminOrMgr ? (
                                <button onClick={() => rolloutPolicyAttestation(doc.policyId)} className="btn-outline w-full justify-center !py-1.5 !text-[11px]">
                                  <Send size={11} /> Roll Out to Staff
                                </button>
                              ) : !isAuditor && (
                                <button onClick={() => signAttestation(null, doc.policyId)} className="btn-blue w-full justify-center !py-1.5 !text-[11px]">
                                  <FileCheck2 size={11} /> Digitally Attest
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Attestation Roster */}
                      <div className="card-plain bg-white overflow-hidden">
                        <div className="px-5 py-3.5 border-b border-[#e5e5ea] flex items-center justify-between">
                          <h2 className="text-sm font-bold text-[#1d1d1f]">Employee Attestation Register</h2>
                          <span className="text-xs text-[#6e6e73]">{visibleAttestations.length} records</span>
                        </div>
                        <div className="overflow-x-auto scero-scroll">
                          <table className="tbl">
                            <thead><tr><th>Employee</th><th>Policy Document</th><th>Due</th><th>Status</th><th>Signature Hash</th>{!isAuditor && <th className="text-right">Action</th>}</tr></thead>
                            <tbody>
                              {visibleAttestations.map(a => (
                                <tr key={a.id}>
                                  <td><div className="font-semibold text-xs">{a.name}</div><div className="text-[11px] text-[#86868b]">{a.email}</div></td>
                                  <td><div className="font-medium text-xs">{a.policyTitle}</div><div className="text-[10px] text-[#86868b]">{a.policyId} · {a.version}</div></td>
                                  <td className="text-xs text-[#6e6e73]">{a.dueDate}</td>
                                  <td><StatusPill status={a.status} /></td>
                                  <td className="font-mono text-[10px] text-[#6e6e73]">{a.signatureHash || 'Pending signature'}</td>
                                  {!isAuditor && (
                                    <td className="text-right">
                                      {a.status !== 'Attested' ? (
                                        <button onClick={() => signAttestation(a.id, a.policyId)} className="btn-blue !py-1 !px-3 !text-[11px]">
                                          Sign &amp; Attest
                                        </button>
                                      ) : (
                                        <span className="text-[11px] text-[#1a7f4b] font-semibold">Signed {a.attestedAt}</span>
                                      )}
                                    </td>
                                  )}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Governing POL-TRN-01 Policy */}
                      {data?.policy && (
                        <div className="card-plain bg-white p-5 space-y-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-xl bg-[#e7f1fd] flex items-center justify-center"><BookMarked size={16} className="text-[#0064e0]" /></div>
                            <div>
                              <div className="text-sm font-bold text-[#1d1d1f]">{data.policy.title} ({data.policy.id} · {data.policy.version})</div>
                              <div className="text-xs text-[#6e6e73]">{data.policy.desc}</div>
                            </div>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            {(data.policy.clauses || []).map(c => (
                              <div key={c.id} className="p-3.5 rounded-xl border border-[#e5e5ea] bg-[#fafbfc]">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="font-mono text-xs font-bold text-[#0064e0]">{c.id}</span>
                                  <StatusPill status={c.reviewStatus || 'Pending Review'} />
                                </div>
                                <div className="text-xs font-semibold text-[#1d1d1f]">{c.title}</div>
                                <p className="text-[11px] text-[#6e6e73] mt-1 leading-relaxed">{c.reqText}</p>
                                <div className="flex flex-wrap gap-1 mt-2">{(c.fw || []).map(f => <span key={f} className="fw-badge fw-soc">{f}</span>)}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </>
              )}
            </main>
          )}
        </div>
      </div>

      {/* =================== MODALS =================== */}
      {showCampaignModal && (
        <Modal title="Launch Training Campaign" sub="Automatically enroll employees, set due dates, enable SMTP reminders, and sync with Awareness Academy." onClose={() => setShowCampaignModal(false)}>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="field-label">Campaign Name*</label>
                <input className="field" placeholder="e.g. Q1 2027 Mandatory InfoSec & PoSH Rollout" value={cmpForm.name} onChange={e => setCmpForm({ ...cmpForm, name: e.target.value })} />
              </div>
              <div>
                <label className="field-label">Target Audience</label>
                <select className="field" value={cmpForm.audienceType} onChange={e => setCmpForm({ ...cmpForm, audienceType: e.target.value, audienceValue: e.target.value === 'all' ? 'All Active Employees' : (departmentsList[0] || 'Engineering') })}>
                  <option value="all">All Active Employees</option>
                  <option value="department">Specific Department</option>
                </select>
              </div>
              {cmpForm.audienceType === 'department' ? (
                <div>
                  <label className="field-label">Department</label>
                  <select className="field" value={cmpForm.audienceValue} onChange={e => setCmpForm({ ...cmpForm, audienceValue: e.target.value })}>
                    {departmentsList.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="field-label">Recurrence Cadence</label>
                  <select className="field" value={cmpForm.recurrence} onChange={e => setCmpForm({ ...cmpForm, recurrence: e.target.value })}>
                    <option>Annual</option><option>Semi-Annual</option><option>Quarterly</option><option>One-Time</option><option>On Hire</option>
                  </select>
                </div>
              )}
              <div>
                <label className="field-label">Completion Due Date</label>
                <input type="date" className="field" value={cmpForm.dueDate} onChange={e => setCmpForm({ ...cmpForm, dueDate: e.target.value })} />
              </div>
              <div>
                <label className="field-label">Minimum Pass Mark (%)</label>
                <input type="number" min={50} max={100} className="field" value={cmpForm.passMark} onChange={e => setCmpForm({ ...cmpForm, passMark: Number(e.target.value) })} />
              </div>
            </div>

            <div>
              <label className="field-label">Select Awareness Academy Courses ({cmpForm.courseIds.length} selected)</label>
              <div className="max-h-52 overflow-y-auto border border-[#e5e5ea] rounded-xl p-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5 scero-scroll">
                {(data?.catalog || []).map(c => {
                  const checked = cmpForm.courseIds.includes(c.id)
                  return (
                    <label key={c.id} className={`flex items-start gap-2 p-2 rounded-lg cursor-pointer border text-xs ${checked ? 'bg-[#e7f1fd] border-[#0064e0]' : 'border-transparent hover:bg-[#f5f5f7]'}`}>
                      <input type="checkbox" checked={checked} onChange={() => setCmpForm(p => ({ ...p, courseIds: checked ? p.courseIds.filter(x => x !== c.id) : [...p.courseIds, c.id] }))} className="mt-0.5 accent-[#0064e0]" />
                      <span><b className="text-[#1d1d1f] block">{c.title}</b><span className="text-[10px] text-[#6e6e73]">{c.track} · ~{c.durationMin}m</span></span>
                    </label>
                  )
                })}
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-xs text-[#515154]">
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={cmpForm.autoReminders} onChange={e => setCmpForm({ ...cmpForm, autoReminders: e.target.checked })} className="accent-[#0064e0]" /> Automated SMTP Reminders (7d / 3d / Due)</label>
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={cmpForm.escalateManager} onChange={e => setCmpForm({ ...cmpForm, escalateManager: e.target.checked })} className="accent-[#0064e0]" /> CC Manager on Overdue Escalation</label>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#e5e5ea]">
              <button onClick={() => setShowCampaignModal(false)} className="btn-outline !py-2 !px-4 !text-xs">Cancel</button>
              <button disabled={busy} onClick={launchCampaign} className="btn-blue !py-2 !px-5 !text-xs">{busy ? 'Launching…' : 'Launch Campaign'}</button>
            </div>
          </div>
        </Modal>
      )}

      {showAssignModal && (
        <Modal title="Assign Course to Employees" sub="Assign one or more Awareness Academy courses to specific employees or an entire department." onClose={() => setShowAssignModal(false)}>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="field-label">Filter by Department (optional)</label>
                <select className="field" value={assignForm.department} onChange={e => setAssignForm({ ...assignForm, department: e.target.value, employeeIds: [] })}>
                  <option value="">All Employees / Pick Individually</option>
                  {departmentsList.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="field-label">Due Date</label>
                <input type="date" className="field" value={assignForm.dueDate} onChange={e => setAssignForm({ ...assignForm, dueDate: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="field-label">Select Employees (leave unchecked to assign to entire selected scope)</label>
              <div className="max-h-36 overflow-y-auto border border-[#e5e5ea] rounded-xl p-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5 scero-scroll">
                {(data?.employees || []).map(emp => {
                  const checked = assignForm.employeeIds.includes(emp.id)
                  return (
                    <label key={emp.id} className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer text-xs ${checked ? 'bg-[#e7f1fd]' : 'hover:bg-[#f5f5f7]'}`}>
                      <input type="checkbox" checked={checked} onChange={() => setAssignForm(p => ({ ...p, employeeIds: checked ? p.employeeIds.filter(x => x !== emp.id) : [...p.employeeIds, emp.id] }))} className="accent-[#0064e0]" />
                      <span><b className="text-[#1d1d1f]">{emp.name}</b> <span className="text-[#86868b]">({emp.department})</span></span>
                    </label>
                  )
                })}
              </div>
            </div>
            <div>
              <label className="field-label">Courses to Assign ({assignForm.courseIds.length})</label>
              <div className="max-h-44 overflow-y-auto border border-[#e5e5ea] rounded-xl p-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5 scero-scroll">
                {(data?.catalog || []).map(c => {
                  const checked = assignForm.courseIds.includes(c.id)
                  return (
                    <label key={c.id} className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer text-xs ${checked ? 'bg-[#e7f1fd]' : 'hover:bg-[#f5f5f7]'}`}>
                      <input type="checkbox" checked={checked} onChange={() => setAssignForm(p => ({ ...p, courseIds: checked ? p.courseIds.filter(x => x !== c.id) : [...p.courseIds, c.id] }))} className="accent-[#0064e0]" />
                      <span className="font-medium text-[#1d1d1f]">{c.title}</span>
                    </label>
                  )
                })}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#e5e5ea]">
              <button onClick={() => setShowAssignModal(false)} className="btn-outline !py-2 !px-4 !text-xs">Cancel</button>
              <button disabled={busy} onClick={submitAssign} className="btn-blue !py-2 !px-5 !text-xs">{busy ? 'Assigning…' : 'Assign Courses'}</button>
            </div>
          </div>
        </Modal>
      )}

      {showPhishModal && (
        <Modal title="Launch Simulated Phishing Drill" sub="Test employee readiness against realistic lures and auto-enroll clickers in remedial training." onClose={() => setShowPhishModal(false)} maxWidth="max-w-xl">
          <div className="space-y-4">
            <div>
              <label className="field-label">Drill Name</label>
              <input className="field" placeholder="e.g. Q1 Executive Wire BEC Readiness Test" value={phishForm.name} onChange={e => setPhishForm({ ...phishForm, name: e.target.value })} />
            </div>
            <div>
              <label className="field-label">Phishing Lure Template</label>
              <div className="space-y-2">
                {(data?.phishingTemplates || []).map(tpl => (
                  <label key={tpl.id} className={`block p-3 rounded-xl border cursor-pointer ${phishForm.templateId === tpl.id ? 'border-[#0064e0] bg-[#e7f1fd]/50' : 'border-[#e5e5ea] hover:bg-[#fafbfc]'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-xs font-bold text-[#1d1d1f]">
                        <input type="radio" name="phishTpl" checked={phishForm.templateId === tpl.id} onChange={() => setPhishForm({ ...phishForm, templateId: tpl.id })} className="accent-[#0064e0]" />
                        {tpl.name}
                      </span>
                      <span className="chip">{tpl.difficulty}</span>
                    </div>
                    <div className="text-[11px] text-[#6e6e73] mt-1 pl-5">Sender: <code>{tpl.sender}</code> · {tpl.category}</div>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className="field-label">Target Scope</label>
              <select className="field" value={phishForm.department} onChange={e => setPhishForm({ ...phishForm, department: e.target.value })}>
                <option value="all">All Active Employees</option>
                {departmentsList.map(d => <option key={d} value={d}>{d} Department</option>)}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#e5e5ea]">
              <button onClick={() => setShowPhishModal(false)} className="btn-outline !py-2 !px-4 !text-xs">Cancel</button>
              <button disabled={busy} onClick={launchPhishing} className="btn-blue !py-2 !px-5 !text-xs">{busy ? 'Launching…' : 'Launch Simulation'}</button>
            </div>
          </div>
        </Modal>
      )}

      {excuseTarget && (
        <Modal title="Record Audited Training Exemption" sub={`Exempt ${excuseTarget.name} from "${excuseTarget.course}" with a documented reason for auditors.`} onClose={() => setExcuseTarget(null)} maxWidth="max-w-md">
          <div className="space-y-4">
            <div>
              <label className="field-label">Audit Justification Reason*</label>
              <textarea className="field !h-24 resize-none" placeholder="e.g. Approved parental/medical leave until Q2 2027, or equivalent external certification verified." value={excuseReason} onChange={e => setExcuseReason(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setExcuseTarget(null)} className="btn-outline !py-2 !px-4 !text-xs">Cancel</button>
              <button onClick={() => { if (!excuseReason.trim()) { toast.error('Provide an audit justification'); return } updateAssignment(excuseTarget.id, { status: 'Excused', excuseReason: excuseReason.trim() }, 'Exemption recorded to audit log') }} className="btn-blue !py-2 !px-4 !text-xs">Confirm Exemption</button>
            </div>
          </div>
        </Modal>
      )}

      {certPreview && (
        <Modal title="Certificate of Completion" sub={`Verification Code: ${certPreview.verificationCode}`} onClose={() => setCertPreview(null)} maxWidth="max-w-2xl">
          <div className="border-2 border-[#0064e0] rounded-2xl p-8 text-center relative bg-white">
            <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0064e0]">Scero Compliance OS · Verified Certificate</div>
            <div className="text-xs text-[#6e6e73] mt-4">This certifies that</div>
            <div className="text-3xl font-bold text-[#1d1d1f] mt-1 tracking-tight">{certPreview.name}</div>
            <div className="text-xs text-[#86868b] mt-0.5">{certPreview.email} · {auth.org?.name || 'Organization'}</div>
            <div className="text-xs text-[#6e6e73] mt-4">has successfully completed</div>
            <div className="text-xl font-bold text-[#0064e0] mt-1">{certPreview.courseTitle}</div>
            <div className="text-xs text-[#515154] mt-3">Score: <b>{certPreview.score}%</b> · Issued {certPreview.issuedOn} · Valid until {certPreview.expiresOn}</div>
            <div className="mt-5 pt-4 border-t border-[#e5e5ea] flex items-center justify-between text-[11px] text-[#6e6e73] flex-wrap gap-2">
              <span>Certificate ID: <b>{certPreview.id}</b></span>
              <span>{(certPreview.frameworks || []).join(' · ')}</span>
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <button onClick={() => setCertPreview(null)} className="btn-outline !py-2 !px-4 !text-xs">Close</button>
            <button onClick={() => printCertificate(certPreview)} className="btn-blue !py-2 !px-4 !text-xs"><Printer size={13} /> Download / Print PDF</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
