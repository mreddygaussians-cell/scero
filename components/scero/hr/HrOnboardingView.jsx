'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import {
  Check, ChevronLeft, ChevronRight, Plus, RotateCcw,
  ShieldCheck, SlidersHorizontal, XCircle, CheckCircle2, Mail, Pencil,
  FileText, Upload, ExternalLink, Copy, Send, Eye, Download, Building2, X, FolderOpen, Server, Wifi,
} from 'lucide-react'
import { Pill, Modal, Field, Empty } from '@/components/scero/ui'
import { HR_DEPARTMENTS, ONBOARDING_LINES, REQUIRED_ONBOARDING_DOCS, DEFAULT_BGV_CONFIG } from '@/lib/scero/hrCatalog'
import { deliverEmailViaSmtp, resolveSmtpRelayBase, verifySmtpConnection } from '@/lib/scero/hrStaticApi'

/* Exact SVG coordinates matching the attached PDF's 12-stop S-curve Metro Line Onboarding Pipeline */
const NODE_POS = {
  1: { x: 110, y: 120, labelPos: 'bottom', label: ['New hire request'] },
  2: { x: 255, y: 120, labelPos: 'bottom', label: ['Education and', 'documents'] },
  3: { x: 405, y: 120, labelPos: 'bottom', label: ['HR document review'] },
  4: { x: 550, y: 120, labelPos: 'bottom', label: ['Background check'] },
  5: { x: 695, y: 120, labelPos: 'bottom', label: ['BGV decision'] },
  6: { x: 880, y: 195, labelPos: 'left', label: ['Offer letter'] },
  7: { x: 880, y: 278, labelPos: 'left', label: ['Offer acceptance'] },
  8: { x: 750, y: 342, labelPos: 'bottom', label: ['Employment approval'] },
  9: { x: 605, y: 342, labelPos: 'bottom', label: ['Manager access', 'approval'] },
  10: { x: 460, y: 342, labelPos: 'bottom', label: ['IT and access setup'] },
  11: { x: 165, y: 405, labelPos: 'right', label: ['Joining tasks'] },
  12: { x: 370, y: 472, labelPos: 'right', label: ['Clean hire'] },
}

async function sha256Hex(buffer) {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const hashBuf = await crypto.subtle.digest('SHA-256', buffer)
    return Array.from(new Uint8Array(hashBuf)).map(b => b.toString(16).padStart(2, '0')).join('')
  }
  return Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('')
}

