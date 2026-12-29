'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import {
  Briefcase, Plus, Search, Star, MapPin, Calendar,
  UserPlus, CheckCircle2, Users, X, GitBranch, Mail, Phone,
  Upload, FileText, Download, Eye, Columns2, Paperclip,
} from 'lucide-react'
import { Header, Metrics, Pill, Modal, Field } from '@/components/scero/ui'
import { HIRING_STAGES, HR_DEPARTMENTS, EMPLOYMENT_TYPES } from '@/lib/scero/hrCatalog'

async function readUploadedFile(file) {
  if (!file) return null
  if (file.size > 4 * 1024 * 1024) {
    throw new Error('File must be 4 MB or smaller')
  }
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Could not read file'))
    reader.readAsDataURL(file)
  })
  let textContent = ''
  if ((file.type || '').startsWith('text/') || /\.(txt|md|csv)$/i.test(file.name)) {
    try { textContent = await file.text() } catch { }
  }
  let sha256 = `${file.name.length.toString(16)}${file.size.toString(16)}`.padEnd(64, 'a').slice(0, 64)
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const buf = await file.arrayBuffer()
      const hashBuf = await crypto.subtle.digest('SHA-256', buf)
      sha256 = Array.from(new Uint8Array(hashBuf)).map(b => b.toString(16).padStart(2, '0')).join('')
    }
  } catch { }
  return {
    fileName: file.name,
    fileSize: file.size,
    mimeType: file.type || 'application/octet-stream',
    sha256,
    dataUrl,
    textContent,
    uploadedAt: new Date().toISOString().slice(0, 10),
  }
}

function decodeTextFromDataUrl(file) {
  if (file?.textContent) return file.textContent
  const url = file?.dataUrl || ''
  if (!url.startsWith('data:text/')) return ''
  try {
    if (url.includes(';base64,')) {
      const b64 = url.split(';base64,')[1]
      return decodeURIComponent(escape(atob(b64)))
    }
    const idx = url.indexOf(',')
    return idx >= 0 ? decodeURIComponent(url.slice(idx + 1)) : ''
  } catch {
    return ''
  }
}

