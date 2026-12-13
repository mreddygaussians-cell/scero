'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  BookMarked, Check, CheckCircle2, ClipboardList, ExternalLink, FileUp,
  GraduationCap, KeyRound, LayoutDashboard, LayoutGrid, Play, Send, ShieldCheck,
  User, Clock, AlertTriangle
} from 'lucide-react'
import { Header, Metrics, Pill, Modal, Field, Empty } from '@/components/scero/ui'
import { AdminShell, ModuleIconTile } from './AdminShell'
import { getModuleMeta } from '@/lib/scero/modules'

export function UserPortal({ auth, api, onLogout, onOpenOS }) {
  const [tab, setTab] = useState('overview')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  // Submit Task / Data Request modal
  const [submitModal, setSubmitModal] = useState(null)
  const [subForm, setSubForm] = useState({ notes: '', evidenceRef: '', attested: true })

  // Request Module Access modal
  const [reqModal, setReqModal] = useState(null)

  const load = useCallback(async () => {
    try {
      const res = await api('/user/overview')
      setData(res)
    } catch (e) {
      toast.error('Failed to load User Workspace', { description: e.message })
    } finally {
      setLoading(false)
    }
  }, [api])

  useEffect(() => { load() }, [load])

  const myTasks = (data?.tasks || []).filter(t => t.kind !== 'data_request')
  const myDataReqs = (data?.tasks || []).filter(t => t.kind === 'data_request')
  const openTasksCount = (data?.tasks || []).filter(t => !['Completed', 'Submitted'].includes(t.status)).length
  const openDataReqsCount = myDataReqs.filter(t => !['Completed', 'Submitted'].includes(t.status)).length
  const pendingTrainings = (data?.trainings || []).filter(t => t.status !== 'Compliant')

  const startTask = async (t) => {
    try {
      await api(`/tasks/${t.id}`, { method: 'PUT', body: JSON.stringify({ status: 'In Progress' }) })
      toast.success('Task marked In Progress')
      await load()
    } catch (e) { toast.error(e.message) }
  }

  const submitTaskWork = async () => {
    if (!submitModal || !subForm.notes.trim()) {
      toast.error('Please enter your response or completion notes')
      return
    }
    setBusy(true)
    try {
      await api(`/tasks/${submitModal.id}/submit`, { method: 'POST', body: JSON.stringify(subForm) })
      toast.success(submitModal.kind === 'data_request' ? 'Evidence & data submitted for verification' : 'Task submitted for review')
      setSubmitModal(null)
      setSubForm({ notes: '', evidenceRef: '', attested: true })
      await load()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const completeTraining = async (tr) => {
    setBusy(true)
    try {
      await api(`/user/trainings/${tr.id}/complete`, { method: 'POST' })
      toast.success('Training completed', { description: `${tr.course} marked Compliant · synced with LMS` })
      await load()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const attestPolicy = async (pol) => {
    setBusy(true)
    try {
      await api(`/user/policies/${pol.id}/attest`, { method: 'POST' })
      toast.success('Policy digitally attested', { description: `${pol.title} (${pol.version}) logged to audit trail` })
      await load()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const submitAccessRequest = async () => {
    if (!reqModal?.moduleId || !reqModal?.justification?.trim()) {
      toast.error('Select a module and add a reason for your manager')
      return
    }
    setBusy(true)
    try {
      await api('/access-requests', {
        method: 'POST',
        body: JSON.stringify({
          requestType: 'module',
          moduleId: reqModal.moduleId,
          urgency: reqModal.urgency || 'Normal',
          justification: reqModal.justification,
        }),
      })
      toast.success('Access request sent to your Manager')
      setReqModal(null)
      await load()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const navItems = [
    { id: 'overview', label: 'My Workspace', icon: LayoutDashboard },
    { id: 'apps', label: 'Authorized Modules', icon: LayoutGrid, badge: data?.effectiveApps?.length || 0 },
    { id: 'tasks', label: 'My Tasks', icon: ClipboardList, badge: myTasks.filter(t => !['Completed', 'Submitted'].includes(t.status)).length },
    { id: 'data', label: 'Data & Evidence Reqs', icon: FileUp, badge: openDataReqsCount },
    { id: 'compliance', label: 'Trainings & Policies', icon: GraduationCap, badge: pendingTrainings.length },
    { id: 'requests', label: 'Access Requests', icon: KeyRound },
  ]

  const renderTaskCard = (t) => (
    <div key={t.id} className="card-plain bg-white rounded-2xl p-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-xs text-[#0064e0] font-semibold">{t.id}</span>
            {t.controlId && <span className="fw-badge fw-soc">{t.controlId}</span>}
            {t.moduleId && <span className="chip">{getModuleMeta(t.moduleId).label}</span>}
          </div>
          <div className="font-semibold text-[#1d1d1f] mt-1.5">{t.title}</div>
          <p className="text-xs text-[#6e6e73] mt-1">{t.description}</p>
          <div className="text-xs text-[#86868b] mt-2">
            Assigned by <strong className="text-[#1d1d1f]">{t.createdByName}</strong> · Due: <strong>{t.dueDate}</strong>
            {t.requiredArtifact && <> · Required: <strong className="text-[#515154]">{t.requiredArtifact}</strong></>}
          </div>
        </div>
        <div className="flex items-center gap-2"><Pill status={t.priority} /><Pill status={t.status} /></div>
      </div>

      {t.reviewComment && t.status === 'Revision Requested' && (
        <div className="mt-3 p-3 rounded-xl bg-[#fdeceb] text-xs text-[#c0392b] flex items-start gap-2">
          <AlertTriangle size={14} className="shrink-0 mt-0.5" />
          <div><strong>Revision requested:</strong> {t.reviewComment}</div>
        </div>
      )}

      {t.submission && (
        <div className="mt-3 p-3.5 rounded-xl bg-[#f5f9ff] border border-[#c6dcf7] text-xs">
          <div className="font-semibold text-[#0064e0]">Your Submission ({t.submission.submittedAt})</div>
          <div className="text-[#1d1d1f] mt-1">{t.submission.notes}</div>
          {t.submission.evidenceRef && <div className="font-mono text-[#515154] mt-1">Ref: {t.submission.evidenceRef}</div>}
        </div>
      )}

      {['Open', 'In Progress', 'Revision Requested'].includes(t.status) && (
        <div className="flex gap-2 mt-4 pt-3 border-t border-[#f0f0f2] flex-wrap">
          {t.status === 'Open' && (
            <button onClick={() => startTask(t)} className="btn-outline !py-1.5 !px-3.5 !text-xs">
              <Play size={12} /> Start Working
            </button>
          )}
          <button
            onClick={() => {
              setSubmitModal(t)
              setSubForm({ notes: t.submission?.notes || '', evidenceRef: t.submission?.evidenceRef || '', attested: true })
            }}
            className="btn-blue !py-1.5 !px-3.5 !text-xs"
          >
            <Send size={13} /> {t.kind === 'data_request' ? 'Submit Required Data' : 'Submit Completion'}
          </button>
          {t.moduleId && (data?.effectiveApps || []).includes(t.moduleId) && (
            <a href={`/modules/${encodeURIComponent(t.moduleId)}/`} target="_blank" rel="noopener noreferrer" className="btn-outline !py-1.5 !px-3 !text-xs ml-auto">
              Open {getModuleMeta(t.moduleId).label} <ExternalLink size={11} />
            </a>
          )}
        </div>
      )}
    </div>
  )

  return (
    <AdminShell
      portalTitle="Workspace"
      portalBadge={data?.group?.name || 'Team Member'}
      subtitle={data?.org ? `${data.org.name} · ${data.effectiveApps.length} granted modules` : ''}
      auth={auth}
      navItems={navItems}
      activeTab={tab}
      onTabChange={setTab}
      onLogout={onLogout}
      onOpenOS={onOpenOS}
    >
      {loading || !data ? (
        <div className="card-plain p-10 text-center text-sm text-[#86868b]">Loading Your Workspace…</div>
      ) : (
        <>
          {/* ===================== 1. OVERVIEW ===================== */}
          {tab === 'overview' && (
            <>
              <Header
                icon={User}
                title={`Welcome, ${data.user.name}`}
                sub={`${data.org.name}${data.group ? ` · ${data.group.name}` : ''}${data.manager ? ` · Reports to ${data.manager.name}` : ''}`}
                right={
                  data.requestableModules.length > 0 && (
                    <button
                      onClick={() => setReqModal({ moduleId: data.requestableModules[0], urgency: 'Normal', justification: '' })}
                      className="btn-outline !py-2 !px-3.5 !text-xs"
                    >
                      <KeyRound size={14} /> Request Module Access
                    </button>
                  )
                }
              />

              <Metrics items={[
                { label: 'Authorized Apps', value: data.effectiveApps.length, color: 'text-[#0064e0]', icon: LayoutGrid },
                { label: 'Open Tasks', value: openTasksCount, color: openTasksCount ? 'text-[#b76e00]' : 'text-[#1a7f4b]', icon: ClipboardList },
                { label: 'Data Reqs Due', value: openDataReqsCount, color: openDataReqsCount ? 'text-[#c0392b]' : 'text-[#1a7f4b]', icon: FileUp },
                { label: 'Pending Trainings', value: pendingTrainings.length, color: pendingTrainings.length ? 'text-[#b76e00]' : 'text-[#1a7f4b]', icon: GraduationCap },
              ]} />

              {/* Authorized Scero Modules */}
              <div className="card-plain bg-white rounded-2xl p-5 mb-5">
                <div className="flex items-center justify-between mb-3.5 flex-wrap gap-2">
                  <div>
                    <div className="font-semibold text-sm text-[#1d1d1f]">Your Authorized Scero Modules</div>
                    <div className="text-xs text-[#86868b]">Granted by your Manager within {data.group?.name || 'your team'} · click any app to open it</div>
                  </div>
                  <button onClick={() => setTab('apps')} className="text-xs font-medium text-[#0064e0] hover:underline">View all →</button>
                </div>
                {data.effectiveApps.length ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {data.effectiveApps.map(mid => {
                      const m = getModuleMeta(mid)
                      return (
                        <a
                          key={mid}
                          href={`/modules/${encodeURIComponent(mid)}/`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="card-plain p-4 text-left hover:border-[#0064e0] hover:bg-[#eef4ff]/40 transition flex flex-col gap-2.5"
                        >
                          <ModuleIconTile moduleId={mid} size="md" />
                          <div>
                            <div className="font-semibold text-sm text-[#1d1d1f]">{m.label}</div>
                            <div className="text-[11px] text-[#0064e0] mt-0.5 flex items-center gap-1">Open in new tab <ExternalLink size={10} /></div>
                          </div>
                        </a>
                      )
                    })}
                  </div>
                ) : (
                  <Empty text="No modules have been granted to your account yet. Request access from your Manager." />
                )}
              </div>

              {/* Priority Assignments */}
              <div className="grid lg:grid-cols-2 gap-5">
                <div className="card-plain bg-white rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="font-semibold text-sm text-[#1d1d1f]">Action Required · Tasks & Data Requests</div>
                    <button onClick={() => setTab('data')} className="text-xs text-[#0064e0] hover:underline">View all</button>
                  </div>
                  {data.tasks.filter(t => t.status !== 'Completed').length ? (
                    <div className="space-y-2.5">
                      {data.tasks.filter(t => t.status !== 'Completed').slice(0, 4).map(t => (
                        <div key={t.id} className="card-flat p-3.5 rounded-xl flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#1d1d1f]">{t.title}</div>
                            <div className="text-[11px] text-[#6e6e73] mt-0.5">Due {t.dueDate} · {t.kind === 'data_request' ? 'Data Request' : 'Task'}</div>
                          </div>
                          {['Open', 'In Progress', 'Revision Requested'].includes(t.status) ? (
                            <button onClick={() => { setSubmitModal(t); setSubForm({ notes: '', evidenceRef: '', attested: true }) }} className="btn-blue !py-1 !px-2.5 !text-[11px] shrink-0">Submit</button>
                          ) : <Pill status={t.status} />}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-sm text-[#6e6e73] py-6 text-center">All assigned tasks and data requests are complete.</div>
                  )}
                </div>

                {/* Trainings & Team Info */}
                <div className="card-plain bg-white rounded-2xl p-5">
                  <div className="font-semibold text-sm text-[#1d1d1f] mb-3">My Compliance Checklist</div>
                  {data.trainings.length ? (
                    <div className="space-y-2.5 mb-4">
                      {data.trainings.map(tr => (
                        <div key={tr.id} className="p-3 rounded-xl border border-[#ececed] flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#1d1d1f] truncate">{tr.course}</div>
                            <div className="text-[11px] text-[#86868b]">Due {tr.dueDate}</div>
                          </div>
                          {tr.status !== 'Compliant' ? (
                            <button disabled={busy} onClick={() => completeTraining(tr)} className="btn-blue !py-1 !px-2.5 !text-[11px] shrink-0">Complete</button>
                          ) : <Pill status="Compliant" />}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs text-[#6e6e73] mb-4">No pending training courses assigned to your account.</div>
                  )}
                  <div className="card-flat p-3.5 rounded-xl text-xs text-[#515154] space-y-1">
                    <div><strong>Team Group:</strong> {data.group?.name || 'Unassigned'}</div>
                    <div><strong>Reporting Manager:</strong> {data.manager ? `${data.manager.name} (${data.manager.email})` : 'Organization Super Admin'}</div>
                    <div><strong>Organization:</strong> {data.org.name} ({data.org.plan})</div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ===================== 2. AUTHORIZED APPS ===================== */}
          {tab === 'apps' && (
            <>
              <Header
                icon={LayoutGrid}
                title="My Authorized Scero Modules"
                sub="Only modules enabled for your organization AND authorized for your team AND granted by your Manager appear here."
                right={
                  data.requestableModules.length > 0 && (
                    <button onClick={() => setReqModal({ moduleId: data.requestableModules[0], urgency: 'Normal', justification: '' })} className="btn-blue !py-2 !px-4 !text-xs">
                      <KeyRound size={14} /> Request More Access
                    </button>
                  )
                }
              />

              {data.effectiveApps.length ? (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                  {data.effectiveApps.map(mid => {
                    const m = getModuleMeta(mid)
                    return (
                      <div key={mid} className="card-a p-5 flex flex-col justify-between gap-4">
                        <div className="flex items-start gap-3.5">
                          <ModuleIconTile moduleId={mid} size="lg" />
                          <div>
                            <div className="font-semibold text-[#1d1d1f]">{m.label}</div>
                            <span className="chip mt-1 inline-block">{m.badge}</span>
                            <p className="text-xs text-[#6e6e73] mt-2 leading-relaxed">{m.tag}</p>
                          </div>
                        </div>
                        <a href={`/modules/${encodeURIComponent(mid)}/`} target="_blank" rel="noopener noreferrer" className="btn-blue w-full justify-center !py-2 !text-xs">
                          Open in New Tab <ExternalLink size={13} />
                        </a>
                      </div>
                    )
                  })}
                </div>
              ) : <Empty text="No Scero modules currently assigned to your account." />}

              {data.requestableModules.length > 0 && (
                <div className="card-plain bg-white rounded-2xl p-5">
                  <div className="font-semibold text-sm text-[#1d1d1f] mb-1">Available in Your Team Group ({data.group?.name})</div>
                  <div className="text-xs text-[#86868b] mb-3">Ask your Manager to grant you access to any of these modules:</div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {data.requestableModules.map(mid => (
                      <div key={mid} className="p-3 rounded-xl border border-[#ececed] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <ModuleIconTile moduleId={mid} size="sm" muted />
                          <span className="text-xs font-semibold text-[#1d1d1f] truncate">{getModuleMeta(mid).label}</span>
                        </div>
                        <button onClick={() => setReqModal({ moduleId: mid, urgency: 'Normal', justification: '' })} className="btn-outline !py-1 !px-2.5 !text-[11px]">Request</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* ===================== 3. MY TASKS ===================== */}
          {tab === 'tasks' && (
            <>
              <Header icon={ClipboardList} title="My Assigned Tasks" sub="Operational tasks assigned by your Manager or Super Admin." />
              {myTasks.length ? <div className="space-y-3">{myTasks.map(renderTaskCard)}</div> : <Empty text="No operational tasks assigned to you right now." />}
            </>
          )}

          {/* ===================== 4. DATA & EVIDENCE REQUESTS ===================== */}
          {tab === 'data' && (
            <>
              <Header icon={FileUp} title="Data & Evidence Requests" sub="Submit required compliance evidence, documents, or attestations requested for audits and internal controls." />
              {myDataReqs.length ? <div className="space-y-3">{myDataReqs.map(renderTaskCard)}</div> : <Empty text="No pending compliance data or evidence requests." />}
            </>
          )}

          {/* ===================== 5. TRAININGS & POLICIES ===================== */}
          {tab === 'compliance' && (
            <>
              <Header icon={GraduationCap} title="My Trainings & Policy Attestations" sub="Synced directly with Scero LMS and Enterprise Policy Library. Completing items here updates live org compliance metrics." />

              <div className="mb-6">
                <div className="text-xs font-bold uppercase tracking-wider text-[#86868b] mb-3">Assigned Trainings ({data.trainings.length})</div>
                {data.trainings.length ? (
                  <div className="space-y-2.5">
                    {data.trainings.map(tr => (
                      <div key={tr.id} className="card-plain bg-white rounded-2xl p-4 flex items-center justify-between gap-4 flex-wrap">
                        <div>
                          <div className="font-semibold text-sm text-[#1d1d1f]">{tr.course}</div>
                          <div className="text-xs text-[#86868b] mt-0.5">Assigned {tr.assignedDate} · Due {tr.dueDate}{tr.completionDate ? ` · Completed ${tr.completionDate}` : ''}</div>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <Pill status={tr.status} />
                          {tr.status !== 'Compliant' && (
                            <button disabled={busy} onClick={() => completeTraining(tr)} className="btn-blue !py-1.5 !px-3.5 !text-xs">
                              <CheckCircle2 size={13} /> Mark Completed
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : <Empty text="No trainings assigned to your email." />}
              </div>

              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#86868b] mb-3">Corporate Policy Attestations</div>
                <div className="grid md:grid-cols-2 gap-3">
                  {data.policies.map(p => (
                    <div key={p.id} className="card-plain bg-white rounded-2xl p-4 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs text-[#0064e0]">{p.id} · {p.version}</span>
                          <Pill status={p.attested ? 'Compliant' : 'Pending'} />
                        </div>
                        <div className="font-semibold text-sm text-[#1d1d1f] mt-1">{p.title}</div>
                        <p className="text-xs text-[#6e6e73] mt-1 line-clamp-2">{p.desc}</p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-[#f0f0f2]">
                        <span className="text-[11px] text-[#86868b]">Effective {p.effectiveDate}</span>
                        {p.attested ? (
                          <span className="text-xs text-[#1a7f4b] font-semibold flex items-center gap-1"><Check size={13} /> Attested</span>
                        ) : (
                          <button disabled={busy} onClick={() => attestPolicy(p)} className="btn-outline !py-1 !px-3 !text-xs">
                            <BookMarked size={12} /> Attest Policy
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* ===================== 6. MY ACCESS REQUESTS ===================== */}
          {tab === 'requests' && (
            <>
              <Header
                icon={KeyRound}
                title="My Module Access Requests"
                sub="Request access to additional modules from your Manager and track approval decisions."
                right={
                  data.requestableModules.length > 0 && (
                    <button onClick={() => setReqModal({ moduleId: data.requestableModules[0], urgency: 'Normal', justification: '' })} className="btn-blue !py-2 !px-4 !text-xs">
                      <KeyRound size={14} /> New Access Request
                    </button>
                  )
                }
              />
              {data.accessRequests.length ? (
                <div className="space-y-2.5">
                  {data.accessRequests.map(r => (
                    <div key={r.id} className="card-plain bg-white rounded-2xl p-4 flex items-center justify-between gap-4 flex-wrap">
                      <div className="flex items-center gap-3">
                        <ModuleIconTile moduleId={r.moduleId} size="sm" />
                        <div>
                          <div className="text-sm font-semibold text-[#1d1d1f]">{r.moduleName}</div>
                          <div className="text-xs text-[#6e6e73]">{r.justification}</div>
                          <div className="text-[11px] text-[#86868b] mt-0.5">{r.id} · Submitted {r.createdAt}{r.reviewNote ? ` · Manager: ${r.reviewNote}` : ''}</div>
                        </div>
                      </div>
                      <Pill status={r.status} />
                    </div>
                  ))}
                </div>
              ) : <Empty text="You haven't raised any module access requests yet." />}
            </>
          )}
        </>
      )}

      {/* ===================== MODAL: SUBMIT TASK / DATA REQUEST ===================== */}
      {submitModal && (
        <Modal
          title={submitModal.kind === 'data_request' ? `Submit Data · ${submitModal.id}` : `Complete Task · ${submitModal.id}`}
          onClose={() => setSubmitModal(null)}
          footer={
            <>
              <button onClick={() => setSubmitModal(null)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={submitTaskWork} className="btn-blue !py-2 !text-sm"><Send size={14} /> Submit for Review</button>
            </>
          }
        >
          <div className="space-y-3">
            <div className="font-semibold text-sm text-[#1d1d1f]">{submitModal.title}</div>
            {submitModal.requiredArtifact && <div className="text-xs text-[#6e6e73]">Required deliverable: <strong>{submitModal.requiredArtifact}</strong></div>}
            <Field label="Response / Evidence Summary*">
              <textarea className="field !h-24 resize-none" placeholder="Describe the data collected or work completed…" value={subForm.notes} onChange={e => setSubForm({ ...subForm, notes: e.target.value })} />
            </Field>
            <Field label="Document / Artifact Reference (Filename, Ticket ID, or URL)">
              <input className="field font-mono" placeholder="e.g. EVD-HR-03-Q4-BGV-PACK.pdf" value={subForm.evidenceRef} onChange={e => setSubForm({ ...subForm, evidenceRef: e.target.value })} />
            </Field>
            <label className="flex items-center gap-2 text-xs text-[#424245]">
              <input type="checkbox" checked={subForm.attested} onChange={e => setSubForm({ ...subForm, attested: e.target.checked })} className="accent-[#0064e0]" />
              I digitally attest that this submission is accurate and ready for compliance audit logs.
            </label>
          </div>
        </Modal>
      )}

      {/* ===================== MODAL: REQUEST MODULE ACCESS ===================== */}
      {reqModal && (
        <Modal
          title="Request Module Access from Manager"
          onClose={() => setReqModal(null)}
          footer={
            <>
              <button onClick={() => setReqModal(null)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={submitAccessRequest} className="btn-blue !py-2 !text-sm"><Send size={14} /> Send Request</button>
            </>
          }
        >
          <div className="space-y-3">
            <Field label="Module*">
              <select className="field" value={reqModal.moduleId} onChange={e => setReqModal({ ...reqModal, moduleId: e.target.value })}>
                {(data?.requestableModules || []).map(mid => <option key={mid} value={mid}>{getModuleMeta(mid).label}</option>)}
              </select>
            </Field>
            <Field label="Urgency">
              <select className="field" value={reqModal.urgency} onChange={e => setReqModal({ ...reqModal, urgency: e.target.value })}>
                <option>Normal</option><option>High</option><option>Urgent</option>
              </select>
            </Field>
            <Field label="Why do you need access?*">
              <textarea className="field !h-24 resize-none" placeholder="Briefly explain the operational or audit task…" value={reqModal.justification} onChange={e => setReqModal({ ...reqModal, justification: e.target.value })} />
            </Field>
          </div>
        </Modal>
      )}
    </AdminShell>
  )
}
