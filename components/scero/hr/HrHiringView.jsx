'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import {
  Briefcase, Plus, Search, Star, MapPin, Calendar, ArrowRight,
  UserPlus, CheckCircle2, Users, Sparkles, X, GitBranch, Mail, Phone,
} from 'lucide-react'
import { Header, Metrics, Pill, Modal, Field, Empty } from '@/components/scero/ui'
import { HIRING_STAGES, HR_DEPARTMENTS, EMPLOYMENT_TYPES } from '@/lib/scero/hrCatalog'

export function HrHiringView({ data, api, reload, onGoOnboarding, isAuditor }) {
  const [subView, setSubView] = useState('pipeline') // pipeline | table | jobs
  const [jobFilter, setJobFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [selCand, setSelCand] = useState(null)
  const [showJobModal, setShowJobModal] = useState(false)
  const [showCandModal, setShowCandModal] = useState(false)
  const [busy, setBusy] = useState(false)

  const [newJob, setNewJob] = useState({
    title: '', department: 'Engineering', location: 'Bengaluru / Hybrid',
    type: 'Full-Time', salaryRange: '$120k – $150k', openings: 1, priority: 'High', hiringManager: '',
  })
  const [newCand, setNewCand] = useState({
    name: '', email: '', phone: '', jobId: data.jobs[0]?.id || '', location: 'Bengaluru, IN',
    experience: '5 yrs', salaryExpectation: '$130k', source: 'LinkedIn', skills: '', notes: '',
  })

  const filteredCandidates = data.candidates.filter(c => {
    if (jobFilter !== 'all' && c.jobId !== jobFilter) return false
    if (search && !`${c.name} ${c.jobTitle} ${c.department} ${(c.skills || []).join(' ')}`.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const createJob = async () => {
    if (!newJob.title.trim()) { toast.error('Job title is required'); return }
    setBusy(true)
    try {
      await api('/hr/jobs', { method: 'POST', body: JSON.stringify(newJob) })
      toast.success('Job opening published')
      setShowJobModal(false)
      setNewJob({ title: '', department: 'Engineering', location: 'Bengaluru / Hybrid', type: 'Full-Time', salaryRange: '$120k – $150k', openings: 1, priority: 'High', hiringManager: '' })
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const createCandidate = async () => {
    if (!newCand.name.trim() || !newCand.email.trim()) { toast.error('Candidate name and email are required'); return }
    setBusy(true)
    try {
      await api('/hr/candidates', { method: 'POST', body: JSON.stringify(newCand) })
      toast.success('Candidate added to pipeline')
      setShowCandModal(false)
      setNewCand({ name: '', email: '', phone: '', jobId: data.jobs[0]?.id || '', location: 'Bengaluru, IN', experience: '5 yrs', salaryExpectation: '$130k', source: 'LinkedIn', skills: '', notes: '' })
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

  return (
    <>
      <Header
        icon={Briefcase}
        title="Hiring & Recruitment (ATS)"
        sub="Manage open requisitions, evaluate candidates across interview stages, and promote offer-ready hires directly into the 12-stop Onboarding Pipeline."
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
                  {list.map(c => (
                    <div
                      key={c.id}
                      onClick={() => setSelCand(c)}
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
                  ))}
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
              <thead><tr><th>Candidate</th><th>Role & Dept</th><th>Experience</th><th>Expected Comp</th><th>Rating</th><th>Stage</th><th className="!text-right">Action</th></tr></thead>
              <tbody>
                {filteredCandidates.map(c => (
                  <tr key={c.id} className="clickable" onClick={() => setSelCand(c)}>
                    <td>
                      <div className="font-semibold text-[#1d1d1f]">{c.name}</div>
                      <div className="text-xs text-[#86868b]">{c.email} · {c.source}</div>
                    </td>
                    <td>
                      <div className="text-xs font-medium text-[#1d1d1f]">{c.jobTitle}</div>
                      <div className="text-[11px] text-[#86868b]">{c.department}</div>
                    </td>
                    <td className="text-xs">{c.experience}</td>
                    <td className="text-xs font-semibold">{c.salaryExpectation}</td>
                    <td className="text-xs font-bold text-[#ee6b1f]">★ {c.rating}.0</td>
                    <td><Pill status={c.stage} /></td>
                    <td className="text-right" onClick={e => e.stopPropagation()}>
                      {!isAuditor && c.stage !== 'Hired' && (
                        <button onClick={() => launchOnboarding(c)} className="btn-outline !py-1 !px-2.5 !text-[11px]">
                          Send to Onboarding →
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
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

      {/* CANDIDATE PROFILE SLIDE-OVER DRAWER */}
      {selCand && (
        <>
          <div className="drill-overlay" onClick={() => setSelCand(null)} />
          <aside className="drill-panel scero-scroll">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-[#e5e5ea] sticky top-0 bg-white/95 backdrop-blur z-10">
              <div className="w-10 h-10 rounded-full grad-blue flex items-center justify-center text-white font-bold text-xs shrink-0">
                {selCand.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-[#1d1d1f] truncate">{selCand.name}</div>
                <div className="text-xs text-[#86868b] truncate">{selCand.jobTitle}</div>
              </div>
              <button onClick={() => setSelCand(null)} className="ml-auto text-[#86868b] hover:text-[#1d1d1f]"><X size={18} /></button>
            </div>
            <div className="p-5 space-y-5">
              <div className="flex items-center justify-between">
                <Pill status={selCand.stage} />
                <span className="text-xs font-bold text-[#ee6b1f]">Rating: ★ {selCand.rating} / 5</span>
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
                  <div className="grid grid-cols-2 gap-1.5">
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
            </div>
          </aside>
        </>
      )}

      {/* MODAL: POST JOB */}
      {showJobModal && (
        <Modal
          title="Post New Job Requisition"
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
          </div>
        </Modal>
      )}

      {/* MODAL: ADD CANDIDATE */}
      {showCandModal && (
        <Modal
          title="Add Candidate to Pipeline"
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
            <Field label="Job Requisition" className="sm:col-span-2">
              <select className="field" value={newCand.jobId} onChange={e => setNewCand({ ...newCand, jobId: e.target.value })}>
                {data.jobs.map(j => <option key={j.id} value={j.id}>{j.title} ({j.department})</option>)}
              </select>
            </Field>
            <Field label="Location"><input className="field" value={newCand.location} onChange={e => setNewCand({ ...newCand, location: e.target.value })} /></Field>
            <Field label="Experience"><input className="field" value={newCand.experience} onChange={e => setNewCand({ ...newCand, experience: e.target.value })} /></Field>
            <Field label="Expected Comp"><input className="field" value={newCand.salaryExpectation} onChange={e => setNewCand({ ...newCand, salaryExpectation: e.target.value })} /></Field>
            <Field label="Source"><select className="field" value={newCand.source} onChange={e => setNewCand({ ...newCand, source: e.target.value })}><option>LinkedIn</option><option>Referral</option><option>Careers Portal</option><option>Dribbble</option><option>Direct</option></select></Field>
            <Field label="Skills (comma-separated)" className="sm:col-span-2"><input className="field" placeholder="React, AWS, SOC 2, Go" value={newCand.skills} onChange={e => setNewCand({ ...newCand, skills: e.target.value })} /></Field>
            <Field label="Notes" className="sm:col-span-2"><textarea className="field !h-20 resize-none" value={newCand.notes} onChange={e => setNewCand({ ...newCand, notes: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
    </>
  )
}
