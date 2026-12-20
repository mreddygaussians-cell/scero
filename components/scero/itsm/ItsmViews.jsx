'use client'

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell,
} from 'recharts'
import {
  Ticket, Users, ShieldAlert, Clock, CheckCircle2, Star, Search, Plus,
  ArrowRight, Download, LayoutList, Kanban, Radio, UserCheck, BookOpen,
  SlidersHorizontal, Sparkles, Calendar, Trash2, ThumbsUp, RefreshCw, Zap,
} from 'lucide-react'
import { Header, Metrics, Pill, Modal, Field, Empty } from '@/components/scero/ui'
import {
  TICKET_TYPES, TICKET_STATUSES, TICKET_PRIORITIES, TICKET_CATEGORIES,
} from '@/lib/scero/itsmCatalog'
import { PriorityBadge, TypeBadge, SlaPill } from './ItsmTicketDrawer'

const CLOSED_STATES = new Set(['Resolved', 'Closed'])

/* ============================================================================
   1. COMMAND CENTER DASHBOARD
   ============================================================================ */
export function ItsmDashboardView({ data, auth, onNavigate, onOpenTicket, onNewTicket, onUseTemplate, isAuditor }) {
  const m = data.metrics
  const firstName = (auth?.user?.name || 'Admin').split(' ')[0]
  const warRooms = data.tickets.filter(t => t.warRoom && !CLOSED_STATES.has(t.status))
  const pendingApprovals = data.tickets.filter(t => data.team.pendingApprovalIds.includes(t.id))
  const slaAtRisk = data.tickets.filter(t => !CLOSED_STATES.has(t.status) && (t.sla?.state === 'Breached' || t.sla?.state === 'At Risk'))

  const heroKpis = [
    { label: 'Open Tickets', value: m.openCount, meta: `${m.totalTickets} total`, tone: 'bg-[#eef4ff] text-[#0064e0]', icon: Ticket, iconBg: 'bg-[#eef4ff] text-[#0064e0]', target: 'tickets' },
    { label: 'My Team Queue', value: m.myTeamCount, meta: `${data.team.allTeamMembers.length} people`, tone: 'bg-[#f3ecff] text-[#7c3aed]', icon: Users, iconBg: 'bg-[#f3ecff] text-[#7c3aed]', target: 'team' },
    { label: 'SLA Compliance', value: `${m.slaComplianceRate}%`, meta: m.breachedCount ? `${m.breachedCount} breached` : 'Zero breaches', tone: m.breachedCount ? 'bg-[#fdeceb] text-[#c0392b]' : 'bg-[#e3f6ec] text-[#1a7f4b]', icon: Clock, iconBg: 'bg-[#e3f6ec] text-[#1a7f4b]', target: 'sla' },
    { label: 'CSAT Score', value: `${m.csatAvg} ★`, meta: `${m.csatResponses || 1} rated`, tone: 'bg-[#fef3e0] text-[#b76e00]', icon: Star, iconBg: 'bg-[#fef3e0] text-[#b76e00]', target: 'tickets' },
  ]

  return (
    <div className="space-y-6">
      {/* Executive Welcome Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-white to-[#eef4ff] border border-[#e5e5ea] p-6 md:p-7 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)]">
        <div className="flex items-start justify-between gap-5 flex-wrap">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0064e0] mb-1.5">
              <Sparkles size={13} />
              <span>{auth?.org?.name || 'Scero Organization'}</span>
              <span className="text-[#c7c7cc]">·</span>
              <span className="text-[#6e6e73] font-medium">Enterprise ServiceDesk &amp; ITSM</span>
            </div>
            <h1 className="text-[1.65rem] md:text-[1.85rem] font-bold text-[#1d1d1f] tracking-tight leading-tight">
              ServiceDesk Command Center, {firstName}
            </h1>
            <p className="text-sm text-[#6e6e73] mt-1.5 max-w-2xl leading-relaxed">
              Organization-wide ticketing with anyone-to-anyone assignment, live Manager Team workload balancing, AI Smart Triage, SLA breach radar, and Major Incident War Rooms.
            </p>
          </div>
          {!isAuditor && (
            <div className="flex items-center gap-2.5 flex-wrap">
              <button onClick={() => onNavigate('catalog')} className="btn-outline !py-2.5 !px-4 !text-xs bg-white">
                <Zap size={14} className="text-[#0064e0]" /> Service Catalog
              </button>
              <button onClick={() => onNavigate('team')} className="btn-outline !py-2.5 !px-4 !text-xs bg-white">
                <Users size={14} className="text-[#7c3aed]" /> My Team ({m.myTeamCount})
              </button>
              <button onClick={() => onNewTicket(null)} className="btn-blue !py-2.5 !px-4 !text-xs shadow-sm">
                <Plus size={14} /> New Ticket
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Active War Room Banner (if any P1 War Room is live) */}
      {warRooms.length > 0 && (
        <div className="rounded-2xl bg-[#fff5f5] border border-[#f5c2c0] p-4 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#c0392b] text-white flex items-center justify-center shrink-0">
              <Radio size={18} />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#c0392b]">Active Major Incident War Room ({warRooms.length})</div>
              <div className="text-sm font-semibold text-[#1d1d1f] mt-0.5">{warRooms[0].id} · {warRooms[0].title}</div>
            </div>
          </div>
          <button onClick={() => onOpenTicket(warRooms[0])} className="px-4 py-2 rounded-full bg-[#c0392b] text-white text-xs font-semibold hover:opacity-90 shrink-0">
            Enter War Room →
          </button>
        </div>
      )}

      {/* 4 Hero KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {heroKpis.map(k => {
          const Icon = k.icon
          return (
            <button
              key={k.label}
              onClick={() => onNavigate(k.target)}
              className="group text-left bg-white rounded-2xl p-5 border border-[#e5e5ea] shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:border-[#b8d4f8] hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-14px_rgba(0,100,224,0.18)] transition-all"
            >
              <div className="flex items-center justify-between">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${k.iconBg}`}><Icon size={18} /></div>
                <span className={`text-[10.5px] font-semibold px-2.5 py-0.5 rounded-full ${k.tone}`}>{k.meta}</span>
              </div>
              <div className="mt-4 text-[1.8rem] font-bold text-[#1d1d1f] tracking-tight leading-none">{k.value}</div>
              <div className="mt-1.5 flex items-center justify-between text-xs text-[#6e6e73] font-medium">
                <span>{k.label}</span>
                <ArrowRight size={13} className="text-[#c7c7cc] group-hover:text-[#0064e0] group-hover:translate-x-0.5 transition" />
              </div>
            </button>
          )
        })}
      </div>

      {/* Analytics + Pending Approvals & SLA Radar */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#e5e5ea] p-6">
          <div className="flex items-start justify-between gap-2 mb-5">
            <div>
              <h3 className="font-bold text-[0.98rem] text-[#1d1d1f]">Ticket Volume by ITIL Type</h3>
              <p className="text-xs text-[#86868b] mt-0.5">Incidents, Service Requests, CAB Changes, Security &amp; HR Queries</p>
            </div>
            <span className="status-pill pill-blue">Live telemetry</span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.analytics?.byType || []} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f2" vertical={false} />
                <XAxis dataKey="type" tick={{ fontSize: 11, fill: '#515154', fontWeight: 600 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#86868b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 14, border: '1px solid #e5e5ea', fontSize: 12 }} />
                <Bar dataKey="count" name="Total Tickets" radius={[8, 8, 0, 0]} maxBarSize={44}>
                  {(data.analytics?.byType || []).map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Action Queue: Approvals + SLA Watchlist */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#e5e5ea] p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-[0.98rem] text-[#1d1d1f]">Requires Attention</h3>
            <button onClick={() => onNavigate('tickets')} className="text-xs font-semibold text-[#0064e0] hover:underline">All tickets →</button>
          </div>

          <div className="space-y-2.5 flex-1">
            {pendingApprovals.map(t => (
              <button key={t.id} onClick={() => onOpenTicket(t)} className="w-full text-left p-3 rounded-xl bg-[#fef8ed] border border-[#f5dfa8] hover:border-[#0064e0] transition">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#b76e00] flex items-center gap-1"><UserCheck size={12} /> Approval Needed · {t.id}</span>
                  <PriorityBadge priority={t.priority} />
                </div>
                <div className="text-xs font-semibold text-[#1d1d1f] mt-1 truncate">{t.title}</div>
                <div className="text-[11px] text-[#6e6e73] mt-0.5">Requested by {t.requesterName}</div>
              </button>
            ))}

            {slaAtRisk.slice(0, 3).map(t => (
              <button key={t.id} onClick={() => onOpenTicket(t)} className="w-full text-left p-3 rounded-xl bg-[#fafbfc] border border-[#e5e5ea] hover:border-[#0064e0] transition">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-[#0064e0]">{t.id}</span>
                  <SlaPill sla={t.sla} />
                </div>
                <div className="text-xs font-semibold text-[#1d1d1f] mt-1 truncate">{t.title}</div>
                <div className="text-[11px] text-[#6e6e73] mt-0.5">Owner: {t.assigneeName || 'Unassigned'}</div>
              </button>
            ))}

            {!pendingApprovals.length && !slaAtRisk.length && (
              <div className="p-6 rounded-xl bg-[#e3f6ec]/60 text-center text-xs text-[#1a7f4b] font-medium">
                All approvals cleared and every active ticket is well within SLA!
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick 1-Click Service Catalog Shortcuts */}
      <div className="bg-white rounded-2xl border border-[#e5e5ea] p-5">
        <div className="flex items-center justify-between mb-3.5">
          <div>
            <h3 className="font-bold text-sm text-[#1d1d1f]">Quick Request Templates</h3>
            <p className="text-xs text-[#86868b]">Launch pre-configured workflows with automatic SLAs, checklists &amp; approvals</p>
          </div>
          <button onClick={() => onNavigate('catalog')} className="text-xs font-semibold text-[#0064e0] hover:underline">Full catalog →</button>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {(data.serviceCatalog || []).slice(0, 4).map(tpl => (
            <button
              key={tpl.id}
              onClick={() => onUseTemplate(tpl)}
              className="text-left p-3.5 rounded-xl border border-[#ececed] hover:border-[#0064e0] bg-[#fafbfc] hover:bg-white transition"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <TypeBadge type={tpl.type} />
                <span className="text-[10.5px] text-[#86868b] font-medium">ETA {tpl.eta}</span>
              </div>
              <div className="text-xs font-bold text-[#1d1d1f]">{tpl.title}</div>
              <p className="text-[11px] text-[#6e6e73] mt-1 line-clamp-2">{tpl.description}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ============================================================================
   2. ALL TICKETS (LIST + INTERACTIVE KANBAN BOARD + SAVED QUEUES + CSV EXPORT)
   ============================================================================ */
export function ItsmTicketsView({ data, auth, api, reload, onOpenTicket, onNewTicket, isAuditor, initialQueue = 'all' }) {
  const [viewMode, setViewMode] = useState('list') // list | kanban
  const [queue, setQueue] = useState(initialQueue) // all | mine | raised | team | watching | unassigned | risk | warroom
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [assigneeFilter, setAssigneeFilter] = useState('all')

  const myEmail = String(auth?.user?.email || '').toLowerCase()
  const teamIds = useMemo(() => new Set(data.team?.teamTicketIds || []), [data.team])

  const filtered = useMemo(() => {
    return (data.tickets || []).filter(t => {
      if (queue === 'mine' && (t.assigneeEmail || '').toLowerCase() !== myEmail) return false
      if (queue === 'raised' && (t.requesterEmail || '').toLowerCase() !== myEmail) return false
      if (queue === 'team' && !teamIds.has(t.id)) return false
      if (queue === 'watching' && !(t.watchers || []).includes(myEmail)) return false
      if (queue === 'unassigned' && t.assigneeEmail) return false
      if (queue === 'risk' && !(t.sla?.state === 'Breached' || t.sla?.state === 'At Risk')) return false
      if (queue === 'warroom' && !t.warRoom) return false
      if (typeFilter !== 'all' && t.type !== typeFilter) return false
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false
      if (assigneeFilter !== 'all' && (t.assigneeEmail || '') !== assigneeFilter) return false
      if (search && !`${t.id} ${t.title} ${t.description} ${t.requesterName} ${t.assigneeName || ''} ${t.category}`.toLowerCase().includes(search.toLowerCase())) return false
      return true
    })
  }, [data.tickets, queue, myEmail, teamIds, typeFilter, priorityFilter, assigneeFilter, search])

  const quickStatus = async (ticket, nextStatus) => {
    if (isAuditor) return
    try {
      await api(`/itsm/tickets/${ticket.id}`, { method: 'PUT', body: JSON.stringify({ status: nextStatus }) })
      toast.success(`${ticket.id} moved to ${nextStatus}`)
      await reload()
    } catch (e) { toast.error(e.message) }
  }

  const exportCsv = () => {
    const header = ['Ticket ID', 'Type', 'Title', 'Category', 'Priority', 'Status', 'Requester', 'Assignee', 'SLA State', 'Created At']
    const rows = filtered.map(t => [
      t.id, t.type, `"${String(t.title || '').replace(/"/g, '""')}"`, t.category, t.priority, t.status,
      t.requesterName, t.assigneeName || 'Unassigned', t.sla?.state || '', t.createdAt,
    ].join(','))
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `scero-tickets-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success(`Exported ${filtered.length} tickets to CSV`)
  }

  const queuePills = [
    ['all', `All Org (${data.tickets.length})`],
    ['mine', `Assigned to Me (${data.tickets.filter(t => (t.assigneeEmail || '').toLowerCase() === myEmail).length})`],
    ['raised', `Raised by Me (${data.tickets.filter(t => (t.requesterEmail || '').toLowerCase() === myEmail).length})`],
    ['team', `My Team (${data.team?.teamTicketIds?.length || 0})`],
    ['unassigned', `Unassigned (${data.tickets.filter(t => !t.assigneeEmail).length})`],
    ['risk', `SLA Risk (${data.tickets.filter(t => !CLOSED_STATES.has(t.status) && (t.sla?.state === 'Breached' || t.sla?.state === 'At Risk')).length})`],
    ['watching', 'Watching'],
    ['warroom', 'War Room'],
  ]

  return (
    <div className="space-y-5">
      <Header
        icon={Ticket}
        title="Organization Tickets"
        sub="Full visibility across Incidents, Service Requests, Changes, Security & HR tickets. Assign any ticket to anyone in the company."
        right={
          <div className="flex items-center gap-2 flex-wrap">
            <button onClick={exportCsv} className="btn-outline !py-2 !px-3.5 !text-xs"><Download size={13} /> Export CSV</button>
            {!isAuditor && <button onClick={() => onNewTicket(null)} className="btn-blue !py-2 !px-4 !text-xs"><Plus size={14} /> New Ticket</button>}
          </div>
        }
      />

      {/* Smart Queue Filter Pills */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {queuePills.map(([k, lbl]) => (
          <button
            key={k}
            onClick={() => setQueue(k)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
              queue === k
                ? 'bg-[#1d1d1f] text-white shadow-sm'
                : 'bg-white border border-[#e5e5ea] text-[#515154] hover:border-[#0064e0] hover:text-[#0064e0]'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {/* Filter & View Mode Toolbar */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap flex-1">
          <div className="search-wrap w-64">
            <Search size={14} />
            <input className="field !py-2 text-xs" placeholder="Search ticket ID, subject, assignee…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="field !w-36 !py-2 text-xs" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
            <option value="all">All Types</option>
            {TICKET_TYPES.map(t => <option key={t.id} value={t.id}>{t.id} · {t.label}</option>)}
          </select>
          <select className="field !w-32 !py-2 text-xs" value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)}>
            <option value="all">All Priorities</option>
            {TICKET_PRIORITIES.map(p => <option key={p.id} value={p.id}>{p.short}</option>)}
          </select>
          <select className="field !w-44 !py-2 text-xs" value={assigneeFilter} onChange={e => setAssigneeFilter(e.target.value)}>
            <option value="all">Any Assignee</option>
            {(data.directory || []).map(p => <option key={p.email} value={p.email}>{p.name}</option>)}
          </select>
        </div>

        <div className="inline-flex bg-[#ececed] p-1 rounded-xl gap-1">
          <button onClick={() => setViewMode('list')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${viewMode === 'list' ? 'bg-white text-[#1d1d1f] shadow-sm' : 'text-[#6e6e73]'}`}>
            <LayoutList size={13} /> List
          </button>
          <button onClick={() => setViewMode('kanban')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${viewMode === 'kanban' ? 'bg-white text-[#1d1d1f] shadow-sm' : 'text-[#6e6e73]'}`}>
            <Kanban size={13} /> Board
          </button>
        </div>
      </div>

      {/* LIST VIEW */}
      {viewMode === 'list' && (
        <div className="card-plain bg-white rounded-2xl overflow-hidden">
          {!filtered.length ? (
            <Empty text="No tickets match the selected queue and filters." />
          ) : (
            <div className="overflow-x-auto scero-scroll">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Ticket</th>
                    <th>Subject &amp; Category</th>
                    <th>Requester</th>
                    <th>Assignee</th>
                    <th>Priority</th>
                    <th>SLA</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(t => (
                    <tr key={t.id} className="clickable" onClick={() => onOpenTicket(t)}>
                      <td className="whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <TypeBadge type={t.type} />
                          <span className="font-mono text-xs font-bold text-[#0064e0]">{t.id}</span>
                        </div>
                      </td>
                      <td className="max-w-sm">
                        <div className="font-semibold text-xs text-[#1d1d1f] flex items-center gap-1.5">
                          {t.warRoom && <Radio size={12} className="text-[#c0392b] shrink-0" />}
                          <span className="truncate">{t.title}</span>
                        </div>
                        <div className="text-[11px] text-[#86868b] mt-0.5 flex items-center gap-1.5">
                          <span>{t.category}</span>
                          {t.requiresApproval && <span className="text-[#b76e00] font-semibold">· Approval: {t.approvalStatus}</span>}
                          {t.linkedControl && <span className="font-mono text-[#0064e0]">· {t.linkedControl}</span>}
                        </div>
                      </td>
                      <td className="text-xs">
                        <div className="font-medium text-[#1d1d1f]">{t.requesterName}</div>
                        <div className="text-[10.5px] text-[#86868b]">{t.requesterDept}</div>
                      </td>
                      <td className="text-xs">
                        {t.assigneeName ? (
                          <div>
                            <div className="font-medium text-[#1d1d1f]">{t.assigneeName}</div>
                            <div className="text-[10.5px] text-[#86868b]">{t.assigneeDept}</div>
                          </div>
                        ) : (
                          <span className="status-pill pill-amber">Unassigned</span>
                        )}
                      </td>
                      <td><PriorityBadge priority={t.priority} /></td>
                      <td><SlaPill sla={t.sla} /></td>
                      <td><Pill status={t.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* INTERACTIVE KANBAN BOARD */}
      {viewMode === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {TICKET_STATUSES.map(st => {
            const list = filtered.filter(t => t.status === st.id)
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
                  {list.map(t => (
                    <div key={t.id} onClick={() => onOpenTicket(t)} className="p-3.5 rounded-xl border border-[#ececed] hover:border-[#0064e0] bg-[#fafbfc] hover:bg-white transition cursor-pointer space-y-2">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-mono text-[11px] font-bold text-[#0064e0] flex items-center gap-1">
                          <TypeBadge type={t.type} /> {t.id}
                        </span>
                        <PriorityBadge priority={t.priority} />
                      </div>
                      <div className="text-xs font-semibold text-[#1d1d1f] line-clamp-2">{t.title}</div>
                      <div className="flex items-center justify-between text-[11px] text-[#6e6e73]">
                        <span>{t.assigneeName || 'Unassigned'}</span>
                        <SlaPill sla={t.sla} />
                      </div>
                      {!isAuditor && st.id !== 'Closed' && (
                        <div className="pt-1 flex justify-end" onClick={e => e.stopPropagation()}>
                          <button
                            onClick={() => quickStatus(t, st.id === 'New' ? 'In Progress' : st.id === 'Assigned' ? 'In Progress' : st.id === 'In Progress' ? 'Resolved' : 'Closed')}
                            className="text-[11px] font-semibold text-[#0064e0] hover:underline"
                          >
                            Advance →
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                  {!list.length && <div className="text-xs text-[#86868b] text-center py-6">No tickets in {st.label}</div>}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

/* ============================================================================
   3. MY TEAM (MANAGER VIEW: TEAM TICKETS, WORKLOAD REBALANCER & APPROVALS)
   ============================================================================ */
export function ItsmTeamView({ data, auth, api, reload, onOpenTicket, isAuditor }) {
  const [selectedMember, setSelectedMember] = useState('all')
  const [rebalanceTicket, setRebalanceTicket] = useState(null)
  const [targetAssignee, setTargetAssignee] = useState('')
  const [busy, setBusy] = useState(false)

  const teamMembers = data.team?.allTeamMembers || []
  const teamIds = new Set(data.team?.teamTicketIds || [])
  const teamTickets = (data.tickets || []).filter(t => teamIds.has(t.id))
  const pendingApprovals = (data.tickets || []).filter(t => (data.team?.pendingApprovalIds || []).includes(t.id))

  const visibleTickets = selectedMember === 'all'
    ? teamTickets
    : teamTickets.filter(t => (t.assigneeEmail || '').toLowerCase() === selectedMember || (t.requesterEmail || '').toLowerCase() === selectedMember)

  const doReassign = async () => {
    if (!rebalanceTicket || !targetAssignee) return
    setBusy(true)
    try {
      await api(`/itsm/tickets/${rebalanceTicket.id}`, { method: 'PUT', body: JSON.stringify({ assigneeEmail: targetAssignee }) })
      toast.success(`Reassigned ${rebalanceTicket.id} cleanly`)
      setRebalanceTicket(null)
      setTargetAssignee('')
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const quickApprove = async (t, decision) => {
    setBusy(true)
    try {
      await api(`/itsm/tickets/${t.id}/approve`, { method: 'POST', body: JSON.stringify({ decision }) })
      toast.success(decision === 'approve' ? `Approved ${t.id}` : `Rejected ${t.id}`)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  return (
    <div className="space-y-6">
      <Header
        icon={Users}
        title={data.team?.isOrgWideLeader ? 'Organization Teams & Workload Command' : 'My Team Tickets & Workload'}
        sub={
          data.team?.isOrgWideLeader
            ? 'Super Admin visibility across every reporting line in the organization — inspect workload, rebalance tickets, and clear manager approvals.'
            : 'Real-time visibility into every ticket assigned to or raised by the people reporting under you, plus 1-click workload rebalancing & manager approvals.'
        }
      />

      <Metrics items={[
        { label: 'People Under You', value: teamMembers.length, icon: Users },
        { label: 'Team Tickets', value: teamTickets.length, color: 'text-[#0064e0]', icon: Ticket },
        { label: 'Active Open', value: teamTickets.filter(t => !CLOSED_STATES.has(t.status)).length, color: 'text-[#7c3aed]', icon: Clock },
        { label: 'Pending Approvals', value: pendingApprovals.length, color: pendingApprovals.length ? 'text-[#b76e00]' : 'text-[#1a7f4b]', icon: UserCheck },
      ]} />

      {/* Pending Manager Approvals */}
      {pendingApprovals.length > 0 && (
        <div className="bg-white rounded-2xl border border-[#f5dfa8] p-5 space-y-3">
          <div className="text-sm font-bold text-[#1d1d1f] flex items-center gap-2">
            <UserCheck size={16} className="text-[#b76e00]" /> Pending Manager / CAB Approvals ({pendingApprovals.length})
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            {pendingApprovals.map(t => (
              <div key={t.id} className="p-4 rounded-xl bg-[#fef8ed] border border-[#f5dfa8] flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#0064e0]">{t.id}</span>
                    <PriorityBadge priority={t.priority} />
                  </div>
                  <button onClick={() => onOpenTicket(t)} className="text-left text-xs font-bold text-[#1d1d1f] hover:text-[#0064e0] mt-1 block">{t.title}</button>
                  <div className="text-[11px] text-[#6e6e73] mt-0.5">Requester: {t.requesterName} · Category: {t.category}</div>
                </div>
                {!isAuditor && (
                  <div className="flex items-center gap-2">
                    <button disabled={busy} onClick={() => quickApprove(t, 'approve')} className="btn-blue !py-1.5 !px-3.5 !text-xs">Approve</button>
                    <button disabled={busy} onClick={() => quickApprove(t, 'reject')} className="btn-outline !py-1.5 !px-3 !text-xs bg-white">Reject</button>
                    <button onClick={() => onOpenTicket(t)} className="ml-auto text-xs font-semibold text-[#0064e0] hover:underline">Inspect →</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Team Member Workload Heat Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm text-[#1d1d1f]">Direct &amp; Subtree Team Workload</h3>
          {selectedMember !== 'all' && (
            <button onClick={() => setSelectedMember('all')} className="text-xs font-semibold text-[#0064e0] hover:underline">Show all team members</button>
          )}
        </div>
        {!teamMembers.length ? (
          <Empty text="No direct reports mapped under your account yet. Managers automatically see every ticket of people assigned to them in Org Hierarchy or Manager Groups." />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {teamMembers.map(member => {
              const selected = selectedMember === member.email
              const loadPct = Math.min(100, member.activeTickets * 25)
              return (
                <button
                  key={member.email}
                  onClick={() => setSelectedMember(selected ? 'all' : member.email)}
                  className={`text-left p-4 rounded-2xl border transition bg-white ${
                    selected ? 'border-[#0064e0] ring-2 ring-[#0064e0]/15' : 'border-[#e5e5ea] hover:border-[#0064e0]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#1d1d1f] truncate">{member.name}</div>
                      <div className="text-[11px] text-[#86868b] truncate">{member.title} · {member.department}</div>
                    </div>
                    <span className={`status-pill ${member.breachedTickets > 0 ? 'pill-red' : member.activeTickets >= 3 ? 'pill-amber' : 'pill-green'}`}>
                      {member.activeTickets} open
                    </span>
                  </div>
                  <div className="mt-3 h-1.5 rounded-full bg-[#f0f0f2] overflow-hidden">
                    <div className={`h-full ${member.breachedTickets > 0 ? 'bg-[#c0392b]' : loadPct >= 75 ? 'bg-[#e0902a]' : 'bg-[#0064e0]'}`} style={{ width: `${Math.max(8, loadPct)}%` }} />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-[#6e6e73]">
                    <span>Raised: {member.raisedTickets} · Resolved: {member.resolvedTickets}</span>
                    {member.breachedTickets > 0 && <span className="text-[#c0392b] font-semibold">{member.breachedTickets} SLA breach</span>}
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Team Tickets Table with 1-Click Rebalance */}
      <div className="card-plain bg-white rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#ececed] flex items-center justify-between">
          <span className="text-xs font-bold text-[#1d1d1f]">Team Tickets ({visibleTickets.length})</span>
          <span className="text-[11px] text-[#86868b]">Includes tickets assigned to or raised by your team</span>
        </div>
        {!visibleTickets.length ? (
          <Empty text="No tickets found for this team selection." />
        ) : (
          <div className="overflow-x-auto scero-scroll">
            <table className="tbl">
              <thead>
                <tr><th>Ticket</th><th>Subject</th><th>Requester</th><th>Assignee</th><th>Priority</th><th>SLA</th><th>Status</th><th className="!text-right">Rebalance</th></tr>
              </thead>
              <tbody>
                {visibleTickets.map(t => (
                  <tr key={t.id} className="clickable" onClick={() => onOpenTicket(t)}>
                    <td className="font-mono text-xs font-bold text-[#0064e0] whitespace-nowrap">{t.id}</td>
                    <td className="max-w-xs text-xs font-semibold text-[#1d1d1f] truncate">{t.title}</td>
                    <td className="text-xs">{t.requesterName}</td>
                    <td className="text-xs font-medium">{t.assigneeName || <span className="text-[#b76e00]">Unassigned</span>}</td>
                    <td><PriorityBadge priority={t.priority} /></td>
                    <td><SlaPill sla={t.sla} /></td>
                    <td><Pill status={t.status} /></td>
                    <td className="text-right" onClick={e => e.stopPropagation()}>
                      {!isAuditor && !CLOSED_STATES.has(t.status) && (
                        <button
                          onClick={() => { setRebalanceTicket(t); setTargetAssignee(t.assigneeEmail || '') }}
                          className="btn-outline !py-1 !px-2.5 !text-[11px]"
                        >
                          <RefreshCw size={11} /> Reassign
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {rebalanceTicket && (
        <Modal
          title={`Reassign ${rebalanceTicket.id}`}
          onClose={() => setRebalanceTicket(null)}
          footer={
            <>
              <button onClick={() => setRebalanceTicket(null)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy || !targetAssignee} onClick={doReassign} className="btn-blue !py-2 !text-sm">Confirm Reassignment</button>
            </>
          }
        >
          <div className="space-y-3">
            <div className="text-xs text-[#6e6e73]">{rebalanceTicket.title}</div>
            <Field label="Select New Owner (Anyone in Organization — sorted by workload)">
              <select className="field text-xs" value={targetAssignee} onChange={e => setTargetAssignee(e.target.value)}>
                <option value="">Choose person…</option>
                {[...(data.directory || [])].sort((a, b) => a.activeTickets - b.activeTickets).map(p => (
                  <option key={p.email} value={p.email}>
                    {p.name} ({p.department}) — {p.activeTickets} open ticket(s)
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </Modal>
      )}
    </div>
  )
}

/* ============================================================================
   4. SERVICE CATALOG, KNOWLEDGE BASE, CHANGE CALENDAR (CAB) & SLA/ROUTING
   ============================================================================ */
export function ItsmCatalogView({ data, onUseTemplate }) {
  return (
    <div className="space-y-5">
      <Header
        icon={Zap}
        title="Enterprise Service Catalog"
        sub="1-click self-service templates pre-loaded with ITIL priorities, SLA targets, manager approvals, and execution checklists."
      />
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        {(data.serviceCatalog || []).map(tpl => (
          <div key={tpl.id} className="bg-white rounded-2xl border border-[#e5e5ea] p-5 flex flex-col justify-between gap-4 hover:border-[#0064e0] transition">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <TypeBadge type={tpl.type} />
                <PriorityBadge priority={tpl.priority} />
              </div>
              <h3 className="font-bold text-sm text-[#1d1d1f]">{tpl.title}</h3>
              <p className="text-xs text-[#6e6e73] mt-1.5 leading-relaxed">{tpl.description}</p>
              <div className="mt-3 flex flex-wrap gap-1.5 text-[10.5px]">
                <span className="chip">{tpl.category}</span>
                <span className="chip">ETA: {tpl.eta}</span>
                {tpl.requiresApproval && <span className="status-pill pill-amber">Manager Approval</span>}
              </div>
            </div>
            <button onClick={() => onUseTemplate(tpl)} className="btn-blue w-full justify-center !py-2 !text-xs">
              Start Request <ArrowRight size={12} />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

export function ItsmKnowledgeBaseView({ data, api, reload, isAuditor }) {
  const [search, setSearch] = useState('')
  const [selArt, setSelArt] = useState(null)
  const [showNew, setShowNew] = useState(false)
  const [form, setForm] = useState({ title: '', category: 'IT & Endpoints', tags: '', summary: '', body: '' })
  const [busy, setBusy] = useState(false)

  const articles = (data.kbArticles || []).filter(a =>
    !search || `${a.title} ${a.category} ${a.summary} ${(a.tags || []).join(' ')}`.toLowerCase().includes(search.toLowerCase())
  )

  const publish = async () => {
    if (!form.title.trim() || !form.body.trim()) { toast.error('Title and resolution guide required'); return }
    setBusy(true)
    try {
      await api('/itsm/kb', { method: 'POST', body: JSON.stringify(form) })
      toast.success('Knowledge Base article published')
      setShowNew(false)
      setForm({ title: '', category: 'IT & Endpoints', tags: '', summary: '', body: '' })
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const markHelpful = async (art) => {
    try {
      const upd = await api(`/itsm/kb/${art.id}/helpful`, { method: 'POST' })
      if (selArt?.id === art.id) setSelArt(upd)
      toast.success('Marked helpful!')
      await reload()
    } catch (e) { toast.error(e.message) }
  }

  return (
    <div className="space-y-5">
      <Header
        icon={BookOpen}
        title="Knowledge Base & Auto-Deflection"
        sub="Self-service runbooks that automatically surface inside the New Ticket composer to resolve common issues before a ticket is opened."
        right={!isAuditor && <button onClick={() => setShowNew(true)} className="btn-blue !py-2 !px-4 !text-xs"><Plus size={14} /> Publish Article</button>}
      />

      <div className="search-wrap max-w-md">
        <Search size={14} />
        <input className="field !py-2 text-xs" placeholder="Search runbooks, tags, VPN, Okta, Payroll…" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {articles.map(a => (
          <div key={a.id} onClick={() => setSelArt(a)} className="bg-white rounded-2xl border border-[#e5e5ea] p-5 hover:border-[#0064e0] transition cursor-pointer flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                <span className="font-mono font-bold text-[#0064e0]">{a.id}</span>
                <span className="chip">{a.category}</span>
              </div>
              <h3 className="font-bold text-sm text-[#1d1d1f]">{a.title}</h3>
              <p className="text-xs text-[#6e6e73] mt-1.5 leading-relaxed">{a.summary}</p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-[#f0f0f2] text-[11px] text-[#86868b]">
              <span>By {a.author} · {a.views} views</span>
              <span className="text-[#1a7f4b] font-semibold inline-flex items-center gap-1"><ThumbsUp size={11} /> {a.helpfulCount} helpful</span>
            </div>
          </div>
        ))}
      </div>

      {selArt && (
        <Modal
          title={`${selArt.id} · ${selArt.title}`}
          onClose={() => setSelArt(null)}
          footer={
            <>
              <button onClick={() => markHelpful(selArt)} className="btn-outline !py-2 !text-xs"><ThumbsUp size={13} /> Helpful ({selArt.helpfulCount})</button>
              <button onClick={() => setSelArt(null)} className="btn-blue !py-2 !text-xs">Close</button>
            </>
          }
        >
          <div className="space-y-3">
            <div className="flex items-center gap-2 flex-wrap text-xs text-[#6e6e73]">
              <span className="chip">{selArt.category}</span>
              <span>Author: {selArt.author}</span>
              <span>Updated: {selArt.updatedAt}</span>
            </div>
            <pre className="whitespace-pre-wrap font-sans text-sm text-[#1d1d1f] leading-relaxed bg-[#f7f8fa] border border-[#ececed] rounded-2xl p-4">
              {selArt.body}
            </pre>
          </div>
        </Modal>
      )}

      {showNew && (
        <Modal
          title="Publish Knowledge Base Runbook"
          onClose={() => setShowNew(false)}
          footer={
            <>
              <button onClick={() => setShowNew(false)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={publish} className="btn-blue !py-2 !text-sm">Publish Article</button>
            </>
          }
        >
          <div className="space-y-3">
            <Field label="Article Title*"><input className="field" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Category"><select className="field" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>{TICKET_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></Field>
              <Field label="Auto-Deflection Tags (comma-separated)"><input className="field" placeholder="vpn, okta, laptop, payroll" value={form.tags} onChange={e => setForm({ ...form, tags: e.target.value })} /></Field>
            </div>
            <Field label="Step-by-Step Resolution Guide*"><textarea className="field !h-32 resize-none text-xs" value={form.body} onChange={e => setForm({ ...form, body: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
    </div>
  )
}

export function ItsmChangeAndSlaView({ data, api, reload, onOpenTicket, onNewChange, isAuditor, mode = 'changes' }) {
  const [ruleForm, setRuleForm] = useState({ name: '', matchKeyword: '', targetCategory: 'IT & Endpoints', assignToEmail: data.directory?.[0]?.email || '', forcePriority: '' })
  const [busy, setBusy] = useState(false)

  const changes = (data.tickets || []).filter(t => t.type === 'CHG')

  const updateSla = async (pol, field, val) => {
    if (isAuditor) return
    try {
      await api('/itsm/sla-policies', { method: 'PUT', body: JSON.stringify({ priority: pol.priority, [field]: Number(val) }) })
      toast.success(`Updated ${pol.priority} SLA target`)
      await reload()
    } catch (e) { toast.error(e.message) }
  }

  const addRule = async () => {
    if (!ruleForm.name.trim() || !ruleForm.matchKeyword.trim() || !ruleForm.assignToEmail) {
      toast.error('Rule name, keywords, and assignee are required')
      return
    }
    const person = (data.directory || []).find(p => p.email === ruleForm.assignToEmail)
    setBusy(true)
    try {
      await api('/itsm/routing-rules', { method: 'POST', body: JSON.stringify({ ...ruleForm, assignToName: person?.name || ruleForm.assignToEmail }) })
      toast.success('Auto-routing rule added')
      setRuleForm({ name: '', matchKeyword: '', targetCategory: 'IT & Endpoints', assignToEmail: data.directory?.[0]?.email || '', forcePriority: '' })
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const delRule = async (id) => {
    try {
      await api(`/itsm/routing-rules/${id}`, { method: 'DELETE' })
      toast.success('Routing rule removed')
      await reload()
    } catch (e) { toast.error(e.message) }
  }

  if (mode === 'changes') {
    return (
      <div className="space-y-5">
        <Header
          icon={Calendar}
          title="Change Calendar & CAB Governance"
          sub="Scheduled production changes, maintenance windows, verified rollback plans, and Change Advisory Board (CAB) sign-offs."
          right={!isAuditor && <button onClick={onNewChange} className="btn-blue !py-2 !px-4 !text-xs"><Plus size={14} /> Schedule Change (CHG)</button>}
        />
        {!changes.length ? (
          <Empty text="No scheduled Change Requests yet." />
        ) : (
          <div className="space-y-3">
            {changes.map(c => (
              <div key={c.id} onClick={() => onOpenTicket(c)} className="bg-white rounded-2xl border border-[#e5e5ea] p-5 hover:border-[#0064e0] transition cursor-pointer">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <TypeBadge type="CHG" />
                      <span className="font-mono text-xs font-bold text-[#0064e0]">{c.id}</span>
                      <Pill status={c.approvalStatus} />
                      <Pill status={c.status} />
                    </div>
                    <h3 className="font-bold text-sm text-[#1d1d1f] mt-1.5">{c.title}</h3>
                    <div className="text-xs text-[#6e6e73] mt-1">
                      Window: <strong className="text-[#1d1d1f]">{c.changeWindow || 'TBD'}</strong> · Owner: {c.assigneeName || 'Unassigned'} · Approver: {c.approverName || 'CAB'}
                    </div>
                  </div>
                  <PriorityBadge priority={c.priority} />
                </div>
                {c.rollbackPlan && (
                  <div className="mt-3 p-3 rounded-xl bg-[#f5f5f7] text-xs text-[#515154]">
                    <strong className="text-[#1d1d1f]">Rollback Plan:</strong> {c.rollbackPlan}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Header
        icon={SlidersHorizontal}
        title="SLA Policies & Smart Auto-Routing"
        sub="Configure P1–P4 response and resolution SLA clocks and keyword-based auto-assignment rules across the organization."
      />

      {/* SLA Table */}
      <div className="card-plain bg-white rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#ececed] text-xs font-bold text-[#1d1d1f]">SLA Targets by Priority</div>
        <div className="overflow-x-auto scero-scroll">
          <table className="tbl">
            <thead><tr><th>Priority</th><th>Tier Description</th><th>First Response (mins)</th><th>Resolution Target (mins)</th><th>Auto-Escalate At</th></tr></thead>
            <tbody>
              {(data.slaPolicies || []).map(p => (
                <tr key={p.priority}>
                  <td><PriorityBadge priority={p.priority} /></td>
                  <td className="text-xs font-medium text-[#1d1d1f]">{p.name}</td>
                  <td>
                    <input type="number" disabled={isAuditor} defaultValue={p.responseMins} onBlur={e => updateSla(p, 'responseMins', e.target.value)} className="field !w-24 !py-1 text-xs" />
                  </td>
                  <td>
                    <input type="number" disabled={isAuditor} defaultValue={p.resolutionMins} onBlur={e => updateSla(p, 'resolutionMins', e.target.value)} className="field !w-24 !py-1 text-xs" />
                  </td>
                  <td className="text-xs font-semibold text-[#b76e00]">{p.escalateAtPct}% elapsed</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Auto-Routing Rules */}
      <div className="bg-white rounded-2xl border border-[#e5e5ea] p-5 space-y-4">
        <div className="text-sm font-bold text-[#1d1d1f]">Smart Auto-Routing Rules (Unassigned Intake)</div>
        <div className="space-y-2">
          {(data.routingRules || []).map(r => (
            <div key={r.id} className="p-3.5 rounded-xl bg-[#f7f8fa] border border-[#ececed] flex items-center justify-between gap-3 flex-wrap text-xs">
              <div>
                <div className="font-bold text-[#1d1d1f]">{r.name} {r.forcePriority && <PriorityBadge priority={r.forcePriority} />}</div>
                <div className="text-[#6e6e73] mt-0.5">If text matches <span className="font-mono text-[#0064e0]">{r.matchKeyword}</span> → auto-assign to <strong>{r.assignToName}</strong></div>
              </div>
              {!isAuditor && <button onClick={() => delRule(r.id)} className="text-[#c0392b] hover:opacity-75 p-1.5"><Trash2 size={14} /></button>}
            </div>
          ))}
        </div>

        {!isAuditor && (
          <div className="pt-4 border-t border-[#f0f0f2] grid sm:grid-cols-2 md:grid-cols-5 gap-2.5 items-end">
            <Field label="Rule Name"><input className="field text-xs" placeholder="e.g. Finance Invoices" value={ruleForm.name} onChange={e => setRuleForm({ ...ruleForm, name: e.target.value })} /></Field>
            <Field label="Keywords (comma-sep)"><input className="field text-xs" placeholder="invoice, po, budget" value={ruleForm.matchKeyword} onChange={e => setRuleForm({ ...ruleForm, matchKeyword: e.target.value })} /></Field>
            <Field label="Assign To">
              <select className="field text-xs" value={ruleForm.assignToEmail} onChange={e => setRuleForm({ ...ruleForm, assignToEmail: e.target.value })}>
                {(data.directory || []).map(p => <option key={p.email} value={p.email}>{p.name}</option>)}
              </select>
            </Field>
            <Field label="Force Priority">
              <select className="field text-xs" value={ruleForm.forcePriority} onChange={e => setRuleForm({ ...ruleForm, forcePriority: e.target.value })}>
                <option value="">Keep Selected</option>
                {TICKET_PRIORITIES.map(p => <option key={p.id} value={p.id}>{p.short}</option>)}
              </select>
            </Field>
            <button disabled={busy} onClick={addRule} className="btn-blue justify-center !py-2.5 !text-xs"><Plus size={13} /> Add Rule</button>
          </div>
        )}
      </div>
    </div>
  )
}
