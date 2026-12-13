'use client'

import { Suspense, useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Toaster, toast } from 'sonner'
import {
  ShieldCheck, FileText, Mail, Lock, CheckCircle2, XCircle,
  Download, Eye, Send, ArrowRight, Building2,
} from 'lucide-react'
import { requestApi } from '@/lib/scero/staticApi'
import { API, SceroMark } from '@/components/scero/admin/AdminShell'

function BgvPartnerInner() {
  const sp = useSearchParams()
  const ref = sp.get('ref') || ''
  const token = sp.get('token') || ''

  const [ctx, setCtx] = useState(null)
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(true)
  const [verdict, setVerdict] = useState('Clear')
  const [reportRef, setReportRef] = useState('')
  const [reviewerName, setReviewerName] = useState('')
  const [summary, setSummary] = useState('Identity, criminal watchlist, highest academic degree, and 5-year employment history independently verified with zero discrepancies.')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [previewDoc, setPreviewDoc] = useState(null)

  const load = useCallback(async () => {
    if (!ref || !token) {
      setErr('Missing candidate reference or secure BGV partner token.')
      setLoading(false)
      return
    }
    try {
      const data = await requestApi(API, `/public/onboarding/bgv?ref=${encodeURIComponent(ref)}&token=${encodeURIComponent(token)}`)
      setCtx(data)
      setReportRef(data.hire?.bgvReport?.reportRef || `BGV-${ref.slice(-6)}`)
      setReviewerName(`${data.partnerName} Screening Analyst`)
      setErr('')
    } catch (e) {
      setErr(e.message || 'Invalid third-party BGV verification link.')
    } finally {
      setLoading(false)
    }
  }, [ref, token])

  useEffect(() => { load() }, [load])

  const submitVerdict = async () => {
    setBusy(true)
    try {
      await requestApi(API, '/public/onboarding/bgv', {
        method: 'POST',
        body: JSON.stringify({ ref, token, verdict, reportRef, reviewerName, summary }),
      })
      setDone(true)
      toast.success(`BGV Verdict (${verdict}) submitted to ${ctx.orgName}`, { description: 'Request advanced to Stop 5 (BGV decision) & HR notified via support@scero.com.' })
      await load()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return <div className="scero-root min-h-screen flex items-center justify-center text-sm text-[#86868b]">Loading Third-Party BGV Partner Portal…</div>
  }

  if (err || !ctx) {
    return (
      <div className="scero-root min-h-screen flex items-center justify-center p-6 bg-[#f5f5f7]">
        <div className="card-a p-8 max-w-md text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#fdeceb] mx-auto flex items-center justify-center mb-4">
            <Lock size={22} className="text-[#c0392b]" />
          </div>
          <h1 className="text-lg font-bold text-[#1d1d1f]">BGV Link Invalid</h1>
          <p className="text-sm text-[#6e6e73] mt-2">{err}</p>
          <a href="/modules/hr/" className="btn-outline mt-5 !py-2 !px-4 !text-xs">Return to HR Portal</a>
        </div>
      </div>
    )
  }

  const { hire, orgName, partnerName, partnerEmail, senderEmail } = ctx

  return (
    <div className="scero-root min-h-screen bg-[#f5f5f7]">
      <Toaster theme="light" position="top-right" richColors />

      <header className="nav-blur sticky top-0 z-30 h-16 px-5 md:px-8 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <SceroMark size={28} />
          <span className="text-[1.25rem] font-bold tracking-tight text-[#1d1d1f]">scero <span className="brand-word">BGV Partner Desk</span></span>
          <span className="chip hidden sm:inline">Stop 4 · Third-Party Verification</span>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#6e6e73]">
          <span className="hidden md:inline-flex items-center gap-1.5"><Mail size={13} className="text-[#0064e0]" /> Dispatched by <strong className="text-[#1d1d1f]">{senderEmail}</strong></span>
          <span className="status-pill pill-blue font-mono">{hire.id}</span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-5 py-8 space-y-6">
        {/* Partner & Candidate Header */}
        <div className="card-a p-6">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0064e0] uppercase tracking-wider">
                <Building2 size={13} /> {partnerName} ({partnerEmail})
              </div>
              <h1 className="text-2xl font-bold text-[#1d1d1f] mt-1">Background Check: {hire.name}</h1>
              <p className="text-sm text-[#6e6e73] mt-1">
                Requested by <strong className="text-[#1d1d1f]">{orgName}</strong> · Role: {hire.title} ({hire.department}) · Email: {hire.personalEmail}
              </p>
            </div>
            <span className={`status-pill ${hire.bgvReport?.status === 'Clear' ? 'pill-green' : hire.bgvReport?.status === 'Adverse' ? 'pill-red' : 'pill-amber'}`}>
              BGV: {hire.bgvReport?.status || 'Dispatched'}
            </span>
          </div>

          {done && (
            <div className="mt-4 p-4 rounded-xl bg-[#e3f6ec] border border-[#a8e2c5] flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 text-sm text-[#1a7f4b] font-medium">
                <CheckCircle2 size={18} /> BGV report returned to {orgName}! Request is now at Stop 5 (BGV decision).
              </div>
              <a href="/modules/hr/" className="btn-blue !py-1.5 !px-3.5 !text-xs">
                Open HR Portal <ArrowRight size={13} />
              </a>
            </div>
          )}
        </div>

        {/* Verified Candidate Document Manifest */}
        <div className="card-plain bg-white rounded-2xl p-6">
          <h2 className="text-base font-bold text-[#1d1d1f] mb-1">Verified Candidate Document Dossier ({(hire.documents || []).length})</h2>
          <p className="text-xs text-[#6e6e73] mb-4">All documents were reviewed by {orgName} HR at Stop 3 and SHA-256 fingerprinted prior to BGV dispatch.</p>
          <div className="space-y-2.5">
            {(hire.documents || []).length === 0 ? (
              <div className="text-xs text-[#86868b] p-4 rounded-xl bg-[#f7f8fa]">No documents uploaded yet.</div>
            ) : (
              hire.documents.map(doc => (
                <div key={doc.id} className="p-3.5 rounded-xl bg-[#f7f8fa] border border-[#e5e5ea] flex items-center justify-between gap-3 flex-wrap">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#1d1d1f] flex items-center gap-2">
                      <FileText size={14} className="text-[#0064e0]" />
                      <span>{doc.slotLabel}</span>
                      <span className="status-pill pill-green">{doc.status}</span>
                    </div>
                    <div className="text-xs text-[#515154] mt-0.5">{doc.fileName}</div>
                    <div className="text-[10px] font-mono text-[#86868b] mt-0.5">SHA-256: {doc.sha256}</div>
                  </div>
                  {doc.dataUrl && (
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => setPreviewDoc(doc)} className="btn-outline !py-1 !px-2.5 !text-[11px]"><Eye size={12} /> Preview</button>
                      <a href={doc.dataUrl} download={doc.fileName} className="btn-outline !py-1 !px-2.5 !text-[11px]"><Download size={12} /> Download</a>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* BGV Verdict Submission Form */}
        <div className="card-plain bg-white rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[#1d1d1f]">Submit Background Verification Result</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="field-label">BGV Report Reference</label>
              <input className="field font-mono" value={reportRef} onChange={e => setReportRef(e.target.value)} />
            </div>
            <div>
              <label className="field-label">Screening Verifier Name</label>
              <input className="field" value={reviewerName} onChange={e => setReviewerName(e.target.value)} />
            </div>
          </div>

          <div>
            <label className="field-label">Verification Verdict</label>
            <div className="grid grid-cols-2 gap-3 mt-1">
              <button
                type="button"
                onClick={() => setVerdict('Clear')}
                className={`p-3.5 rounded-xl border text-left transition flex items-center gap-2.5 ${
                  verdict === 'Clear' ? 'border-[#1a7f4b] bg-[#e3f6ec]/60 text-[#1a7f4b]' : 'border-[#e5e5ea] bg-white text-[#515154]'
                }`}
              >
                <CheckCircle2 size={18} />
                <div>
                  <div className="text-sm font-bold">Clear / Verified</div>
                  <div className="text-[11px] opacity-80">All checks passed — ready for Offer line</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setVerdict('Adverse')}
                className={`p-3.5 rounded-xl border text-left transition flex items-center gap-2.5 ${
                  verdict === 'Adverse' ? 'border-[#c0392b] bg-[#fdeceb]/60 text-[#c0392b]' : 'border-[#e5e5ea] bg-white text-[#515154]'
                }`}
              >
                <XCircle size={18} />
                <div>
                  <div className="text-sm font-bold">Adverse Finding</div>
                  <div className="text-[11px] opacity-80">Discrepancy flagged for Compliance review</div>
                </div>
              </button>
            </div>
          </div>

          <div>
            <label className="field-label">Verification Summary & Notes</label>
            <textarea className="field !h-24 resize-none" value={summary} onChange={e => setSummary(e.target.value)} />
          </div>

          <div className="flex items-center justify-between pt-2 flex-wrap gap-3">
            <div className="text-xs text-[#6e6e73] flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-[#1a7f4b]" /> Submitting notifies {orgName} HR via {senderEmail} and advances Stop 4 → Stop 5.
            </div>
            <button disabled={busy} onClick={submitVerdict} className="btn-blue !py-2.5 !px-5 !text-xs">
              <Send size={13} /> {busy ? 'Submitting Verdict…' : 'Submit BGV Verdict to HR'}
            </button>
          </div>
        </div>
      </main>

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

export default function BgvPartnerPage() {
  return (
    <Suspense fallback={<div className="scero-root min-h-screen flex items-center justify-center text-sm text-[#86868b]">Loading BGV Partner Portal…</div>}>
      <BgvPartnerInner />
    </Suspense>
  )
}
