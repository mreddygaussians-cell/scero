'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  Building2, Check, CheckCircle2, ClipboardList, CreditCard, ExternalLink,
  FileCheck2, FolderKanban, KeyRound, LayoutDashboard, Lock, Plus, RefreshCw,
  ScrollText, Search, ShieldCheck, Trash2, UserPlus, Users, X, ArrowUpRight,
  AlertTriangle, Eye
} from 'lucide-react'
import { Header, Metrics, Pill, Modal, Field, Empty } from '@/components/scero/ui'
import { AdminShell, ModuleIconTile } from './AdminShell'
import { MODULE_CATALOG, MODULE_CATEGORIES, getModuleMeta } from '@/lib/scero/modules'

const fmtMoney = (n) => `$${Number(n || 0).toLocaleString()}`

export function OrgSuperAdminPortal({ auth, api, onLogout, onOpenOS }) {
  const [tab, setTab] = useState('overview')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [userSearch, setUserSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')

  // Group modal
  const [groupModal, setGroupModal] = useState(null)
  // User modal
  const [showAddUser, setShowAddUser] = useState(false)
  const [newUser, setNewUser] = useState({ name: '', email: '', title: '', role: 'manager', groupId: '', password: '' })
  // Task / Data Request modal
  const [showTaskModal, setShowTaskModal] = useState(false)
  const [newTask, setNewTask] = useState({ kind: 'task', title: '', description: '', assigneeId: '', moduleId: 'hr', controlId: '', priority: 'High', dueDate: '', requiredArtifact: '' })
  // Review submission modal
  const [reviewTask, setReviewTask] = useState(null)
  const [reviewComment, setReviewComment] = useState('')
  // Upgrade request modal to Scero HQ
  const [upgradeModal, setUpgradeModal] = useState(null)

  const load = useCallback(async () => {
    try {
      const res = await api('/org/overview')
      setData(res)
    } catch (e) {
      toast.error('Failed to load organization portal', { description: e.message })
    } finally {
      setLoading(false)
    }
  }, [api])

  useEffect(() => { load() }, [load])

  const org = data?.org
  const enabledSet = new Set(org?.enabledModules || [])
  const managersList = (data?.users || []).filter(u => u.role === 'manager')
  const managerRequests = (data?.requests || []).filter(r => r.level === 'manager_to_org')
  const hqRequests = (data?.requests || []).filter(r => r.level === 'org_to_hq')
  const pendingManagerReqs = managerRequests.filter(r => r.status === 'Pending')
  const submittedTasks = (data?.tasks || []).filter(t => t.status === 'Submitted')

  const saveGroup = async () => {
    if (!groupModal?.name?.trim()) { toast.error('Group name is required'); return }
    setBusy(true)
    try {
      if (groupModal.id) {
        await api(`/org/groups/${groupModal.id}`, { method: 'PUT', body: JSON.stringify(groupModal) })
        toast.success('Manager group updated', { description: `${groupModal.name} permissions synced` })
      } else {
        await api('/org/groups', { method: 'POST', body: JSON.stringify(groupModal) })
        toast.success('Manager group created', { description: `${groupModal.name} is ready` })
      }
      setGroupModal(null)
      await load()
    } catch (e) { toast.error('Save failed', { description: e.message }) } finally { setBusy(false) }
  }

  const deleteGroup = async (g) => {
    if (!window.confirm(`Delete manager group "${g.name}"?`)) return
    try {
      await api(`/org/groups/${g.id}`, { method: 'DELETE' })
      toast.success('Group deleted')
      await load()
    } catch (e) { toast.error(e.message) }
  }

  const createUser = async () => {
    if (!newUser.name.trim() || !newUser.email.trim()) { toast.error('Name and email are required'); return }
    setBusy(true)
    try {
      await api('/org/users', { method: 'POST', body: JSON.stringify(newUser) })
      toast.success('Account created', { description: `${newUser.name} (${newUser.role}) added & synced to HR Registry` })
      setShowAddUser(false)
      setNewUser({ name: '', email: '', title: '', role: 'manager', groupId: '', password: '' })
      await load()
    } catch (e) { toast.error('Failed to add user', { description: e.message }) } finally { setBusy(false) }
  }

  const updateUserGroup = async (u, groupId) => {
    try {
      await api(`/org/users/${u.id}`, { method: 'PUT', body: JSON.stringify({ groupId: groupId || null }) })
      toast.success(`Updated group for ${u.name}`)
      await load()
    } catch (e) { toast.error(e.message) }
  }

  const toggleUserSuspend = async (u) => {
    try {
      const next = u.status === 'suspended' ? 'active' : 'suspended'
      await api(`/org/users/${u.id}`, { method: 'PUT', body: JSON.stringify({ status: next }) })
      toast.success(`${u.name} marked ${next}`)
      await load()
    } catch (e) { toast.error(e.message) }
  }

  const deleteUser = async (u) => {
    if (!window.confirm(`Remove ${u.name} from ${org.name}?`)) return
    try {
      await api(`/org/users/${u.id}`, { method: 'DELETE' })
      toast.success('User removed')
      await load()
    } catch (e) { toast.error(e.message) }
  }

  const decideManagerReq = async (req, decision) => {
    const note = decision === 'reject' ? (window.prompt('Reason for rejection (optional):') || '') : 'Approved by Organization Super Admin'
    setBusy(true)
    try {
      await api(`/access-requests/${req.id}/decide`, { method: 'POST', body: JSON.stringify({ decision, note }) })
      toast.success(decision === 'approve' ? 'Access granted to group' : 'Request rejected')
      await load()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const escalateToHq = async (req) => {
    setBusy(true)
    try {
      await api(`/access-requests/${req.id}/escalate`, { method: 'POST' })
      toast.success('Escalated to Scero HQ', { description: `Module purchase request for ${req.moduleName} sent to Scero HQ.` })
      await load()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const submitHqUpgrade = async () => {
    if (!upgradeModal?.justification?.trim()) { toast.error('Add a brief justification for Scero HQ'); return }
    setBusy(true)
    try {
      await api('/access-requests', { method: 'POST', body: JSON.stringify(upgradeModal) })
      toast.success('Upgrade request sent to Scero HQ')
      setUpgradeModal(null)
      await load()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const createTask = async () => {
    if (!newTask.title.trim() || !newTask.assigneeId) { toast.error('Title and assignee are required'); return }
    setBusy(true)
    try {
      await api('/tasks', { method: 'POST', body: JSON.stringify(newTask) })
      toast.success(newTask.kind === 'data_request' ? 'Data request dispatched' : 'Task assigned')
      setShowTaskModal(false)
      setNewTask({ kind: 'task', title: '', description: '', assigneeId: '', moduleId: org?.enabledModules?.[0] || 'hr', controlId: '', priority: 'High', dueDate: '', requiredArtifact: '' })
      await load()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const submitTaskReview = async (decision) => {
    if (!reviewTask) return
    setBusy(true)
    try {
      await api(`/tasks/${reviewTask.id}/review`, { method: 'POST', body: JSON.stringify({ decision, comment: reviewComment }) })
      toast.success(decision === 'approve' ? 'Submission approved & completed' : 'Revision requested')
      setReviewTask(null)
      setReviewComment('')
      await load()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const navItems = [
    { id: 'overview', label: 'Org Overview', icon: LayoutDashboard },
    { id: 'groups', label: 'Manager Groups', icon: FolderKanban, badge: data?.groups?.length || 0 },
    { id: 'users', label: 'Users & Roles', icon: Users, badge: data?.users?.length || 0 },
    { id: 'requests', label: 'Access Requests', icon: KeyRound, badge: pendingManagerReqs.length },
    { id: 'tasks', label: 'Tasks & Data Reqs', icon: ClipboardList, badge: submittedTasks.length },
    { id: 'modules', label: 'Modules & Billing', icon: CreditCard },
    { id: 'audit', label: 'Org Audit Log', icon: ScrollText },
  ]

  const filteredUsers = (data?.users || []).filter(u => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false
    if (userSearch && !`${u.name} ${u.email} ${u.title} ${u.groupName || ''}`.toLowerCase().includes(userSearch.toLowerCase())) return false
    return true
  })

  return (
    <AdminShell
      portalTitle="Org Admin"
      portalBadge="Super Admin"
      subtitle={org ? `${org.name} · ${org.plan} Plan · ${org.enabledModules.length}/19 modules` : ''}
      auth={auth}
      navItems={navItems}
      activeTab={tab}
      onTabChange={setTab}
      onLogout={onLogout}
      onOpenOS={onOpenOS}
      headerRight={
        data?.compliance ? (
          <div className="hidden sm:flex items-center gap-1.5 bg-white border border-[#e5e5ea] rounded-full px-3 py-1.5 text-xs font-medium text-[#1a7f4b]">
            <span className="pulse-dot" /> {data.compliance.overall}% compliant
          </div>
        ) : null
      }
    >
      {loading || !data ? (
        <div className="card-plain p-10 text-center text-sm text-[#86868b]">Loading Organization Super Admin Portal…</div>
      ) : (
        <>
          {/* ===================== 1. OVERVIEW ===================== */}
          {tab === 'overview' && (
            <>
              <Header
                icon={Building2}
                title={`${org.name} · Super Admin Console`}
                sub="Manage manager groups, assign module permissions across teams, review access requests, assign compliance tasks, and oversee organization posture."
                right={
                  <div className="flex gap-2 flex-wrap">
                    <button onClick={() => setShowAddUser(true)} className="btn-outline !py-2 !px-3.5 !text-xs"><UserPlus size={14} /> Add Member</button>
                    <button onClick={() => setShowTaskModal(true)} className="btn-blue !py-2 !px-4 !text-xs"><Plus size={14} /> Assign Task / Data Req</button>
                  </div>
                }
              />

              <Metrics items={[
                { label: 'Compliance Posture', value: `${data.compliance.overall}%`, color: 'text-[#1a7f4b]', icon: ShieldCheck },
                { label: 'Licensed Modules', value: `${org.enabledModules.length}/19`, color: 'text-[#0064e0]', icon: FolderKanban },
                { label: 'Seats Used', value: `${data.users.length}/${org.billing?.seatLimit || 50}`, icon: Users },
                { label: 'Pending Requests', value: pendingManagerReqs.length, color: pendingManagerReqs.length ? 'text-[#b76e00]' : 'text-[#1d1d1f]', icon: KeyRound },
              ]} />

              {/* Authorized Modules Quick Launch */}
              <div className="card-plain bg-white rounded-2xl p-5 mb-5">
                <div className="flex items-center justify-between mb-3.5 flex-wrap gap-2">
                  <div>
                    <div className="font-semibold text-sm text-[#1d1d1f]">Active Scero OS Modules ({org.enabledModules.length})</div>
                    <div className="text-xs text-[#86868b]">Enabled for {org.name} by Scero HQ · click any module to launch directly</div>
                  </div>
                  <button onClick={() => setTab('modules')} className="text-xs font-medium text-[#0064e0] hover:underline">View all 19 & add-ons →</button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                  {org.enabledModules.map(mid => {
                    const m = getModuleMeta(mid)
                    return (
                      <a
                        key={mid}
                        href={`/modules/${encodeURIComponent(mid)}/`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2.5 p-2.5 rounded-xl border border-[#ececed] hover:border-[#0064e0] hover:bg-[#eef4ff]/50 transition text-left"
                      >
                        <ModuleIconTile moduleId={mid} size="sm" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#1d1d1f] truncate">{m.label}</div>
                          <div className="text-[10px] text-[#86868b] flex items-center gap-0.5">Open in new tab <ExternalLink size={9} /></div>
                        </div>
                      </a>
                    )
                  })}
                </div>
              </div>

              <div className="grid lg:grid-cols-2 gap-5">
                {/* Pending Manager Access Requests */}
                <div className="card-plain bg-white rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="font-semibold text-sm text-[#1d1d1f]">Manager Access Requests</div>
                    <button onClick={() => setTab('requests')} className="text-xs text-[#0064e0] hover:underline">View all</button>
                  </div>
                  {pendingManagerReqs.length ? (
                    <div className="space-y-2.5">
                      {pendingManagerReqs.slice(0, 4).map(r => {
                        const inPlan = enabledSet.has(r.moduleId)
                        return (
                          <div key={r.id} className="card-flat p-3.5 rounded-xl">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#1d1d1f]">{r.requesterName} · <span className="text-[#0064e0]">{r.groupName}</span></span>
                              <Pill status={r.urgency} />
                            </div>
                            <div className="text-xs text-[#515154] mt-1">Requests access to <strong>{r.moduleName}</strong></div>
                            <p className="text-xs text-[#6e6e73] mt-1">{r.justification}</p>
                            <div className="flex gap-2 mt-2.5">
                              {inPlan ? (
                                <button disabled={busy} onClick={() => decideManagerReq(r, 'approve')} className="btn-blue !py-1 !px-3 !text-[11px]"><Check size={12} /> Approve</button>
                              ) : (
                                <button disabled={busy} onClick={() => escalateToHq(r)} className="btn-blue !py-1 !px-3 !text-[11px]"><ArrowUpRight size={12} /> Request from Scero HQ</button>
                              )}
                              <button disabled={busy} onClick={() => decideManagerReq(r, 'reject')} className="btn-outline !py-1 !px-3 !text-[11px]">Reject</button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="text-sm text-[#6e6e73] py-6 text-center">No pending manager access requests.</div>
                  )}
                </div>

                {/* Manager Groups Summary */}
                <div className="card-plain bg-white rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="font-semibold text-sm text-[#1d1d1f]">Manager Groups & Scope</div>
                    <button onClick={() => setTab('groups')} className="text-xs text-[#0064e0] hover:underline">Configure</button>
                  </div>
                  <div className="space-y-2.5">
                    {data.groups.map(g => (
                      <div key={g.id} className="p-3.5 rounded-xl border border-[#ececed] flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-[#1d1d1f]">{g.name}</div>
                          <div className="text-xs text-[#86868b]">
                            {g.managers.length ? g.managers.map(m => m.name).join(', ') : 'No manager assigned'} · {g.memberCount} user(s)
                          </div>
                        </div>
                        <span className="chip shrink-0">{g.allowedModules.length} modules</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ===================== 2. MANAGER GROUPS & PERMISSIONS ===================== */}
          {tab === 'groups' && (
            <>
              <Header
                icon={FolderKanban}
                title="Manager Groups & Module Permissions"
                sub="Control exactly which purchased Scero modules each department/manager group can access. Managers can only grant users modules enabled for their group."
                right={
                  <button
                    onClick={() => setGroupModal({ name: '', department: '', description: '', managerIds: [], allowedModules: org.enabledModules.slice(0, 3) })}
                    className="btn-blue !py-2 !px-4 !text-xs"
                  >
                    <Plus size={14} /> Create Manager Group
                  </button>
                }
              />

              <div className="space-y-4">
                {data.groups.map(g => {
                  const disabled = g.status === 'disabled'
                  return (
                  <div key={g.id} className={`card-plain bg-white rounded-2xl p-5 ${disabled ? 'opacity-65 bg-[#fafafa]' : ''}`}>
                    <div className="flex items-start justify-between gap-4 flex-wrap pb-3.5 border-b border-[#f0f0f2]">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className={`font-bold text-base ${disabled ? 'text-[#6e6e73] line-through' : 'text-[#1d1d1f]'}`}>{g.name}</h3>
                          <span className="chip">{g.department}</span>
                          {disabled ? <span className="status-pill pill-amber">Disabled</span> : <span className="status-pill pill-blue">{g.allowedModules.length} modules</span>}
                        </div>
                        {g.description && <p className="text-xs text-[#6e6e73] mt-1">{g.description}</p>}
                        {!disabled && (
                          <div className="text-xs text-[#515154] mt-2">
                            Managers: <strong>{g.managers.length ? g.managers.map(m => m.name).join(', ') : 'Unassigned'}</strong> · Team Users: <strong>{g.memberCount}</strong>
                          </div>
                        )}
                      </div>
                      {!disabled && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => setGroupModal({ id: g.id, name: g.name, department: g.department, description: g.description, managerIds: g.managers.map(m => m.id), allowedModules: [...g.allowedModules] })}
                            className="btn-outline !py-1.5 !px-3.5 !text-xs"
                          >
                            Edit Permissions
                          </button>
                          <button onClick={() => deleteGroup(g)} className="btn-outline !py-1.5 !px-2.5 !text-xs !text-[#c0392b]">
                            <Trash2 size={13} />
                          </button>
                        </div>
                      )}
                    </div>

                    {!disabled && (
                      <div className="mt-3.5 flex flex-wrap gap-2">
                        {g.allowedModules.length ? g.allowedModules.map(mid => (
                          <span key={mid} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#eef4ff] border border-[#c6dcf7] text-xs font-medium text-[#0064e0]">
                            <ModuleIconTile moduleId={mid} size="sm" /> {getModuleMeta(mid).label}
                          </span>
                        )) : <span className="text-xs text-[#86868b]">No modules assigned to this group yet.</span>}
                      </div>
                    )}
                  </div>
                )})}
                {!data.groups.length && <Empty text="Create your first Manager Group (e.g., HR & People Ops, Cloud Engineering) to delegate module access." />}
              </div>
            </>
          )}

          {/* ===================== 3. USERS & ROLES DIRECTORY ===================== */}
          {tab === 'users' && (
            <>
              <Header
                icon={Users}
                title="Organization Users & Roles"
                sub={`Manage Super Admins, Team Managers, Users, and External Auditors. Seats used: ${data.users.length} / ${org.billing?.seatLimit || 50}.`}
                right={
                  <div className="flex gap-2">
                    <button
                      onClick={() => setUpgradeModal({ requestType: 'seats', requestedSeats: (org.billing?.seatLimit || 50) + 50, urgency: 'Normal', justification: 'Team growth requires additional licensed seats.' })}
                      className="btn-outline !py-2 !px-3.5 !text-xs"
                    >
                      <ArrowUpRight size={14} /> Request More Seats
                    </button>
                    <button onClick={() => setShowAddUser(true)} className="btn-blue !py-2 !px-4 !text-xs">
                      <UserPlus size={14} /> Add User / Manager
                    </button>
                  </div>
                }
              />

              <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
                <div className="search-wrap w-full max-w-xs">
                  <Search size={14} />
                  <input className="field !py-2 text-sm" placeholder="Search name, email, group…" value={userSearch} onChange={e => setUserSearch(e.target.value)} />
                </div>
                <div className="flex gap-1.5 flex-wrap">
                  {[['all', 'All'], ['org_superadmin', 'Super Admins'], ['manager', 'Managers'], ['user', 'Users'], ['auditor', 'Auditors']].map(([k, l]) => (
                    <button key={k} onClick={() => setRoleFilter(k)} className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${roleFilter === k ? 'bg-[#0064e0] text-white' : 'bg-white border border-[#e5e5ea] text-[#515154]'}`}>
                      {l}
                    </button>
                  ))}
                </div>
              </div>

              <div className="card-plain bg-white rounded-2xl overflow-hidden">
                <div className="overflow-x-auto scero-scroll">
                  <table className="tbl">
                    <thead><tr><th>Member</th><th>Role</th><th>Manager Group</th><th>Effective Access</th><th>Status</th><th className="!text-right">Actions</th></tr></thead>
                    <tbody>
                      {filteredUsers.map(u => (
                        <tr key={u.id}>
                          <td>
                            <div className="font-semibold text-[#1d1d1f]">{u.name}</div>
                            <div className="text-xs text-[#86868b]">{u.email}{u.title ? ` · ${u.title}` : ''}</div>
                          </td>
                          <td><Pill status={u.role === 'org_superadmin' ? 'Super Admin' : u.role} /></td>
                          <td>
                            {u.role === 'manager' || u.role === 'user' ? (
                              <select
                                className="field !py-1.5 !px-2.5 !text-xs !w-44"
                                value={u.groupId || ''}
                                onChange={e => updateUserGroup(u, e.target.value)}
                              >
                                <option value="">Unassigned</option>
                                {data.groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                              </select>
                            ) : <span className="text-xs text-[#86868b]">Org-wide</span>}
                          </td>
                          <td className="text-xs font-semibold text-[#0064e0]">{u.effectiveApps?.length || 0} modules</td>
                          <td><Pill status={u.status} /></td>
                          <td className="text-right">
                            {u.id !== auth.user.id && (
                              <div className="inline-flex gap-1.5">
                                <button onClick={() => toggleUserSuspend(u)} className="btn-outline !py-1 !px-2.5 !text-[11px]">
                                  {u.status === 'suspended' ? 'Activate' : 'Suspend'}
                                </button>
                                <button onClick={() => deleteUser(u)} className="btn-outline !py-1 !px-2 !text-[11px] !text-[#c0392b]">
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* ===================== 4. ACCESS REQUESTS ===================== */}
          {tab === 'requests' && (
            <>
              <Header
                icon={KeyRound}
                title="Module Access & Upgrade Requests"
                sub="Approve Manager requests to expand their group's module access, or escalate unpurchased module requests directly to Scero HQ."
              />

              <div className="mb-7">
                <div className="text-xs font-bold uppercase tracking-wider text-[#86868b] mb-3">
                  Incoming Manager Requests ({managerRequests.length})
                </div>
                {managerRequests.length ? (
                  <div className="space-y-3">
                    {managerRequests.map(r => {
                      const inPlan = enabledSet.has(r.moduleId)
                      return (
                        <div key={r.id} className="card-plain bg-white rounded-2xl p-5">
                          <div className="flex items-start justify-between gap-4 flex-wrap">
                            <div className="flex items-start gap-3">
                              <ModuleIconTile moduleId={r.moduleId} size="md" muted={!inPlan} />
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-semibold text-[#1d1d1f]">{r.requesterName}</span>
                                  <span className="chip">{r.groupName}</span>
                                  <span className="text-xs text-[#86868b]">requested</span>
                                  <span className="font-semibold text-[#0064e0]">{r.moduleName}</span>
                                  {!inPlan && <span className="status-pill pill-red"><Lock size={11} /> Not in Org Plan</span>}
                                </div>
                                <div className="text-xs text-[#86868b] mt-0.5">{r.id} · {r.requesterEmail} · {r.createdAt}</div>
                                <p className="text-sm text-[#424245] mt-2">{r.justification}</p>
                                {r.reviewNote && <div className="text-xs text-[#6e6e73] mt-1.5 italic">Note: {r.reviewNote}</div>}
                              </div>
                            </div>
                            <div className="flex items-center gap-2"><Pill status={r.urgency} /><Pill status={r.status} /></div>
                          </div>
                          {r.status === 'Pending' && (
                            <div className="flex gap-2 mt-4 pt-3 border-t border-[#f0f0f2] flex-wrap">
                              {inPlan ? (
                                <button disabled={busy} onClick={() => decideManagerReq(r, 'approve')} className="btn-blue !py-1.5 !px-3.5 !text-xs">
                                  <Check size={13} /> Approve & Grant to Group
                                </button>
                              ) : (
                                <button disabled={busy} onClick={() => escalateToHq(r)} className="btn-blue !py-1.5 !px-3.5 !text-xs">
                                  <ArrowUpRight size={13} /> Escalate Module Purchase to Scero HQ
                                </button>
                              )}
                              <button disabled={busy} onClick={() => decideManagerReq(r, 'reject')} className="btn-outline !py-1.5 !px-3.5 !text-xs !text-[#c0392b]">
                                <X size={13} /> Reject
                              </button>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                ) : <Empty text="No module access requests raised by Managers yet." />}
              </div>

              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#86868b] mb-3">
                  Organization Upgrade Requests Sent to Scero HQ ({hqRequests.length})
                </div>
                {hqRequests.length ? (
                  <div className="space-y-2.5">
                    {hqRequests.map(r => (
                      <div key={r.id} className="card-plain bg-white rounded-2xl p-4 flex items-center justify-between gap-4 flex-wrap">
                        <div className="flex items-center gap-3">
                          {r.moduleId ? <ModuleIconTile moduleId={r.moduleId} size="sm" /> : <Users size={16} className="text-[#0064e0]" />}
                          <div>
                            <div className="text-sm font-semibold text-[#1d1d1f]">{r.moduleName}</div>
                            <div className="text-xs text-[#6e6e73]">{r.justification}</div>
                            <div className="text-[11px] text-[#86868b] mt-0.5">{r.id} · Sent {r.createdAt}{r.reviewNote ? ` · HQ: ${r.reviewNote}` : ''}</div>
                          </div>
                        </div>
                        <Pill status={r.status} />
                      </div>
                    ))}
                  </div>
                ) : <Empty text="No upgrade requests sent to Scero HQ." />}
              </div>
            </>
          )}

          {/* ===================== 5. TASKS & DATA REQUESTS ===================== */}
          {tab === 'tasks' && (
            <>
              <Header
                icon={ClipboardList}
                title="Organization Tasks & Compliance Data Requests"
                sub="Assign tasks or evidence/data collection requests to Managers and Users, linked directly to Scero modules and policy controls."
                right={
                  <button onClick={() => setShowTaskModal(true)} className="btn-blue !py-2 !px-4 !text-xs">
                    <Plus size={14} /> New Task / Data Request
                  </button>
                }
              />

              <div className="space-y-3">
                {data.tasks.map(t => (
                  <div key={t.id} className="card-plain bg-white rounded-2xl p-5">
                    <div className="flex items-start justify-between gap-4 flex-wrap">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs text-[#0064e0] font-semibold">{t.id}</span>
                          <span className="chip">{t.kind === 'data_request' ? 'Data / Evidence Req' : 'Operational Task'}</span>
                          {t.controlId && <span className="fw-badge fw-soc">{t.controlId}</span>}
                          {t.moduleId && <span className="chip">{getModuleMeta(t.moduleId).label}</span>}
                        </div>
                        <div className="font-semibold text-[#1d1d1f] mt-1.5">{t.title}</div>
                        <p className="text-xs text-[#6e6e73] mt-1">{t.description}</p>
                        <div className="text-xs text-[#86868b] mt-2">
                          Assignee: <strong className="text-[#1d1d1f]">{t.assigneeName}</strong> ({t.assigneeEmail}) · Due: <strong>{t.dueDate}</strong> · Assigned by {t.createdByName}
                        </div>
                      </div>
                      <div className="flex items-center gap-2"><Pill status={t.priority} /><Pill status={t.status} /></div>
                    </div>

                    {t.submission && (
                      <div className="mt-3 p-3.5 rounded-xl bg-[#f5f9ff] border border-[#c6dcf7]">
                        <div className="text-xs font-semibold text-[#0064e0] flex items-center gap-1.5">
                          <FileCheck2 size={14} /> Submitted Evidence / Response ({t.submission.submittedAt})
                        </div>
                        <p className="text-xs text-[#1d1d1f] mt-1">{t.submission.notes}</p>
                        {t.submission.evidenceRef && <div className="text-xs font-mono text-[#515154] mt-1">Artifact Ref: {t.submission.evidenceRef}</div>}
                        {t.status === 'Submitted' && (
                          <div className="mt-2.5 flex gap-2">
                            <button onClick={() => { setReviewTask(t); setReviewComment('') }} className="btn-blue !py-1 !px-3 !text-xs">
                              Review & Sign Off
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
                {!data.tasks.length && <Empty text="No tasks or data requests created yet." />}
              </div>
            </>
          )}

          {/* ===================== 6. MODULES & BILLING ===================== */}
          {tab === 'modules' && (
            <>
              <Header
                icon={CreditCard}
                title="Licensed Modules & Subscription"
                sub={`Current plan: ${org.plan} (${org.billing?.cycle}) · ${fmtMoney(org.billing?.totalMrr)}/mo · Renewal: ${org.billing?.renewalDate || 'N/A'}.`}
              />

              <Metrics items={[
                { label: 'Active Plan', value: org.plan, icon: ShieldCheck },
                { label: 'Monthly Subscription', value: fmtMoney(org.billing?.totalMrr), color: 'text-[#0064e0]', icon: CreditCard },
                { label: 'Payment Status', value: org.billing?.paymentStatus || 'Paid', color: org.billing?.paymentStatus === 'Paid' ? 'text-[#1a7f4b]' : 'text-[#b76e00]', icon: CheckCircle2 },
                { label: 'Seat Capacity', value: `${data.users.length}/${org.billing?.seatLimit || 50}`, icon: Users },
              ]} />

              <div className="card-plain bg-white rounded-2xl p-5 mb-6">
                <div className="font-semibold text-sm text-[#1d1d1f] mb-1">All 19 Scero Modules</div>
                <div className="text-xs text-[#86868b] mb-4">Modules enabled by Scero HQ can be launched or assigned to Manager Groups. Request locked modules directly from Scero HQ.</div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {MODULE_CATALOG.map(m => {
                    const enabled = enabledSet.has(m.id)
                    return (
                      <div key={m.id} className={`p-4 rounded-2xl border flex flex-col justify-between gap-3 ${enabled ? 'bg-white border-[#e5e5ea]' : 'bg-[#fafbfc] border-dashed border-[#d2d2d7]'}`}>
                        <div className="flex items-start gap-3">
                          <ModuleIconTile moduleId={m.id} size="md" muted={!enabled} />
                          <div className="min-w-0">
                            <div className="font-semibold text-sm text-[#1d1d1f]">{m.label}</div>
                            <div className="text-xs text-[#6e6e73] mt-0.5 line-clamp-2">{m.tag}</div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-[#f0f0f2]">
                          {enabled ? (
                            <>
                              <span className="status-pill pill-green">Enabled</span>
                              <a href={`/modules/${encodeURIComponent(m.id)}/`} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-[#0064e0] hover:underline flex items-center gap-1">Open Module <ExternalLink size={11} /></a>
                            </>
                          ) : (
                            <>
                              <span className="text-xs text-[#86868b]">{fmtMoney(m.monthlyPrice)}/mo add-on</span>
                              <button
                                onClick={() => setUpgradeModal({ requestType: 'module', moduleId: m.id, urgency: 'Normal', justification: `Requesting Scero HQ to enable ${m.label} for ${org.name}.` })}
                                className="btn-outline !py-1 !px-2.5 !text-[11px]"
                              >
                                <ArrowUpRight size={11} /> Request HQ
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="card-plain bg-white rounded-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-[#ececed] font-semibold text-sm text-[#1d1d1f]">Billing & Invoices ({data.invoices.length})</div>
                <div className="overflow-x-auto scero-scroll">
                  <table className="tbl">
                    <thead><tr><th>Invoice</th><th>Period</th><th>Amount</th><th>Issued</th><th>Due</th><th>Status</th></tr></thead>
                    <tbody>
                      {data.invoices.map(inv => (
                        <tr key={inv.id}>
                          <td className="font-mono text-xs text-[#0064e0]">{inv.id}</td>
                          <td>{inv.period} · {inv.plan}</td>
                          <td className="font-semibold">{fmtMoney(inv.amount)}</td>
                          <td className="text-xs text-[#6e6e73]">{inv.issuedAt}</td>
                          <td className="text-xs text-[#6e6e73]">{inv.dueDate}</td>
                          <td><Pill status={inv.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* ===================== 7. ORG AUDIT LOG ===================== */}
          {tab === 'audit' && (
            <>
              <Header icon={ScrollText} title="Organization Audit Trail" sub="Immutable WORM log of all permission changes, access approvals, tasks, and control decisions." />
              <div className="card-plain bg-white rounded-2xl p-2 max-h-[70vh] overflow-y-auto scero-scroll">
                {data.auditLogs.map(l => (
                  <div key={l.id} className="flex items-start gap-3 p-3.5 border-b border-[#f0f0f2] last:border-0">
                    <div className="w-2 h-2 rounded-full bg-[#0064e0] mt-1.5 shrink-0" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap"><span className="fw-badge fw-soc">{l.action}</span><span className="font-mono text-xs text-[#6e6e73]">{l.target}</span></div>
                      <div className="text-xs text-[#424245] mt-1">{l.detail}</div>
                      <div className="text-[10px] text-[#86868b] mt-0.5">{l.actor} · {new Date(l.ts).toLocaleString()}</div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {/* ===================== MODAL: CREATE / EDIT MANAGER GROUP ===================== */}
      {groupModal && org && (
        <Modal
          wide
          title={groupModal.id ? `Configure Group: ${groupModal.name}` : 'Create Manager Group'}
          onClose={() => setGroupModal(null)}
          footer={
            <>
              <button onClick={() => setGroupModal(null)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={saveGroup} className="btn-blue !py-2 !text-sm"><Check size={14} /> {busy ? 'Saving…' : 'Save Group Permissions'}</button>
            </>
          }
        >
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Group Name*"><input className="field" placeholder="e.g. HR & People Ops" value={groupModal.name} onChange={e => setGroupModal({ ...groupModal, name: e.target.value })} /></Field>
              <Field label="Department"><input className="field" placeholder="e.g. Human Resources" value={groupModal.department} onChange={e => setGroupModal({ ...groupModal, department: e.target.value })} /></Field>
              <Field label="Description" className="sm:col-span-2"><input className="field" value={groupModal.description} onChange={e => setGroupModal({ ...groupModal, description: e.target.value })} /></Field>
            </div>

            {managersList.length > 0 && (
              <div>
                <div className="field-label">Assign Manager(s) to this Group</div>
                <div className="flex flex-wrap gap-2">
                  {managersList.map(m => {
                    const sel = (groupModal.managerIds || []).includes(m.id)
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setGroupModal(g => ({ ...g, managerIds: sel ? g.managerIds.filter(x => x !== m.id) : [...(g.managerIds || []), m.id] }))}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-medium transition ${sel ? 'border-[#0064e0] bg-[#eef4ff] text-[#0064e0]' : 'border-[#e5e5ea] text-[#515154]'}`}
                      >
                        {m.name} ({m.email})
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            <div>
              <div className="field-label">Authorized Modules for this Group (strictly within {org.name}&apos;s {org.enabledModules.length} purchased modules)</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-1">
                {MODULE_CATALOG.map(m => {
                  const purchased = enabledSet.has(m.id)
                  const checked = (groupModal.allowedModules || []).includes(m.id)
                  return (
                    <label
                      key={m.id}
                      className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-xs transition ${
                        !purchased ? 'opacity-45 bg-[#f5f5f7] border-[#e5e5ea] cursor-not-allowed'
                          : checked ? 'border-[#0064e0] bg-[#eef4ff] cursor-pointer' : 'border-[#e5e5ea] hover:bg-[#fafbfc] cursor-pointer'
                      }`}
                    >
                      <input
                        type="checkbox"
                        disabled={!purchased}
                        checked={purchased && checked}
                        onChange={() => setGroupModal(g => ({
                          ...g,
                          allowedModules: checked ? g.allowedModules.filter(x => x !== m.id) : [...(g.allowedModules || []), m.id],
                        }))}
                        className="accent-[#0064e0]"
                      />
                      <ModuleIconTile moduleId={m.id} size="sm" muted={!purchased || !checked} />
                      <span className="truncate font-medium text-[#1d1d1f]">{m.label}</span>
                      {!purchased && <Lock size={11} className="ml-auto text-[#86868b]" />}
                    </label>
                  )
                })}
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* ===================== MODAL: ADD USER / MANAGER ===================== */}
      {showAddUser && data && (
        <Modal
          title={`Add Member to ${org.name}`}
          onClose={() => setShowAddUser(false)}
          footer={
            <>
              <button onClick={() => setShowAddUser(false)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={createUser} className="btn-blue !py-2 !text-sm"><UserPlus size={14} /> Create Account</button>
            </>
          }
        >
          <div className="space-y-3">
            <Field label="Full Name*"><input className="field" value={newUser.name} onChange={e => setNewUser({ ...newUser, name: e.target.value })} /></Field>
            <Field label="Work Email*"><input className="field" value={newUser.email} onChange={e => setNewUser({ ...newUser, email: e.target.value })} /></Field>
            <Field label="Job Title"><input className="field" placeholder="e.g. HR Manager / Compliance Analyst" value={newUser.title} onChange={e => setNewUser({ ...newUser, title: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Role">
                <select className="field" value={newUser.role} onChange={e => setNewUser({ ...newUser, role: e.target.value })}>
                  <option value="manager">Team Manager</option>
                  <option value="user">Team Member (User)</option>
                  <option value="org_superadmin">Co-Super Admin</option>
                  <option value="auditor">External Auditor (Read-Only)</option>
                </select>
              </Field>
              <Field label="Manager Group">
                <select className="field" value={newUser.groupId} onChange={e => setNewUser({ ...newUser, groupId: e.target.value })}>
                  <option value="">None / Org-wide</option>
                  {data.groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Temp Password"><input className="field" value={newUser.password} onChange={e => setNewUser({ ...newUser, password: e.target.value })} /></Field>
          </div>
        </Modal>
      )}

      {/* ===================== MODAL: ASSIGN TASK / DATA REQUEST ===================== */}
      {showTaskModal && data && (
        <Modal
          wide
          title="Assign Task or Compliance Data Request"
          onClose={() => setShowTaskModal(false)}
          footer={
            <>
              <button onClick={() => setShowTaskModal(false)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={createTask} className="btn-blue !py-2 !text-sm"><Plus size={14} /> Dispatch Assignment</button>
            </>
          }
        >
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Assignment Type">
              <select className="field" value={newTask.kind} onChange={e => setNewTask({ ...newTask, kind: e.target.value })}>
                <option value="task">Operational Task</option>
                <option value="data_request">Compliance Data / Evidence Request</option>
              </select>
            </Field>
            <Field label="Assign To*">
              <select className="field" value={newTask.assigneeId} onChange={e => setNewTask({ ...newTask, assigneeId: e.target.value })}>
                <option value="">Select Manager or User…</option>
                {data.users.filter(u => u.role === 'manager' || u.role === 'user').map(u => (
                  <option key={u.id} value={u.id}>{u.name} ({u.role}{u.groupName ? ` · ${u.groupName}` : ''})</option>
                ))}
              </select>
            </Field>
            <Field label="Title*" className="sm:col-span-2">
              <input className="field" placeholder="e.g. Collect Q4 Vendor SOC 2 Type II Reports" value={newTask.title} onChange={e => setNewTask({ ...newTask, title: e.target.value })} />
            </Field>
            <Field label="Instructions / Data Required" className="sm:col-span-2">
              <textarea className="field !h-20 resize-none" value={newTask.description} onChange={e => setNewTask({ ...newTask, description: e.target.value })} />
            </Field>
            <Field label="Linked Scero Module">
              <select className="field" value={newTask.moduleId} onChange={e => setNewTask({ ...newTask, moduleId: e.target.value })}>
                {org.enabledModules.map(mid => <option key={mid} value={mid}>{getModuleMeta(mid).label}</option>)}
              </select>
            </Field>
            <Field label="Linked Policy Control (optional)">
              <select className="field" value={newTask.controlId} onChange={e => setNewTask({ ...newTask, controlId: e.target.value })}>
                <option value="">None</option>
                {(data.controls || []).map(c => <option key={c.id} value={c.id}>{c.id} — {c.title.slice(0, 48)}</option>)}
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
            <Field label="Expected Artifact / Deliverable" className="sm:col-span-2">
              <input className="field" placeholder="e.g. Signed PDF reference, CSV export, or attestation note" value={newTask.requiredArtifact} onChange={e => setNewTask({ ...newTask, requiredArtifact: e.target.value })} />
            </Field>
          </div>
        </Modal>
      )}

      {/* ===================== MODAL: REVIEW TASK SUBMISSION ===================== */}
      {reviewTask && (
        <Modal
          title={`Review Submission · ${reviewTask.id}`}
          onClose={() => setReviewTask(null)}
          footer={
            <>
              <button disabled={busy} onClick={() => submitTaskReview('revise')} className="btn-outline !py-2 !text-sm !text-[#c0392b]">Request Revision</button>
              <button disabled={busy} onClick={() => submitTaskReview('approve')} className="btn-blue !py-2 !text-sm"><Check size={14} /> Verify & Complete</button>
            </>
          }
        >
          <div className="space-y-3">
            <div className="font-semibold text-[#1d1d1f]">{reviewTask.title}</div>
            <div className="card-flat p-3.5 text-xs space-y-1.5">
              <div><strong>Submitted by:</strong> {reviewTask.assigneeName} ({reviewTask.submission?.submittedAt})</div>
              <div><strong>Notes:</strong> {reviewTask.submission?.notes}</div>
              {reviewTask.submission?.evidenceRef && <div><strong>Evidence Ref:</strong> <span className="font-mono">{reviewTask.submission.evidenceRef}</span></div>}
              <div><strong>Attested:</strong> {reviewTask.submission?.attested ? 'Yes, digitally attested' : 'No'}</div>
            </div>
            <Field label="Reviewer Comment (optional)">
              <textarea className="field !h-20 resize-none" placeholder="Add approval sign-off note or revision feedback…" value={reviewComment} onChange={e => setReviewComment(e.target.value)} />
            </Field>
          </div>
        </Modal>
      )}

      {/* ===================== MODAL: REQUEST MODULE / SEATS FROM SCERO HQ ===================== */}
      {upgradeModal && (
        <Modal
          title={upgradeModal.requestType === 'seats' ? 'Request Seat Expansion from Scero HQ' : `Request ${getModuleMeta(upgradeModal.moduleId).label} from Scero HQ`}
          onClose={() => setUpgradeModal(null)}
          footer={
            <>
              <button onClick={() => setUpgradeModal(null)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={submitHqUpgrade} className="btn-blue !py-2 !text-sm"><ArrowUpRight size={14} /> Send to Scero HQ</button>
            </>
          }
        >
          <div className="space-y-3">
            {upgradeModal.requestType === 'seats' && (
              <Field label="Target Total Seat Limit">
                <input type="number" className="field" value={upgradeModal.requestedSeats} onChange={e => setUpgradeModal({ ...upgradeModal, requestedSeats: Number(e.target.value) })} />
              </Field>
            )}
            <Field label="Urgency">
              <select className="field" value={upgradeModal.urgency} onChange={e => setUpgradeModal({ ...upgradeModal, urgency: e.target.value })}>
                <option>Normal</option><option>High</option><option>Urgent</option>
              </select>
            </Field>
            <Field label="Business Justification*">
              <textarea className="field !h-24 resize-none" value={upgradeModal.justification} onChange={e => setUpgradeModal({ ...upgradeModal, justification: e.target.value })} />
            </Field>
          </div>
        </Modal>
      )}
    </AdminShell>
  )
}