function formatBytes(bytes = 0) {
  if (!bytes) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function HrOnboardingView({ data, api, reload, isAuditor, openNewHireSignal, onClearSignal }) {
  const [subTab, setSubTab] = useState('map') // map | design | board | emails
  const [selectedStop, setSelectedStop] = useState(1)
  const [checkedMap, setCheckedMap] = useState({})
  const [showNewHire, setShowNewHire] = useState(false)
  const [editStage, setEditStage] = useState(null)
  const [inspectHireId, setInspectHireId] = useState(null)
  const [previewEmail, setPreviewEmail] = useState(null)
  const [previewDoc, setPreviewDoc] = useState(null)
  const [busy, setBusy] = useState(false)

  const hrCfg = data.hrSettings || DEFAULT_BGV_CONFIG
  const [settingsForm, setSettingsForm] = useState({
    senderEmail: hrCfg.senderEmail || 'support@scero.in',
    senderName: hrCfg.senderName || 'Scero Support',
    bgvPartnerName: hrCfg.bgvPartnerName || DEFAULT_BGV_CONFIG.bgvPartnerName,
    bgvPartnerEmail: hrCfg.bgvPartnerEmail || DEFAULT_BGV_CONFIG.bgvPartnerEmail,
    bgvCcEmail: hrCfg.bgvCcEmail || 'hr-ops@scero.com',
    bgvSlaDays: hrCfg.bgvSlaDays || 5,
    autoEmailStop2: hrCfg.autoEmailStop2 !== false,
    autoEmailStop4: hrCfg.autoEmailStop4 !== false,
    smtpEnabled: hrCfg.smtpEnabled !== false,
    smtpHost: hrCfg.smtpHost || 'smtp.gmail.com',
    smtpPort: hrCfg.smtpPort || 587,
    smtpSecure: !!hrCfg.smtpSecure,
    smtpUser: hrCfg.smtpUser || 'support@scero.in',
    smtpPass: hrCfg.smtpPass || '',
    smtpRelayUrl: resolveSmtpRelayBase(hrCfg),
  })
  const [smtpTesting, setSmtpTesting] = useState(false)
  const [smtpResult, setSmtpResult] = useState(null)
  const [testEmailTo, setTestEmailTo] = useState('')

  const dispatchLiveSmtp = async (emailObj) => {
    if (!emailObj) return null
    const cfg = { ...hrCfg, ...settingsForm }
    if (!cfg.smtpEnabled || !cfg.smtpHost) return null
    const res = await deliverEmailViaSmtp(cfg, emailObj)
    try {
      await api(`/hr/onboarding/emails/${emailObj.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          status: res.ok ? 'SMTP Delivered' : 'Outbox Fallback',
          deliveryMode: res.deliveryMode,
          smtpMessageId: res.messageId || null,
          smtpError: res.error || '',
        }),
      })
    } catch { }
    return res
  }

  const testSmtp = async () => {
    if (!settingsForm.smtpHost.trim()) {
      toast.error('Enter an SMTP Host first (e.g. smtp.gmail.com or smtp.office365.com)')
      return
    }
    setSmtpTesting(true)
    setSmtpResult(null)
    try {
      const res = await verifySmtpConnection(settingsForm)
      setSmtpResult(res)
      if (res.ok) toast.success('SMTP connection verified', { description: res.message })
      else toast.error('SMTP check failed', { description: res.error })
    } finally {
      setSmtpTesting(false)
    }
  }

  const sendTestSmtpEmail = async () => {
    if (!settingsForm.smtpHost.trim() || !testEmailTo.trim()) {
      toast.error('Enter SMTP Host and a test recipient email address')
      return
    }
    setSmtpTesting(true)
    try {
      const res = await deliverEmailViaSmtp(
        { ...settingsForm, smtpEnabled: true },
        {
          to: testEmailTo.trim(),
          cc: '',
          subject: 'Scero HR SMTP Verification — Onboarding Mail Server Active',
          body: `Hello,\n\nThis test confirms that your Scero HR Onboarding SMTP mail server (${settingsForm.smtpHost}:${settingsForm.smtpPort}) is connected and ready to deliver candidate document collection emails and third-party BGV packets from ${settingsForm.senderEmail}.\n\n— Scero HR Operations`,
          actionUrl: '/modules/hr/',
          actionLabel: 'Open Scero HR Suite',
        }
      )
      setSmtpResult(res)
      if (res.ok) toast.success(`Test email sent to ${testEmailTo}`, { description: `Message ID: ${res.messageId}` })
      else toast.error('Test email failed', { description: res.error })
    } finally {
      setSmtpTesting(false)
    }
  }

  const [form, setForm] = useState({
    name: '', personalEmail: '', title: '', department: 'Engineering',
    managerId: data.employees[0]?.id || 'EMP-001', location: 'Bengaluru, IN',
    startDate: '', salary: 125000, cvRef: '', jdRef: '',
    cvFile: null, jdFile: null, additionalFiles: [],
  })

  const readPdfFile = async (file) => {
    if (!file) return null
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
    if (!isPdf) {
      throw new Error('Please upload a PDF file (.pdf)')
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('PDF file must be 5 MB or smaller')
    }
    const arr = await file.arrayBuffer()
    const sha256 = await sha256Hex(arr)
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result || ''))
      reader.onerror = () => reject(new Error('Could not read PDF file'))
      reader.readAsDataURL(file)
    })
    return {
      id: `PDF-${Date.now().toString().slice(-5)}-${Math.random().toString(16).slice(2, 4).toUpperCase()}`,
      fileName: file.name,
      fileSize: file.size,
      mimeType: 'application/pdf',
      sha256,
      dataUrl,
      uploadedAt: new Date().toISOString().slice(0, 10),
    }
  }

  const handleNewHirePdf = async (field, e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (!files.length) return
    try {
      if (field === 'additionalFiles') {
        const parsed = []
        for (const f of files) parsed.push(await readPdfFile(f))
        setForm(prev => ({ ...prev, additionalFiles: [...(prev.additionalFiles || []), ...parsed] }))
        toast.success(`Attached ${parsed.length} PDF file(s)`)
      } else {
        const parsed = await readPdfFile(files[0])
        setForm(prev => ({
          ...prev,
          [field]: parsed,
          ...(field === 'cvFile' ? { cvRef: parsed.fileName } : { jdRef: parsed.fileName }),
        }))
        toast.success(`Uploaded PDF: ${parsed.fileName}`)
      }
    } catch (err) {
      toast.error(err.message)
    }
  }

  const updateHireStop1Pdf = async (hire, field, e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    try {
      const parsed = await readPdfFile(file)
      const payload = field === 'additionalFiles'
        ? { additionalFiles: [...(hire.additionalFiles || []), parsed] }
        : { [field]: parsed }
      await api(`/hr/onboarding/${hire.id}/request-files`, { method: 'PUT', body: JSON.stringify(payload) })
      toast.success(`Uploaded ${parsed.fileName} to ${hire.id}`)
      await reload()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (openNewHireSignal && !showNewHire) {
    setShowNewHire(true)
    onClearSignal && onClearSignal()
  }

  const stages = (data.templates || []).slice().sort((a, b) => a.stop - b.stop)
  const activeStage = stages.find(s => s.stop === selectedStop) || stages[0]
  const activeLine = ONBOARDING_LINES[activeStage?.line || 'screening']
  const activeHires = (data.onboarding || []).filter(o => o.status === 'In Progress')
  const onboardingEmails = data.onboardingEmails || []
  const inspectHire = inspectHireId ? (data.onboarding || []).find(h => h.id === inspectHireId) : null

  const countAtStop = (stop) => activeHires.filter(h => h.currentStop === stop).length

  const candidatePortalUrl = (hire) => `/onboarding/upload/?ref=${encodeURIComponent(hire.id)}&token=${encodeURIComponent(hire.uploadToken || '')}`
  const bgvPortalUrl = (hire) => `/onboarding/bgv/?ref=${encodeURIComponent(hire.id)}&token=${encodeURIComponent(hire.bgvToken || '')}`

  const copyLink = (relPath, label) => {
    const full = typeof window !== 'undefined' ? `${window.location.origin}${relPath}` : relPath
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(full).catch(() => {})
    }
    toast.success(`${label} copied`, { description: full })
  }

  const toggleCheck = (stop, idx) => {
    const key = `${stop}-${idx}`
    setCheckedMap(m => ({ ...m, [key]: !m[key] }))
  }

  const createNewHire = async () => {
    if (!form.name.trim() || !form.personalEmail.trim() || !form.title.trim()) {
      toast.error('Candidate name, personal email, and job title are required')
      return
    }
    setBusy(true)
    try {
      const hire = await api('/hr/onboarding', { method: 'POST', body: JSON.stringify(form) })
      toast.success(`Created ${hire.id}`, { description: `Advance Stop 1 → Stop 2 to auto-email ${hire.personalEmail} from ${hrCfg.senderEmail || 'support@scero.in'}` })
      setShowNewHire(false)
      setForm({ name: '', personalEmail: '', title: '', department: 'Engineering', managerId: data.employees[0]?.id || 'EMP-001', location: 'Bengaluru, IN', startDate: '', salary: 125000, cvRef: '', jdRef: '', cvFile: null, jdFile: null, additionalFiles: [] })
      setSubTab('board')
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const advanceHire = async (hire) => {
    setBusy(true)
    try {
      const upd = await api(`/hr/onboarding/${hire.id}/advance`, { method: 'POST', body: JSON.stringify({}) })
      if (upd.status === 'Clean Hire') {
        toast.success(`Clean hire sealed for ${hire.name}!`, { description: 'Added to People Directory, Org Chart, Payroll & LMS automatically.' })
      } else if (upd.autoEmail?.kind === 'candidate_docs') {
        const smtpRes = await dispatchLiveSmtp(upd.autoEmail)
        toast.success(`${hire.name} reached Stop 2 · Email ${smtpRes?.ok ? 'sent via SMTP' : 'logged'}!`, {
          description: smtpRes?.ok
            ? `Live SMTP email delivered from ${upd.autoEmail.from} to ${upd.autoEmail.to}`
            : `Email logged from ${upd.autoEmail.from} to ${upd.autoEmail.to}${smtpRes?.error ? ` · SMTP: ${smtpRes.error}` : ''}`,
        })
      } else if (upd.autoEmail?.kind === 'bgv_partner') {
        const smtpRes = await dispatchLiveSmtp(upd.autoEmail)
        toast.success(`${hire.name} reached Stop 4 · BGV Team ${smtpRes?.ok ? 'emailed via SMTP' : 'notified'}!`, {
          description: smtpRes?.ok
            ? `Live SMTP BGV packet delivered to ${upd.autoEmail.to}`
            : `BGV packet queued from ${upd.autoEmail.from} to ${upd.autoEmail.to}${smtpRes?.error ? ` · SMTP: ${smtpRes.error}` : ''}`,
        })
      } else {
        toast.success(`${hire.name} advanced to Stop ${upd.currentStop}`, { description: stages.find(s => s.stop === upd.currentStop)?.title })
      }
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const loopBackHire = async (hire) => {
    const reason = window.prompt('Describe what needs to be fixed & resubmitted by the candidate:', 'Government ID scan blurred — please re-upload clear copy.')
    if (reason === null) return
    setBusy(true)
    try {
      const upd = await api(`/hr/onboarding/${hire.id}/loop-back`, { method: 'POST', body: JSON.stringify({ reason }) })
      const smtpRes = await dispatchLiveSmtp(upd.autoEmail)
      toast.warning(`Returned ${hire.name} to Stop 2`, {
        description: smtpRes?.ok
          ? `Live SMTP fix-and-resubmit email sent to ${hire.personalEmail}`
          : `Fix-and-resubmit email logged from ${upd.autoEmail?.from || 'support@scero.in'} to ${hire.personalEmail}.`,
      })
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const closeHire = async (hire) => {
    const reason = window.prompt(`Reason for closing ${hire.id} at Stop ${hire.currentStop}:`, hire.currentStop === 5 ? 'BGV adverse finding — request closed' : 'Candidate declined offer')
    if (reason === null) return
    setBusy(true)
    try {
      await api(`/hr/onboarding/${hire.id}/close`, { method: 'POST', body: JSON.stringify({ reason }) })
      toast.error(`Request ${hire.id} closed`)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const sendDocEmail = async (hire) => {
    setBusy(true)
    try {
      const res = await api(`/hr/onboarding/${hire.id}/send-doc-email`, { method: 'POST', body: JSON.stringify({}) })
      const smtpRes = await dispatchLiveSmtp(res.autoEmail)
      toast.success(smtpRes?.ok ? 'Document upload email sent via SMTP' : 'Document upload email logged', {
        description: smtpRes?.ok
          ? `Delivered via ${settingsForm.smtpHost} → ${hire.personalEmail}`
          : `From ${res.autoEmail?.from || 'support@scero.in'} → ${hire.personalEmail}${smtpRes?.error ? ` (${smtpRes.error})` : ''}`,
      })
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const sendBgvEmail = async (hire) => {
    setBusy(true)
    try {
      const res = await api(`/hr/onboarding/${hire.id}/send-bgv-email`, { method: 'POST', body: JSON.stringify({}) })
      const smtpRes = await dispatchLiveSmtp(res.autoEmail)
      toast.success(smtpRes?.ok ? 'Third-Party BGV email sent via SMTP' : 'Third-Party BGV email logged', {
        description: smtpRes?.ok
          ? `Delivered via ${settingsForm.smtpHost} → ${res.autoEmail?.to}`
          : `From ${res.autoEmail?.from || 'support@scero.in'} → ${res.autoEmail?.to}${smtpRes?.error ? ` (${smtpRes.error})` : ''}`,
      })
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const uploadDocFromHr = async (hire, slot, file) => {
    if (!file) return
    setBusy(true)
    try {
      const arr = await file.arrayBuffer()
      const sha256 = await sha256Hex(arr)
      let dataUrl = null
      if (file.size <= 1.5 * 1024 * 1024) {
        dataUrl = await new Promise((resolve) => {
          const reader = new FileReader()
          reader.onload = () => resolve(reader.result)
          reader.onerror = () => resolve(null)
          reader.readAsDataURL(file)
        })
      }
      await api(`/hr/onboarding/${hire.id}/documents`, {
        method: 'POST',
        body: JSON.stringify({
          slotId: slot.id,
          slotLabel: slot.label,
          fileName: file.name,
          fileSize: file.size,
          mimeType: file.type || 'application/octet-stream',
          sha256,
          dataUrl,
        }),
      })
      toast.success(`Uploaded ${file.name} to ${hire.name}'s vault`)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const reviewDoc = async (hire, doc, status) => {
    setBusy(true)
    try {
      const note = status === 'Needs Fix'
        ? (window.prompt(`Note for ${doc.fileName}:`, 'Please re-upload a clearer, uncropped scan.') || 'Needs re-upload')
        : 'Verified by HR Document Review'
      await api(`/hr/onboarding/${hire.id}/documents`, {
        method: 'PUT',
        body: JSON.stringify({ docId: doc.id, status, note }),
      })
      toast.success(`${doc.fileName} marked ${status}`)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const saveHrSettings = async () => {
    setBusy(true)
    try {
      await api('/hr/settings', { method: 'PUT', body: JSON.stringify(settingsForm) })
      toast.success('Email & BGV Partner settings saved', {
        description: `Sender: ${settingsForm.senderEmail} · BGV Team: ${settingsForm.bgvPartnerEmail}`,
      })
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const saveStageTemplate = async () => {
    if (!editStage) return
    setBusy(true)
    try {
      await api(`/hr/onboarding/templates/${editStage.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          owner: editStage.owner,
          sla: editStage.sla,
          startsWhen: editStage.startsWhen,
          ifStalls: editStage.ifStalls,
          actionItems: String(editStage.actionItemsText || '').split('\n').map(s => s.trim()).filter(Boolean),
          automation: String(editStage.automationText || '').split('\n').map(s => s.trim()).filter(Boolean),
        }),
      })
      toast.success(`Updated Stop ${editStage.stop} template`)
      setEditStage(null)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  return (
    <div>
      {/* Top Bar matching PDF exactly */}
      <div className="flex items-start justify-between gap-4 flex-wrap mb-5">
        <div>
          <div className="text-xs text-[#86868b] font-medium mb-1">
            HR Suite <span className="mx-1.5">/</span> <span className="text-[#1d1d1f] font-semibold">Onboarding Pipeline</span>
          </div>
          <h2 className="text-[1.6rem] font-bold text-[#1d1d1f] tracking-tight leading-tight">Onboarding Pipeline</h2>
          <p className="text-sm text-[#6e6e73] mt-1 max-w-2xl leading-relaxed">
            Twelve stages from new hire request to a confirmed clean hire. Automated emails fire from <strong className="text-[#1d1d1f]">{hrCfg.senderEmail || 'support@scero.in'}</strong> for candidate document uploads (Stop 2) and third-party background checks (Stop 4).
          </p>
        </div>
        {!isAuditor && (
          <div className="flex items-center gap-2.5 flex-wrap">
            <button onClick={() => setSubTab('design')} className="btn-outline !py-2 !px-4 !text-xs !rounded-xl">
              <SlidersHorizontal size={13} /> BGV & Templates
            </button>
            <button onClick={() => setShowNewHire(true)} className="btn-blue !py-2 !px-4 !text-xs !rounded-xl">
              <Plus size={14} /> New hire request
            </button>
          </div>
        )}
      </div>

      {/* Sub-tabs: Pipeline map | Workflow design | Pipeline board | Emails & Outbox */}
      <div className="inline-flex bg-[#ececed] p-1 rounded-xl gap-1 mb-5 flex-wrap">
        {[
          ['map', 'Pipeline map'],
          ['design', 'Workflow design'],
          ['board', `Pipeline board (${activeHires.length})`],
          ['emails', `Automated Emails (${onboardingEmails.length})`],
        ].map(([k, l]) => (
          <button
            key={k}
            onClick={() => setSubTab(k)}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
              subTab === k ? 'bg-white text-[#1d1d1f] shadow-sm' : 'text-[#6e6e73] hover:text-[#1d1d1f]'
            }`}
          >
            {l}
          </button>
        ))}
      </div>

      {/* ===================== SUBTAB 1: PIPELINE MAP (EXACT PDF METRO FLOW) ===================== */}
      {subTab === 'map' && activeStage && (
        <div className="space-y-5">
          {/* Legend Strip */}
          <div className="flex items-center gap-4 flex-wrap text-xs text-[#515154]">
            {Object.values(ONBOARDING_LINES).map(l => (
              <span key={l.id} className="inline-flex items-center gap-1.5 font-medium">
                <span className="w-4 h-1 rounded-full inline-block" style={{ background: l.color }} />
                {l.label}
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="w-3 h-3 rounded-full border-[2.5px] border-[#1d1d1f] bg-white inline-block" />
              Change of owner
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="w-5 border-t-2 border-dashed border-[#86868b] inline-block" />
              Branch when the answer is No
            </span>
            <span className="text-[#86868b] ml-auto hidden xl:inline">Select a station to see its details.</span>
          </div>

          {/* Interactive SVG Metro Map Card */}
          <div className="card-plain bg-white rounded-2xl p-4 md:p-6 overflow-x-auto scero-scroll">
            <svg viewBox="0 0 1050 530" className="w-full min-w-[780px] h-auto select-none">
              <defs>
                <pattern id="metroDots" width="22" height="22" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="0.9" fill="#e5e5ea" />
                </pattern>
              </defs>
              <rect x="0" y="0" width="1050" height="530" rx="14" fill="url(#metroDots)" opacity="0.55" />

              {/* BRANCH 1: Stop 3 -> Stop 2 dashed return loop */}
              <path d="M 405 103 C 380 42, 280 42, 255 103" fill="none" stroke="#9ca3af" strokeWidth="2.4" strokeDasharray="6 5" />
              <polygon points="255,103 249,92 262,94" fill="#9ca3af" />
              <text x="330" y="45" textAnchor="middle" fontSize="11.5" fill="#6e6e73" fontWeight="500">No: fix and resubmit</text>

              {/* BRANCH 2: Stop 5 -> Request closed */}
              <line x1="695" y1="100" x2="695" y2="52" stroke="#dc2626" strokeWidth="2.4" strokeDasharray="6 5" />
              <rect x="684" y="46" width="22" height="6" rx="3" fill="#dc2626" />
              <text x="714" y="53" fontSize="12" fill="#dc2626" fontWeight="700">Request closed</text>
              <text x="705" y="84" fontSize="11.5" fill="#dc2626" fontWeight="600">No</text>

              {/* BRANCH 3: Stop 7 -> Request closed */}
              <line x1="900" y1="278" x2="964" y2="278" stroke="#dc2626" strokeWidth="2.4" strokeDasharray="6 5" />
              <rect x="964" y="267" width="6" height="22" rx="3" fill="#dc2626" />
              <text x="928" y="269" textAnchor="middle" fontSize="11.5" fill="#dc2626" fontWeight="600">No</text>
              <text x="970" y="305" textAnchor="middle" fontSize="12" fill="#dc2626" fontWeight="700">Request closed</text>

              {/* LINE 1: Screening line */}
              <path d="M 110 120 L 695 120" fill="none" stroke="#0064e0" strokeWidth="8.5" strokeLinecap="round" />
              <text x="112" y="92" fontSize="12" fill="#0064e0" fontWeight="700">Screening line</text>

              {/* LINE 2: Offer line */}
              <path d="M 695 120 L 826 120 Q 880 120 880 174 L 880 278" fill="none" stroke="#e11d74" strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round" />
              <text x="902" y="232" fontSize="12" fill="#e11d74" fontWeight="700">Offer line</text>

              {/* LINE 3: Access line */}
              <path d="M 880 278 L 880 296 Q 880 342 834 342 L 460 342" fill="none" stroke="#7c3aed" strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round" />
              <text x="530" y="314" fontSize="12" fill="#7c3aed" fontWeight="700">Access line</text>

              {/* LINE 4: Joining line */}
              <path d="M 460 342 L 218 342 Q 165 342 165 395 L 165 418 Q 165 472 218 472 L 370 472" fill="none" stroke="#1a7f4b" strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round" />
              <text x="184" y="452" fontSize="12" fill="#1a7f4b" fontWeight="700">Joining line</text>

              {/* STATIONS 1..12 */}
              {stages.map(st => {
                const pos = NODE_POS[st.stop]
                if (!pos) return null
                const lineColor = ONBOARDING_LINES[st.line]?.color || '#0064e0'
                const isSelected = selectedStop === st.stop
                const hiresHere = countAtStop(st.stop)
                const radius = isSelected ? 19 : st.changeOfOwner ? 17 : 15

                return (
                  <g key={st.stop} onClick={() => setSelectedStop(st.stop)} className="cursor-pointer">
                    {isSelected && <circle cx={pos.x} cy={pos.y} r="25" fill={lineColor} opacity="0.18" />}
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={radius}
                      fill={isSelected ? lineColor : '#ffffff'}
                      stroke={st.changeOfOwner && !isSelected ? '#1d1d1f' : lineColor}
                      strokeWidth={st.changeOfOwner ? 3.5 : 3}
                    />
                    <text x={pos.x} y={pos.y + 4.5} textAnchor="middle" fontSize="12.5" fontWeight="700" fill={isSelected ? '#ffffff' : '#1d1d1f'}>
                      {st.stop}
                    </text>

                    {hiresHere > 0 && (
                      <g>
                        <circle cx={pos.x + 16} cy={pos.y - 15} r="9" fill="#ee6b1f" stroke="#ffffff" strokeWidth="2" />
                        <text x={pos.x + 16} y={pos.y - 11.5} textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#ffffff">{hiresHere}</text>
                      </g>
                    )}

                    {pos.labelPos === 'bottom' && pos.label.map((lineText, idx) => (
                      <text key={idx} x={pos.x} y={pos.y + 34 + idx * 15} textAnchor="middle" fontSize="12" fontWeight={isSelected ? '700' : '600'} fill={isSelected ? lineColor : '#1d1d1f'}>
                        {lineText}
                      </text>
                    ))}
                    {pos.labelPos === 'left' && pos.label.map((lineText, idx) => (
                      <text key={idx} x={pos.x - 26} y={pos.y + 4 + idx * 15} textAnchor="end" fontSize="12" fontWeight={isSelected ? '700' : '600'} fill={isSelected ? lineColor : '#1d1d1f'}>
                        {lineText}
                      </text>
                    ))}
                    {pos.labelPos === 'right' && pos.label.map((lineText, idx) => (
                      <text key={idx} x={pos.x + 26} y={pos.y + 4 + idx * 15} textAnchor="start" fontSize="12" fontWeight={isSelected ? '700' : '600'} fill={isSelected ? lineColor : '#1d1d1f'}>
                        {lineText}
                      </text>
                    ))}
                  </g>
                )
              })}
            </svg>
          </div>

          {/* Active Station Inspector Card */}
          <div className="card-plain bg-white rounded-2xl p-6">
            <div className="flex items-start justify-between gap-4 flex-wrap mb-4">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-sm" style={{ background: activeLine.color }}>
                  {activeStage.stop}
                </div>
                <div>
                  <div className="text-xs text-[#6e6e73] font-medium">{activeLine.label} · stop {activeStage.stop} of 12</div>
                  <h3 className="text-lg font-bold text-[#1d1d1f] leading-tight">{activeStage.title}</h3>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="status-pill pill-blue">{activeStage.owner}</span>
                <span className="chip">{activeStage.sla}</span>
                {activeStage.changeOfOwner && <span className="status-pill pill-amber">Owner Hand-off</span>}
              </div>
            </div>

            <div className="text-sm text-[#424245] mb-4">
              <strong className="text-[#1d1d1f]">Starts when:</strong> {activeStage.startsWhen}
            </div>

            {/* 3-Column Details Panel */}
            <div className="grid md:grid-cols-12 gap-5 p-5 rounded-2xl bg-[#f7f8fa] border border-[#ececed]">
              <div className="md:col-span-5">
                <div className="text-xs font-bold text-[#0064e0] mb-2.5">Action items</div>
                <div className="space-y-2.5">
                  {(activeStage.actionItems || []).map((item, idx) => {
                    const checked = !!checkedMap[`${activeStage.stop}-${idx}`]
                    return (
                      <label key={idx} className="flex items-start gap-2.5 text-sm text-[#1d1d1f] cursor-pointer">
                        <input type="checkbox" checked={checked} onChange={() => toggleCheck(activeStage.stop, idx)} className="mt-1 accent-[#0064e0] w-4 h-4 rounded" />
                        <span className={checked ? 'line-through text-[#86868b]' : ''}>{item}</span>
                      </label>
                    )
                  })}
                </div>
              </div>

              <div className="md:col-span-5">
                <div className="text-xs font-bold text-[#1a7f4b] mb-2.5">Automation</div>
                <div className="space-y-2.5">
                  {(activeStage.automation || []).map((auto, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-sm text-[#424245]">
                      <Check size={15} className="text-[#1a7f4b] shrink-0 mt-0.5" />
                      <span>{auto}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="md:col-span-2">
                <div className="text-xs font-bold text-[#515154] mb-2.5">Controls</div>
                <div className="flex flex-wrap gap-1.5">
                  {(activeStage.controls || []).map(c => (
                    <span key={c} className={`fw-badge ${c.startsWith('SOC') ? 'fw-soc' : c.startsWith('ISO') ? 'fw-iso' : 'fw-nist'}`}>{c}</span>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Automated Email & Document Vault Integration Callout for Stop 2 / Stop 3 / Stop 4 */}
            {(activeStage.stop === 2 || activeStage.stop === 3) && (
              <div className="mt-4 p-4 rounded-xl bg-[#eef4ff] border border-[#c6dcf7] flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-start gap-2.5 text-xs text-[#1d1d1f]">
                  <Mail size={16} className="text-[#0064e0] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-[#0064e0]">
                      Automated Candidate Document Email ({hrCfg.senderEmail || 'support@scero.in'})
                    </div>
                    <p className="text-[#424245] mt-0.5">
                      Reaching Stop 2 automatically emails the candidate from <strong>{hrCfg.senderEmail || 'support@scero.in'}</strong> with a secure 7-day upload link. Uploaded documents appear live in the HR Portal Document Vault.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => setSubTab('emails')} className="btn-outline !py-1.5 !px-3 !text-xs bg-white">
                    <Mail size={12} /> View Sent Emails
                  </button>
                  <button onClick={() => setSubTab('board')} className="btn-blue !py-1.5 !px-3 !text-xs">
                    <FolderOpen size={12} /> Open Document Vault
                  </button>
                </div>
              </div>
            )}

            {activeStage.stop === 4 && (
              <div className="mt-4 p-4 rounded-xl bg-[#eef4ff] border border-[#c6dcf7] flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-start gap-2.5 text-xs text-[#1d1d1f]">
                  <Building2 size={16} className="text-[#0064e0] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-[#0064e0]">
                      Third-Party BGV Partner Dispatch ({hrCfg.bgvPartnerName})
                    </div>
                    <p className="text-[#424245] mt-0.5">
                      Completing Stop 3 automatically emails <strong>{hrCfg.bgvPartnerEmail}</strong> from <strong>{hrCfg.senderEmail || 'support@scero.in'}</strong> with the candidate&apos;s verified SHA-256 document packet and BGV Partner Portal link.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => setSubTab('design')} className="btn-outline !py-1.5 !px-3 !text-xs bg-white">
                    <SlidersHorizontal size={12} /> Change BGV Team Email
                  </button>
                  <button onClick={() => setSubTab('emails')} className="btn-blue !py-1.5 !px-3 !text-xs">
                    <Mail size={12} /> View BGV Dispatches
                  </button>
                </div>
              </div>
            )}

            {/* Stall Escalation Banner */}
            <div className="mt-4 px-4 py-3 rounded-xl bg-[#fef8ed] border border-[#f5dfa8] text-xs text-[#7a4b00]">
              <strong className="text-[#b76e00]">If it stalls:</strong> {activeStage.ifStalls}
            </div>

            {/* Active Hires at This Stop */}
            {countAtStop(activeStage.stop) > 0 && (
              <div className="mt-4 p-3.5 rounded-xl bg-[#f7f8fa] border border-[#e5e5ea] space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="text-xs font-bold text-[#1d1d1f]">
                    {countAtStop(activeStage.stop)} active hire(s) currently at Stop {activeStage.stop}:
                  </div>
                  <button onClick={() => setSubTab('board')} className="text-xs font-semibold text-[#0064e0] hover:underline">
                    Open full Pipeline board →
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeHires.filter(h => h.currentStop === activeStage.stop).map(h => (
                    <button
                      key={h.id}
                      onClick={() => setInspectHireId(h.id)}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-[#e5e5ea] hover:border-[#0064e0] text-xs transition"
                    >
                      <span className="font-semibold text-[#1d1d1f]">{h.name}</span>
                      <span className="font-mono text-[#0064e0]">{h.id}</span>
                      <span className="chip">{(h.documents || []).length}/4 docs</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Previous / Next Stop Controls */}
            <div className="mt-5 pt-4 border-t border-[#f0f0f2] flex items-center justify-between">
              <button disabled={selectedStop <= 1} onClick={() => setSelectedStop(s => Math.max(1, s - 1))} className="btn-outline !py-2 !px-4 !text-xs !rounded-xl disabled:opacity-40">
                <ChevronLeft size={14} /> Previous stop
              </button>
              <span className="text-xs text-[#86868b]">Stop {selectedStop} of 12</span>
              <button disabled={selectedStop >= 12} onClick={() => setSelectedStop(s => Math.min(12, s + 1))} className="btn-blue !py-2 !px-4 !text-xs !rounded-xl disabled:opacity-40">
                Next stop <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== SUBTAB 2: WORKFLOW DESIGN & BGV PARTNER CONFIG ===================== */}
      {subTab === 'design' && (
        <div className="space-y-5">
          {/* Email Automation & Third-Party BGV Partner Config Card */}
          <div className="card-plain bg-white rounded-2xl p-6">
            <div className="flex items-start justify-between gap-4 flex-wrap mb-4">
              <div>
                <h3 className="text-base font-bold text-[#1d1d1f] flex items-center gap-2">
                  <Mail size={16} className="text-[#0064e0]" /> Automated Email Sender & Third-Party BGV Partner
                </h3>
                <p className="text-xs text-[#6e6e73] mt-0.5">
                  Configure the sender mailbox for Stop 2 candidate upload emails and the third-party background check team notified automatically at Stop 4.
                </p>
              </div>
              {!isAuditor && (
                <button disabled={busy} onClick={saveHrSettings} className="btn-blue !py-2 !px-4 !text-xs">
                  <CheckCircle2 size={13} /> Save Automation Settings
                </button>
              )}
            </div>

            <div className="grid md:grid-cols-3 gap-3">
              <Field label="Automated Sender Email (Stop 2 & Stop 4)">
                <input className="field" value={settingsForm.senderEmail} onChange={e => setSettingsForm({ ...settingsForm, senderEmail: e.target.value })} disabled={isAuditor} />
              </Field>
              <Field label="Third-Party BGV Partner Name">
                <input className="field" value={settingsForm.bgvPartnerName} onChange={e => setSettingsForm({ ...settingsForm, bgvPartnerName: e.target.value })} disabled={isAuditor} />
              </Field>
              <Field label="Third-Party BGV Team Email (Stop 4)">
                <input className="field" type="email" value={settingsForm.bgvPartnerEmail} onChange={e => setSettingsForm({ ...settingsForm, bgvPartnerEmail: e.target.value })} disabled={isAuditor} />
              </Field>
              <Field label="HR Operations CC Email">
                <input className="field" type="email" value={settingsForm.bgvCcEmail} onChange={e => setSettingsForm({ ...settingsForm, bgvCcEmail: e.target.value })} disabled={isAuditor} />
              </Field>
              <Field label="BGV Verification SLA (Business Days)">
                <input type="number" className="field" value={settingsForm.bgvSlaDays} onChange={e => setSettingsForm({ ...settingsForm, bgvSlaDays: Number(e.target.value) })} disabled={isAuditor} />
              </Field>
              <div className="flex flex-col justify-center gap-2 pt-3">
                <label className="flex items-center gap-2 text-xs text-[#1d1d1f] cursor-pointer">
                  <input type="checkbox" checked={settingsForm.autoEmailStop2} onChange={e => setSettingsForm({ ...settingsForm, autoEmailStop2: e.target.checked })} disabled={isAuditor} className="accent-[#0064e0]" />
                  Auto-email candidate at Stop 2 (Education & docs)
                </label>
                <label className="flex items-center gap-2 text-xs text-[#1d1d1f] cursor-pointer">
                  <input type="checkbox" checked={settingsForm.autoEmailStop4} onChange={e => setSettingsForm({ ...settingsForm, autoEmailStop4: e.target.checked })} disabled={isAuditor} className="accent-[#0064e0]" />
                  Auto-email BGV team at Stop 4 (Background check)
                </label>
              </div>
            </div>
          </div>

          {/* Live SMTP Mail Server Configuration Card */}
          <div className="card-plain bg-white rounded-2xl p-6">
            <div className="flex items-start justify-between gap-4 flex-wrap mb-4">
              <div>
                <h3 className="text-base font-bold text-[#1d1d1f] flex items-center gap-2">
                  <Server size={16} className="text-[#0064e0]" /> Outbound SMTP Mail Server (Document Collection & BGV)
                </h3>
                <p className="text-xs text-[#6e6e73] mt-0.5">
                  Attach your SMTP server (Google Workspace, Microsoft 365, AWS SES, Zoho, or SendGrid) via the Scero SMTP relay (<code className="font-mono text-[#0064e0]">npm run smtp-server</code>) to deliver real onboarding emails from <strong>{settingsForm.senderEmail}</strong>.
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`status-pill ${settingsForm.smtpEnabled && settingsForm.smtpHost ? 'pill-green' : 'pill-amber'}`}>
                  {settingsForm.smtpEnabled && settingsForm.smtpHost ? 'SMTP Active' : 'SMTP Standby'}
                </span>
                {!isAuditor && (
                  <button disabled={smtpTesting} onClick={testSmtp} className="btn-outline !py-2 !px-3.5 !text-xs">
                    <Wifi size={13} /> {smtpTesting ? 'Testing…' : 'Test SMTP Connection'}
                  </button>
                )}
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-3">
              <Field label="SMTP Host">
                <input className="field" placeholder="smtp.gmail.com / smtp.office365.com" value={settingsForm.smtpHost} onChange={e => setSettingsForm({ ...settingsForm, smtpHost: e.target.value })} disabled={isAuditor} />
              </Field>
              <Field label="SMTP Port">
                <input type="number" className="field" placeholder="587 (STARTTLS) or 465 (SSL)" value={settingsForm.smtpPort} onChange={e => setSettingsForm({ ...settingsForm, smtpPort: Number(e.target.value) })} disabled={isAuditor} />
              </Field>
              <Field label="Encryption Mode">
                <select className="field" value={settingsForm.smtpSecure ? 'ssl' : 'starttls'} onChange={e => setSettingsForm({ ...settingsForm, smtpSecure: e.target.value === 'ssl' })} disabled={isAuditor}>
                  <option value="starttls">STARTTLS (Port 587 — Recommended)</option>
                  <option value="ssl">SMTPS Implicit SSL/TLS (Port 465)</option>
                </select>
              </Field>
              <Field label="SMTP Username / Mailbox">
                <input className="field" placeholder="support@scero.in" value={settingsForm.smtpUser} onChange={e => setSettingsForm({ ...settingsForm, smtpUser: e.target.value })} disabled={isAuditor} />
              </Field>
              <Field label="SMTP Password / App Password">
                <input type="password" className="field" placeholder="••••••••••••" value={settingsForm.smtpPass} onChange={e => setSettingsForm({ ...settingsForm, smtpPass: e.target.value })} disabled={isAuditor} />
              </Field>
              <Field label="SMTP Relay URL">
                <input className="field font-mono text-xs" placeholder="http://localhost:3001" value={settingsForm.smtpRelayUrl} onChange={e => setSettingsForm({ ...settingsForm, smtpRelayUrl: e.target.value })} disabled={isAuditor} />
              </Field>
            </div>

            <div className="mt-4 pt-4 border-t border-[#f0f0f2] flex items-center justify-between gap-3 flex-wrap">
              <label className="flex items-center gap-2 text-xs font-semibold text-[#1d1d1f] cursor-pointer">
                <input type="checkbox" checked={settingsForm.smtpEnabled} onChange={e => setSettingsForm({ ...settingsForm, smtpEnabled: e.target.checked })} disabled={isAuditor} className="accent-[#0064e0]" />
                Enable live SMTP dispatch on Stop 2 (Candidate Docs), Stop 3→2 (Fix Loop), and Stop 4 (BGV Partner)
              </label>
              {!isAuditor && (
                <div className="flex items-center gap-2">
                  <input
                    className="field !w-56 !py-1.5 text-xs"
                    type="email"
                    placeholder="Send test email to…"
                    value={testEmailTo}
                    onChange={e => setTestEmailTo(e.target.value)}
                  />
                  <button disabled={smtpTesting} onClick={sendTestSmtpEmail} className="btn-blue !py-1.5 !px-3.5 !text-xs shrink-0">
                    <Send size={12} /> Send Test Email
                  </button>
                </div>
              )}
            </div>

            {smtpResult && (
              <div className={`mt-3 p-3 rounded-xl text-xs border ${smtpResult.ok ? 'bg-[#e3f6ec] border-[#b7e4c7] text-[#1a7f4b]' : 'bg-[#fdeceb] border-[#f5c2c0] text-[#c0392b]'}`}>
                <strong>{smtpResult.ok ? 'SMTP Verified:' : 'SMTP Notice:'}</strong> {smtpResult.message || smtpResult.error || smtpResult.deliveryMode}
              </div>
            )}
          </div>

          {/* 12 Stage Templates */}
          <div className="space-y-3">
            {stages.map(st => {
              const ln = ONBOARDING_LINES[st.line]
              return (
                <div key={st.id} className="card-plain bg-white rounded-2xl p-4 flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0" style={{ background: ln.color }}>
                      {st.stop}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-[#1d1d1f]">{st.title}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: ln.light, color: ln.color }}>{ln.label}</span>
                        <span className="chip">{st.owner}</span>
                        <span className="chip">SLA: {st.sla}</span>
                      </div>
                      <div className="text-xs text-[#6e6e73] mt-1">{st.startsWhen}</div>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {(st.controls || []).map(c => <span key={c} className="fw-badge fw-soc">{c}</span>)}
                      </div>
                    </div>
                  </div>
                  {!isAuditor && (
                    <button
                      onClick={() => setEditStage({
                        ...st,
                        actionItemsText: (st.actionItems || []).join('\n'),
                        automationText: (st.automation || []).join('\n'),
                      })}
                      className="btn-outline !py-1.5 !px-3 !text-xs shrink-0"
                    >
                      <Pencil size={12} /> Configure
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ===================== SUBTAB 3: PIPELINE BOARD (LIVE HIRES + DOCS + BGV) ===================== */}
      {subTab === 'board' && (
        <div className="space-y-4">
          {!data.onboarding.length ? (
            <Empty text="No onboarding requests yet. Click 'New hire request' to launch a 12-stop onboarding journey." />
          ) : (
            data.onboarding.map(h => {
              const st = stages.find(s => s.stop === h.currentStop) || stages[0]
              const ln = ONBOARDING_LINES[st?.line || 'screening']
              const docs = h.documents || []
              const hireEmails = onboardingEmails.filter(e => e.hireId === h.id)
              return (
                <div key={h.id} className="card-plain bg-white rounded-2xl p-5">
                  <div className="flex items-start justify-between gap-4 flex-wrap pb-4 border-b border-[#f0f0f2]">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs text-[#0064e0] font-bold">{h.id}</span>
                        <Pill status={h.status} />
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full" style={{ background: ln.light, color: ln.color }}>
                          Stop {h.currentStop}/12 · {st?.title}
                        </span>
                        <span className="chip">{docs.length}/{REQUIRED_ONBOARDING_DOCS.length} docs uploaded</span>
                        {h.bgvReport?.status && h.bgvReport.status !== 'Not Sent' && (
                          <span className={`status-pill ${h.bgvReport.status === 'Clear' ? 'pill-green' : h.bgvReport.status === 'Adverse' ? 'pill-red' : 'pill-amber'}`}>
                            BGV: {h.bgvReport.status}
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-[#1d1d1f] mt-1.5">{h.name} · <span className="font-medium text-[#515154]">{h.title}</span></h3>
                      <div className="text-xs text-[#86868b] mt-0.5">
                        {h.personalEmail} · {h.department} · Manager: <strong className="text-[#1d1d1f]">{h.managerName}</strong> · Target Start: <strong>{h.startDate}</strong>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button onClick={() => setInspectHireId(h.id)} className="btn-outline !py-1.5 !px-3 !text-xs">
                        <FolderOpen size={13} className="text-[#0064e0]" /> Documents & Emails ({docs.length} / {hireEmails.length})
                      </button>

                      {!isAuditor && h.status === 'In Progress' && (
                        <>
                          {h.currentStop === 2 && (
                            <button disabled={busy} onClick={() => sendDocEmail(h)} className="btn-outline !py-1.5 !px-3 !text-xs" title="Send automated document request email from support@scero.in">
                              <Mail size={13} className="text-[#0064e0]" /> Email Candidate
                            </button>
                          )}
                          {h.currentStop === 3 && (
                            <button disabled={busy} onClick={() => loopBackHire(h)} className="btn-outline !py-1.5 !px-3 !text-xs !text-[#b76e00]">
                              <RotateCcw size={13} /> No: Fix & Resubmit
                            </button>
                          )}
                          {h.currentStop === 4 && (
                            <button disabled={busy} onClick={() => sendBgvEmail(h)} className="btn-outline !py-1.5 !px-3 !text-xs" title="Dispatch BGV packet to third-party partner">
                              <Send size={13} className="text-[#0064e0]" /> Email BGV Team
                            </button>
                          )}
                          {(h.currentStop === 5 || h.currentStop === 7) && (
                            <button disabled={busy} onClick={() => closeHire(h)} className="btn-outline !py-1.5 !px-3 !text-xs !text-[#c0392b]">
                              <XCircle size={13} /> No: Close Request
                            </button>
                          )}
                          <button disabled={busy} onClick={() => advanceHire(h)} className="btn-blue !py-1.5 !px-3.5 !text-xs">
                            <CheckCircle2 size={13} />
                            {h.currentStop >= 12
                              ? 'Seal Clean Hire'
                              : h.currentStop === 1
                                ? 'Advance to Stop 2 & Email Docs →'
                                : h.currentStop === 3
                                  ? 'Approve Docs & Email BGV Team →'
                                  : `Complete Stop ${h.currentStop} →`}
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Quick Document & Portal Bar */}
                  <div className="mt-3 p-3 rounded-xl bg-[#f7f8fa] border border-[#ececed] flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap text-xs">
                      <span className="font-semibold text-[#1d1d1f]">Uploaded Documents:</span>
                      {docs.length === 0 ? (
                        <span className="text-[#86868b]">Awaiting candidate upload via support@scero.in link</span>
                      ) : (
                        docs.map(d => (
                          <button
                            key={d.id}
                            onClick={() => setInspectHireId(h.id)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-[#e5e5ea] hover:border-[#0064e0] text-[11px] text-[#1d1d1f]"
                          >
                            <FileText size={11} className="text-[#0064e0]" />
                            {d.slotLabel}
                            <span className={`w-1.5 h-1.5 rounded-full ${d.status === 'Verified' ? 'bg-[#1a7f4b]' : d.status === 'Needs Fix' ? 'bg-[#c0392b]' : 'bg-[#0064e0]'}`} />
                          </button>
                        ))
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[11px]">
                      <a href={candidatePortalUrl(h)} target="_blank" rel="noreferrer" className="text-[#0064e0] font-semibold hover:underline inline-flex items-center gap-1">
                        Candidate Upload Link <ExternalLink size={11} />
                      </a>
                      {h.currentStop >= 4 && (
                        <>
                          <span className="text-[#d2d2d7]">|</span>
                          <a href={bgvPortalUrl(h)} target="_blank" rel="noreferrer" className="text-[#7c3aed] font-semibold hover:underline inline-flex items-center gap-1">
                            Third-Party BGV Portal <ExternalLink size={11} />
                          </a>
                        </>
                      )}
                    </div>
                  </div>

                  {/* 12-Stop Mini Metro Progress Bar */}
                  <div className="mt-4 flex items-center gap-1 overflow-x-auto pb-1">
                    {stages.map(s => {
                      const done = h.completedStops?.includes(s.stop) || h.status === 'Clean Hire'
                      const current = h.currentStop === s.stop && h.status === 'In Progress'
                      const c = ONBOARDING_LINES[s.line].color
                      return (
                        <button
                          key={s.stop}
                          onClick={() => { setSelectedStop(s.stop); setSubTab('map') }}
                          title={`Stop ${s.stop}: ${s.title}`}
                          className="flex-1 min-w-[34px] flex flex-col items-center gap-1 group"
                        >
                          <div className="w-full h-2 rounded-full transition-all" style={{ background: done ? c : current ? c : '#ececed', opacity: done ? 1 : current ? 0.55 : 1 }} />
                          <span className={`text-[10px] font-semibold ${current ? 'text-[#1d1d1f]' : 'text-[#86868b]'}`}>{s.stop}</span>
                        </button>
                      )
                    })}
                  </div>

                  {/* Recent Logged Hand-offs */}
                  {(h.history || []).length > 0 && (
                    <div className="mt-3 pt-3 border-t border-[#f5f5f7] space-y-1">
                      {h.history.slice(0, 2).map((ev, i) => (
                        <div key={i} className="text-[11px] text-[#6e6e73] flex items-center gap-2">
                          <ShieldCheck size={12} className="text-[#1a7f4b] shrink-0" />
                          <strong className="text-[#1d1d1f]">{ev.action}</strong> — {ev.note} <span className="text-[#86868b]">({ev.actor} · {ev.ts})</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      )}

      {/* ===================== SUBTAB 4: AUTOMATED EMAILS OUTBOX (support@scero.in) ===================== */}
      {subTab === 'emails' && (
        <div className="space-y-3">
          <div className="card-plain bg-white rounded-2xl p-4 flex items-center justify-between gap-3 flex-wrap">
            <div className="text-xs text-[#515154]">
              Automated onboarding emails sent from <strong className="text-[#0064e0]">{hrCfg.senderEmail || 'support@scero.in'}</strong> · SMTP Server:{' '}
              <strong className={hrCfg.smtpEnabled && hrCfg.smtpHost ? 'text-[#1a7f4b]' : 'text-[#b76e00]'}>
                {hrCfg.smtpEnabled && hrCfg.smtpHost ? `${hrCfg.smtpHost}:${hrCfg.smtpPort} (Active)` : 'Standby (configure in Workflow design)'}
              </strong>
            </div>
            <button onClick={() => setSubTab('design')} className="btn-outline !py-1.5 !px-3 !text-xs">
              <Server size={12} /> Configure SMTP & BGV Server
            </button>
          </div>

          {!onboardingEmails.length ? (
            <Empty text="No automated onboarding emails dispatched yet." />
          ) : (
            onboardingEmails.map(em => (
              <div key={em.id} className="card-plain bg-white rounded-2xl p-4 flex items-start justify-between gap-4 flex-wrap">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`status-pill ${em.kind === 'bgv_partner' ? 'pill-amber' : em.kind === 'candidate_fix' ? 'pill-red' : 'pill-blue'}`}>
                      {em.kind === 'bgv_partner' ? 'Stop 4 · Third-Party BGV' : em.kind === 'candidate_fix' ? 'Stop 3→2 · Fix & Resubmit' : em.kind === 'bgv_result' ? 'Stop 5 · BGV Report' : 'Stop 2 · Candidate Docs'}
                    </span>
                    <span className="font-mono text-[11px] text-[#0064e0] font-semibold">{em.hireId}</span>
                    <span className={`status-pill ${em.status === 'SMTP Delivered' || em.status === 'Delivered' ? 'pill-green' : 'pill-amber'}`}>{em.status}</span>
                    {em.deliveryMode && <span className="chip">{em.deliveryMode}</span>}
                    <span className="text-[11px] text-[#86868b]">{new Date(em.sentAt).toLocaleString()}</span>
                  </div>
                  <div className="text-sm font-bold text-[#1d1d1f] mt-1.5">{em.subject}</div>
                  <div className="text-xs text-[#6e6e73] mt-0.5 space-x-3">
                    <span><strong>From:</strong> {em.from}</span>
                    <span><strong>To:</strong> {em.to}</span>
                    {em.cc && <span><strong>CC:</strong> {em.cc}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button onClick={() => setPreviewEmail(em)} className="btn-outline !py-1.5 !px-3 !text-xs">
                    <Eye size={12} /> View Email
                  </button>
                  {em.actionUrl && (
                    <a href={em.actionUrl} target="_blank" rel="noreferrer" className="btn-blue !py-1.5 !px-3 !text-xs">
                      {em.kind === 'bgv_partner' ? 'Open BGV Portal' : 'Open Upload Portal'} <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ===================== SLIDE-OVER DRAWER: CANDIDATE DOCUMENT VAULT & BGV EMAILS ===================== */}
      {inspectHire && (
        <>
          <div className="drill-overlay" onClick={() => setInspectHireId(null)} />
          <aside className="drill-panel scero-scroll !max-w-2xl">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-[#e5e5ea] sticky top-0 bg-white/95 backdrop-blur z-10">
              <div className="w-9 h-9 rounded-xl grad-brand flex items-center justify-center shrink-0"><FolderOpen size={16} className="text-white" /></div>
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wide text-[#86868b] font-semibold">
                  {inspectHire.id} · Stop {inspectHire.currentStop}/12
                </div>
                <div className="font-bold text-[#1d1d1f] truncate">{inspectHire.name} — Documents & Automated Emails</div>
              </div>
              <button onClick={() => setInspectHireId(null)} className="ml-auto text-[#86868b] hover:text-[#1d1d1f]"><X size={18} /></button>
            </div>

            <div className="p-5 space-y-6">
              {/* Candidate Document Upload Portal Link Card */}
              <div className="p-4 rounded-2xl bg-[#eef4ff] border border-[#c6dcf7] space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="text-xs font-bold text-[#0064e0] flex items-center gap-1.5">
                    <Mail size={14} /> Stop 2 · Candidate Document Upload Link (from {hrCfg.senderEmail || 'support@scero.in'})
                  </div>
                  <span className="text-[11px] text-[#515154]">Expires {inspectHire.linkExpiresAt}</span>
                </div>
                <div className="text-xs text-[#424245]">
                  Recipient: <strong>{inspectHire.personalEmail}</strong> — Candidate can upload documents directly via this secure link and files appear immediately below.
                </div>
                <div className="flex items-center gap-2 flex-wrap pt-1">
                  <a href={candidatePortalUrl(inspectHire)} target="_blank" rel="noreferrer" className="btn-blue !py-1.5 !px-3 !text-xs">
                    <ExternalLink size={12} /> Open Candidate Upload Portal
                  </a>
                  <button onClick={() => copyLink(candidatePortalUrl(inspectHire), 'Candidate upload link')} className="btn-outline !py-1.5 !px-3 !text-xs bg-white">
                    <Copy size={12} /> Copy Link
                  </button>
                  {!isAuditor && (
                    <button disabled={busy} onClick={() => sendDocEmail(inspectHire)} className="btn-outline !py-1.5 !px-3 !text-xs bg-white">
                      <Send size={12} className="text-[#0064e0]" /> Send Email from support@scero.in
                    </button>
                  )}
                </div>
              </div>

              {/* Stop 1 New Hire Request PDF Attachments (CV, JD & Additional PDFs) */}
              <div>
                <div className="flex items-center justify-between mb-2.5 flex-wrap gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#515154]">
                    Stop 1 · New Hire Request PDFs (CV, JD &amp; Supporting Files)
                  </h4>
                  {!isAuditor && (
                    <label className="btn-outline !py-1 !px-2.5 !text-[11px] cursor-pointer">
                      <Upload size={11} /> Add PDF
                      <input type="file" accept=".pdf,application/pdf" className="hidden" onChange={(e) => updateHireStop1Pdf(inspectHire, 'additionalFiles', e)} />
                    </label>
                  )}
                </div>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {[
                    { key: 'cvFile', label: 'Candidate CV / Resume (PDF)', file: inspectHire.cvFile, refText: inspectHire.cvRef },
                    { key: 'jdFile', label: 'Job Description (PDF)', file: inspectHire.jdFile, refText: inspectHire.jdRef },
                  ].map(item => (
                    <div key={item.key} className="card-plain bg-white rounded-xl p-3.5 flex flex-col justify-between gap-2.5">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-[#1d1d1f]">{item.label}</span>
                          <span className={`status-pill ${item.file ? 'pill-green' : 'pill-amber'}`}>
                            {item.file ? 'PDF Attached' : 'Ref Only'}
                          </span>
                        </div>
                        <div className="mt-1.5 text-xs text-[#1d1d1f] font-medium flex items-center gap-1.5 truncate">
                          <FileText size={12} className="text-[#0064e0] shrink-0" />
                          <span className="truncate">{item.file?.fileName || item.refText || 'No PDF uploaded yet'}</span>
                        </div>
                        {item.file && (
                          <div className="text-[10px] font-mono text-[#86868b] mt-0.5">
                            {formatBytes(item.file.fileSize)} · SHA-256: {(item.file.sha256 || '').slice(0, 16)}…
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {item.file?.dataUrl && (
                          <>
                            <button onClick={() => setPreviewDoc(item.file)} className="btn-outline !py-1 !px-2 !text-[11px]"><Eye size={11} /> Preview PDF</button>
                            <a href={item.file.dataUrl} download={item.file.fileName} className="btn-outline !py-1 !px-2 !text-[11px]"><Download size={11} /></a>
                          </>
                        )}
                        {!isAuditor && (
                          <label className="btn-outline !py-1 !px-2.5 !text-[11px] cursor-pointer ml-auto">
                            <Upload size={11} /> {item.file ? 'Replace PDF' : 'Upload PDF'}
                            <input type="file" accept=".pdf,application/pdf" className="hidden" onChange={(e) => updateHireStop1Pdf(inspectHire, item.key, e)} />
                          </label>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {(inspectHire.additionalFiles || []).length > 0 && (
                  <div className="mt-2.5 space-y-1.5">
                    {inspectHire.additionalFiles.map(af => (
                      <div key={af.id || af.fileName} className="card-plain bg-white rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText size={13} className="text-[#0064e0] shrink-0" />
                          <span className="font-medium text-[#1d1d1f] truncate">{af.fileName}</span>
                          <span className="text-[11px] text-[#86868b] shrink-0">({formatBytes(af.fileSize)})</span>
                        </div>
                        {af.dataUrl && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button onClick={() => setPreviewDoc(af)} className="btn-outline !py-1 !px-2 !text-[11px]"><Eye size={11} /> Preview</button>
                            <a href={af.dataUrl} download={af.fileName} className="btn-outline !py-1 !px-2 !text-[11px]"><Download size={11} /></a>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Required Document Vault */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#515154]">
                    Candidate Document Vault ({(inspectHire.documents || []).length}/{REQUIRED_ONBOARDING_DOCS.length} uploaded)
                  </h4>
                  {inspectHire.documentsSubmittedAt && (
                    <span className="status-pill pill-green">Packet Submitted</span>
                  )}
                </div>
                <div className="space-y-2.5">
                  {REQUIRED_ONBOARDING_DOCS.map(slot => {
                    const doc = (inspectHire.documents || []).find(d => d.slotId === slot.id)
                    return (
                      <div key={slot.id} className="card-plain bg-white rounded-xl p-3.5">
                        <div className="flex items-start justify-between gap-3 flex-wrap">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-bold text-[#1d1d1f]">{slot.label}</span>
                              <span className={`status-pill ${!doc ? 'pill-amber' : doc.status === 'Verified' ? 'pill-green' : doc.status === 'Needs Fix' ? 'pill-red' : 'pill-blue'}`}>
                                {doc ? doc.status : 'Awaiting Upload'}
                              </span>
                            </div>
                            {doc ? (
                              <div className="mt-1.5 space-y-0.5">
                                <div className="text-xs text-[#1d1d1f] font-medium flex items-center gap-1.5">
                                  <FileText size={12} className="text-[#0064e0]" /> {doc.fileName} <span className="text-[#86868b]">({formatBytes(doc.fileSize)})</span>
                                </div>
                                <div className="text-[10px] font-mono text-[#86868b]">SHA-256: {(doc.sha256 || '').slice(0, 32)}…</div>
                                <div className="text-[11px] text-[#6e6e73]">By {doc.uploadedBy} · {doc.uploadedAt}{doc.note ? ` · ${doc.note}` : ''}</div>
                              </div>
                            ) : (
                              <div className="text-[11px] text-[#86868b] mt-1">{slot.hint}</div>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                            {doc?.dataUrl && (
                              <>
                                <button onClick={() => setPreviewDoc(doc)} className="btn-outline !py-1 !px-2 !text-[11px]"><Eye size={11} /> Preview</button>
                                <a href={doc.dataUrl} download={doc.fileName} className="btn-outline !py-1 !px-2 !text-[11px]"><Download size={11} /></a>
                              </>
                            )}
                            {!isAuditor && doc && doc.status !== 'Verified' && (
                              <button disabled={busy} onClick={() => reviewDoc(inspectHire, doc, 'Verified')} className="btn-outline !py-1 !px-2.5 !text-[11px] !text-[#1a7f4b]">
                                <CheckCircle2 size={11} /> Verify
                              </button>
                            )}
                            {!isAuditor && doc && (
                              <button disabled={busy} onClick={() => reviewDoc(inspectHire, doc, 'Needs Fix')} className="btn-outline !py-1 !px-2.5 !text-[11px] !text-[#c0392b]">
                                Flag Fix
                              </button>
                            )}
                            {!isAuditor && (
                              <label className="btn-outline !py-1 !px-2.5 !text-[11px] cursor-pointer">
                                <Upload size={11} /> {doc ? 'Replace' : 'Upload'}
                                <input type="file" className="hidden" onChange={(e) => { if (e.target.files?.[0]) uploadDocFromHr(inspectHire, slot, e.target.files[0]); e.target.value = '' }} />
                              </label>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Third-Party BGV Partner Dispatch Card */}
              <div className="p-4 rounded-2xl bg-[#f7f8fa] border border-[#e5e5ea] space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="text-xs font-bold text-[#1d1d1f] flex items-center gap-1.5">
                    <Building2 size={14} className="text-[#7c3aed]" /> Stop 4 · Third-Party Background Check Team
                  </div>
                  <span className={`status-pill ${inspectHire.bgvReport?.status === 'Clear' ? 'pill-green' : inspectHire.bgvReport?.status === 'Adverse' ? 'pill-red' : inspectHire.bgvReport?.status === 'Dispatched' ? 'pill-blue' : 'pill-amber'}`}>
                    {inspectHire.bgvReport?.status || 'Not Sent'}
                  </span>
                </div>
                <div className="text-xs text-[#515154]">
                  Partner: <strong>{inspectHire.bgvReport?.partnerName || hrCfg.bgvPartnerName}</strong> ({inspectHire.bgvReport?.partnerEmail || hrCfg.bgvPartnerEmail})
                  {inspectHire.bgvReport?.reportRef && <> · Ref: <span className="font-mono">{inspectHire.bgvReport.reportRef}</span></>}
                </div>
                {inspectHire.bgvReport?.summary && (
                  <div className="text-xs text-[#1d1d1f] p-2.5 rounded-lg bg-white border border-[#e5e5ea]">
                    <strong>BGV Verdict Summary:</strong> {inspectHire.bgvReport.summary}
                  </div>
                )}
                <div className="flex items-center gap-2 flex-wrap pt-1">
                  {!isAuditor && (
                    <button disabled={busy} onClick={() => sendBgvEmail(inspectHire)} className="btn-blue !py-1.5 !px-3 !text-xs">
                      <Send size={12} /> {inspectHire.bgvReport?.status === 'Not Sent' ? 'Send Email to BGV Team' : 'Resend BGV Email'}
                    </button>
                  )}
                  <a href={bgvPortalUrl(inspectHire)} target="_blank" rel="noreferrer" className="btn-outline !py-1.5 !px-3 !text-xs bg-white">
                    <ExternalLink size={12} /> Open Third-Party BGV Portal
                  </a>
                  <button onClick={() => copyLink(bgvPortalUrl(inspectHire), 'BGV partner link')} className="btn-outline !py-1.5 !px-3 !text-xs bg-white">
                    <Copy size={12} /> Copy BGV Link
                  </button>
                </div>
              </div>

              {/* Candidate Automated Email History */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#515154] mb-2.5">
                  Automated Emails Dispatched ({onboardingEmails.filter(e => e.hireId === inspectHire.id).length})
                </h4>
                <div className="space-y-2">
                  {onboardingEmails.filter(e => e.hireId === inspectHire.id).length === 0 ? (
                    <div className="text-xs text-[#86868b] p-3 rounded-xl bg-[#f7f8fa]">
                      No automated emails sent yet for this candidate. Advance to Stop 2 or click &ldquo;Send Email from support@scero.in&rdquo; above.
                    </div>
                  ) : (
                    onboardingEmails.filter(e => e.hireId === inspectHire.id).map(em => (
                      <div key={em.id} className="p-3 rounded-xl bg-white border border-[#e5e5ea] flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#1d1d1f] truncate">{em.subject}</div>
                          <div className="text-[11px] text-[#6e6e73]">From {em.from} → {em.to}</div>
                        </div>
                        <button onClick={() => setPreviewEmail(em)} className="btn-outline !py-1 !px-2.5 !text-[11px] shrink-0">
                          <Eye size={11} /> Preview
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </aside>
        </>
      )}

      {/* MODAL: EMAIL PREVIEW */}
      {previewEmail && (
        <Modal
          wide
          title={`Automated Email · ${previewEmail.id}`}
          onClose={() => setPreviewEmail(null)}
          footer={
            <>
              {previewEmail.actionUrl && (
                <a href={previewEmail.actionUrl} target="_blank" rel="noreferrer" className="btn-blue !py-2 !text-xs">
                  {previewEmail.actionLabel || 'Open Portal Link'} <ExternalLink size={12} />
                </a>
              )}
              <button onClick={() => setPreviewEmail(null)} className="btn-outline !py-2 !text-xs">Close</button>
            </>
          }
        >
          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[#f7f8fa] border border-[#e5e5ea] space-y-1.5">
              <div><span className="text-[#86868b] font-semibold">From:</span> <strong className="text-[#0064e0]">{previewEmail.from}</strong></div>
              <div><span className="text-[#86868b] font-semibold">To:</span> <strong className="text-[#1d1d1f]">{previewEmail.to}</strong></div>
              {previewEmail.cc && <div><span className="text-[#86868b] font-semibold">CC:</span> {previewEmail.cc}</div>}
              <div><span className="text-[#86868b] font-semibold">Subject:</span> <strong className="text-[#1d1d1f]">{previewEmail.subject}</strong></div>
              <div><span className="text-[#86868b] font-semibold">Sent:</span> {new Date(previewEmail.sentAt).toLocaleString()} · <span className="text-[#1a7f4b] font-semibold">{previewEmail.status}</span></div>
            </div>
            <pre className="p-4 rounded-xl bg-white border border-[#e5e5ea] whitespace-pre-wrap font-sans text-xs text-[#1d1d1f] leading-relaxed">
              {previewEmail.body}
            </pre>
            {previewEmail.attachments?.length > 0 && (
              <div className="p-3 rounded-xl bg-[#f7f8fa] border border-[#e5e5ea]">
                <div className="font-semibold text-[#515154] mb-1.5">Attached Document Manifest ({previewEmail.attachments.length}):</div>
                <div className="space-y-1">
                  {previewEmail.attachments.map((a, i) => (
                    <div key={i} className="text-[11px] flex items-center gap-2">
                      <FileText size={12} className="text-[#0064e0]" />
                      <span className="font-medium text-[#1d1d1f]">{a.fileName}</span>
                      <span className="text-[#86868b]">({a.slotLabel})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* MODAL: FILE PREVIEW */}
      {previewDoc && (
        <Modal wide title={previewDoc.fileName} onClose={() => setPreviewDoc(null)} footer={<button onClick={() => setPreviewDoc(null)} className="btn-outline !py-2 !text-xs">Close</button>}>
          <div className="bg-[#f5f5f7] p-3 rounded-xl">
            {previewDoc.mimeType?.startsWith('image/') ? (
              <img src={previewDoc.dataUrl} alt={previewDoc.fileName} className="max-w-full max-h-[60vh] rounded-lg mx-auto" />
            ) : previewDoc.mimeType === 'application/pdf' ? (
              <iframe src={previewDoc.dataUrl} title={previewDoc.fileName} className="w-full h-[55vh] rounded-lg bg-white border border-[#e5e5ea]" />
            ) : (
              <pre className="text-xs bg-white p-4 rounded-lg border border-[#e5e5ea] whitespace-pre-wrap font-mono text-[#1d1d1f]">
                {previewDoc.dataUrl?.startsWith('data:text/plain;base64,') ? decodeURIComponent(escape(atob(previewDoc.dataUrl.split(',')[1]))) : 'File preview available via download.'}
              </pre>
            )}
          </div>
        </Modal>
      )}

      {/* MODAL: NEW HIRE REQUEST */}
      {showNewHire && (
        <Modal
          wide
          title="New Hire Request · Stop 1 of 12"
          onClose={() => setShowNewHire(false)}
          footer={
            <>
              <button onClick={() => setShowNewHire(false)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={createNewHire} className="btn-blue !py-2 !text-sm"><Plus size={14} /> Create Reference</button>
            </>
          }
        >
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Candidate Full Name*"><input className="field" placeholder="e.g. Aarav Deshpande" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Personal Email* (Receives support@scero.in link)"><input className="field" type="email" placeholder="candidate@email.com" value={form.personalEmail} onChange={e => setForm({ ...form, personalEmail: e.target.value })} /></Field>
            <Field label="Job Title*"><input className="field" placeholder="e.g. Senior Backend Engineer" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></Field>
            <Field label="Department"><select className="field" value={form.department} onChange={e => setForm({ ...form, department: e.target.value })}>{HR_DEPARTMENTS.map(d => <option key={d}>{d}</option>)}</select></Field>
            <Field label="Reporting Manager">
              <select className="field" value={form.managerId} onChange={e => setForm({ ...form, managerId: e.target.value })}>
                {data.employees.map(e => <option key={e.id} value={e.id}>{e.name} ({e.role})</option>)}
              </select>
            </Field>
            <Field label="Target Start Date"><input type="date" className="field" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} /></Field>
            <Field label="Work Location"><input className="field" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} /></Field>
            <Field label="Annual Base Compensation (USD)"><input type="number" className="field" value={form.salary} onChange={e => setForm({ ...form, salary: Number(e.target.value) })} /></Field>
            {/* Upload Candidate CV as PDF */}
            <Field label="Upload Candidate CV / Resume (PDF)">
              <div className="space-y-2">
                <label className="flex items-center justify-between gap-2.5 p-3 rounded-xl border border-dashed border-[#0064e0]/50 bg-[#eef4ff]/60 hover:bg-[#eef4ff] transition cursor-pointer">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Upload size={15} className="text-[#0064e0] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#1d1d1f] truncate">
                        {form.cvFile ? form.cvFile.fileName : 'Upload CV as PDF (.pdf)'}
                      </div>
                      <div className="text-[11px] text-[#6e6e73]">
                        {form.cvFile ? `${formatBytes(form.cvFile.fileSize)} · SHA-256 verified` : 'PDF only · max 5 MB'}
                      </div>
                    </div>
                  </div>
                  <span className="btn-outline !py-1 !px-2.5 !text-[11px] bg-white shrink-0">{form.cvFile ? 'Replace' : 'Choose PDF'}</span>
                  <input type="file" accept=".pdf,application/pdf" className="hidden" onChange={(e) => handleNewHirePdf('cvFile', e)} />
                </label>
                {form.cvFile && (
                  <div className="flex items-center gap-2 text-[11px]">
                    <button type="button" onClick={() => setPreviewDoc(form.cvFile)} className="text-[#0064e0] font-semibold hover:underline inline-flex items-center gap-1"><Eye size={11} /> Preview PDF</button>
                    <button type="button" onClick={() => setForm(f => ({ ...f, cvFile: null, cvRef: '' }))} className="text-[#c0392b] font-semibold hover:underline">Remove</button>
                  </div>
                )}
              </div>
            </Field>

            {/* Upload Job Description as PDF */}
            <Field label="Upload Job Description (PDF)">
              <div className="space-y-2">
                <label className="flex items-center justify-between gap-2.5 p-3 rounded-xl border border-dashed border-[#0064e0]/50 bg-[#eef4ff]/60 hover:bg-[#eef4ff] transition cursor-pointer">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Upload size={15} className="text-[#0064e0] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#1d1d1f] truncate">
                        {form.jdFile ? form.jdFile.fileName : 'Upload Job Description as PDF (.pdf)'}
                      </div>
                      <div className="text-[11px] text-[#6e6e73]">
                        {form.jdFile ? `${formatBytes(form.jdFile.fileSize)} · SHA-256 verified` : 'PDF only · max 5 MB'}
                      </div>
                    </div>
                  </div>
                  <span className="btn-outline !py-1 !px-2.5 !text-[11px] bg-white shrink-0">{form.jdFile ? 'Replace' : 'Choose PDF'}</span>
                  <input type="file" accept=".pdf,application/pdf" className="hidden" onChange={(e) => handleNewHirePdf('jdFile', e)} />
                </label>
                {form.jdFile && (
                  <div className="flex items-center gap-2 text-[11px]">
                    <button type="button" onClick={() => setPreviewDoc(form.jdFile)} className="text-[#0064e0] font-semibold hover:underline inline-flex items-center gap-1"><Eye size={11} /> Preview PDF</button>
                    <button type="button" onClick={() => setForm(f => ({ ...f, jdFile: null, jdRef: '' }))} className="text-[#c0392b] font-semibold hover:underline">Remove</button>
                  </div>
                )}
              </div>
            </Field>

            {/* Upload Additional Supporting PDFs */}
            <Field label="Additional Onboarding PDFs (Optional — Offer Draft, Approval, Supporting Docs)" className="sm:col-span-2">
              <div className="space-y-2">
                <label className="flex items-center justify-between gap-2.5 p-3 rounded-xl border border-dashed border-[#d2d2d7] bg-[#f7f8fa] hover:bg-[#eef4ff]/60 hover:border-[#0064e0]/50 transition cursor-pointer">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText size={15} className="text-[#0064e0] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#1d1d1f]">Attach one or more PDF files</div>
                      <div className="text-[11px] text-[#6e6e73]">All uploaded PDFs are SHA-256 fingerprinted and stored in the hire&apos;s Document Vault</div>
                    </div>
                  </div>
                  <span className="btn-outline !py-1 !px-2.5 !text-[11px] bg-white shrink-0">Add PDFs</span>
                  <input type="file" multiple accept=".pdf,application/pdf" className="hidden" onChange={(e) => handleNewHirePdf('additionalFiles', e)} />
                </label>
                {(form.additionalFiles || []).length > 0 && (
                  <div className="space-y-1.5">
                    {form.additionalFiles.map(af => (
                      <div key={af.id} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-[#e5e5ea] text-xs">
                        <span className="flex items-center gap-2 min-w-0">
                          <FileText size={13} className="text-[#0064e0] shrink-0" />
                          <span className="font-medium text-[#1d1d1f] truncate">{af.fileName}</span>
                          <span className="text-[11px] text-[#86868b] shrink-0">({formatBytes(af.fileSize)})</span>
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <button type="button" onClick={() => setPreviewDoc(af)} className="text-[#0064e0] font-semibold hover:underline text-[11px]">Preview</button>
                          <button type="button" onClick={() => setForm(f => ({ ...f, additionalFiles: f.additionalFiles.filter(x => x.id !== af.id) }))} className="text-[#c0392b] font-semibold hover:underline text-[11px]">Remove</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Field>
          </div>
        </Modal>
      )}

      {/* MODAL: EDIT STAGE TEMPLATE */}
      {editStage && (
        <Modal
          wide
          title={`Configure Stop ${editStage.stop}: ${editStage.title}`}
          onClose={() => setEditStage(null)}
          footer={
            <>
              <button onClick={() => setEditStage(null)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={saveStageTemplate} className="btn-blue !py-2 !text-sm">Save Template</button>
            </>
          }
        >
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Stage Owner"><input className="field" value={editStage.owner} onChange={e => setEditStage({ ...editStage, owner: e.target.value })} /></Field>
              <Field label="SLA Target"><input className="field" value={editStage.sla} onChange={e => setEditStage({ ...editStage, sla: e.target.value })} /></Field>
            </div>
            <Field label="Starts When"><input className="field" value={editStage.startsWhen} onChange={e => setEditStage({ ...editStage, startsWhen: e.target.value })} /></Field>
            <Field label="Action Items (one per line)"><textarea className="field !h-24 resize-none" value={editStage.actionItemsText} onChange={e => setEditStage({ ...editStage, actionItemsText: e.target.value })} /></Field>
            <Field label="Automation Rules (one per line)"><textarea className="field !h-24 resize-none" value={editStage.automationText} onChange={e => setEditStage({ ...editStage, automationText: e.target.value })} /></Field>
            <Field label="If It Stalls (Escalation Policy)"><input className="field" value={editStage.ifStalls} onChange={e => setEditStage({ ...editStage, ifStalls: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
    </div>
  )
}
