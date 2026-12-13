'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  Check, CheckCircle2, ClipboardList, ExternalLink, FileCheck2, FolderKanban,
  GraduationCap, KeyRound, LayoutDashboard, Lock, Plus, Send, Trash2, UserPlus,
  Users, X, ArrowUpRight, AlertTriangle
} from 'lucide-react'
import { Header, Metrics, Pill, Modal, Field, Empty } from '@/components/scero/ui'
import { AdminShell, ModuleIconTile } from './AdminShell'
import { MODULE_CATALOG, getModuleMeta } from '@/lib/scero/modules'

export function ManagerPortal({ auth, api, onLogout, onOpenOS }) {
  const [tab, setTab] = useState('overview')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  // Add Team User modal
  const [showAddUser, setShowAddUser] = useState(false)
  const [newUser, setNewUser] = useState({ name: '', email: '', title: '', password: '', groupId: '', apps: [] })

  // Edit User Module Access modal
  const [accessUser, setAccessUser] = useState(null)

  // Request Module from Super Admin modal
  const [reqModal, setReqModal] = useState(null)

  // Assign Task / Data Request modal
  const [showTaskModal, setShowTaskModal] = useState(false)
  const [newTask, setNewTask] = useState({ kind: 'task', title: '', description: '', assigneeId: '', moduleId: '', controlId: '', priority: 'High', dueDate: '', requiredArtifact: '' })

  // Review User Submission modal
  const [reviewTask, setReviewTask] = useState(null)
  const [reviewComment, setReviewComment] = useState('')

  // Submit Manager's own assigned task (assigned by Super Admin)
  const [submitOwnTask, setSubmitOwnTask] = useState(null)
  const [ownSub, setOwnSub] = useState({ notes: '', evidenceRef: '', attested: true })

  const load = useCallback(async () => {
    try {
      const res = await api('/manager/overview')
      setData(res)
    } catch (e) {
      toast.error('Failed to load Manager Portal', { description: e.message })
    } finally {
      setLoading(false)
    }
  }, [api])

  useEffect(() => { load() }, [load])

  const allowedMods = data?.allowedModules || []
  const allowedSet = new Set(allowedMods)
  const orgEnabledSet = new Set(data?.org?.enabledModules || [])
  const primaryGroup = data?.groups?.[0] || null
  const isGroupDisabled = primaryGroup?.status === 'disabled'
  const pendingUserReqs = (data?.incomingRequests || []).filter(r => r.status === 'Pending')
  const pendingReviews = (data?.tasks || []).filter(t => t.status === 'Submitted' && t.assigneeId !== auth.user.id)

  const openAddUserModal = () => {
    setNewUser({
      name: '', email: '', title: '', password: '',
      groupId: primaryGroup?.id || '',
      apps: [...allowedMods],
    })
    setShowAddUser(true)
  }

  const addTeamUser = async () => {
    if (!newUser.name.trim() || !newUser.email.trim()) { toast.error('Name and email are required'); return }
    setBusy(true)
    try {
      await api('/manager/users', { method: 'POST', body: JSON.stringify(newUser) })
      toast.success('Team member added', { description: `${newUser.name} added to team, HR Registry & onboarding LMS` })
      setShowAddUser(false)
      await load()
    } catch (e) { toast.error('Could not add user', { description: e.message }) } finally { setBusy(false) }
  }

  const saveUserAccess = async () => {
    if (!accessUser) return
    setBusy(true)
    try {
      await api(`/manager/users/${accessUser.id}`, {
        method: 'PUT',
        body: JSON.stringify({ apps: accessUser.apps, title: accessUser.title, status: accessUser.status }),
      })
      toast.success('User module permissions updated', { description: `${accessUser.name} now has ${accessUser.apps.length} module(s)` })
      setAccessUser(null)
      await load()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const removeTeamUser = async (u) => {
    if (!window.confirm(`Remove ${u.name} (${u.email}) from your team?`)) return
    try {
      await api(`/manager/users/${u.id}`, { method: 'DELETE' })
      toast.success(`${u.name} removed from team`)
      await load()
    } catch (e) { toast.error(e.message) }
  }

  const submitModuleRequest = async () => {
    if (!reqModal?.moduleId || !reqModal?.justification?.trim()) {
      toast.error('Select a module and add business justification')
      return
    }
    setBusy(true)
    try {
      await api('/access-requests', {
        method: 'POST',
        body: JSON.stringify({
          requestType: 'module',
          moduleId: reqModal.moduleId,
          groupId: primaryGroup?.id,
          urgency: reqModal.urgency || 'Normal',
          justification: reqModal.justification,
        }),
      })
      toast.success('Request raised to Organization Super Admin', {
        description: `${getModuleMeta(reqModal.moduleId).label} request is pending approval`,
      })
      setReqModal(null)
      await load()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const decideUserReq = async (req, decision) => {
    const note = decision === 'reject' ? (window.prompt('Optional reason:') || '') : 'Approved by Team Manager'
    setBusy(true)
    try {
      await api(`/access-requests/${req.id}/decide`, { method: 'POST', body: JSON.stringify({ decision, note }) })
      toast.success(decision === 'approve' ? 'Module granted to team member' : 'Request rejected')
      await load()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const openTaskModal = (preset = {}) => {
    setNewTask({
      kind: preset.kind || 'task',
      title: preset.title || '',
      description: preset.description || '',
      assigneeId: preset.assigneeId || data?.teamUsers?.[0]?.id || '',
      moduleId: preset.moduleId || allowedMods[0] || '',
      controlId: preset.controlId || '',
      priority: preset.priority || 'High',
      dueDate: preset.dueDate || '',
      requiredArtifact: preset.requiredArtifact || '',
    })
    setShowTaskModal(true)
  }

  const createTask = async () => {
    if (!newTask.title.trim() || !newTask.assigneeId) { toast.error('Title and team assignee required'); return }
    setBusy(true)
    try {
      await api('/tasks', { method: 'POST', body: JSON.stringify(newTask) })
      toast.success(newTask.kind === 'data_request' ? 'Data request sent to team member' : 'Task assigned')
      setShowTaskModal(false)
      await load()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const reviewSubmission = async (decision) => {
    if (!reviewTask) return
    setBusy(true)
    try {
      await api(`/tasks/${reviewTask.id}/review`, { method: 'POST', body: JSON.stringify({ decision, comment: reviewComment }) })
      toast.success(decision === 'approve' ? 'Verified & completed' : 'Sent back for revision')
      setReviewTask(null)
      setReviewComment('')
      await load()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const submitOwnAssignedTask = async () => {
    if (!submitOwnTask || !ownSub.notes.trim()) { toast.error('Add completion notes'); return }
    setBusy(true)
    try {
      await api(`/tasks/${submitOwnTask.id}/submit`, { method: 'POST', body: JSON.stringify(ownSub) })
      toast.success('Submitted to Super Admin for review')
      setSubmitOwnTask(null)
      setOwnSub({ notes: '', evidenceRef: '', attested: true })
      await load()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const navItems = [
    { id: 'overview', label: 'Team Overview', icon: LayoutDashboard },
    { id: 'team', label: 'My Team & Access', icon: Users, badge: data?.teamUsers?.length || 0 },
    { id: 'modules', label: 'Modules & Requests', icon: KeyRound, badge: pendingUserReqs.length },
    { id: 'tasks', label: 'Tasks & Data Reqs', icon: ClipboardList, badge: pendingReviews.length },
    { id: 'trainings', label: 'Team Trainings', icon: GraduationCap },
  ]

  const ungrantedOrgModules = MODULE_CATALOG.filter(m => !allowedSet.has(m.id))

  return (
    <AdminShell
      portalTitle="Manager"
      portalBadge={primaryGroup?.name || 'Team Manager'}
      subtitle={data?.org ? `${data.org.name} · ${allowedMods.length} authorized group modules` : ''}
      auth={auth}
      navItems={navItems}
      activeTab={tab}
      onTabChange={setTab}
      onLogout={onLogout}
      onOpenOS={onOpenOS}
    >
      {loading || !data ? (
        <div className="card-plain p-10 text-center text-sm text-[#86868b]">Loading Manager Portal…</div>
      ) : isGroupDisabled ? (
        <div className="card-a p-8 max-w-xl mx-auto text-center my-8">
          <div className="w-12 h-12 rounded-2xl bg-[#fef3e0] mx-auto flex items-center justify-center mb-4">
            <Lock size={22} className="text-[#b76e00]" />
          </div>
          <span className="status-pill pill-amber mb-2">Disabled</span>
          <h2 className="text-lg font-bold text-[#1d1d1f] mt-1">{primaryGroup.name} is Currently Disabled</h2>
          <p className="text-sm text-[#6e6e73] mt-2 leading-relaxed">
            {primaryGroup.disabledReason || 'This manager group workspace has been temporarily disabled. Please use the dedicated HR Management Suite directly.'}
          </p>
          <div className="mt-6 flex items-center justify-center gap-3 flex-wrap">
            <a href="/modules/hr/" className="btn-blue !py-2.5 !px-5 !text-xs">
              Open HR Management Suite <ExternalLink size={13} />
            </a>
            <a href="/?os=1" className="btn-outline !py-2.5 !px-4 !text-xs">
              Scero OS Launchpad
            </a>
          </div>
        </div>
      ) : (
        <>
          {/* ===================== 1. OVERVIEW ===================== */}
          {tab === 'overview' && (
            <>
              <Header
                icon={FolderKanban}
                title={`${primaryGroup?.name || 'Team'} · Manager Portal`}
                sub="Manage your team members, grant user access strictly within your authorized group modules, assign tasks/data requests, or request additional modules from Super Admin."
                right={
                  <div className="flex gap-2 flex-wrap">
                    <button onClick={openAddUserModal} className="btn-outline !py-2 !px-3.5 !text-xs"><UserPlus size={14} /> Add User</button>
                    <button onClick={() => openTaskModal()} className="btn-blue !py-2 !px-4 !text-xs"><Plus size={14} /> Assign Task</button>
                  </div>
                }
              />

              <Metrics items={[
                { label: 'Team Members', value: data.teamUsers.length, icon: Users },
                { label: 'Group Modules', value: allowedMods.length, color: 'text-[#0064e0]', icon: FolderKanban },
                { label: 'User Access Reqs', value: pendingUserReqs.length, color: pendingUserReqs.length ? 'text-[#b76e00]' : 'text-[#1d1d1f]', icon: KeyRound },
                { label: 'Reviews Pending', value: pendingReviews.length, color: pendingReviews.length ? 'text-[#0064e0]' : 'text-[#1a7f4b]', icon: FileCheck2 },
              ]} />

              {/* Group Authorized Modules Quick Launch */}
              <div className="card-plain bg-white rounded-2xl p-5 mb-5">
                <div className="flex items-center justify-between mb-3.5 flex-wrap gap-2">
                  <div>
                    <div className="font-semibold text-sm text-[#1d1d1f]">Your Group&apos;s Authorized Scero Modules ({allowedMods.length})</div>
                    <div className="text-xs text-[#86868b]">Granted by your Organization Super Admin · need another module? Raise a request anytime</div>
                  </div>
                  <button
                    onClick={() => setReqModal({ moduleId: ungrantedOrgModules[0]?.id || '', urgency: 'Normal', justification: '' })}
                    className="btn-outline !py-1.5 !px-3 !text-xs"
                  >
                    <ArrowUpRight size={13} /> Request Another Module
                  </button>
                </div>
                {allowedMods.length ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                    {allowedMods.map(mid => (
                      <a
                        key={mid}
                        href={`/modules/${encodeURIComponent(mid)}/`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2.5 p-3 rounded-xl border border-[#ececed] hover:border-[#0064e0] hover:bg-[#eef4ff]/50 transition text-left"
                      >
                        <ModuleIconTile moduleId={mid} size="sm" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#1d1d1f] truncate">{getModuleMeta(mid).label}</div>
                          <div className="text-[10px] text-[#86868b] flex items-center gap-0.5">Open in new tab <ExternalLink size={9} /></div>
                        </div>
                      </a>
                    ))}
                  </div>
                ) : (
                  <Empty text="Your group does not have any modules assigned yet. Raise a request to your Super Admin." />
                )}
              </div>

              <div className="grid lg:grid-cols-2 gap-5">
                {/* Pending User Access Requests */}
                <div className="card-plain bg-white rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="font-semibold text-sm text-[#1d1d1f]">Team User Access Requests</div>
                    <button onClick={() => setTab('modules')} className="text-xs text-[#0064e0] hover:underline">Manage</button>
                  </div>
                  {pendingUserReqs.length ? (
                    <div className="space-y-2.5">
                      {pendingUserReqs.map(r => (
                        <div key={r.id} className="card-flat p-3.5 rounded-xl">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#1d1d1f]">{r.requesterName}</span>
                            <Pill status={r.urgency} />
                          </div>
                          <div className="text-xs text-[#515154] mt-1">Requests <strong>{r.moduleName}</strong></div>
                          <p className="text-xs text-[#6e6e73] mt-1">{r.justification}</p>
                          <div className="flex gap-2 mt-2.5">
                            <button disabled={busy} onClick={() => decideUserReq(r, 'approve')} className="btn-blue !py-1 !px-3 !text-[11px]"><Check size={12} /> Grant Access</button>
                            <button disabled={busy} onClick={() => decideUserReq(r, 'reject')} className="btn-outline !py-1 !px-3 !text-[11px]">Reject</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-sm text-[#6e6e73] py-6 text-center">No pending access requests from your team.</div>
                  )}
                </div>

                {/* Submissions Awaiting Manager Review */}
                <div className="card-plain bg-white rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="font-semibold text-sm text-[#1d1d1f]">Submissions to Verify</div>
                    <button onClick={() => setTab('tasks')} className="text-xs text-[#0064e0] hover:underline">All tasks</button>
                  </div>
                  {pendingReviews.length ? (
                    <div className="space-y-2.5">
                      {pendingReviews.map(t => (
                        <div key={t.id} className="card-flat p-3.5 rounded-xl flex items-start justify-between gap-3">
                          <div>
                            <div className="text-xs font-semibold text-[#1d1d1f]">{t.title}</div>
                            <div className="text-[11px] text-[#6e6e73] mt-0.5">By {t.assigneeName} · {t.submission?.evidenceRef || 'Notes attached'}</div>
                          </div>
                          <button onClick={() => { setReviewTask(t); setReviewComment('') }} className="btn-blue !py-1 !px-3 !text-[11px] shrink-0">Review</button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-sm text-[#6e6e73] py-6 text-center">No pending team submissions to review.</div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* ===================== 2. MY TEAM & USER ACCESS ===================== */}
          {tab === 'team' && (
            <>
              <Header
                icon={Users}
                title="My Team & User Module Access"
                sub="Add or remove users in your team and decide which of your group's authorized modules each user can access."
                right={
                  <button onClick={openAddUserModal} className="btn-blue !py-2 !px-4 !text-xs">
                    <UserPlus size={14} /> Add User to Team
                  </button>
                }
              />

              {data.teamUsers.length ? (
                <div className="space-y-3">
                  {data.teamUsers.map(u => (
                    <div key={u.id} className="card-plain bg-white rounded-2xl p-5">
                      <div className="flex items-start justify-between gap-4 flex-wrap pb-3 border-b border-[#f0f0f2]">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-[#1d1d1f]">{u.name}</span>
                            <Pill status={u.status} />
                            <span className="chip">{u.effectiveApps.length}/{allowedMods.length} group modules</span>
                          </div>
                          <div className="text-xs text-[#86868b] mt-0.5">{u.email}{u.title ? ` · ${u.title}` : ''}</div>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => openTaskModal({ assigneeId: u.id })} className="btn-outline !py-1.5 !px-3 !text-xs">Assign Task</button>
                          <button onClick={() => setAccessUser({ ...u, apps: [...u.effectiveApps] })} className="btn-blue !py-1.5 !px-3 !text-xs">Manage Access</button>
                          <button onClick={() => removeTeamUser(u)} className="btn-outline !py-1.5 !px-2.5 !text-xs !text-[#c0392b]" title="Remove user"><Trash2 size={13} /></button>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {u.effectiveApps.length ? u.effectiveApps.map(mid => (
                          <span key={mid} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#f5f5f7] border border-[#e5e5ea] text-xs font-medium text-[#1d1d1f]">
                            <ModuleIconTile moduleId={mid} size="sm" /> {getModuleMeta(mid).label}
                          </span>
                        )) : <span className="text-xs text-[#86868b]">No modules granted yet. Click &ldquo;Manage Access&rdquo; to assign.</span>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <Empty text="No users in your team yet. Click 'Add User to Team' to onboard your first team member." />
              )}
            </>
          )}

          {/* ===================== 3. MODULES & ACCESS REQUESTS ===================== */}
          {tab === 'modules' && (
            <>
              <Header
                icon={KeyRound}
                title="Group Modules & Access Requests"
                sub="Approve access requests from your team users, or raise a request to your Super Admin when your team needs access to another Scero module."
                right={
                  <button
                    onClick={() => setReqModal({ moduleId: ungrantedOrgModules[0]?.id || '', urgency: 'Normal', justification: '' })}
                    className="btn-blue !py-2 !px-4 !text-xs"
                  >
                    <ArrowUpRight size={14} /> Request Module from Super Admin
                  </button>
                }
              />

              {/* Incoming User Requests */}
              <div className="mb-6">
                <div className="text-xs font-bold uppercase tracking-wider text-[#86868b] mb-3">
                  Incoming Requests from Team Users ({data.incomingRequests.length})
                </div>
                {data.incomingRequests.length ? (
                  <div className="space-y-2.5">
                    {data.incomingRequests.map(r => (
                      <div key={r.id} className="card-plain bg-white rounded-2xl p-4">
                        <div className="flex items-start justify-between gap-3 flex-wrap">
                          <div className="flex items-start gap-3">
                            <ModuleIconTile moduleId={r.moduleId} size="md" />
                            <div>
                              <div className="text-sm font-semibold text-[#1d1d1f]">{r.requesterName} requested <span className="text-[#0064e0]">{r.moduleName}</span></div>
                              <div className="text-xs text-[#86868b]">{r.requesterEmail} · {r.createdAt}</div>
                              <p className="text-xs text-[#424245] mt-1.5">{r.justification}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2"><Pill status={r.urgency} /><Pill status={r.status} /></div>
                        </div>
                        {r.status === 'Pending' && (
                          <div className="flex gap-2 mt-3 pt-3 border-t border-[#f0f0f2]">
                            <button disabled={busy} onClick={() => decideUserReq(r, 'approve')} className="btn-blue !py-1.5 !px-3.5 !text-xs"><Check size={13} /> Approve & Grant</button>
                            <button disabled={busy} onClick={() => decideUserReq(r, 'reject')} className="btn-outline !py-1.5 !px-3.5 !text-xs !text-[#c0392b]"><X size={13} /> Reject</button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : <Empty text="No module requests from your team users." />}
              </div>

              {/* Outgoing Requests to Super Admin */}
              <div className="mb-6">
                <div className="text-xs font-bold uppercase tracking-wider text-[#86868b] mb-3">
                  My Requests to Organization Super Admin ({data.outgoingRequests.length})
                </div>
                {data.outgoingRequests.length ? (
                  <div className="space-y-2.5">
                    {data.outgoingRequests.map(r => (
                      <div key={r.id} className="card-plain bg-white rounded-2xl p-4 flex items-center justify-between gap-4 flex-wrap">
                        <div className="flex items-center gap-3">
                          <ModuleIconTile moduleId={r.moduleId} size="sm" />
                          <div>
                            <div className="text-sm font-semibold text-[#1d1d1f]">{r.moduleName}</div>
                            <div className="text-xs text-[#6e6e73]">{r.justification}</div>
                            <div className="text-[11px] text-[#86868b] mt-0.5">{r.id} · Raised {r.createdAt}{r.reviewNote ? ` · Super Admin: ${r.reviewNote}` : ''}</div>
                          </div>
                        </div>
                        <Pill status={r.status} />
                      </div>
                    ))}
                  </div>
                ) : <Empty text="You haven't requested any additional modules from Super Admin yet." />}
              </div>

              {/* Locked Modules Catalog */}
              <div className="card-plain bg-white rounded-2xl p-5">
                <div className="font-semibold text-sm text-[#1d1d1f] mb-1">Additional Scero Modules</div>
                <div className="text-xs text-[#86868b] mb-3.5">Modules outside your current group permissions. Raise a request to your Super Admin if your team needs access.</div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {ungrantedOrgModules.map(m => {
                    const orgHasIt = orgEnabledSet.has(m.id)
                    return (
                      <div key={m.id} className="p-3.5 rounded-xl border border-[#ececed] bg-[#fafbfc] flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ModuleIconTile moduleId={m.id} size="sm" muted />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#1d1d1f] truncate">{m.label}</div>
                            <div className="text-[10px] text-[#86868b]">{orgHasIt ? 'In Org Plan' : 'Requires HQ Upgrade'}</div>
                          </div>
                        </div>
                        <button
                          onClick={() => setReqModal({ moduleId: m.id, urgency: 'Normal', justification: '' })}
                          className="btn-outline !py-1 !px-2.5 !text-[11px] shrink-0"
                        >
                          Request
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            </>
          )}

          {/* ===================== 4. TEAM TASKS & DATA REQUESTS ===================== */}
          {tab === 'tasks' && (
            <>
              <Header
                icon={ClipboardList}
                title="Team Tasks & Compliance Data Requests"
                sub="Assign tasks or required evidence/data requests to your team members and verify their submissions."
                right={
                  <button onClick={() => openTaskModal()} className="btn-blue !py-2 !px-4 !text-xs">
                    <Plus size={14} /> Assign Task / Data Req
                  </button>
                }
              />

              <div className="space-y-3">
                {data.tasks.map(t => {
                  const assignedToMe = t.assigneeId === auth.user.id
                  return (
                    <div key={t.id} className="card-plain bg-white rounded-2xl p-5">
                      <div className="flex items-start justify-between gap-4 flex-wrap">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs text-[#0064e0] font-semibold">{t.id}</span>
                            <span className="chip">{t.kind === 'data_request' ? 'Data Request' : 'Task'}</span>
                            {t.controlId && <span className="fw-badge fw-soc">{t.controlId}</span>}
                            {assignedToMe && <span className="status-pill pill-blue">Assigned to You</span>}
                          </div>
                          <div className="font-semibold text-[#1d1d1f] mt-1.5">{t.title}</div>
                          <p className="text-xs text-[#6e6e73] mt-1">{t.description}</p>
                          <div className="text-xs text-[#86868b] mt-2">
                            Assignee: <strong className="text-[#1d1d1f]">{t.assigneeName}</strong> · Due: <strong>{t.dueDate}</strong>{t.requiredArtifact ? ` · Deliverable: ${t.requiredArtifact}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-2"><Pill status={t.priority} /><Pill status={t.status} /></div>
                      </div>

                      {assignedToMe && ['Open', 'In Progress', 'Revision Requested'].includes(t.status) && (
                        <div className="mt-3 pt-3 border-t border-[#f0f0f2]">
                          <button onClick={() => setSubmitOwnTask(t)} className="btn-blue !py-1.5 !px-3.5 !text-xs">
                            <Send size={13} /> Submit Completion / Evidence
                          </button>
                        </div>
                      )}

                      {t.submission && (
                        <div className="mt-3 p-3.5 rounded-xl bg-[#f5f9ff] border border-[#c6dcf7]">
                          <div className="text-xs font-semibold text-[#0064e0]">Submitted {t.submission.submittedAt}</div>
                          <p className="text-xs text-[#1d1d1f] mt-1">{t.submission.notes}</p>
                          {t.submission.evidenceRef && <div className="text-xs font-mono text-[#515154] mt-1">Ref: {t.submission.evidenceRef}</div>}
                          {!assignedToMe && t.status === 'Submitted' && (
                            <div className="mt-2.5">
                              <button onClick={() => { setReviewTask(t); setReviewComment('') }} className="btn-blue !py-1 !px-3 !text-xs">Review & Verify</button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
                {!data.tasks.length && <Empty text="No team tasks or data requests yet." />}
              </div>
            </>
          )}

          {/* ===================== 5. TEAM TRAININGS ===================== */}
          {tab === 'trainings' && (
            <>
              <Header
                icon={GraduationCap}
                title="Team Training Compliance"
                sub="Live sync with Scero Employee Trainings (LMS). Follow up immediately on pending or overdue compliance courses."
              />
              <div className="card-plain bg-white rounded-2xl overflow-hidden">
                <div className="overflow-x-auto scero-scroll">
                  <table className="tbl">
                    <thead><tr><th>Employee</th><th>Course</th><th>Due Date</th><th>Status</th><th className="!text-right">Action</th></tr></thead>
                    <tbody>
                      {data.trainings.map(tr => (
                        <tr key={tr.id || `${tr.empId}-${tr.course}`}>
                          <td className="font-semibold text-[#1d1d1f]">{tr.name}</td>
                          <td>{tr.course}</td>
                          <td className="text-xs text-[#6e6e73]">{tr.dueDate}</td>
                          <td><Pill status={tr.status} /></td>
                          <td className="text-right">
                            {tr.status !== 'Compliant' ? (
                              <button
                                onClick={() => openTaskModal({
                                  kind: 'task',
                                  title: `Complete mandatory course: ${tr.course}`,
                                  description: `Training status is currently ${tr.status} (due ${tr.dueDate}). Complete this course in Scero LMS and confirm.`,
                                  moduleId: 'train',
                                  controlId: 'TRN-01',
                                  priority: tr.status === 'Overdue' ? 'Critical' : 'High',
                                })}
                                className="btn-outline !py-1 !px-2.5 !text-[11px]"
                              >
                                Create Follow-up Task
                              </button>
                            ) : <span className="text-xs text-[#1a7f4b] font-medium">Completed {tr.completionDate}</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* ===================== MODAL: ADD TEAM USER ===================== */}
      {showAddUser && (
        <Modal
          title="Add User to Your Team"
          onClose={() => setShowAddUser(false)}
          footer={
            <>
              <button onClick={() => setShowAddUser(false)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={addTeamUser} className="btn-blue !py-2 !text-sm"><UserPlus size={14} /> Add User</button>
            </>
          }
        >
          <div className="space-y-3">
            <Field label="Full Name*"><input className="field" value={newUser.name} onChange={e => setNewUser({ ...newUser, name: e.target.value })} /></Field>
            <Field label="Work Email*"><input className="field" value={newUser.email} onChange={e => setNewUser({ ...newUser, email: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Job Title"><input className="field" placeholder="e.g. HR Specialist" value={newUser.title} onChange={e => setNewUser({ ...newUser, title: e.target.value })} /></Field>
              <Field label="Temp Password"><input className="field" value={newUser.password} onChange={e => setNewUser({ ...newUser, password: e.target.value })} /></Field>
            </div>
            <div>
              <div className="field-label">Grant Modules (bounded by your group&apos;s authorized modules)</div>
              <div className="grid grid-cols-2 gap-2 mt-1">
                {allowedMods.map(mid => {
                  const checked = newUser.apps.includes(mid)
                  return (
                    <label key={mid} className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-xs cursor-pointer ${checked ? 'border-[#0064e0] bg-[#eef4ff]' : 'border-[#e5e5ea]'}`}>
                      <input type="checkbox" checked={checked} onChange={() => setNewUser(u => ({ ...u, apps: checked ? u.apps.filter(x => x !== mid) : [...u.apps, mid] }))} className="accent-[#0064e0]" />
                      <ModuleIconTile moduleId={mid} size="sm" muted={!checked} />
                      <span className="truncate font-medium">{getModuleMeta(mid).label}</span>
                    </label>
                  )
                })}
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* ===================== MODAL: MANAGE USER MODULE ACCESS ===================== */}
      {accessUser && (
        <Modal
          title={`Module Access · ${accessUser.name}`}
          onClose={() => setAccessUser(null)}
          footer={
            <>
              <button onClick={() => setAccessUser(null)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={saveUserAccess} className="btn-blue !py-2 !text-sm"><Check size={14} /> Save Access</button>
            </>
          }
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Job Title"><input className="field" value={accessUser.title || ''} onChange={e => setAccessUser({ ...accessUser, title: e.target.value })} /></Field>
              <Field label="Account Status">
                <select className="field" value={accessUser.status} onChange={e => setAccessUser({ ...accessUser, status: e.target.value })}>
                  <option value="active">Active</option><option value="suspended">Suspended</option>
                </select>
              </Field>
            </div>
            <div>
              <div className="field-label">Authorized Group Modules</div>
              <div className="grid grid-cols-2 gap-2 mt-1">
                {allowedMods.map(mid => {
                  const checked = accessUser.apps.includes(mid)
                  return (
                    <label key={mid} className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-xs cursor-pointer ${checked ? 'border-[#0064e0] bg-[#eef4ff]' : 'border-[#e5e5ea]'}`}>
                      <input type="checkbox" checked={checked} onChange={() => setAccessUser(u => ({ ...u, apps: checked ? u.apps.filter(x => x !== mid) : [...u.apps, mid] }))} className="accent-[#0064e0]" />
                      <ModuleIconTile moduleId={mid} size="sm" muted={!checked} />
                      <span className="truncate font-medium">{getModuleMeta(mid).label}</span>
                    </label>
                  )
                })}
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* ===================== MODAL: REQUEST MODULE FROM SUPER ADMIN ===================== */}
      {reqModal && (
        <Modal
          title="Raise Module Access Request to Super Admin"
          onClose={() => setReqModal(null)}
          footer={
            <>
              <button onClick={() => setReqModal(null)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={submitModuleRequest} className="btn-blue !py-2 !text-sm"><Send size={14} /> Submit Request</button>
            </>
          }
        >
          <div className="space-y-3">
            <Field label="Module Needed*">
              <select className="field" value={reqModal.moduleId} onChange={e => setReqModal({ ...reqModal, moduleId: e.target.value })}>
                {ungrantedOrgModules.map(m => (
                  <option key={m.id} value={m.id}>{m.label} ({orgEnabledSet.has(m.id) ? 'Active in Org Plan' : 'Needs HQ Purchase'})</option>
                ))}
              </select>
            </Field>
            <Field label="Urgency">
              <select className="field" value={reqModal.urgency} onChange={e => setReqModal({ ...reqModal, urgency: e.target.value })}>
                <option>Normal</option><option>High</option><option>Urgent</option>
              </select>
            </Field>
            <Field label="Business Justification*">
              <textarea className="field !h-24 resize-none" placeholder="Explain why your team needs access to this module…" value={reqModal.justification} onChange={e => setReqModal({ ...reqModal, justification: e.target.value })} />
            </Field>
          </div>
        </Modal>
      )}

      {/* ===================== MODAL: ASSIGN TASK / DATA REQUEST ===================== */}
      {showTaskModal && data && (
        <Modal
          wide
          title="Assign Task or Data / Evidence Request"
          onClose={() => setShowTaskModal(false)}
          footer={
            <>
              <button onClick={() => setShowTaskModal(false)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={createTask} className="btn-blue !py-2 !text-sm"><Plus size={14} /> Assign to Team Member</button>
            </>
          }
        >
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Type">
              <select className="field" value={newTask.kind} onChange={e => setNewTask({ ...newTask, kind: e.target.value })}>
                <option value="task">Operational Task</option>
                <option value="data_request">Data / Evidence Request</option>
              </select>
            </Field>
            <Field label="Team Member*">
              <select className="field" value={newTask.assigneeId} onChange={e => setNewTask({ ...newTask, assigneeId: e.target.value })}>
                <option value="">Select user…</option>
                {data.teamUsers.map(u => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
              </select>
            </Field>
            <Field label="Title*" className="sm:col-span-2">
              <input className="field" value={newTask.title} onChange={e => setNewTask({ ...newTask, title: e.target.value })} />
            </Field>
            <Field label="Details / Data Needed" className="sm:col-span-2">
              <textarea className="field !h-20 resize-none" value={newTask.description} onChange={e => setNewTask({ ...newTask, description: e.target.value })} />
            </Field>
            <Field label="Module">
              <select className="field" value={newTask.moduleId} onChange={e => setNewTask({ ...newTask, moduleId: e.target.value })}>
                {allowedMods.map(mid => <option key={mid} value={mid}>{getModuleMeta(mid).label}</option>)}
              </select>
            </Field>
            <Field label="Linked Control (optional)">
              <select className="field" value={newTask.controlId} onChange={e => setNewTask({ ...newTask, controlId: e.target.value })}>
                <option value="">None</option>
                {(data.controls || []).map(c => <option key={c.id} value={c.id}>{c.id} — {c.title.slice(0, 44)}</option>)}
              </select>
            </Field>
            <Field label="Priority">
              <select className="field" value={newTask.priority} onChange={e => setNewTask({ ...newTask, priority: e.target.value })}>
                <option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
              </select>
            </Field>
            <Field label="Due Date">
              <input type="date" className="field" value={newTask.dueDate} onChange={e => setNewTask({ ...newTask, dueDate: e.target.value })} />
            </Field>
            <Field label="Required Artifact / Format" className="sm:col-span-2">
              <input className="field" placeholder="e.g. PDF sign-off, CSV export, screenshot ref" value={newTask.requiredArtifact} onChange={e => setNewTask({ ...newTask, requiredArtifact: e.target.value })} />
            </Field>
          </div>
        </Modal>
      )}

      {/* ===================== MODAL: REVIEW USER SUBMISSION ===================== */}
      {reviewTask && (
        <Modal
          title={`Verify Submission · ${reviewTask.id}`}
          onClose={() => setReviewTask(null)}
          footer={
            <>
              <button disabled={busy} onClick={() => reviewSubmission('revise')} className="btn-outline !py-2 !text-sm !text-[#c0392b]">Request Revision</button>
              <button disabled={busy} onClick={() => reviewSubmission('approve')} className="btn-blue !py-2 !text-sm"><Check size={14} /> Verify & Complete</button>
            </>
          }
        >
          <div className="space-y-3">
            <div className="font-semibold text-[#1d1d1f]">{reviewTask.title}</div>
            <div className="card-flat p-3.5 text-xs space-y-1.5">
              <div><strong>Member:</strong> {reviewTask.assigneeName}</div>
              <div><strong>Notes:</strong> {reviewTask.submission?.notes}</div>
              {reviewTask.submission?.evidenceRef && <div><strong>Evidence Ref:</strong> <span className="font-mono">{reviewTask.submission.evidenceRef}</span></div>}
              <div><strong>Attested:</strong> {reviewTask.submission?.attested ? 'Yes' : 'No'}</div>
            </div>
            <Field label="Manager Feedback (optional)">
              <textarea className="field !h-20 resize-none" value={reviewComment} onChange={e => setReviewComment(e.target.value)} />
            </Field>
          </div>
        </Modal>
      )}

      {/* ===================== MODAL: SUBMIT OWN MANAGER TASK ===================== */}
      {submitOwnTask && (
        <Modal
          title={`Submit · ${submitOwnTask.title}`}
          onClose={() => setSubmitOwnTask(null)}
          footer={
            <>
              <button onClick={() => setSubmitOwnTask(null)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={submitOwnAssignedTask} className="btn-blue !py-2 !text-sm"><Send size={14} /> Submit</button>
            </>
          }
        >
          <div className="space-y-3">
            <Field label="Completion Notes*"><textarea className="field !h-24 resize-none" value={ownSub.notes} onChange={e => setOwnSub({ ...ownSub, notes: e.target.value })} /></Field>
            <Field label="Evidence / Artifact Reference"><input className="field font-mono" placeholder="e.g. EVD-HR-04-Q4.pdf" value={ownSub.evidenceRef} onChange={e => setOwnSub({ ...ownSub, evidenceRef: e.target.value })} /></Field>
            <label className="flex items-center gap-2 text-xs text-[#424245]">
              <input type="checkbox" checked={ownSub.attested} onChange={e => setOwnSub({ ...ownSub, attested: e.target.checked })} className="accent-[#0064e0]" />
              I attest that the submitted data is accurate for audit logging.
            </label>
          </div>
        </Modal>
      )}
    </AdminShell>
  )
}
