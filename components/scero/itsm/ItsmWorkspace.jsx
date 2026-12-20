'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  LayoutDashboard, Ticket, Users, Zap, Calendar, BookOpen, SlidersHorizontal,
  Plus, LayoutGrid, Power, Eye, Search, Command, X,
} from 'lucide-react'
import { SceroMark } from '@/components/scero/admin/AdminShell'
import { Copilot } from '@/components/scero/Copilot'
import { getRoleMeta, normalizeRole } from '@/lib/scero/modules'
import { CreateTicketModal, TicketDetailDrawer, PriorityBadge, TypeBadge } from './ItsmTicketDrawer'
import {
  ItsmDashboardView, ItsmTicketsView, ItsmTeamView,
  ItsmCatalogView, ItsmKnowledgeBaseView, ItsmChangeAndSlaView,
} from './ItsmViews'

export function ItsmWorkspace({ auth, api, onLogout }) {
  const [tab, setTab] = useState('dashboard') // dashboard | tickets | team | catalog | changes | kb | sla
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [selectedTicket, setSelectedTicket] = useState(null)
  const [createModal, setCreateModal] = useState({ open: false, template: null })
  const [cmdOpen, setCmdOpen] = useState(false)
  const [cmdQuery, setCmdQuery] = useState('')

  const role = normalizeRole(auth?.user?.role)
  const isAuditor = role === 'auditor'
  const roleMeta = getRoleMeta(role)
  const initials = (auth?.user?.name || 'SC').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()

  const load = useCallback(async () => {
    try {
      const res = await api('/itsm/overview')
      setData(res)
      // Keep open drawer synchronized if a ticket is selected
      setSelectedTicket(prev => (prev ? (res.tickets.find(t => t.id === prev.id) || prev) : null))
    } catch (e) {
      toast.error('Failed to load ServiceDesk ITSM', { description: e.message })
    } finally {
      setLoading(false)
    }
  }, [api])

  useEffect(() => { load() }, [load])

  // Global Cmd+K / Ctrl+K Command Palette shortcut
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCmdOpen(v => !v)
        setCmdQuery('')
      } else if (e.key === 'Escape') {
        setCmdOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const m = data?.metrics

  const navItems = [
    { id: 'dashboard', label: 'Command Center', icon: LayoutDashboard },
    { id: 'tickets', label: 'All Tickets', icon: Ticket, badge: m?.openCount },
    { id: 'team', label: 'My Team', icon: Users, badge: m?.pendingApprovalsCount || m?.myTeamCount },
    { id: 'catalog', label: 'Service Catalog', icon: Zap },
    { id: 'changes', label: 'Change Calendar', icon: Calendar },
    { id: 'kb', label: 'Knowledge Base', icon: BookOpen },
    { id: 'sla', label: 'SLA & Routing', icon: SlidersHorizontal },
  ]

  const openNewTicket = (template = null) => setCreateModal({ open: true, template })

  const cmdMatches = (data?.tickets || []).filter(t =>
    !cmdQuery.trim() || `${t.id} ${t.title} ${t.assigneeName || ''} ${t.requesterName}`.toLowerCase().includes(cmdQuery.toLowerCase())
  ).slice(0, 6)

  return (
    <div className="scero-root min-h-screen flex flex-col bg-[#f5f5f7]">
      {/* Frosted Scero Top Navigation */}
      <header className="nav-blur sticky top-0 z-30 h-16 shrink-0 border-b border-[#e5e5ea]/90">
        <div className="h-full max-w-[1440px] mx-auto px-4 md:px-6 flex items-center gap-3">
          <a href="/?os=1" className="flex items-center gap-2.5 shrink-0">
            <SceroMark size={28} />
            <div className="flex items-center gap-2">
              <span className="text-[1.18rem] font-bold tracking-tight text-[#1d1d1f]">
                scero <span className="brand-word">ServiceDesk</span>
              </span>
              <span className="hidden sm:inline-flex items-center text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#eef4ff] text-[#0064e0] border border-[#d4e4fb]">
                ITSM Ticketing
              </span>
            </div>
          </a>

          {auth?.org?.name && (
            <span className="hidden xl:inline-flex items-center text-xs text-[#6e6e73] border-l border-[#e5e5ea] pl-3 font-medium">
              {auth.org.name}
            </span>
          )}

          {/* Quick Command Search Trigger */}
          <button
            onClick={() => { setCmdOpen(true); setCmdQuery('') }}
            className="hidden md:flex items-center gap-2 ml-2 px-3 py-1.5 rounded-full bg-white border border-[#e5e5ea] hover:border-[#0064e0] text-xs text-[#86868b] transition w-60"
          >
            <Search size={13} className="text-[#86868b]" />
            <span className="flex-1 text-left">Jump to ticket or action…</span>
            <kbd className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#f5f5f7] border border-[#e5e5ea] text-[10px] font-mono text-[#515154]">
              <Command size={9} />K
            </kbd>
          </button>

          <div className="ml-auto flex items-center gap-2">
            {isAuditor && <span className="status-pill pill-amber"><Eye size={11} /> READ-ONLY</span>}
            {m && (
              <div className={`hidden lg:flex items-center gap-1.5 bg-white border border-[#e5e5ea] rounded-full px-3 py-1.5 text-xs font-semibold ${m.breachedCount ? 'text-[#c0392b]' : 'text-[#1a7f4b]'}`}>
                <span className={`w-2 h-2 rounded-full ${m.breachedCount ? 'bg-[#c0392b]' : 'bg-[#1a7f4b]'}`} />
                {m.slaComplianceRate}% SLA
              </div>
            )}
            {!isAuditor && (
              <button onClick={() => openNewTicket(null)} className="btn-blue !py-1.5 !px-3.5 !text-xs">
                <Plus size={14} /> <span className="hidden sm:inline">New Ticket</span>
              </button>
            )}
            <a href="/?os=1" className="btn-outline !py-1.5 !px-3 !text-xs bg-white">
              <LayoutGrid size={13} className="text-[#0064e0]" />
              <span className="hidden sm:inline">All Apps</span>
            </a>
            <div className="hidden sm:flex items-center gap-2 bg-white border border-[#e5e5ea] rounded-full pl-1.5 pr-3 py-1">
              <div className="w-7 h-7 rounded-full grad-brand flex items-center justify-center text-[10px] font-bold text-white">{initials}</div>
              <div className="leading-tight">
                <div className="text-xs font-semibold text-[#1d1d1f] max-w-[110px] truncate">{auth?.user?.name}</div>
                <div className="text-[9px] uppercase tracking-wider text-[#86868b] font-semibold">{roleMeta.short}</div>
              </div>
            </div>
            <button onClick={onLogout} className="win-btn win-close !w-8 !h-8" title="Sign out">
              <Power size={14} />
            </button>
          </div>
        </div>
      </header>

      {/* Clean Sub-Navigation Pill Strip */}
      <div className="bg-white/90 backdrop-blur border-b border-[#e5e5ea] sticky top-16 z-20">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 py-2 flex items-center gap-1.5 overflow-x-auto scero-scroll">
          {navItems.map(item => {
            const Icon = item.icon
            const active = tab === item.id
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                  active
                    ? 'bg-[#1d1d1f] text-white shadow-sm'
                    : 'text-[#515154] hover:text-[#1d1d1f] hover:bg-[#f5f5f7]'
                }`}
              >
                <Icon size={14} />
                <span>{item.label}</span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${active ? 'bg-white/20 text-white' : 'bg-[#eef4ff] text-[#0064e0]'}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 md:px-6 py-6">
        {loading || !data ? (
          <div className="text-center text-sm text-[#86868b] py-20">Loading Scero ServiceDesk ITSM…</div>
        ) : (
          <>
            {tab === 'dashboard' && (
              <ItsmDashboardView
                data={data}
                auth={auth}
                onNavigate={setTab}
                onOpenTicket={setSelectedTicket}
                onNewTicket={openNewTicket}
                onUseTemplate={(tpl) => openNewTicket(tpl)}
                isAuditor={isAuditor}
              />
            )}
            {tab === 'tickets' && (
              <ItsmTicketsView
                data={data}
                auth={auth}
                api={api}
                reload={load}
                onOpenTicket={setSelectedTicket}
                onNewTicket={openNewTicket}
                isAuditor={isAuditor}
              />
            )}
            {tab === 'team' && (
              <ItsmTeamView
                data={data}
                auth={auth}
                api={api}
                reload={load}
                onOpenTicket={setSelectedTicket}
                isAuditor={isAuditor}
              />
            )}
            {tab === 'catalog' && (
              <ItsmCatalogView data={data} onUseTemplate={(tpl) => openNewTicket(tpl)} />
            )}
            {tab === 'changes' && (
              <ItsmChangeAndSlaView
                mode="changes"
                data={data}
                api={api}
                reload={load}
                onOpenTicket={setSelectedTicket}
                onNewChange={() => openNewTicket((data.serviceCatalog || []).find(t => t.type === 'CHG') || { type: 'CHG', title: '', priority: 'P2', requiresApproval: true })}
                isAuditor={isAuditor}
              />
            )}
            {tab === 'kb' && (
              <ItsmKnowledgeBaseView data={data} api={api} reload={load} isAuditor={isAuditor} />
            )}
            {tab === 'sla' && (
              <ItsmChangeAndSlaView
                mode="sla"
                data={data}
                api={api}
                reload={load}
                onOpenTicket={setSelectedTicket}
                isAuditor={isAuditor}
              />
            )}
          </>
        )}
      </main>

      {/* Ticket Detail Slide-Over Drawer */}
      {selectedTicket && data && (
        <TicketDetailDrawer
          key={selectedTicket.id}
          ticket={selectedTicket}
          data={data}
          auth={auth}
          api={api}
          reload={load}
          onClose={() => setSelectedTicket(null)}
          onTicketUpdated={(upd) => setSelectedTicket(upd)}
          isAuditor={isAuditor}
        />
      )}

      {/* Create Ticket Modal */}
      {createModal.open && data && (
        <CreateTicketModal
          data={data}
          initialTemplate={createModal.template}
          onClose={() => setCreateModal({ open: false, template: null })}
          api={api}
          reload={load}
          onCreated={(created) => { setSelectedTicket(created); setTab('tickets') }}
        />
      )}

      {/* Quick Command Palette (Cmd+K) */}
      {cmdOpen && data && (
        <div className="fixed inset-0 z-[90] flex items-start justify-center pt-20 p-4 bg-[#0b1220]/45 backdrop-blur-[3px]" onClick={() => setCmdOpen(false)}>
          <div className="bg-white rounded-2xl border border-[#e5e5ea] w-full max-w-xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[#ececed]">
              <Search size={16} className="text-[#0064e0]" />
              <input
                autoFocus
                className="flex-1 text-sm text-[#1d1d1f] outline-none bg-transparent"
                placeholder="Search tickets by ID, subject, assignee or jump to action…"
                value={cmdQuery}
                onChange={e => setCmdQuery(e.target.value)}
              />
              <button onClick={() => setCmdOpen(false)} className="text-[#86868b] hover:text-[#1d1d1f]"><X size={16} /></button>
            </div>
            <div className="p-2 max-h-96 overflow-y-auto scero-scroll space-y-1">
              {!isAuditor && (
                <button
                  onClick={() => { setCmdOpen(false); openNewTicket(null) }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-[#eef4ff] text-xs font-semibold text-[#0064e0]"
                >
                  <span className="flex items-center gap-2"><Plus size={14} /> Raise New Ticket (with Smart AI Triage)</span>
                  <span className="text-[10px] uppercase">Action</span>
                </button>
              )}
              <div className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#86868b]">Tickets</div>
              {cmdMatches.map(t => (
                <button
                  key={t.id}
                  onClick={() => { setCmdOpen(false); setSelectedTicket(t) }}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl hover:bg-[#f5f5f7] text-left"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <TypeBadge type={t.type} />
                    <span className="font-mono text-xs font-bold text-[#0064e0] shrink-0">{t.id}</span>
                    <span className="text-xs font-medium text-[#1d1d1f] truncate">{t.title}</span>
                  </div>
                  <PriorityBadge priority={t.priority} />
                </button>
              ))}
              {!cmdMatches.length && <div className="text-xs text-[#86868b] text-center py-6">No matching tickets</div>}
            </div>
          </div>
        </div>
      )}

      <Copilot api={api} context={`ServiceDesk ITSM > ${navItems.find(n => n.id === tab)?.label || 'Overview'}`} />
    </div>
  )
}