function formatBytes(bytes) {
  const n = Number(bytes || 0)
  if (!n) return ''
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

function DocumentPreview({ file, fallbackText, emptyLabel, heightClass = 'h-[380px]' }) {
  const mime = (file?.mimeType || '').toLowerCase()
  const name = (file?.fileName || '').toLowerCase()
  const isPdf = mime.includes('pdf') || name.endsWith('.pdf')
  const isImg = mime.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(name)
  const textBody = file ? decodeTextFromDataUrl(file) : ''

  if (!file && !fallbackText) {
    return (
      <div className="rounded-2xl border border-dashed border-[#d2d2d7] bg-[#fafbfc] p-8 text-center text-xs text-[#86868b]">
        {emptyLabel || 'No document attached yet.'}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {file && (
        <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#f5f5f7] border border-[#e5e5ea] flex-wrap">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#eef4ff] text-[#0064e0] flex items-center justify-center shrink-0">
              <FileText size={15} />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#1d1d1f] truncate">{file.fileName}</div>
              <div className="text-[11px] text-[#86868b]">
                {formatBytes(file.fileSize)}{file.uploadedAt ? ` · Uploaded ${file.uploadedAt}` : ''}
              </div>
            </div>
          </div>
          {file.dataUrl && (
            <a
              href={file.dataUrl}
              download={file.fileName}
              className="btn-outline !py-1.5 !px-3 !text-xs shrink-0"
            >
              <Download size={12} /> Download
            </a>
          )}
        </div>
      )}

      {file && isPdf && file.dataUrl && (
        <iframe
          src={file.dataUrl}
          title={file.fileName}
          className={`w-full ${heightClass} rounded-xl border border-[#e5e5ea] bg-white`}
        />
      )}

      {file && isImg && file.dataUrl && (
        <div className="rounded-xl border border-[#e5e5ea] bg-[#fafbfc] p-3 flex justify-center">
          <img src={file.dataUrl} alt={file.fileName} className="max-h-[420px] rounded-lg object-contain" />
        </div>
      )}

      {(textBody || fallbackText) && !isPdf && !isImg && (
        <pre className={`w-full ${heightClass} overflow-y-auto scero-scroll rounded-xl border border-[#e5e5ea] bg-white p-4 text-xs text-[#1d1d1f] whitespace-pre-wrap font-sans leading-relaxed`}>
          {textBody || fallbackText}
        </pre>
      )}

      {file && !isPdf && !isImg && !textBody && (
        <div className="rounded-xl border border-[#e5e5ea] bg-[#fafbfc] p-5 text-center space-y-2">
          <FileText size={24} className="text-[#0064e0] mx-auto" />
          <div className="text-xs font-semibold text-[#1d1d1f]">{file.fileName}</div>
          <p className="text-[11px] text-[#6e6e73]">Office document attached. Click Download above to open locally.</p>
          {fallbackText && (
            <pre className="text-left mt-3 rounded-xl border border-[#e5e5ea] bg-white p-3.5 text-xs text-[#1d1d1f] whitespace-pre-wrap font-sans leading-relaxed max-h-56 overflow-y-auto scero-scroll">
              {fallbackText}
            </pre>
          )}
        </div>
      )}
    </div>
  )
}

export function HrHiringView({ data, api, reload, onGoOnboarding, isAuditor }) {
  const [subView, setSubView] = useState('pipeline') // pipeline | table | jobs
  const [jobFilter, setJobFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [selCand, setSelCand] = useState(null)
  const [candTab, setCandTab] = useState('overview') // overview | resume | jd | compare
  const [previewJob, setPreviewJob] = useState(null)
  const [showJobModal, setShowJobModal] = useState(false)
  const [showCandModal, setShowCandModal] = useState(false)
  const [busy, setBusy] = useState(false)

  const [newJob, setNewJob] = useState({
    title: '', department: 'Engineering', location: 'Bengaluru / Hybrid',
    type: 'Full-Time', salaryRange: '$120k – $150k', openings: 1, priority: 'High',
    hiringManager: '', jdText: '', jdFile: null,
  })
  const [newCand, setNewCand] = useState({
    name: '', email: '', phone: '', jobId: data.jobs[0]?.id || '', location: 'Bengaluru, IN',
    experience: '5 yrs', salaryExpectation: '$130k', source: 'LinkedIn', skills: '', notes: '',
    resumeFile: null,
  })

  const filteredCandidates = data.candidates.filter(c => {
    if (jobFilter !== 'all' && c.jobId !== jobFilter) return false
    if (search && !`${c.name} ${c.jobTitle} ${c.department} ${(c.skills || []).join(' ')}`.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const openCandidate = (cand, initialTab = 'overview') => {
    setSelCand(cand)
    setCandTab(initialTab)
  }

  const handleNewJobJdFile = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const parsed = await readUploadedFile(file)
      setNewJob(j => ({
        ...j,
        jdFile: parsed,
        jdText: j.jdText || parsed.textContent || '',
      }))
      toast.success(`Attached JD: ${parsed.fileName}`)
    } catch (err) {
      toast.error(err.message)
    }
  }

  const handleNewCandResumeFile = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const parsed = await readUploadedFile(file)
      setNewCand(c => ({ ...c, resumeFile: parsed }))
      toast.success(`Uploaded Resume: ${parsed.fileName}`)
    } catch (err) {
      toast.error(err.message)
    }
  }

  const replaceJobJd = async (job, e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setBusy(true)
    try {
      const parsed = await readUploadedFile(file)
      const upd = await api(`/hr/jobs/${job.id}`, {
        method: 'PUT',
        body: JSON.stringify({ jdFile: parsed, ...(parsed.textContent ? { jdText: parsed.textContent } : {}) }),
      })
      if (previewJob?.id === job.id) setPreviewJob(upd)
      toast.success(`Job Description attached to ${job.title}`)
      await reload()
    } catch (err) { toast.error(err.message) } finally { setBusy(false) }
  }

  const replaceCandResume = async (cand, e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setBusy(true)
    try {
      const parsed = await readUploadedFile(file)
      const upd = await api(`/hr/candidates/${cand.id}`, {
        method: 'PUT',
        body: JSON.stringify({ resumeFile: parsed }),
      })
      if (selCand?.id === cand.id) setSelCand(upd)
      toast.success(`Resume updated for ${cand.name}`)
      await reload()
    } catch (err) { toast.error(err.message) } finally { setBusy(false) }
  }

  const createJob = async () => {
    if (!newJob.title.trim()) { toast.error('Job title is required'); return }
    setBusy(true)
    try {
      await api('/hr/jobs', { method: 'POST', body: JSON.stringify(newJob) })
      toast.success('Job opening published', { description: newJob.jdFile ? `JD attached: ${newJob.jdFile.fileName}` : 'Requisition is now live in Talent Acquisition.' })
      setShowJobModal(false)
      setNewJob({
        title: '', department: 'Engineering', location: 'Bengaluru / Hybrid',
        type: 'Full-Time', salaryRange: '$120k – $150k', openings: 1, priority: 'High',
        hiringManager: '', jdText: '', jdFile: null,
      })
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const createCandidate = async () => {
    if (!newCand.name.trim() || !newCand.email.trim()) { toast.error('Candidate name and email are required'); return }
    setBusy(true)
    try {
      await api('/hr/candidates', { method: 'POST', body: JSON.stringify(newCand) })
      toast.success('Candidate added to Talent Acquisition')
      setShowCandModal(false)
      setNewCand({
        name: '', email: '', phone: '', jobId: data.jobs[0]?.id || '', location: 'Bengaluru, IN',
        experience: '5 yrs', salaryExpectation: '$130k', source: 'LinkedIn', skills: '', notes: '',
        resumeFile: null,
      })
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const updateStage = async (cand, stage) => {
    try {
      const upd = await api(`/hr/candidates/${cand.id}`, { method: 'PUT', body: JSON.stringify({ stage }) })
      toast.success(`${cand.name} moved to ${stage}`)
      if (selCand?.id === cand.id) setSelCand(upd)
      await reload()
    } catch (e) { toast.error(e.message) }
  }

  const launchOnboarding = async (cand) => {
    setBusy(true)
    try {
      const hire = await api(`/hr/candidates/${cand.id}/start-onboarding`, { method: 'POST' })
      toast.success(`Onboarding ${hire.id} launched!`, { description: `${cand.name} entered Stop 1 of the 12-Stop Onboarding Pipeline.` })
      setSelCand(null)
      await reload()
      onGoOnboarding && onGoOnboarding()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const toggleJobStatus = async (job) => {
    const next = job.status === 'Open' ? 'Paused' : 'Open'
    try {
      await api(`/hr/jobs/${job.id}`, { method: 'PUT', body: JSON.stringify({ status: next }) })
      toast.success(`${job.title} marked ${next}`)
      await reload()
    } catch (e) { toast.error(e.message) }
  }

  const appliedJob = selCand ? data.jobs.find(j => j.id === selCand.jobId) : null

  return (
    <>
      <Header
        icon={Briefcase}
        title="Talent Acquisition"
        sub="Post job openings with Job Description (JD) attachments, review candidate resumes side-by-side with the applied JD, and launch 12-stop onboarding."
        right={
          !isAuditor && (
            <div className="flex gap-2 flex-wrap">
              <button onClick={() => setShowCandModal(true)} className="btn-outline !py-2 !px-3.5 !text-xs"><UserPlus size={14} /> Add Candidate</button>
              <button onClick={() => setShowJobModal(true)} className="btn-blue !py-2 !px-4 !text-xs"><Plus size={14} /> Post Job Opening</button>
            </div>
          )
        }
      />

      <Metrics items={[
        { label: 'Open Requisitions', value: data.jobs.filter(j => j.status === 'Open').length, icon: Briefcase },
        { label: 'Active Candidates', value: data.candidates.filter(c => c.stage !== 'Hired').length, color: 'text-[#0064e0]', icon: Users },
        { label: 'Offer Ready', value: data.candidates.filter(c => c.stage === 'Offer Ready').length, color: 'text-[#1a7f4b]', icon: CheckCircle2 },
        { label: 'Sent to Onboarding', value: data.candidates.filter(c => c.stage === 'Hired').length, color: 'text-[#7c3aed]', icon: GitBranch },
      ]} />

      {/* View Switcher & Filters */}
      <div className="flex items-center justify-between gap-3 mb-5 flex-wrap">
        <div className="inline-flex bg-[#ececed] p-1 rounded-xl gap-1">
          {[['pipeline', 'Kanban Pipeline'], ['table', 'All Candidates'], ['jobs', `Job Openings (${data.jobs.length})`]].map(([k, l]) => (
            <button
              key={k}
              onClick={() => setSubView(k)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${subView === k ? 'bg-white text-[#1d1d1f] shadow-sm' : 'text-[#6e6e73] hover:text-[#1d1d1f]'}`}
            >
              {l}
            </button>
          ))}
        </div>

        {subView !== 'jobs' && (
          <div className="flex items-center gap-2.5 flex-wrap">
            <select className="field !w-52 !py-2 text-xs" value={jobFilter} onChange={e => setJobFilter(e.target.value)}>
              <option value="all">All Job Openings</option>
              {data.jobs.map(j => <option key={j.id} value={j.id}>{j.title}</option>)}
            </select>
            <div className="search-wrap w-56">
              <Search size={14} />
              <input className="field !py-2 text-xs" placeholder="Search candidate or skill…" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
          </div>
        )}
      </div>

      {/* SUBVIEW 1: KANBAN PIPELINE */}
      {subView === 'pipeline' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {HIRING_STAGES.map(st => {
            const list = filteredCandidates.filter(c => c.stage === st.id)
            return (
              <div key={st.id} className="card-plain bg-white rounded-2xl p-4 flex flex-col">
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#f0f0f2]">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: st.color }} />
                    <span className="text-xs font-bold text-[#1d1d1f]">{st.label}</span>
                  </div>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full" style={{ background: st.bg, color: st.color }}>{list.length}</span>
                </div>
                <div className="space-y-2.5 flex-1">
                  {list.map(c => {
                    const job = data.jobs.find(j => j.id === c.jobId)
                    return (
                      <div
                        key={c.id}
                        onClick={() => openCandidate(c, 'overview')}
                        className="p-3.5 rounded-xl border border-[#ececed] hover:border-[#0064e0] bg-[#fafbfc] hover:bg-white transition cursor-pointer"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-semibold text-sm text-[#1d1d1f] truncate">{c.name}</div>
                            <div className="text-xs text-[#6e6e73] truncate">{c.jobTitle}</div>
                          </div>
                          <div className="flex items-center gap-0.5 text-[#ee6b1f] shrink-0">
                            <Star size={12} className="fill-[#ee6b1f]" />
                            <span className="text-xs font-bold text-[#1d1d1f]">{c.rating}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-[#86868b] mt-2 flex-wrap">
                          <span className="flex items-center gap-1"><MapPin size={10} /> {c.location}</span>
                          <span>· {c.experience}</span>
                          <span>· {c.salaryExpectation}</span>
                        </div>
                        <div className="flex flex-wrap gap-1 mt-2.5">
                          {(c.skills || []).slice(0, 3).map(sk => (
                            <span key={sk} className="px-2 py-0.5 rounded-md bg-white border border-[#e5e5ea] text-[10px] font-medium text-[#515154]">{sk}</span>
                          ))}
                        </div>
                        {/* Quick Resume & JD access pills right on card */}
                        <div className="flex items-center gap-1.5 mt-2.5 flex-wrap">
                          {c.resumeFile && (
                            <button
                              onClick={(e) => { e.stopPropagation(); openCandidate(c, 'resume') }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#eef4ff] text-[#0064e0] text-[10px] font-semibold hover:bg-[#dfeaff]"
                            >
                              <FileText size={10} /> Resume
                            </button>
                          )}
                          {(job?.jdFile || job?.jdText) && (
                            <button
                              onClick={(e) => { e.stopPropagation(); openCandidate(c, 'jd') }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#f2f4f7] text-[#515154] text-[10px] font-semibold hover:bg-[#e5e5ea]"
                            >
                              <Paperclip size={10} /> Applied JD
                            </button>
                          )}
                          {c.resumeFile && (job?.jdFile || job?.jdText) && (
                            <button
                              onClick={(e) => { e.stopPropagation(); openCandidate(c, 'compare') }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#e3f6ec] text-[#1a7f4b] text-[10px] font-semibold hover:opacity-90"
                            >
                              <Columns2 size={10} /> Compare
                            </button>
                          )}
                        </div>
                        {c.nextInterview && (
                          <div className="mt-2.5 text-[11px] text-[#0064e0] font-medium flex items-center gap-1">
                            <Calendar size={11} /> Next interview: {c.nextInterview}
                          </div>
                        )}
                        {!isAuditor && c.stage === 'Offer Ready' && (
                          <button
                            onClick={(e) => { e.stopPropagation(); launchOnboarding(c) }}
                            disabled={busy}
                            className="btn-blue w-full justify-center mt-3 !py-1.5 !text-xs"
                          >
                            <GitBranch size={12} /> Start Onboarding Pipeline
                          </button>
                        )}
                      </div>
                    )
                  })}
                  {!list.length && <div className="text-xs text-[#86868b] text-center py-8">No candidates in {st.label}</div>}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* SUBVIEW 2: CANDIDATES TABLE */}
      {subView === 'table' && (
        <div className="card-plain bg-white rounded-2xl overflow-hidden">
          <div className="overflow-x-auto scero-scroll">
            <table className="tbl">
              <thead><tr><th>Candidate</th><th>Role & Dept</th><th>Documents</th><th>Experience</th><th>Expected Comp</th><th>Stage</th><th className="!text-right">Action</th></tr></thead>
              <tbody>
                {filteredCandidates.map(c => {
                  const job = data.jobs.find(j => j.id === c.jobId)
                  return (
                    <tr key={c.id} className="clickable" onClick={() => openCandidate(c, 'overview')}>
                      <td>
                        <div className="font-semibold text-[#1d1d1f]">{c.name}</div>
                        <div className="text-xs text-[#86868b]">{c.email} · {c.source}</div>
                      </td>
                      <td>
                        <div className="text-xs font-medium text-[#1d1d1f]">{c.jobTitle}</div>
                        <div className="text-[11px] text-[#86868b]">{c.department}</div>
                      </td>
                      <td onClick={e => e.stopPropagation()}>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button onClick={() => openCandidate(c, 'resume')} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#eef4ff] text-[#0064e0] text-[11px] font-semibold">
                            <FileText size={11} /> {c.resumeFile ? 'Resume' : 'Add CV'}
                          </button>
                          {(job?.jdFile || job?.jdText) && (
                            <button onClick={() => openCandidate(c, 'jd')} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#f2f4f7] text-[#515154] text-[11px] font-semibold">
                              <Paperclip size={11} /> JD
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="text-xs">{c.experience}</td>
                      <td className="text-xs font-semibold">{c.salaryExpectation}</td>
                      <td><Pill status={c.stage} /></td>
                      <td className="text-right" onClick={e => e.stopPropagation()}>
                        {!isAuditor && c.stage !== 'Hired' && (
                          <button onClick={() => launchOnboarding(c)} className="btn-outline !py-1 !px-2.5 !text-[11px]">
                            Send to Onboarding →
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBVIEW 3: JOB REQUISITIONS */}
      {subView === 'jobs' && (
        <div className="grid md:grid-cols-2 gap-4">
          {data.jobs.map(j => {
            const count = data.candidates.filter(c => c.jobId === j.id).length
            return (
              <div key={j.id} className="card-plain bg-white rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs text-[#0064e0] font-semibold">{j.id}</span>
                      <h3 className="font-bold text-base text-[#1d1d1f] mt-0.5">{j.title}</h3>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Pill status={j.priority} />
                      <Pill status={j.status} />
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-[#6e6e73] mt-2 flex-wrap">
                    <span>{j.department}</span> · <span>{j.location}</span> · <span>{j.type}</span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                    <div className="card-flat p-2.5 rounded-xl"><div className="text-[10px] text-[#86868b] uppercase font-semibold">Band</div><div className="font-semibold text-[#1d1d1f] mt-0.5">{j.salaryRange}</div></div>
                    <div className="card-flat p-2.5 rounded-xl"><div className="text-[10px] text-[#86868b] uppercase font-semibold">Openings</div><div className="font-semibold text-[#1d1d1f] mt-0.5">{j.openings} slot(s)</div></div>
                    <div className="card-flat p-2.5 rounded-xl"><div className="text-[10px] text-[#86868b] uppercase font-semibold">Applicants</div><div className="font-semibold text-[#0064e0] mt-0.5">{count} active</div></div>
                  </div>

                  {/* Job Description (JD) Attachment Bar */}
                  <div className="mt-3 p-3 rounded-xl bg-[#f5f5f7] border border-[#e5e5ea] flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 min-w-0">
                      <Paperclip size={13} className="text-[#0064e0] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#86868b]">Job Description (JD)</div>
                        <div className="text-xs font-semibold text-[#1d1d1f] truncate">
                          {j.jdFile?.fileName || (j.jdText ? 'Text JD Attached' : 'No JD file attached yet')}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {(j.jdFile || j.jdText) && (
                        <button onClick={() => setPreviewJob(j)} className="btn-outline !py-1 !px-2.5 !text-[11px]">
                          <Eye size={11} /> View JD
                        </button>
                      )}
                      {!isAuditor && (
                        <label className="btn-outline !py-1 !px-2.5 !text-[11px] cursor-pointer">
                          <Upload size={11} /> {j.jdFile ? 'Replace JD' : 'Attach JD'}
                          <input type="file" accept=".pdf,.doc,.docx,.txt,.md,.png,.jpg,.jpeg" className="hidden" onChange={(e) => replaceJobJd(j, e)} />
                        </label>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-[#f0f0f2] text-xs">
                  <span className="text-[#86868b]">Hiring Manager: <strong className="text-[#1d1d1f]">{j.hiringManager}</strong></span>
                  <div className="flex gap-2">
                    <button onClick={() => { setJobFilter(j.id); setSubView('pipeline') }} className="text-[#0064e0] font-semibold hover:underline">View Pipeline</button>
                    {!isAuditor && <button onClick={() => toggleJobStatus(j)} className="btn-outline !py-1 !px-2.5 !text-[11px]">{j.status === 'Open' ? 'Pause' : 'Reopen'}</button>}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* CANDIDATE PROFILE SLIDE-OVER DRAWER WITH RESUME & APPLIED JD EASY ACCESS */}
      {selCand && (
        <>
          <div className="drill-overlay" onClick={() => setSelCand(null)} />
          <aside className="drill-panel !max-w-3xl scero-scroll">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-[#e5e5ea] sticky top-0 bg-white/95 backdrop-blur z-10">
              <div className="w-10 h-10 rounded-full grad-blue flex items-center justify-center text-white font-bold text-xs shrink-0">
                {selCand.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-[#1d1d1f] truncate">{selCand.name}</div>
                <div className="text-xs text-[#86868b] truncate">Applied for: <strong className="text-[#1d1d1f]">{selCand.jobTitle}</strong> ({selCand.jobId})</div>
              </div>
              <button onClick={() => setSelCand(null)} className="ml-auto text-[#86868b] hover:text-[#1d1d1f]"><X size={18} /></button>
            </div>

            {/* Easy-Access Profile Tabs: Overview | Resume (CV) | Applied JD | Side-by-Side */}
            <div className="px-5 pt-3 pb-2 border-b border-[#ececed] bg-[#fafbfc] flex items-center gap-1.5 flex-wrap sticky top-[73px] z-10">
              {[
                { id: 'overview', label: 'Profile Overview', icon: Users },
                { id: 'resume', label: 'Candidate Resume', icon: FileText },
                { id: 'jd', label: 'Applied Job Description', icon: Paperclip },
                { id: 'compare', label: 'Compare (Resume | JD)', icon: Columns2 },
              ].map(t => (
                <button
                  key={t.id}
                  onClick={() => setCandTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                    candTab === t.id
                      ? 'bg-[#1d1d1f] text-white shadow-sm'
                      : 'bg-white border border-[#e5e5ea] text-[#515154] hover:border-[#0064e0] hover:text-[#0064e0]'
                  }`}
                >
                  <t.icon size={12} /> {t.label}
                </button>
              ))}
            </div>

            <div className="p-5 space-y-5">
              {/* TAB 1: OVERVIEW */}
              {candTab === 'overview' && (
                <>
                  <div className="flex items-center justify-between">
                    <Pill status={selCand.stage} />
                    <span className="text-xs font-bold text-[#ee6b1f]">Rating: ★ {selCand.rating} / 5</span>
                  </div>

                  {/* Quick Document Access Cards right in Candidate Profile */}
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-xl bg-[#eef4ff] border border-[#cfe1ff] flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#0064e0]">Candidate Resume</div>
                        <div className="text-xs font-semibold text-[#1d1d1f] truncate mt-0.5">{selCand.resumeFile?.fileName || 'No resume uploaded'}</div>
                      </div>
                      <button onClick={() => setCandTab('resume')} className="btn-blue !py-1.5 !px-3 !text-[11px] shrink-0">
                        <Eye size={11} /> View CV
                      </button>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#f5f5f7] border border-[#e5e5ea] flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#6e6e73]">Applied Role JD</div>
                        <div className="text-xs font-semibold text-[#1d1d1f] truncate mt-0.5">{appliedJob?.jdFile?.fileName || appliedJob?.title || selCand.jobTitle}</div>
                      </div>
                      <button onClick={() => setCandTab('jd')} className="btn-outline !py-1.5 !px-3 !text-[11px] shrink-0">
                        <Paperclip size={11} /> View JD
                      </button>
                    </div>
                  </div>

                  <div className="card-flat p-4 rounded-xl space-y-2 text-xs text-[#424245]">
                    <div className="flex items-center gap-2"><Mail size={13} className="text-[#0064e0]" /> {selCand.email}</div>
                    {selCand.phone && <div className="flex items-center gap-2"><Phone size={13} className="text-[#0064e0]" /> {selCand.phone}</div>}
                    <div className="flex items-center gap-2"><MapPin size={13} className="text-[#0064e0]" /> {selCand.location} · {selCand.experience} · Expected {selCand.salaryExpectation}</div>
                  </div>

                  <div>
                    <div className="field-label">Skills & Tags</div>
                    <div className="flex flex-wrap gap-1.5">
                      {(selCand.skills || []).map(sk => <span key={sk} className="fw-badge fw-soc">{sk}</span>)}
                    </div>
                  </div>

                  <div>
                    <div className="field-label">Interview & Evaluation Notes</div>
                    <p className="text-sm text-[#424245] leading-relaxed card-plain p-3.5 rounded-xl">{selCand.notes || 'No notes recorded yet.'}</p>
                  </div>

                  {!isAuditor && (
                    <div>
                      <div className="field-label">Move Stage</div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        {HIRING_STAGES.filter(s => s.id !== 'Hired').map(st => (
                          <button
                            key={st.id}
                            onClick={() => updateStage(selCand, st.id)}
                            className={`px-3 py-2 rounded-xl border text-xs font-semibold transition text-left ${selCand.stage === st.id ? 'border-[#0064e0] bg-[#eef4ff] text-[#0064e0]' : 'border-[#e5e5ea] text-[#515154] hover:bg-[#f5f5f7]'}`}
                          >
                            {st.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {!isAuditor && selCand.stage !== 'Hired' && (
                    <button disabled={busy} onClick={() => launchOnboarding(selCand)} className="btn-blue w-full justify-center !py-2.5 !text-sm">
                      <GitBranch size={15} /> Launch 12-Stop Onboarding Pipeline
                    </button>
                  )}
                </>
              )}

              {/* TAB 2: CANDIDATE RESUME */}
              {candTab === 'resume' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <div className="text-sm font-bold text-[#1d1d1f]">Uploaded Resume / CV</div>
                      <div className="text-xs text-[#6e6e73]">Submitted for {selCand.name} ({selCand.jobTitle})</div>
                    </div>
                    {!isAuditor && (
                      <label className="btn-outline !py-1.5 !px-3 !text-xs cursor-pointer">
                        <Upload size={12} /> {selCand.resumeFile ? 'Replace Resume' : 'Upload Resume'}
                        <input type="file" accept=".pdf,.doc,.docx,.txt,.md,.png,.jpg,.jpeg" className="hidden" onChange={(e) => replaceCandResume(selCand, e)} />
                      </label>
                    )}
                  </div>
                  <DocumentPreview
                    file={selCand.resumeFile}
                    emptyLabel="No resume uploaded for this candidate yet. Click Upload Resume above to attach a PDF, DOCX, or TXT resume."
                    heightClass="h-[460px]"
                  />
                </div>
              )}

              {/* TAB 3: APPLIED JOB DESCRIPTION */}
              {candTab === 'jd' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <div className="text-sm font-bold text-[#1d1d1f]">{appliedJob?.title || selCand.jobTitle}</div>
                      <div className="text-xs text-[#6e6e73]">
                        {appliedJob ? `${appliedJob.id} · ${appliedJob.department} · ${appliedJob.location} · ${appliedJob.salaryRange}` : selCand.jobId}
                      </div>
                    </div>
                    {!isAuditor && appliedJob && (
                      <label className="btn-outline !py-1.5 !px-3 !text-xs cursor-pointer">
                        <Upload size={12} /> {appliedJob.jdFile ? 'Replace JD File' : 'Attach JD File'}
                        <input type="file" accept=".pdf,.doc,.docx,.txt,.md,.png,.jpg,.jpeg" className="hidden" onChange={(e) => replaceJobJd(appliedJob, e)} />
                      </label>
                    )}
                  </div>
                  <DocumentPreview
                    file={appliedJob?.jdFile}
                    fallbackText={appliedJob?.jdText}
                    emptyLabel="No Job Description file or text attached to this requisition yet."
                    heightClass="h-[460px]"
                  />
                </div>
              )}

              {/* TAB 4: SIDE-BY-SIDE COMPARE (RESUME | APPLIED JD) */}
              {candTab === 'compare' && (
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#0064e0] flex items-center gap-1.5">
                      <FileText size={13} /> Candidate Resume — {selCand.name}
                    </div>
                    <DocumentPreview
                      file={selCand.resumeFile}
                      emptyLabel="No resume uploaded yet."
                      heightClass="h-[440px]"
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#515154] flex items-center gap-1.5">
                      <Paperclip size={13} /> Applied JD — {appliedJob?.title || selCand.jobTitle}
                    </div>
                    <DocumentPreview
                      file={appliedJob?.jdFile}
                      fallbackText={appliedJob?.jdText}
                      emptyLabel="No JD attached to this job opening."
                      heightClass="h-[440px]"
                    />
                  </div>
                </div>
              )}
            </div>
          </aside>
        </>
      )}

      {/* MODAL: VIEW JOB DESCRIPTION */}
      {previewJob && (
        <Modal
          title={`Job Description — ${previewJob.title} (${previewJob.id})`}
          onClose={() => setPreviewJob(null)}
          footer={<button onClick={() => setPreviewJob(null)} className="btn-blue !py-2 !text-sm">Done</button>}
        >
          <div className="space-y-3">
            <div className="text-xs text-[#6e6e73]">
              {previewJob.department} · {previewJob.location} · {previewJob.type} · Band: <strong className="text-[#1d1d1f]">{previewJob.salaryRange}</strong>
            </div>
            <DocumentPreview
              file={previewJob.jdFile}
              fallbackText={previewJob.jdText}
              emptyLabel="No Job Description attached yet."
              heightClass="h-[380px]"
            />
          </div>
        </Modal>
      )}

      {/* MODAL: POST JOB WITH MANUAL JD FILE ATTACHMENT */}
      {showJobModal && (
        <Modal
          title="Post New Job Opening"
          onClose={() => setShowJobModal(false)}
          footer={
            <>
              <button onClick={() => setShowJobModal(false)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={createJob} className="btn-blue !py-2 !text-sm"><Plus size={14} /> Publish Opening</button>
            </>
          }
        >
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Job Title*" className="sm:col-span-2"><input className="field" placeholder="e.g. Senior Security Architect" value={newJob.title} onChange={e => setNewJob({ ...newJob, title: e.target.value })} /></Field>
            <Field label="Department"><select className="field" value={newJob.department} onChange={e => setNewJob({ ...newJob, department: e.target.value })}>{HR_DEPARTMENTS.map(d => <option key={d}>{d}</option>)}</select></Field>
            <Field label="Employment Type"><select className="field" value={newJob.type} onChange={e => setNewJob({ ...newJob, type: e.target.value })}>{EMPLOYMENT_TYPES.map(t => <option key={t}>{t}</option>)}</select></Field>
            <Field label="Location"><input className="field" value={newJob.location} onChange={e => setNewJob({ ...newJob, location: e.target.value })} /></Field>
            <Field label="Salary Range"><input className="field" value={newJob.salaryRange} onChange={e => setNewJob({ ...newJob, salaryRange: e.target.value })} /></Field>
            <Field label="Hiring Manager"><input className="field" placeholder="e.g. Elena Rostova" value={newJob.hiringManager} onChange={e => setNewJob({ ...newJob, hiringManager: e.target.value })} /></Field>
            <Field label="Openings / Priority">
              <div className="grid grid-cols-2 gap-2">
                <input type="number" min="1" className="field" value={newJob.openings} onChange={e => setNewJob({ ...newJob, openings: e.target.value })} />
                <select className="field" value={newJob.priority} onChange={e => setNewJob({ ...newJob, priority: e.target.value })}><option>High</option><option>Medium</option><option>Low</option></select>
              </div>
            </Field>

            {/* Manual Job Description File Upload */}
            <Field label="Attach Job Description (JD) File (PDF, DOCX, TXT)" className="sm:col-span-2">
              <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-dashed border-[#0064e0]/50 bg-[#eef4ff]/60 hover:bg-[#eef4ff] transition cursor-pointer">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Upload size={16} className="text-[#0064e0] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#1d1d1f] truncate">
                      {newJob.jdFile ? newJob.jdFile.fileName : 'Click to upload Job Description file manually'}
                    </div>
                    <div className="text-[11px] text-[#6e6e73]">
                      {newJob.jdFile ? `${formatBytes(newJob.jdFile.fileSize)} · Visible on every applicant's profile` : 'PDF, DOCX, TXT, or MD (max 4 MB) — automatically shown inside applicant profiles'}
                    </div>
                  </div>
                </div>
                <span className="btn-outline !py-1 !px-2.5 !text-[11px] shrink-0">{newJob.jdFile ? 'Change' : 'Choose File'}</span>
                <input type="file" accept=".pdf,.doc,.docx,.txt,.md,.png,.jpg,.jpeg" className="hidden" onChange={handleNewJobJdFile} />
              </label>
            </Field>

            <Field label="Job Description Summary / Role Details (Optional)" className="sm:col-span-2">
              <textarea
                className="field !h-24 resize-none text-xs"
                placeholder="Paste role responsibilities, qualifications, and key requirements…"
                value={newJob.jdText}
                onChange={e => setNewJob({ ...newJob, jdText: e.target.value })}
              />
            </Field>
          </div>
        </Modal>
      )}

      {/* MODAL: ADD CANDIDATE WITH RESUME UPLOAD */}
      {showCandModal && (
        <Modal
          title="Add Candidate to Recruitment"
          onClose={() => setShowCandModal(false)}
          footer={
            <>
              <button onClick={() => setShowCandModal(false)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={createCandidate} className="btn-blue !py-2 !text-sm"><UserPlus size={14} /> Add Candidate</button>
            </>
          }
        >
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Full Name*"><input className="field" value={newCand.name} onChange={e => setNewCand({ ...newCand, name: e.target.value })} /></Field>
            <Field label="Email*"><input className="field" type="email" value={newCand.email} onChange={e => setNewCand({ ...newCand, email: e.target.value })} /></Field>
            <Field label="Job Opening Applied For" className="sm:col-span-2">
              <select className="field" value={newCand.jobId} onChange={e => setNewCand({ ...newCand, jobId: e.target.value })}>
                {data.jobs.map(j => <option key={j.id} value={j.id}>{j.title} ({j.department})</option>)}
              </select>
            </Field>
            <Field label="Location"><input className="field" value={newCand.location} onChange={e => setNewCand({ ...newCand, location: e.target.value })} /></Field>
            <Field label="Experience"><input className="field" value={newCand.experience} onChange={e => setNewCand({ ...newCand, experience: e.target.value })} /></Field>
            <Field label="Expected Comp"><input className="field" value={newCand.salaryExpectation} onChange={e => setNewCand({ ...newCand, salaryExpectation: e.target.value })} /></Field>
            <Field label="Source"><select className="field" value={newCand.source} onChange={e => setNewCand({ ...newCand, source: e.target.value })}><option>LinkedIn</option><option>Referral</option><option>Careers Portal</option><option>Dribbble</option><option>Direct</option></select></Field>
            <Field label="Skills (comma-separated)" className="sm:col-span-2"><input className="field" placeholder="React, AWS, SOC 2, Go" value={newCand.skills} onChange={e => setNewCand({ ...newCand, skills: e.target.value })} /></Field>

            {/* Candidate Resume Upload */}
            <Field label="Upload Candidate Resume / CV (PDF, DOCX, TXT)" className="sm:col-span-2">
              <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-dashed border-[#0064e0]/50 bg-[#eef4ff]/60 hover:bg-[#eef4ff] transition cursor-pointer">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Upload size={16} className="text-[#0064e0] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#1d1d1f] truncate">
                      {newCand.resumeFile ? newCand.resumeFile.fileName : 'Upload candidate Resume / CV'}
                    </div>
                    <div className="text-[11px] text-[#6e6e73]">
                      {newCand.resumeFile ? `${formatBytes(newCand.resumeFile.fileSize)} · Ready for inline preview` : 'PDF, DOCX, TXT, or image (max 4 MB)'}
                    </div>
                  </div>
                </div>
                <span className="btn-outline !py-1 !px-2.5 !text-[11px] shrink-0">{newCand.resumeFile ? 'Change' : 'Choose File'}</span>
                <input type="file" accept=".pdf,.doc,.docx,.txt,.md,.png,.jpg,.jpeg" className="hidden" onChange={handleNewCandResumeFile} />
              </label>
            </Field>

            <Field label="Notes" className="sm:col-span-2"><textarea className="field !h-20 resize-none" value={newCand.notes} onChange={e => setNewCand({ ...newCand, notes: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
    </>
  )
}
