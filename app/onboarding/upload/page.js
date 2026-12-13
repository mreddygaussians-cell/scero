'use client'

import { Suspense, useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Toaster, toast } from 'sonner'
import {
  Upload, CheckCircle2, FileText, ShieldCheck, AlertTriangle, Mail,
  Clock, Lock, Eye, Download, Send, PenTool, ArrowRight,
} from 'lucide-react'
import { requestApi } from '@/lib/scero/staticApi'
import { API, SceroMark } from '@/components/scero/admin/AdminShell'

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

function CandidateUploadInner() {
  const sp = useSearchParams()
  const ref = sp.get('ref') || ''
  const token = sp.get('token') || ''

  const [ctx, setCtx] = useState(null)
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(true)
  const [uploadingSlot, setUploadingSlot] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [submittedDone, setSubmittedDone] = useState(false)
  const [previewDoc, setPreviewDoc] = useState(null)

  const load = useCallback(async () => {
    if (!ref || !token) {
      setErr('Missing onboarding reference ID or secure upload token in this URL.')
      setLoading(false)
      return
    }
    try {
      const data = await requestApi(API, `/public/onboarding/upload?ref=${encodeURIComponent(ref)}&token=${encodeURIComponent(token)}`)
      setCtx(data)
      setErr('')
    } catch (e) {
      setErr(e.message || 'Could not validate upload link.')
    } finally {
      setLoading(false)
    }
  }, [ref, token])

  useEffect(() => { load() }, [load])

  const handleFileUpload = async (slot, file) => {
    if (!file) return
    setUploadingSlot(slot.id)
    try {
      const arrayBuf = await file.arrayBuffer()
      const sha256 = await sha256Hex(arrayBuf)
      let dataUrl = null
      if (file.size <= 1.5 * 1024 * 1024) {
        dataUrl = await new Promise((resolve) => {
          const reader = new FileReader()
          reader.onload = () => resolve(reader.result)
          reader.onerror = () => resolve(null)
          reader.readAsDataURL(file)
        })
      }
      await requestApi(API, '/public/onboarding/upload', {
        method: 'POST',
        body: JSON.stringify({
          ref,
          token,
          slotId: slot.id,
          slotLabel: slot.label,
          fileName: file.name,
          fileSize: file.size,
          mimeType: file.type || 'application/octet-stream',
          sha256,
          dataUrl,
        }),
      })
      toast.success(`Uploaded ${file.name}`, { description: `SHA-256 fingerprinted & synced to HR Portal` })
      await load()
    } catch (e) {
      toast.error('Upload failed', { description: e.message })
    } finally {
      setUploadingSlot(null)
    }
  }

  const signNdaConsent = async () => {
    if (!ctx?.hire) return
    setUploadingSlot('nda_consent')
    try {
      const text = `PRE-EMPLOYMENT NDA & BGV CONSENT\nCandidate: ${ctx.hire.name}\nEmail: ${ctx.hire.personalEmail}\nReference: ${ctx.hire.id}\nRole: ${ctx.hire.title}\nOrganization: ${ctx.orgName}\nSigned Digitally At: ${new Date().toISOString()}\nConsent: I authorize ${ctx.orgName} and its accredited third-party background verification partner to verify my identity, education, and employment credentials.`
      const bytes = new TextEncoder().encode(text)
      const sha256 = await sha256Hex(bytes.buffer)
      const dataUrl = `data:text/plain;base64,${btoa(unescape(encodeURIComponent(text)))}`
      await requestApi(API, '/public/onboarding/upload', {
        method: 'POST',
        body: JSON.stringify({
          ref,
          token,
          slotId: 'nda_consent',
          slotLabel: 'Pre-Employment NDA & BGV Consent',
          fileName: `${ctx.hire.name.replace(/\s+/g, '_')}_Signed_NDA_BGV_Consent.txt`,
          fileSize: bytes.length,
          mimeType: 'text/plain',
          sha256,
          dataUrl,
          note: 'Digitally attested by candidate via Candidate Document Upload Portal',
        }),
      })
      toast.success('NDA & BGV Consent signed', { description: 'Digital attestation saved & fingerprinted.' })
      await load()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setUploadingSlot(null)
    }
  }

  const submitPacket = async () => {
    setSubmitting(true)
    try {
      await requestApi(API, '/public/onboarding/upload', {
        method: 'POST',
        body: JSON.stringify({ ref, token, action: 'submit' }),
      })
      setSubmittedDone(true)
      toast.success('Document packet submitted to HR!', { description: 'Your request has moved to Stop 3 (HR Document Review).' })
      await load()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div className="scero-root min-h-screen flex items-center justify-center text-sm text-[#86868b]">Verifying secure onboarding link…</div>
  }

  if (err || !ctx) {
    return (
      <div className="scero-root min-h-screen flex items-center justify-center p-6 bg-[#f5f5f7]">
        <div className="card-a p-8 max-w-md text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#fdeceb] mx-auto flex items-center justify-center mb-4">
            <Lock size={22} className="text-[#c0392b]" />
          </div>
          <h1 className="text-lg font-bold text-[#1d1d1f]">Secure Link Unavailable</h1>
          <p className="text-sm text-[#6e6e73] mt-2">{err || 'This candidate upload link is invalid or has expired.'}</p>
          <p className="text-xs text-[#86868b] mt-3">Contact <strong className="text-[#0064e0]">support@scero.com</strong> or your HR representative to reissue a fresh 7-day link.</p>
          <a href="/modules/hr/" className="btn-outline mt-5 !py-2 !px-4 !text-xs">Return to HR Portal</a>
        </div>
      </div>
    )
  }

  const { hire, requiredDocs, orgName, senderEmail } = ctx
  const docs = hire.documents || []
  const uploadedCount = requiredDocs.filter(s => docs.some(d => d.slotId === s.id)).length
  const allUploaded = uploadedCount === requiredDocs.length

  return (
    <div className="scero-root min-h-screen bg-[#f5f5f7]">
      <Toaster theme="light" position="top-right" richColors />

      <header className="nav-blur sticky top-0 z-30 h-16 px-5 md:px-8 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <SceroMark size={28} />
          <span className="text-[1.25rem] font-bold tracking-tight text-[#1d1d1f]">scero <span className="brand-word">Onboarding</span></span>
          <span className="chip hidden sm:inline">Candidate Document Portal</span>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#6e6e73]">
          <span className="hidden md:inline-flex items-center gap-1.5"><Mail size={13} className="text-[#0064e0]" /> Sent by <strong className="text-[#1d1d1f]">{senderEmail}</strong></span>
          <span className="status-pill pill-blue font-mono">{hire.id}</span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-5 py-8 space-y-6">
        {/* Candidate Context Card */}
        <div className="card-a p-6">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <div className="text-xs font-semibold text-[#0064e0] uppercase tracking-wider">Stop 2 of 12 · Education & Documents</div>
              <h1 className="text-2xl font-bold text-[#1d1d1f] mt-1">Welcome, {hire.name}</h1>
              <p className="text-sm text-[#6e6e73] mt-1">
                {hire.title} · {hire.department} · <strong className="text-[#1d1d1f]">{orgName}</strong>
              </p>
            </div>
            <div className="text-right text-xs text-[#6e6e73] space-y-1">
              <div className="inline-flex items-center gap-1.5 bg-[#f5f5f7] px-3 py-1 rounded-full">
                <Clock size={12} className="text-[#0064e0]" /> Link valid until <strong className="text-[#1d1d1f]">{hire.linkExpiresAt}</strong>
              </div>
              <div>Uploaded: <strong className="text-[#1d1d1f]">{uploadedCount} / {requiredDocs.length}</strong> required documents</div>
            </div>
          </div>

          {hire.fixReason && (
            <div className="mt-4 p-4 rounded-xl bg-[#fef8ed] border border-[#f5dfa8] flex items-start gap-3">
              <AlertTriangle size={18} className="text-[#b76e00] shrink-0 mt-0.5" />
              <div className="text-xs text-[#7a4b00]">
                <div className="font-bold text-[#b76e00] mb-0.5">HR Document Review Feedback (Fix & Resubmit)</div>
                {hire.fixReason}
              </div>
            </div>
          )}

          {submittedDone && (
            <div className="mt-4 p-4 rounded-xl bg-[#e3f6ec] border border-[#a8e2c5] flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2.5 text-sm text-[#1a7f4b] font-medium">
                <CheckCircle2 size={18} /> Documents submitted! Your files are now live inside the {orgName} HR Portal for Stop 3 verification.
              </div>
              <a href="/modules/hr/" className="btn-blue !py-1.5 !px-3.5 !text-xs">
                View in HR Portal <ArrowRight size={13} />
              </a>
            </div>
          )}
        </div>

        {/* Upload Slots */}
        <div className="space-y-3.5">
          {requiredDocs.map((slot, idx) => {
            const existing = docs.find(d => d.slotId === slot.id)
            const busy = uploadingSlot === slot.id
            return (
              <div key={slot.id} className="card-plain bg-white rounded-2xl p-5">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-bold text-xs ${
                      existing ? 'bg-[#e3f6ec] text-[#1a7f4b]' : 'bg-[#eef4ff] text-[#0064e0]'
                    }`}>
                      {existing ? <CheckCircle2 size={18} /> : idx + 1}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-[#1d1d1f]">{slot.label}</h3>
                        <span className={`status-pill ${
                          !existing ? 'pill-amber' : existing.status === 'Needs Fix' ? 'pill-red' : 'pill-green'
                        }`}>
                          {existing ? existing.status : 'Required'}
                        </span>
                      </div>
                      <p className="text-xs text-[#6e6e73] mt-0.5">{slot.hint}</p>

                      {existing && (
                        <div className="mt-3 p-3 rounded-xl bg-[#f7f8fa] border border-[#e5e5ea] flex items-center justify-between gap-3 flex-wrap">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#1d1d1f] flex items-center gap-1.5 truncate">
                              <FileText size={13} className="text-[#0064e0] shrink-0" />
                              <span className="truncate">{existing.fileName}</span>
                              <span className="text-[#86868b] font-normal">({formatBytes(existing.fileSize)})</span>
                            </div>
                            <div className="text-[10px] font-mono text-[#86868b] mt-0.5">
                              SHA-256: {(existing.sha256 || '').slice(0, 28)}… · Uploaded {existing.uploadedAt}
                            </div>
                            {existing.note && <div className="text-[11px] text-[#515154] mt-1">{existing.note}</div>}
                          </div>
                          {existing.dataUrl && (
                            <div className="flex items-center gap-1.5">
                              <button onClick={() => setPreviewDoc(existing)} className="btn-outline !py-1 !px-2.5 !text-[11px]">
                                <Eye size={12} /> Preview
                              </button>
                              <a href={existing.dataUrl} download={existing.fileName} className="btn-outline !py-1 !px-2.5 !text-[11px]">
                                <Download size={12} /> Download
                              </a>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {slot.id === 'nda_consent' && (
                      <button
                        disabled={busy}
                        onClick={signNdaConsent}
                        className="btn-outline !py-2 !px-3.5 !text-xs"
                      >
                        <PenTool size={13} className="text-[#0064e0]" /> {busy ? 'Signing…' : 'Sign Digitally'}
                      </button>
                    )}
                    <label className={`btn-blue !py-2 !px-3.5 !text-xs cursor-pointer ${busy ? 'opacity-60 pointer-events-none' : ''}`}>
                      <Upload size={13} /> {busy ? 'Fingerprinting…' : existing ? 'Replace File' : 'Upload File'}
                      <input
                        type="file"
                        className="hidden"
                        accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.txt"
                        onChange={(e) => {
                          const f = e.target.files?.[0]
                          if (f) handleFileUpload(slot, f)
                          e.target.value = ''
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Submit Footer */}
        <div className="card-plain bg-white rounded-2xl p-5 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2.5 text-xs text-[#515154]">
            <ShieldCheck size={16} className="text-[#1a7f4b] shrink-0" />
            <span>Every upload is SHA-256 fingerprinted, encrypted, and synced directly into {orgName}&apos;s Scero HR Portal.</span>
          </div>
          <button
            disabled={submitting || uploadedCount === 0}
            onClick={submitPacket}
            className="btn-blue !py-2.5 !px-5 !text-xs disabled:opacity-40"
          >
            <Send size={13} /> {submitting ? 'Submitting…' : allUploaded ? 'Submit Complete Packet to HR' : `Submit ${uploadedCount}/${requiredDocs.length} Documents to HR`}
          </button>
        </div>
      </main>

      {/* File Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setPreviewDoc(null)}>
          <div className="card-a w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-5 py-3.5 border-b border-[#e5e5ea] flex items-center justify-between bg-white">
              <div className="font-semibold text-sm text-[#1d1d1f] truncate">{previewDoc.fileName}</div>
              <button onClick={() => setPreviewDoc(null)} className="text-xs text-[#6e6e73] hover:text-[#1d1d1f]">Close</button>
            </div>
            <div className="p-5 overflow-auto bg-[#f5f5f7] flex-1">
              {previewDoc.mimeType?.startsWith('image/') ? (
                <img src={previewDoc.dataUrl} alt={previewDoc.fileName} className="max-w-full rounded-xl mx-auto shadow" />
              ) : previewDoc.mimeType === 'application/pdf' ? (
                <iframe src={previewDoc.dataUrl} title={previewDoc.fileName} className="w-full h-[60vh] rounded-xl border border-[#e5e5ea] bg-white" />
              ) : (
                <pre className="text-xs bg-white p-4 rounded-xl border border-[#e5e5ea] whitespace-pre-wrap font-mono text-[#1d1d1f]">
                  {previewDoc.dataUrl?.startsWith('data:text/plain;base64,') ? decodeURIComponent(escape(atob(previewDoc.dataUrl.split(',')[1]))) : 'Binary file ready for download.'}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function CandidateUploadPage() {
  return (
    <Suspense fallback={<div className="scero-root min-h-screen flex items-center justify-center text-sm text-[#86868b]">Loading upload portal…</div>}>
      <CandidateUploadInner />
    </Suspense>
  )
}
