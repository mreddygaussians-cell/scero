'use client'

import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  X, Clock, AlertTriangle, CheckCircle2, Sparkles, Send, Lock, MessageSquare,
  Paperclip, Upload, Download, Plus, ShieldAlert, Radio, Star, UserCheck,
  Bell, ArrowUpRight, BookOpen, CheckSquare, Square, Link2, Layers,
  Maximize2, Minimize2, Pencil, RotateCcw, Trash2,
} from 'lucide-react'
import { Modal, Field, Pill } from '@/components/scero/ui'
import {
  TICKET_TYPES, TICKET_STATUSES, TICKET_PRIORITIES, TICKET_CATEGORIES,
  IMPACT_LEVELS, URGENCY_LEVELS, CANNED_MACROS,
  calculateItilPriority, analyzeTicketSmartTriage,
} from '@/lib/scero/itsmCatalog'

export function formatRemainingMins(mins) {
  const abs = Math.abs(Math.round(mins || 0))
  const h = Math.floor(abs / 60)
  const m = abs % 60
  const str = h > 0 ? `${h}h ${m}m` : `${m}m`
  return mins < 0 ? `Overdue ${str}` : `${str} left`
}

export function PriorityBadge({ priority }) {
  const meta = TICKET_PRIORITIES.find(p => p.id === priority) || TICKET_PRIORITIES[2]
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold" style={{ background: meta.bg, color: meta.color }}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: meta.color }} />
      {meta.short}
    </span>
  )
}

export function TypeBadge({ type }) {
  const meta = TICKET_TYPES.find(t => t.id === type) || TICKET_TYPES[1]
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-bold tracking-wide" style={{ background: meta.bg, color: meta.color }}>
      {meta.id}
    </span>
  )
}

export function SlaPill({ sla }) {
  if (!sla) return null
  const cls = sla.state === 'Breached'
    ? 'pill-red'
    : sla.state === 'At Risk'
      ? 'pill-amber'
      : sla.state === 'Paused'
        ? 'pill-blue'
        : 'pill-green'
  return (
    <span className={`status-pill ${cls} inline-flex items-center gap-1`}>
      <Clock size={10} />
      {sla.state === 'Met' ? 'SLA Met' : sla.state === 'Paused' ? 'SLA Paused' : `${sla.state} · ${formatRemainingMins(sla.remainingMins)}`}
    </span>
  )
}

/* ============================================================================
   CREATE TICKET MODAL — WITH LIVE AI SMART TRIAGE & INSTANT KB DEFLECTION
   ============================================================================ */
