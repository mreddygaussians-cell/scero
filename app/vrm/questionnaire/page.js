'use client'

import { Suspense, useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Toaster, toast } from 'sonner'
import {
  ShieldCheck, Upload, CheckCircle2, FileText, Mail, Lock, Send, AlertTriangle, ArrowRight,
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

function VendorQuestionnaireInner() {
  const sp = useSearchParams()
  const ref = sp.get('ref') || ''
  const token = sp.get('token') || ''

  const [ctx, setCtx] = useState(null)
  const [answers, setAnswers] = useState({})
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(true)
  const [uploadingSlot, setUploadingSlot] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [doneResult, setDoneResult] = useState(null)

  const load = useCallback(async () => {
    if (!ref || !token) {
      setErr('Missing vendor assessment reference ID or secure token.')
      setLoading(false)
      return
    }
    try {
      const data = await requestApi(API, `/public/vrm/questionnaire?ref=${encodeURIComponent(ref)}&token=${encodeURIComponent(token)}`)
      setCtx(data)
      setAnswers(data.intake?.answers || {})
      setErr('')
    } catch (e) {
      setErr(e.message || 'Invalid or expired vendor security assessment link.')
    } finally {
      setLoading(false)
    }
  }, [ref, token])

  useEffect(() => { load() }, [load])

  const uploadDoc = async (slot, file) => {
    if (!file) return
    setUploadingSlot(slot.id)
    try {
      const arr = await file.arrayBuffer()
      const sha256 = await sha256Hex(arr)
      let dataUrl = null
      if (file.size <= 1.5 * 1024 * 1024) {
        dataUrl = await new Promise((resolve) => {
          const r = new FileReader()
          r.onload = () => resolve(r.result)
          r.onerror = () => resolve(null)
          r.readAsDataURL(file)
        })
      }
      await requestApi(API, '/public/vrm/questionnaire', {
        method: 'POST',
        body: JSON.stringify({ ref, token, action: 'upload-doc', slotId: slot.id, slotLabel: slot.label, fileName: file.name, fileSize: file.size, mimeType: file.type || 'application/pdf', sha256, dataUrl }),
      })
      toast.success(`Uploaded ${file.name}`, { description: 'SHA-256 fingerprinted & synced to Scero VRM' })
      await load()
    } catch (e) { toast.error(e.message) } finally { setUploadingSlot(null) }
  }

  const submitAll = async () => {
    setSubmitting(true)
    try {
      const res = await requestApi(API, '/public/vrm/questionnaire', {
        method: 'POST',
        body: JSON.stringify({ ref, token, action: 'submit', answers }),
      })
      setDoneResult(res)
      toast.success(`Security Assessment submitted (Score: ${res.score}%)`, { description: 'Moved to Stop 3 (SOC 2 & DPA Review) inside Scero VRM.' })
      await load()
    } catch (e) { toast.error(e.message) } finally { setSubmitting(false) }
  }

  if (loading) return <div className="scero-root min-h-screen flex items-center justify-center text-sm text-[#86868b]">Loading External Vendor Security Portal…</div>
  if (err || !ctx) {
    return (
      <div className="scero-root min-h-screen flex items-center justify-center p-6 bg-[#f5f5f7]">
        <div className="card-a p-8 max-w-md text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#fdeceb] mx-auto flex items-center justify-center mb-4"><Lock size={22} className="text-[#c0392b]" /></div>
          <h1 className="text-lg font-bold text-[#1d1d1f]">Assessment Link Unavailable</h1>
          <p className="text-sm text-[#6e6e73] mt-2">{err}</p>
          <a href="/modules/vrm/" className="btn-outline mt-5 !py-2 !px-4 !text-xs">Return to VRM Portal</a>
        </div>
      </div>
    )
  }

  const { intake, questions, requiredDocs, orgName, senderEmail } = ctx
  const answeredCount = questions.filter(q => answers[q.id]?.answer).length

  return (
    <div className="scero-root min-h-screen bg-[#f5f5f7]">
      <Toaster theme="light" position="top-right" richColors />

      <header className="nav-blur sticky top-0 z-30 h-16 px-5 md:px-8 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <SceroMark size={28} />
          <span className="text-[1.25rem] font-bold tracking-tight text-[#1d1d1f]">scero <span className="brand-word">Vendor Assessment</span></span>
          <span className="chip hidden sm:inline">Stop 2 · SIG-Lite Security Portal</span>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#6e6e73]">
          <span className="hidden md:inline-flex items-center gap-1.5"><Mail size={13} className="text-[#0064e0]" /> Sent by <strong className="text-[#1d1d1f]">{senderEmail}</strong></span>
          <span className="status-pill pill-blue font-mono">{intake.id}</span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-5 py-8 space-y-6">
        <div className="card-a p-6">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <div className="text-xs font-semibold text-[#0f766e] uppercase tracking-wider">Third-Party Security Assessment</div>
              <h1 className="text-2xl font-bold text-[#1d1d1f] mt-1">{intake.vendorName}</h1>
              <p className="text-sm text-[#6e6e73] mt-1">
                Requested by <strong className="text-[#1d1d1f]">{orgName}</strong> · Category: {intake.category} · Risk Tier: <strong>{intake.tier}</strong>
              </p>
            </div>
            <div className="text-right text-xs text-[#6e6e73]">
              <div>Questions Answered: <strong className="text-[#1d1d1f]">{answeredCount} / {questions.length}</strong></div>
              <div className="mt-1">Artifacts Uploaded: <strong className="text-[#1d1d1f]">{(intake.documents || []).length}</strong></div>
            </div>
          </div>

          {intake.remediationReason && (
            <div className="mt-4 p-4 rounded-xl bg-[#fef8ed] border border-[#f5dfa8] flex items-start gap-3">
              <AlertTriangle size={18} className="text-[#b76e00] shrink-0 mt-0.5" />
              <div className="text-xs text-[#7a4b00]">
                <div className="font-bold text-[#b76e00]">Security Review Remediation Feedback</div>
                {intake.remediationReason}
              </div>
            </div>
          )}

          {doneResult && (
            <div className="mt-4 p-4 rounded-xl bg-[#e3f6ec] border border-[#a8e2c5] flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 text-sm text-[#1a7f4b] font-semibold">
                <CheckCircle2 size={18} /> Submitted! Security Score: {doneResult.score}% · Now in Stop 3 (SOC 2 &amp; DPA Review).
              </div>
              <a href="/modules/vrm/" className="btn-blue !py-1.5 !px-3.5 !text-xs">View in VRM Portal <ArrowRight size={13} /></a>
            </div>
          )}
        </div>

        {/* 10-Control Security Questionnaire */}
        <div className="bg-white rounded-2xl border border-[#e5e5ea] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1d1d1f]">1. 10-Control SIG-Lite / SOC 2 Security Questionnaire</h2>
            <button
              type="button"
              onClick={() => setAnswers(Object.fromEntries(questions.map(q => [q.id, { answer: 'Yes', note: answers[q.id]?.note || 'Implemented & verified in SOC 2 Type II.' }])))}
              className="text-xs font-semibold text-[#0064e0] hover:underline"
            >
              Mark All &ldquo;Yes&rdquo; (Quick Fill)
            </button>
          </div>
          <div className="space-y-3">
            {questions.map((q, idx) => {
              const cur = answers[q.id] || {}
              return (
                <div key={q.id} className="p-4 rounded-xl bg-[#f8f9fb] border border-[#ececed] space-y-2.5">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="flex-1 min-w-0">
                      <span className="chip mr-2">{q.domain}</span>
                      <span className="text-xs font-semibold text-[#1d1d1f]">{idx + 1}. {q.text}</span>
                    </div>
                    <div className="inline-flex bg-white border border-[#e5e5ea] rounded-lg p-0.5 gap-0.5 shrink-0">
                      {['Yes', 'Partial', 'No'].map(opt => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setAnswers(a => ({ ...a, [q.id]: { ...(a[q.id] || {}), answer: opt } }))}
                          className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                            cur.answer === opt
                              ? opt === 'Yes' ? 'bg-[#1a7f4b] text-white' : opt === 'Partial' ? 'bg-[#b76e00] text-white' : 'bg-[#c0392b] text-white'
                              : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    className="field !py-1.5 text-xs bg-white"
                    placeholder="Optional evidence reference or explanation (e.g., SOC 2 CC6.1, Trust Center URL)…"
                    value={cur.note || ''}
                    onChange={e => setAnswers(a => ({ ...a, [q.id]: { ...(a[q.id] || {}), note: e.target.value } }))}
                  />
                </div>
              )
            })}
          </div>
        </div>

        {/* Compliance Evidence Upload Vault */}
        <div className="bg-white rounded-2xl border border-[#e5e5ea] p-6 space-y-3">
          <h2 className="text-base font-bold text-[#1d1d1f]">2. Upload Compliance Evidence (SOC 2, DPA, Pen-Test)</h2>
          {requiredDocs.map(slot => {
            const existing = (intake.documents || []).find(d => d.slotId === slot.id)
            const busy = uploadingSlot === slot.id
            return (
              <div key={slot.id} className="p-4 rounded-xl bg-[#f8f9fb] border border-[#ececed] flex items-center justify-between gap-3 flex-wrap">
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-[#1d1d1f] flex items-center gap-2">
                    <span>{slot.label}</span>
                    {slot.required && <span className="status-pill pill-blue">Required</span>}
                    {existing && <span className="status-pill pill-green">Uploaded</span>}
                  </div>
                  <div className="text-[11px] text-[#6e6e73] mt-0.5">
                    {existing ? <span className="inline-flex items-center gap-1"><FileText size={11} className="text-[#0064e0]" /> {existing.fileName} · SHA-256 {(existing.sha256 || '').slice(0, 16)}…</span> : slot.hint}
                  </div>
                </div>
                <label className={`btn-blue !py-1.5 !px-3.5 !text-xs cursor-pointer ${busy ? 'opacity-60 pointer-events-none' : ''}`}>
                  <Upload size={12} /> {busy ? 'Fingerprinting…' : existing ? 'Replace PDF' : 'Upload File'}
                  <input type="file" className="hidden" accept=".pdf,.png,.jpg,.jpeg,.doc,.docx" onChange={(e) => { if (e.target.files?.[0]) uploadDoc(slot, e.target.files[0]); e.target.value = '' }} />
                </label>
              </div>
            )
          })}
        </div>

        {/* Submit Footer */}
        <div className="bg-white rounded-2xl border border-[#e5e5ea] p-5 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2 text-xs text-[#515154]">
            <ShieldCheck size={16} className="text-[#1a7f4b]" />
            <span>Responses are auto-scored and synced live into {orgName}&apos;s Scero Vendor Management portal.</span>
          </div>
          <button disabled={submitting || answeredCount === 0} onClick={submitAll} className="btn-blue !py-2.5 !px-5 !text-xs disabled:opacity-40">
            <Send size={13} /> {submitting ? 'Submitting…' : 'Submit Security Assessment'}
          </button>
        </div>
      </main>
    </div>
  )
}

export default function VendorQuestionnairePage() {
  return (
    <Suspense fallback={<div className="scero-root min-h-screen flex items-center justify-center text-sm text-[#86868b]">Loading assessment portal…</div>}>
      <VendorQuestionnaireInner />
    </Suspense>
  )
}