export function CreateTicketModal({ data, initialTemplate, onClose, api, reload, onCreated }) {
  const [form, setForm] = useState({
    type: initialTemplate?.type || 'REQ',
    title: initialTemplate?.title || '',
    description: initialTemplate?.prefillDesc || '',
    category: initialTemplate?.category || 'IT & Endpoints',
    impact: 'Single User',
    urgency: initialTemplate?.priority === 'P1' ? 'Critical (Work Stopped)' : initialTemplate?.priority === 'P2' ? 'High (Degraded)' : 'Normal',
    priority: initialTemplate?.priority || 'P3',
    assigneeEmail: '',
    requiresApproval: !!initialTemplate?.requiresApproval,
    approverEmail: '',
    linkedAsset: '',
    linkedControl: '',
    changeWindow: '',
    rollbackPlan: '',
    subtasks: initialTemplate?.defaultSubtasks || [],
    attachments: [],
  })
  const [triageApplied, setTriageApplied] = useState(null)
  const [busy, setBusy] = useState(false)

  // Live smart triage & KB deflection as user types
  const liveTriage = useMemo(() => {
    if (!form.title.trim() && !form.description.trim()) return null
    return analyzeTicketSmartTriage({
      title: form.title,
      description: form.description,
      people: data.directory || [],
      kbArticles: data.kbArticles || [],
    })
  }, [form.title, form.description, data.directory, data.kbArticles])

  const applySmartTriage = () => {
    if (!liveTriage) return
    setForm(f => ({
      ...f,
      type: liveTriage.type,
      category: liveTriage.category,
      priority: liveTriage.priority,
      requiresApproval: liveTriage.requiresApproval || f.requiresApproval,
      assigneeEmail: liveTriage.recommendedAssignee?.email || f.assigneeEmail,
    }))
    setTriageApplied(liveTriage)
    toast.success('Smart Triage applied', {
      description: `${liveTriage.type} · ${liveTriage.priority} · Assigned to ${liveTriage.recommendedAssignee?.name || 'Auto-Queue'}`,
    })
  }

  const updateImpactUrgency = (impact, urgency) => {
    const p = calculateItilPriority(impact, urgency)
    setForm(f => ({ ...f, impact, urgency, priority: p }))
  }

  const attachFile = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 3 * 1024 * 1024) { toast.error('Attachment must be 3 MB or smaller'); return }
    const dataUrl = await new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result || ''))
      reader.onerror = () => resolve(null)
      reader.readAsDataURL(file)
    })
    setForm(f => ({
      ...f,
      attachments: [...f.attachments, { id: `ATT-${Date.now().toString().slice(-4)}`, fileName: file.name, fileSize: file.size, mimeType: file.type, dataUrl }],
    }))
    toast.success(`Attached ${file.name}`)
  }

  const submit = async () => {
    if (!form.title.trim()) { toast.error('Please enter a ticket subject'); return }
    setBusy(true)
    try {
      const created = await api('/itsm/tickets', { method: 'POST', body: JSON.stringify(form) })
      toast.success(`Ticket ${created.id} created`, {
        description: created.assigneeName ? `Assigned to ${created.assigneeName}` : 'Placed in unassigned intake queue',
      })
      await reload()
      onCreated && onCreated(created)
      onClose()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  return (
    <Modal
      wide
      title={initialTemplate ? `New Request · ${initialTemplate.title}` : 'Raise New Organization Ticket'}
      onClose={onClose}
      footer={
        <>
          <button onClick={onClose} className="btn-outline !py-2 !text-sm">Cancel</button>
          <button disabled={busy} onClick={submit} className="btn-blue !py-2 !px-5 !text-sm">
            <Plus size={14} /> {busy ? 'Creating…' : 'Create Ticket'}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Ticket Type Selector Pills */}
        <div>
          <div className="field-label">Ticket Type</div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
            {TICKET_TYPES.map(t => {
              const active = form.type === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setForm(f => ({ ...f, type: t.id, requiresApproval: t.id === 'CHG' ? true : f.requiresApproval }))}
                  className={`p-2.5 rounded-xl border text-left transition ${
                    active ? 'border-[#0064e0] bg-[#eef4ff] shadow-sm' : 'border-[#e5e5ea] bg-white hover:bg-[#f5f5f7]'
                  }`}
                >
                  <div className="text-xs font-bold" style={{ color: t.color }}>{t.id}</div>
                  <div className="text-[11px] font-medium text-[#1d1d1f] truncate mt-0.5">{t.label}</div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Subject + Smart AI Triage Trigger */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="field-label !mb-0">Subject / Summary*</label>
            {liveTriage && (
              <button
                type="button"
                onClick={applySmartTriage}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#eef4ff] text-[#0064e0] border border-[#cfe1ff] hover:bg-[#dfeaff] transition"
              >
                <Sparkles size={12} /> Auto-Triage & Recommend Assignee
              </button>
            )}
          </div>
          <input
            className="field"
            placeholder="e.g. Cannot connect to staging VPN, or Request Okta AWS ReadOnly access…"
            value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
          />
        </div>

        {/* Instant Knowledge Base Deflection Panel */}
        {liveTriage?.matchedKb?.length > 0 && (
          <div className="p-3.5 rounded-2xl bg-[#eef4ff]/70 border border-[#cfe1ff] space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#0064e0]">
              <span className="flex items-center gap-1.5"><BookOpen size={13} /> Instant Self-Service Suggestions (Resolve before opening a ticket!)</span>
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              {liveTriage.matchedKb.slice(0, 2).map(art => (
                <div key={art.id} className="p-2.5 rounded-xl bg-white border border-[#e5e5ea] text-xs">
                  <div className="font-semibold text-[#1d1d1f]">{art.title}</div>
                  <p className="text-[11px] text-[#6e6e73] mt-0.5 line-clamp-2">{art.summary}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {triageApplied && (
          <div className="p-3 rounded-xl bg-[#e3f6ec] border border-[#b7e4c7] text-xs text-[#1a7f4b] space-y-1">
            <div className="font-bold flex items-center gap-1.5"><Sparkles size={12} /> Smart Triage Recommendations Applied:</div>
            {triageApplied.reasoning.map((r, i) => <div key={i}>• {r}</div>)}
          </div>
        )}

        <Field label="Description & Context">
          <textarea
            className="field !h-24 resize-none text-xs"
            placeholder="Describe what happened, affected systems, steps to reproduce, or business justification…"
            value={form.description}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
          />
        </Field>

        {/* Anyone-to-Anyone Assignment + Category + ITIL Impact/Urgency */}
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
          <Field label="Assign To (Anyone in Organization)">
            <select className="field text-xs" value={form.assigneeEmail} onChange={e => setForm(f => ({ ...f, assigneeEmail: e.target.value }))}>
              <option value="">Auto-Route via Smart Rules</option>
              {(data.directory || []).map(p => (
                <option key={p.email} value={p.email}>
                  {p.name} — {p.department} ({p.activeTickets} open)
                </option>
              ))}
            </select>
          </Field>

          <Field label="Category / Queue">
            <select className="field text-xs" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
              {TICKET_CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </Field>

          <Field label="Priority (Auto-calculated or Override)">
            <select className="field text-xs font-semibold" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
              {TICKET_PRIORITIES.map(p => <option key={p.id} value={p.id}>{p.label} (SLA {p.resolutionHrs}h)</option>)}
            </select>
          </Field>

          <Field label="Business Impact">
            <select className="field text-xs" value={form.impact} onChange={e => updateImpactUrgency(e.target.value, form.urgency)}>
              {IMPACT_LEVELS.map(v => <option key={v}>{v}</option>)}
            </select>
          </Field>

          <Field label="Urgency">
            <select className="field text-xs" value={form.urgency} onChange={e => updateImpactUrgency(form.impact, e.target.value)}>
              {URGENCY_LEVELS.map(v => <option key={v}>{v}</option>)}
            </select>
          </Field>

          <Field label="Link Asset / System (Optional)">
            <select className="field text-xs" value={form.linkedAsset} onChange={e => setForm(f => ({ ...f, linkedAsset: e.target.value }))}>
              <option value="">None</option>
              {(data.assets || []).map(a => <option key={a.id} value={a.label}>{a.label}</option>)}
            </select>
          </Field>
        </div>

        {/* Change Management Fields (shown for CHG tickets) */}
        {form.type === 'CHG' && (
          <div className="grid sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-[#f3ecff]/60 border border-[#dfd0fa]">
            <Field label="Planned Maintenance Window">
              <input className="field text-xs" placeholder="e.g. 2026-12-22 22:00 – 23:30 UTC" value={form.changeWindow} onChange={e => setForm(f => ({ ...f, changeWindow: e.target.value }))} />
            </Field>
            <Field label="Rollback Procedure">
              <input className="field text-xs" placeholder="e.g. Revert Helm chart release / restore snapshot" value={form.rollbackPlan} onChange={e => setForm(f => ({ ...f, rollbackPlan: e.target.value }))} />
            </Field>
          </div>
        )}

        {/* Manager Approval + Compliance Control Link + File Attachment */}
        <div className="grid sm:grid-cols-2 gap-3 items-center pt-1">
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#1d1d1f] cursor-pointer">
              <input
                type="checkbox"
                checked={form.requiresApproval}
                onChange={e => setForm(f => ({ ...f, requiresApproval: e.target.checked }))}
                className="accent-[#0064e0]"
              />
              Require Manager / CAB Approval before execution
            </label>
            {form.requiresApproval && (
              <select className="field text-xs" value={form.approverEmail} onChange={e => setForm(f => ({ ...f, approverEmail: e.target.value }))}>
                <option value="">Auto-assign Direct Manager / Super Admin</option>
                {(data.directory || []).map(p => <option key={p.email} value={p.email}>Approver: {p.name} ({p.department})</option>)}
              </select>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <label className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-dashed border-[#0064e0]/50 bg-[#f7f9fc] hover:bg-[#eef4ff] transition cursor-pointer text-xs">
              <span className="flex items-center gap-2 text-[#1d1d1f] font-medium">
                <Upload size={14} className="text-[#0064e0]" />
                {form.attachments.length ? `${form.attachments.length} file(s) attached` : 'Attach screenshot, log, or PDF'}
              </span>
              <span className="text-[#0064e0] font-semibold">Browse</span>
              <input type="file" className="hidden" onChange={attachFile} />
            </label>
          </div>
        </div>
      </div>
    </Modal>
  )
}

/* ============================================================================
   TICKET DETAIL SLIDE-OVER DRAWER (FULL REAL-TIME COLLABORATION & SLA ENGINE)
   ============================================================================ */
export function TicketDetailDrawer({ ticket, data, auth, api, reload, onClose, onTicketUpdated, isAuditor }) {
  const [replyKind, setReplyKind] = useState('public') // public | internal
  const [replyBody, setReplyBody] = useState('')
  const [newSubtask, setNewSubtask] = useState('')
  const [broadcastMsg, setBroadcastMsg] = useState('')
  const [rcaDraft, setRcaDraft] = useState(ticket.rcaNotes || '')
  const [csatHover, setCsatHover] = useState(0)
  const [csatFeedback, setCsatFeedback] = useState('')
  const [maximized, setMaximized] = useState(false)
  const [editingHeader, setEditingHeader] = useState(false)
  const [editTitle, setEditTitle] = useState(ticket.title || '')
  const [editDesc, setEditDesc] = useState(ticket.description || '')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [busy, setBusy] = useState(false)

  const deleteTicket = async () => {
    setBusy(true)
    try {
      await api(`/itsm/tickets/${ticket.id}`, { method: 'DELETE' })
      toast.success(`Deleted ticket ${ticket.id}`)
      await reload()
      onClose()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const saveHeaderEdits = async () => {
    if (!editTitle.trim()) { toast.error('Title cannot be empty'); return }
    await updateField({ title: editTitle.trim(), description: editDesc }, 'Ticket details updated')
    setEditingHeader(false)
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const myEmail = String(auth?.user?.email || '').toLowerCase()
  const isWatching = (ticket.watchers || []).includes(myEmail)
  const subtasks = ticket.subtasks || []
  const doneSubtasks = subtasks.filter(s => s.done).length

  const updateField = async (patch, label) => {
    if (isAuditor) return
    setBusy(true)
    try {
      const upd = await api(`/itsm/tickets/${ticket.id}`, { method: 'PUT', body: JSON.stringify(patch) })
      if (label) toast.success(label)
      onTicketUpdated && onTicketUpdated(upd)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const postReply = async () => {
    if (!replyBody.trim()) return
    setBusy(true)
    try {
      const upd = await api(`/itsm/tickets/${ticket.id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ kind: replyKind, body: replyBody }),
      })
      setReplyBody('')
      toast.success(replyKind === 'internal' ? 'Internal work note added' : 'Reply posted to requester')
      onTicketUpdated && onTicketUpdated(upd)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const insertAiDraft = () => {
    const t = analyzeTicketSmartTriage({ title: ticket.title, description: ticket.description, people: data.directory || [], kbArticles: data.kbArticles || [] })
    setReplyBody(t.draftReply)
    toast.success('AI draft reply inserted')
  }

  const addSubtask = async () => {
    if (!newSubtask.trim()) return
    setBusy(true)
    try {
      const upd = await api(`/itsm/tickets/${ticket.id}/subtasks`, { method: 'POST', body: JSON.stringify({ text: newSubtask }) })
      setNewSubtask('')
      onTicketUpdated && onTicketUpdated(upd)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const toggleSubtask = async (subtaskId) => {
    if (isAuditor) return
    try {
      const upd = await api(`/itsm/tickets/${ticket.id}/subtasks`, { method: 'PUT', body: JSON.stringify({ subtaskId }) })
      onTicketUpdated && onTicketUpdated(upd)
      await reload()
    } catch (e) { toast.error(e.message) }
  }

  const uploadAttachment = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 3 * 1024 * 1024) { toast.error('Max file size is 3 MB'); return }
    const dataUrl = await new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result || ''))
      reader.onerror = () => resolve(null)
      reader.readAsDataURL(file)
    })
    setBusy(true)
    try {
      const upd = await api(`/itsm/tickets/${ticket.id}/attachments`, {
        method: 'POST',
        body: JSON.stringify({ fileName: file.name, fileSize: file.size, mimeType: file.type, dataUrl }),
      })
      toast.success(`Attached ${file.name}`)
      onTicketUpdated && onTicketUpdated(upd)
      await reload()
    } catch (err) { toast.error(err.message) } finally { setBusy(false) }
  }

  const decideApproval = async (decision) => {
    setBusy(true)
    try {
      const note = window.prompt(`Optional note for ${decision}:`, decision === 'approve' ? 'Approved for immediate fulfillment.' : 'Needs further business justification.')
      const upd = await api(`/itsm/tickets/${ticket.id}/approve`, { method: 'POST', body: JSON.stringify({ decision, note: note || '' }) })
      toast.success(decision === 'approve' ? 'Ticket approved' : 'Ticket rejected')
      onTicketUpdated && onTicketUpdated(upd)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const escalateTicket = async () => {
    const reason = window.prompt('Escalation reason (notifies assignee manager & upgrades priority):', 'Approaching SLA breach — customer/team impact escalating.')
    if (reason === null) return
    setBusy(true)
    try {
      const upd = await api(`/itsm/tickets/${ticket.id}/escalate`, { method: 'POST', body: JSON.stringify({ reason }) })
      toast.warning(`Escalated ${ticket.id} to ${upd.priority}`, { description: 'Manager added as watcher and timeline updated.' })
      onTicketUpdated && onTicketUpdated(upd)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const postBroadcast = async () => {
    if (!broadcastMsg.trim()) return
    setBusy(true)
    try {
      const upd = await api(`/itsm/tickets/${ticket.id}/broadcast`, { method: 'POST', body: JSON.stringify({ message: broadcastMsg }) })
      setBroadcastMsg('')
      toast.success('War Room stakeholder broadcast published')
      onTicketUpdated && onTicketUpdated(upd)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const submitCsat = async (rating) => {
    setBusy(true)
    try {
      const upd = await api(`/itsm/tickets/${ticket.id}/csat`, { method: 'POST', body: JSON.stringify({ rating, feedback: csatFeedback }) })
      toast.success(`Rated ${rating}/5 stars — thank you!`)
      onTicketUpdated && onTicketUpdated(upd)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const toggleWatch = () => {
    const next = isWatching
      ? (ticket.watchers || []).filter(w => w !== myEmail)
      : Array.from(new Set([...(ticket.watchers || []), myEmail]))
    updateField({ watchers: next }, isWatching ? 'Unfollowed ticket' : 'Following ticket updates')
  }

  return (
    <div
      className={`fixed inset-0 z-[75] flex items-center justify-center bg-[#0b1220]/50 backdrop-blur-[4px] transition-all ${
        maximized ? 'p-2 md:p-3' : 'p-3 sm:p-6 md:p-8'
      }`}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative flex flex-col overflow-hidden bg-white border border-[#e5e5ea] shadow-[0_32px_90px_-18px_rgba(15,23,42,0.45)] animate-mac-fade transition-all ${
          maximized
            ? 'w-full h-full rounded-xl'
            : 'w-full max-w-[1180px] h-[90vh] max-h-[860px] rounded-2xl'
        }`}
      >
        {/* Rectangular Popup Top Header Bar */}
        <div className="px-6 py-4 border-b border-[#e5e5ea] shrink-0 bg-[#fbfcfe] flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
            <TypeBadge type={ticket.type} />
            <span className="font-mono text-sm font-bold text-[#0064e0]">{ticket.id}</span>
            <Pill status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
            <SlaPill sla={ticket.sla} />
            {ticket.warRoom && <span className="status-pill pill-red inline-flex items-center gap-1"><Radio size={10} /> WAR ROOM</span>}
          </div>
          <div className="flex items-center gap-2">
            {!isAuditor && (
              <>
                {(ticket.status === 'Resolved' || ticket.status === 'Closed') && (
                  <button onClick={() => updateField({ status: 'In Progress' }, `Reopened ${ticket.id}`)} disabled={busy} className="btn-outline !py-1.5 !px-3 !text-xs bg-white !border-[#0064e0] !text-[#0064e0]">
                    <RotateCcw size={12} /> Reopen
                  </button>
                )}
                <button onClick={toggleWatch} className={`btn-outline !py-1.5 !px-3 !text-xs bg-white ${isWatching ? '!border-[#0064e0] !text-[#0064e0] !bg-[#eef4ff]' : ''}`}>
                  <Bell size={12} /> {isWatching ? 'Watching' : 'Watch'} ({(ticket.watchers || []).length})
                </button>
                <button onClick={escalateTicket} disabled={busy} className="px-3 py-1.5 rounded-full text-xs font-semibold bg-[#fdeceb] text-[#c0392b] hover:opacity-90 inline-flex items-center gap-1">
                  <ArrowUpRight size={12} /> Escalate
                </button>
                {!confirmDelete ? (
                  <button onClick={() => setConfirmDelete(true)} title="Delete ticket" className="w-8 h-8 rounded-full bg-white border border-[#e5e5ea] hover:bg-[#fdeceb] text-[#86868b] hover:text-[#c0392b] flex items-center justify-center transition">
                    <Trash2 size={13} />
                  </button>
                ) : (
                  <button onClick={deleteTicket} disabled={busy} className="px-3 py-1.5 rounded-full text-xs font-semibold bg-[#c0392b] text-white hover:opacity-90">
                    Confirm Delete
                  </button>
                )}
              </>
            )}
            <button
              onClick={() => setMaximized(v => !v)}
              title={maximized ? 'Restore popup size' : 'Expand full view'}
              className="w-8 h-8 rounded-full bg-white border border-[#e5e5ea] hover:bg-[#f5f5f7] text-[#515154] hover:text-[#1d1d1f] flex items-center justify-center transition"
            >
              {maximized ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
            <button
              onClick={onClose}
              title="Close ticket (Esc)"
              aria-label="Close ticket popup"
              className="w-8 h-8 rounded-full bg-white border border-[#e5e5ea] hover:bg-[#fdeceb] hover:border-[#f5c2c0] text-[#1d1d1f] hover:text-[#c0392b] flex items-center justify-center transition"
            >
              <X size={17} strokeWidth={2.2} />
            </button>
          </div>
        </div>

        {/* Full-Width 2-Pane Rectangular Body (Left Main Details | Right Properties Sidebar) */}
        <div className="flex-1 overflow-y-auto lg:overflow-hidden grid lg:grid-cols-12 min-h-0">
          {/* LEFT 8 COLS: Full Ticket Overview, SLA, Approvals, War Room, Checklist, Attachments & Activity */}
          <div className="lg:col-span-8 lg:overflow-y-auto scero-scroll p-6 space-y-5 bg-white">
            <div className="pb-4 border-b border-[#f0f0f2]">
              {!editingHeader ? (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-[1.3rem] font-bold text-[#1d1d1f] tracking-tight leading-snug">{ticket.title}</h2>
                    {!isAuditor && (
                      <button
                        onClick={() => { setEditTitle(ticket.title || ''); setEditDesc(ticket.description || ''); setEditingHeader(true) }}
                        className="btn-outline !py-1 !px-2.5 !text-[11px] shrink-0"
                      >
                        <Pencil size={11} /> Edit
                      </button>
                    )}
                  </div>
                  <div className="mt-2 flex items-center gap-3 flex-wrap text-xs text-[#6e6e73]">
                    <span>Raised by <strong className="text-[#1d1d1f]">{ticket.requesterName}</strong> ({ticket.requesterDept})</span>
                    <span className="text-[#d2d2d7]">•</span>
                    <span>Assigned to <strong className="text-[#0064e0]">{ticket.assigneeName || 'Unassigned'}</strong></span>
                    <span className="text-[#d2d2d7]">•</span>
                    <span>Created {new Date(ticket.createdAt).toLocaleString()}</span>
                  </div>
                  <div className="mt-3.5 text-sm text-[#1d1d1f] leading-relaxed whitespace-pre-wrap bg-[#f7f8fa] border border-[#e5e5ea] rounded-xl p-4">
                    {ticket.description || 'No description provided.'}
                  </div>
                </>
              ) : (
                <div className="space-y-2.5">
                  <input className="field font-semibold" value={editTitle} onChange={e => setEditTitle(e.target.value)} placeholder="Ticket summary" />
                  <textarea className="field !h-28 resize-none text-sm" value={editDesc} onChange={e => setEditDesc(e.target.value)} placeholder="Detailed description…" />
                  <div className="flex justify-end gap-2">
                    <button onClick={() => setEditingHeader(false)} className="btn-outline !py-1.5 !px-3 !text-xs">Cancel</button>
                    <button disabled={busy} onClick={saveHeaderEdits} className="btn-blue !py-1.5 !px-3.5 !text-xs">Save Details</button>
                  </div>
                </div>
              )}
            </div>

            {/* LIVE SLA COUNTDOWN BAR */}
            {ticket.sla && (
              <div className="p-4 rounded-2xl bg-white border border-[#e5e5ea] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#1d1d1f] flex items-center gap-1.5"><Clock size={13} className="text-[#0064e0]" /> Resolution SLA Target</span>
                  <span className="font-mono text-[#6e6e73]">Due {new Date(ticket.resolutionDueAt).toLocaleString()}</span>
                </div>
                <div className="h-2 rounded-full bg-[#f0f0f2] overflow-hidden">
                  <div
                    className={`h-full transition-all ${ticket.sla.state === 'Breached' ? 'bg-[#c0392b]' : ticket.sla.state === 'At Risk' ? 'bg-[#e0902a]' : 'bg-[#1a7f4b]'}`}
                    style={{ width: `${Math.min(100, ticket.sla.pctUsed)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#86868b]">
                  <span>{ticket.sla.pctUsed}% of SLA elapsed</span>
                  <span className="font-semibold text-[#1d1d1f]">{formatRemainingMins(ticket.sla.remainingMins)}</span>
                </div>
              </div>
            )}

            {/* MANAGER / CAB APPROVAL BAR */}
            {ticket.requiresApproval && (
              <div className={`p-4 rounded-2xl border flex items-center justify-between gap-3 flex-wrap ${
                ticket.approvalStatus === 'Approved'
                  ? 'bg-[#e3f6ec] border-[#b7e4c7]'
                  : ticket.approvalStatus === 'Rejected'
                    ? 'bg-[#fdeceb] border-[#f5c2c0]'
                    : 'bg-[#fef8ed] border-[#f5dfa8]'
              }`}>
                <div className="text-xs">
                  <div className="font-bold text-[#1d1d1f] flex items-center gap-1.5">
                    <UserCheck size={14} className="text-[#0064e0]" />
                    {ticket.type === 'CHG' ? 'Change Advisory (CAB) Approval' : 'Manager Approval Gate'}: <Pill status={ticket.approvalStatus} />
                  </div>
                  <div className="text-[#515154] mt-0.5">
                    Approver: <strong>{ticket.approverName || 'Manager / Super Admin'}</strong>
                    {ticket.changeWindow ? ` · Window: ${ticket.changeWindow}` : ''}
                  </div>
                </div>
                {!isAuditor && ticket.approvalStatus === 'Pending' && (
                  <div className="flex items-center gap-2">
                    <button disabled={busy} onClick={() => decideApproval('approve')} className="btn-blue !py-1.5 !px-3.5 !text-xs">Approve</button>
                    <button disabled={busy} onClick={() => decideApproval('reject')} className="px-3 py-1.5 rounded-full text-xs font-semibold bg-white border border-[#f5c2c0] text-[#c0392b]">Reject</button>
                  </div>
                )}
              </div>
            )}

            {/* MAJOR INCIDENT WAR ROOM CONSOLE */}
            {ticket.warRoom && (
              <div className="p-4 rounded-2xl bg-[#fff5f5] border border-[#f5c2c0] space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="text-xs font-bold text-[#c0392b] flex items-center gap-1.5">
                    <ShieldAlert size={15} /> Major Incident War Room Active
                  </div>
                  <span className="text-[11px] text-[#7a1b1b] font-medium">Executive stakeholder broadcasts live</span>
                </div>
                {(ticket.warRoomServices || []).length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-semibold text-[#7a1b1b]">Impacted Services:</span>
                    {ticket.warRoomServices.map(s => <span key={s} className="px-2 py-0.5 rounded-md bg-white border border-[#f5c2c0] text-[11px] font-semibold text-[#c0392b]">{s}</span>)}
                  </div>
                )}
                {(ticket.broadcasts || []).map(b => (
                  <div key={b.id} className="p-2.5 rounded-xl bg-white border border-[#f5c2c0]/70 text-xs">
                    <div className="text-[#1d1d1f] font-medium">{b.message}</div>
                    <div className="text-[10px] text-[#86868b] mt-1">Broadcast by {b.author} · {new Date(b.ts).toLocaleString()}</div>
                  </div>
                ))}
                {!isAuditor && (
                  <div className="flex gap-2">
                    <input className="field !py-1.5 text-xs bg-white" placeholder="Post live stakeholder status update…" value={broadcastMsg} onChange={e => setBroadcastMsg(e.target.value)} />
                    <button disabled={busy} onClick={postBroadcast} className="px-3.5 py-1.5 rounded-xl bg-[#c0392b] text-white text-xs font-semibold shrink-0">Broadcast</button>
                  </div>
                )}
              </div>
            )}

            {/* SUB-TASKS / EXECUTION CHECKLIST */}
            <div className="card-plain bg-white rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-[#1d1d1f] uppercase tracking-wide flex items-center gap-1.5">
                  <CheckSquare size={13} className="text-[#0064e0]" /> Resolution Checklist ({doneSubtasks}/{subtasks.length})
                </div>
                {subtasks.length > 0 && (
                  <span className="text-[11px] font-semibold text-[#0064e0]">{Math.round((doneSubtasks / subtasks.length) * 100)}% done</span>
                )}
              </div>
              <div className="space-y-1.5">
                {subtasks.map(st => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => toggleSubtask(st.id)}
                    className="w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-[#f5f5f7] text-left transition"
                  >
                    {st.done ? <CheckSquare size={15} className="text-[#1a7f4b] shrink-0" /> : <Square size={15} className="text-[#86868b] shrink-0" />}
                    <span className={`text-xs ${st.done ? 'line-through text-[#86868b]' : 'text-[#1d1d1f] font-medium'}`}>{st.text}</span>
                  </button>
                ))}
              </div>
              {!isAuditor && (
                <div className="flex gap-2 pt-1">
                  <input className="field !py-1.5 text-xs" placeholder="Add sub-task step…" value={newSubtask} onChange={e => setNewSubtask(e.target.value)} onKeyDown={e => e.key === 'Enter' && addSubtask()} />
                  <button onClick={addSubtask} className="btn-outline !py-1.5 !px-3 !text-xs shrink-0"><Plus size={12} /> Add</button>
                </div>
              )}
            </div>

            {/* ATTACHMENTS */}
            <div className="card-plain bg-white rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-[#1d1d1f] uppercase tracking-wide flex items-center gap-1.5">
                  <Paperclip size={13} className="text-[#0064e0]" /> Attachments ({(ticket.attachments || []).length})
                </div>
                {!isAuditor && (
                  <label className="btn-outline !py-1 !px-2.5 !text-[11px] cursor-pointer">
                    <Upload size={11} /> Upload File
                    <input type="file" className="hidden" onChange={uploadAttachment} />
                  </label>
                )}
              </div>
              {(ticket.attachments || []).length > 0 ? (
                <div className="space-y-1.5">
                  {ticket.attachments.map(a => (
                    <div key={a.id} className="flex items-center justify-between p-2.5 rounded-xl bg-[#f5f5f7] text-xs">
                      <span className="font-medium text-[#1d1d1f] truncate">{a.fileName}</span>
                      {a.dataUrl && <a href={a.dataUrl} download={a.fileName} className="text-[#0064e0] font-semibold inline-flex items-center gap-1 shrink-0"><Download size={12} /> Download</a>}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-[#86868b]">No screenshots or logs attached yet.</div>
              )}
            </div>

            {/* POST-RESOLUTION CSAT RATING */}
            {(ticket.status === 'Resolved' || ticket.status === 'Closed') && (
              <div className="card-plain bg-gradient-to-br from-white to-[#eef4ff] rounded-2xl p-4 space-y-2.5">
                <div className="text-xs font-bold text-[#1d1d1f] flex items-center gap-1.5">
                  <Star size={14} className="text-[#ee6b1f] fill-[#ee6b1f]" /> Customer Satisfaction (CSAT)
                </div>
                {ticket.csat ? (
                  <div className="text-xs text-[#424245]">
                    <div className="font-bold text-[#1a7f4b]">{'★'.repeat(ticket.csat.rating)}{'☆'.repeat(5 - ticket.csat.rating)} ({ticket.csat.rating}/5)</div>
                    {ticket.csat.feedback && <p className="mt-1 italic">&ldquo;{ticket.csat.feedback}&rdquo;</p>}
                  </div>
                ) : !isAuditor && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map(n => (
                        <button
                          key={n}
                          onMouseEnter={() => setCsatHover(n)}
                          onMouseLeave={() => setCsatHover(0)}
                          onClick={() => submitCsat(n)}
                          className="p-1 transition hover:scale-110"
                        >
                          <Star size={20} className={n <= csatHover ? 'text-[#ee6b1f] fill-[#ee6b1f]' : 'text-[#c7c7cc]'} />
                        </button>
                      ))}
                      <span className="text-xs text-[#6e6e73] ml-1">Click a star to rate resolution</span>
                    </div>
                    <input className="field !py-1.5 text-xs bg-white" placeholder="Optional feedback on support quality…" value={csatFeedback} onChange={e => setCsatFeedback(e.target.value)} />
                  </div>
                )}
              </div>
            )}

            {/* THREADED ACTIVITY & PUBLIC REPLY vs INTERNAL WORK NOTE */}
            <div className="card-plain bg-white rounded-2xl p-4 space-y-4">
              <div className="text-xs font-bold text-[#1d1d1f] uppercase tracking-wide flex items-center gap-1.5">
                <MessageSquare size={13} className="text-[#0064e0]" /> Activity & Conversation ({(ticket.comments || []).length})
              </div>

              <div className="space-y-2.5 max-h-72 overflow-y-auto scero-scroll pr-1">
                {(ticket.comments || []).map(c => (
                  <div
                    key={c.id}
                    className={`p-3 rounded-xl text-xs border ${
                      c.kind === 'internal'
                        ? 'bg-[#fef8ed] border-[#f5dfa8]'
                        : 'bg-[#f7f8fa] border-[#ececed]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-bold text-[#1d1d1f] flex items-center gap-1.5">
                        {c.kind === 'internal' && <Lock size={11} className="text-[#b76e00]" />}
                        {c.author}
                        <span className={`px-1.5 py-0.5 rounded text-[9.5px] font-semibold uppercase ${c.kind === 'internal' ? 'bg-[#fde9c0] text-[#8a5300]' : 'bg-[#eef4ff] text-[#0064e0]'}`}>
                          {c.kind === 'internal' ? 'Internal Note' : 'Public Reply'}
                        </span>
                      </span>
                      <span className="text-[10px] text-[#86868b]">{new Date(c.ts).toLocaleString()}</span>
                    </div>
                    <p className="text-[#424245] whitespace-pre-wrap leading-relaxed">{c.body}</p>
                  </div>
                ))}
                {!(ticket.comments || []).length && <div className="text-xs text-[#86868b]">No comments yet — post a public update or internal work note below.</div>}
              </div>

              {!isAuditor && (
                <div className="pt-3 border-t border-[#f0f0f2] space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="inline-flex bg-[#f2f2f7] p-0.5 rounded-lg gap-0.5">
                      <button onClick={() => setReplyKind('public')} className={`px-3 py-1 rounded-md text-[11px] font-semibold transition ${replyKind === 'public' ? 'bg-white text-[#0064e0] shadow-sm' : 'text-[#6e6e73]'}`}>
                        Public Reply
                      </button>
                      <button onClick={() => setReplyKind('internal')} className={`px-3 py-1 rounded-md text-[11px] font-semibold transition flex items-center gap-1 ${replyKind === 'internal' ? 'bg-[#fef3e0] text-[#b76e00] shadow-sm' : 'text-[#6e6e73]'}`}>
                        <Lock size={10} /> Internal Work Note
                      </button>
                    </div>
                    <button type="button" onClick={insertAiDraft} className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0064e0] hover:underline">
                      <Sparkles size={11} /> AI Draft Reply
                    </button>
                  </div>

                  {/* Quick Canned Macros */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {CANNED_MACROS.map(m => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setReplyBody(m.body)}
                        className="px-2 py-0.5 rounded-full bg-[#f5f5f7] hover:bg-[#eef4ff] hover:text-[#0064e0] text-[10.5px] font-medium text-[#515154] transition"
                      >
                        + {m.label}
                      </button>
                    ))}
                  </div>

                  <textarea
                    className={`field !h-20 resize-none text-xs ${replyKind === 'internal' ? '!bg-[#fffdf7] !border-[#f5dfa8]' : ''}`}
                    placeholder={replyKind === 'internal' ? 'Add a private work note visible only to resolvers & managers…' : 'Write a reply to the requester…'}
                    value={replyBody}
                    onChange={e => setReplyBody(e.target.value)}
                  />
                  <div className="flex justify-end">
                    <button disabled={busy || !replyBody.trim()} onClick={postReply} className="btn-blue !py-1.5 !px-4 !text-xs">
                      <Send size={12} /> {replyKind === 'internal' ? 'Save Work Note' : 'Send Reply'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT 4 COLS: Dedicated Scrollable Properties Sidebar */}
          <div className="lg:col-span-4 lg:overflow-y-auto scero-scroll p-6 space-y-4 bg-[#f7f8fa] border-t lg:border-t-0 lg:border-l border-[#e5e5ea]">
            <div className="card-flat p-4 rounded-2xl space-y-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#86868b]">Ticket Properties</div>

              <Field label="Status">
                <select className="field text-xs font-semibold bg-white" disabled={isAuditor || busy} value={ticket.status} onChange={e => updateField({ status: e.target.value }, `Status updated to ${e.target.value}`)}>
                  {TICKET_STATUSES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              </Field>

              <Field label="Assignee (Anyone in Org)">
                <select className="field text-xs bg-white" disabled={isAuditor || busy} value={ticket.assigneeEmail || ''} onChange={e => updateField({ assigneeEmail: e.target.value }, 'Ticket reassigned')}>
                  <option value="">Unassigned</option>
                  {(data.directory || []).map(p => (
                    <option key={p.email} value={p.email}>
                      {p.name} · {p.department} ({p.activeTickets})
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Priority">
                <select className="field text-xs bg-white" disabled={isAuditor || busy} value={ticket.priority} onChange={e => updateField({ priority: e.target.value }, `Priority changed to ${e.target.value}`)}>
                  {TICKET_PRIORITIES.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
                </select>
              </Field>

              <Field label="Category">
                <select className="field text-xs bg-white" disabled={isAuditor || busy} value={ticket.category} onChange={e => updateField({ category: e.target.value }, 'Category updated')}>
                  {TICKET_CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </Field>
            </div>

            {/* Scero OS Cross-Module Links */}
            <div className="card-flat p-4 rounded-2xl space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#86868b] flex items-center gap-1.5">
                <Link2 size={12} className="text-[#0064e0]" /> Scero OS Links
              </div>
              <Field label="Linked Asset / System">
                <select className="field text-xs bg-white" disabled={isAuditor || busy} value={ticket.linkedAsset || ''} onChange={e => updateField({ linkedAsset: e.target.value }, 'Asset linked')}>
                  <option value="">None</option>
                  {(data.assets || []).map(a => <option key={a.id} value={a.label}>{a.label}</option>)}
                </select>
              </Field>
              <Field label="Linked Compliance Control">
                <select className="field text-xs bg-white" disabled={isAuditor || busy} value={ticket.linkedControl || ''} onChange={e => updateField({ linkedControl: e.target.value }, 'Control linked')}>
                  <option value="">None</option>
                  {(data.controls || []).map(c => <option key={c.id} value={c.id}>{c.id} · {c.title}</option>)}
                </select>
              </Field>
              {!isAuditor && (
                <button
                  onClick={() => updateField({ warRoom: !ticket.warRoom }, ticket.warRoom ? 'War Room closed' : 'Major Incident War Room activated')}
                  className={`w-full py-2 px-3 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                    ticket.warRoom
                      ? 'bg-[#1d1d1f] text-white'
                      : 'bg-[#fdeceb] text-[#c0392b] hover:opacity-90'
                  }`}
                >
                  <Radio size={13} /> {ticket.warRoom ? 'Deactivate War Room' : 'Activate P1 War Room'}
                </button>
              )}
            </div>

            {/* Root Cause Analysis (RCA) & Change Rollback */}
            <div className="card-flat p-4 rounded-2xl space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#86868b] flex items-center gap-1.5">
                <Layers size={12} className="text-[#0064e0]" /> Root Cause Analysis (RCA)
              </div>
              {ticket.rollbackPlan && (
                <div className="p-2.5 rounded-xl bg-white border border-[#e5e5ea] text-[11px]">
                  <strong className="text-[#7c3aed]">Rollback Plan:</strong> {ticket.rollbackPlan}
                </div>
              )}
              <textarea
                className="field !h-20 resize-none text-xs bg-white"
                placeholder="Document root cause & preventive fix…"
                value={rcaDraft}
                onChange={e => setRcaDraft(e.target.value)}
                disabled={isAuditor}
              />
              {!isAuditor && (
                <button onClick={() => updateField({ rcaNotes: rcaDraft }, 'RCA notes saved')} className="btn-outline w-full justify-center !py-1.5 !text-xs bg-white">
                  Save RCA Notes
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
