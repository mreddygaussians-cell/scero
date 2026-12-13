'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  Plug, RefreshCw, Activity, Webhook, Search, CheckCircle2, Plus, Trash2,
  Copy, Power, LayoutGrid, ArrowLeft, Menu, X, Eye, Sparkles, SlidersHorizontal,
  ShieldCheck, Zap, Clock,
} from 'lucide-react'
import { SceroMark } from '@/components/scero/admin/AdminShell'
import { Copilot } from '@/components/scero/Copilot'
import { Header, Metrics, Pill, Modal, Field, Empty } from '@/components/scero/ui'
import { getRoleMeta, normalizeRole, getModuleMeta } from '@/lib/scero/modules'
import { CONNECTOR_CATEGORIES } from '@/lib/scero/integrationsStaticApi'
import { ConnectorLogo } from './BrandLogos'

export function IntegrationsWorkspace({ auth, api, onLogout }) {
  const [tab, setTab] = useState('catalog') // catalog | telemetry | webhooks
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all') // all | Connected | Available
  const [configModal, setConfigModal] = useState(null)
  const [showWebhookModal, setShowWebhookModal] = useState(false)
  const [whForm, setWhForm] = useState({ name: '', direction: 'Outbound', url: '', eventsText: 'audit.log.appended, vrm.vendor.approved' })
  const [busyId, setBusyId] = useState(null)

  const role = normalizeRole(auth?.user?.role)
  const isAuditor = role === 'auditor'
  const roleMeta = getRoleMeta(role)
  const initials = (auth?.user?.name || 'SC').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()

  const load = useCallback(async () => {
    try {
      const res = await api('/integrations-hub/overview')
      setData(res)
    } catch (e) {
      toast.error('Failed to load Integrations Hub', { description: e.message })
    } finally {
      setLoading(false)
    }
  }, [api])

  useEffect(() => { load() }, [load])

  const syncAll = async () => {
    setBusyId('all')
    try {
      const res = await api('/integrations-hub/sync-all', { method: 'POST' })
      toast.success(`Synced ${res.syncedCount} connected integrations`, { description: 'Fresh evidence artifacts pulled into Scero Controls' })
      await load()
    } catch (e) { toast.error(e.message) } finally { setBusyId(null) }
  }

  const syncOne = async (c) => {
    setBusyId(c.id)
    try {
      const res = await api(`/integrations-hub/connectors/${c.id}/sync`, { method: 'POST' })
      toast.success(`${c.name} synced (${res.latencyMs}ms)`, { description: `+${res.addedArtifacts} evidence artifacts captured` })
      await load()
    } catch (e) { toast.error(e.message) } finally { setBusyId(null) }
  }

  const saveConnect = async () => {
    if (!configModal) return
    setBusyId(configModal.id)
    try {
      await api(`/integrations-hub/connectors/${configModal.id}/connect`, {
        method: 'POST',
        body: JSON.stringify({
          account: configModal.account,
          region: configModal.region,
          syncFrequency: configModal.syncFrequency,
        }),
      })
      toast.success(`${configModal.name} connected & verified`)
      setConfigModal(null)
      await load()
    } catch (e) { toast.error(e.message) } finally { setBusyId(null) }
  }

  const disconnect = async (c) => {
    if (!window.confirm(`Disconnect ${c.name}? Automated evidence syncing for this connector will pause.`)) return
    setBusyId(c.id)
    try {
      await api(`/integrations-hub/connectors/${c.id}/disconnect`, { method: 'POST' })
      toast.warning(`${c.name} disconnected`)
      setConfigModal(null)
      await load()
    } catch (e) { toast.error(e.message) } finally { setBusyId(null) }
  }

  const createWebhook = async () => {
    if (!whForm.name.trim() || !whForm.url.trim()) { toast.error('Webhook name and URL are required'); return }
    setBusyId('wh')
    try {
      await api('/integrations-hub/webhooks', {
        method: 'POST',
        body: JSON.stringify({
          name: whForm.name,
          direction: whForm.direction,
          url: whForm.url,
          events: whForm.eventsText.split(',').map(s => s.trim()).filter(Boolean),
        }),
      })
      toast.success('Webhook endpoint created')
      setShowWebhookModal(false)
      setWhForm({ name: '', direction: 'Outbound', url: '', eventsText: 'audit.log.appended, vrm.vendor.approved' })
      await load()
    } catch (e) { toast.error(e.message) } finally { setBusyId(null) }
  }

  const deleteWebhook = async (wh) => {
    if (!window.confirm(`Revoke webhook "${wh.name}"?`)) return
    try {
      await api(`/integrations-hub/webhooks/${wh.id}`, { method: 'DELETE' })
      toast.success('Webhook revoked')
      await load()
    } catch (e) { toast.error(e.message) }
  }

  const copyText = (val, label) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) navigator.clipboard.writeText(val).catch(() => {})
    toast.success(`${label} copied`)
  }

  const connectors = data?.connectors || []
  const filtered = connectors.filter(c => {
    if (catFilter !== 'all' && c.category !== catFilter) return false
    if (statusFilter !== 'all' && c.status !== statusFilter) return false
    if (search && !`${c.name} ${c.category} ${c.description} ${(c.capabilities || []).join(' ')}`.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const navItems = [
    { id: 'catalog', label: 'Connector Catalog', icon: Plug, badge: data?.metrics?.connectedCount || 0 },
    { id: 'telemetry', label: 'Sync Telemetry', icon: Activity, badge: data?.syncLogs?.length || 0 },
    { id: 'webhooks', label: 'Webhooks & API', icon: Webhook, badge: data?.metrics?.activeWebhooks || 0 },
  ]

  const activeNavLabel = navItems.find(n => n.id === tab)?.label || 'Integrations'

  return (
    <div className="scero-root min-h-screen flex flex-col bg-gradient-to-b from-[#f3f5fc] via-[#f5f5f7] to-[#f5f5f7]">
      {/* Frosted Top Nav */}
      <header className="nav-blur sticky top-0 z-40 h-16 shrink-0 border-b border-[#e5e5ea]/90">
        <div className="h-full max-w-[1640px] mx-auto px-4 md:px-6 flex items-center gap-3">
          <button onClick={() => setMobileOpen(o => !o)} className="lg:hidden win-btn" aria-label="Toggle menu">
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>

          <a href="/?os=1" className="flex items-center gap-2.5">
            <SceroMark size={28} />
            <div className="flex items-center gap-2">
              <span className="text-[1.2rem] font-bold tracking-tight text-[#1d1d1f]">
                scero <span className="brand-word">Integrations</span>
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#f3ecff] text-[#6d28d9] border border-[#ddd0fb]">
                Connector Fabric
              </span>
            </div>
          </a>

          {auth?.org?.name && (
            <div className="hidden xl:flex items-center gap-2 text-xs text-[#6e6e73] border-l border-[#e5e5ea] pl-3.5 ml-1">
              <span className="font-medium text-[#1d1d1f]">{auth.org.name}</span>
              <span className="text-[#c7c7cc]">/</span>
              <span>{activeNavLabel}</span>
            </div>
          )}

          <div className="ml-auto flex items-center gap-2.5">
            {isAuditor && <span className="status-pill pill-amber"><Eye size={11} /> READ-ONLY</span>}
            {data?.metrics && (
              <div className="hidden md:flex items-center gap-2 bg-white/95 border border-[#e5e5ea] rounded-full px-3.5 py-1.5 text-xs font-semibold text-[#1a7f4b]">
                <span className="pulse-dot" /> {data.metrics.connectedCount}/{data.metrics.totalConnectors} Live
              </div>
            )}
            <a href="/?os=1" className="btn-outline !py-1.5 !px-3.5 !text-xs bg-white/90">
              <LayoutGrid size={13} className="text-[#0064e0]" />
              <span className="hidden sm:inline">All Apps</span>
            </a>
            <div className="hidden md:flex items-center gap-2.5 bg-white border border-[#e5e5ea] rounded-full pl-1.5 pr-3 py-1">
              <div className="w-7 h-7 rounded-full grad-indigo flex items-center justify-center text-[10px] font-bold text-white">{initials}</div>
              <div className="leading-tight">
                <div className="text-xs font-semibold text-[#1d1d1f] max-w-[125px] truncate">{auth?.user?.name}</div>
                <div className="text-[9px] uppercase tracking-wider text-[#86868b] font-semibold">{roleMeta.short}</div>
              </div>
            </div>
            <button onClick={onLogout} className="win-btn win-close !w-8 !h-8" title="Sign out">
              <Power size={14} />
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex max-w-[1640px] w-full mx-auto">
        {/* Left Sidebar */}
        <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-[#e5e5ea]/90 bg-white/95 backdrop-blur-sm px-3.5 py-5 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto scero-scroll">
          <div className="text-[10px] uppercase tracking-[0.11em] text-[#86868b] font-bold px-3 pb-2">Integrations</div>
          <nav className="space-y-1 flex-1">
            {navItems.map(item => {
              const Icon = item.icon
              const active = tab === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`relative w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[0.85rem] transition-all ${
                    active ? 'bg-[#eef4ff] text-[#0064e0] font-semibold shadow-[inset_0_0_0_1px_rgba(0,100,224,0.14)]' : 'text-[#515154] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]'
                  }`}
                >
                  {active && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#0064e0]" />}
                  <Icon size={16} className={active ? 'text-[#0064e0]' : 'text-[#86868b]'} />
                  <span className="flex-1 text-left">{item.label}</span>
                  {item.badge ? (
                    <span className={`text-[10px] min-w-[20px] h-[20px] px-1.5 rounded-full font-semibold flex items-center justify-center ${active ? 'bg-[#0064e0] text-white' : 'bg-[#f2f2f7] text-[#515154]'}`}>
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              )
            })}
          </nav>

          <div className="mt-5 pt-4 border-t border-[#ececed] space-y-2.5">
            {data?.metrics && (
              <div className="p-3 rounded-xl bg-gradient-to-br from-[#f6f3ff] to-[#eef4ff] border border-[#ddd0fb]">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#1d1d1f]">
                  <span className="flex items-center gap-1"><Sparkles size={11} className="text-[#6d28d9]" /> Evidence Synced</span>
                  <span className="text-[#0064e0]">{data.metrics.totalArtifacts}</span>
                </div>
                <div className="mt-1 text-[10px] text-[#6e6e73]">Avg latency: {data.metrics.avgLatency}ms · All healthy</div>
              </div>
            )}
            <a href="/?os=1" className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[#6e6e73] hover:text-[#0064e0] hover:bg-[#f5f5f7] transition">
              <ArrowLeft size={13} /> Back to Scero OS
            </a>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-[#0b1220]/40" onClick={() => setMobileOpen(false)} />
            <aside className="relative w-72 max-w-[85vw] bg-white h-full p-4 flex flex-col shadow-2xl z-10">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#e5e5ea]">
                <span className="font-bold text-[#1d1d1f]">scero Integrations</span>
                <button onClick={() => setMobileOpen(false)} className="win-btn"><X size={18} /></button>
              </div>
              <nav className="space-y-1 flex-1">
                {navItems.map(item => {
                  const Icon = item.icon
                  return (
                    <button key={item.id} onClick={() => { setTab(item.id); setMobileOpen(false) }} className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm ${tab === item.id ? 'bg-[#eef4ff] text-[#0064e0] font-semibold' : 'text-[#515154]'}`}>
                      <Icon size={16} /> <span className="flex-1 text-left">{item.label}</span>
                    </button>
                  )
                })}
              </nav>
            </aside>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 min-w-0 px-5 py-6 md:px-9 md:py-8 overflow-x-hidden">
          <div className="max-w-[1220px] mx-auto animate-mac-fade" key={tab}>
            {loading || !data ? (
              <div className="bg-white rounded-2xl border border-[#e5e5ea] p-14 text-center text-sm text-[#86868b]">Loading Integrations…</div>
            ) : (
              <>
                {/* ===================== TAB 1: CONNECTOR CATALOG ===================== */}
                {tab === 'catalog' && (
                  <>
                    <Header
                      icon={Plug}
                      title="Integrations & Connector Fabric"
                      sub="Connect cloud providers, identity gateways, MDM fleets, DevOps repos, and HRIS platforms to continuously pull verified compliance evidence into Scero."
                      right={
                        !isAuditor && (
                          <button disabled={busyId === 'all'} onClick={syncAll} className="btn-blue !py-2 !px-4 !text-xs">
                            <RefreshCw size={13} className={busyId === 'all' ? 'animate-spin' : ''} /> {busyId === 'all' ? 'Syncing All…' : 'Sync All Connected'}
                          </button>
                        )
                      }
                    />

                    <Metrics items={[
                      { label: 'Connected Apps', value: `${data.metrics.connectedCount} / ${data.metrics.totalConnectors}`, color: 'text-[#1a7f4b]', icon: Plug },
                      { label: 'Evidence Pulled', value: data.metrics.totalArtifacts.toLocaleString(), color: 'text-[#0064e0]', icon: ShieldCheck },
                      { label: 'Avg Sync Latency', value: `${data.metrics.avgLatency}ms`, icon: Zap },
                      { label: 'Active Webhooks', value: data.metrics.activeWebhooks, color: 'text-[#6d28d9]', icon: Webhook },
                    ]} />

                    {/* Filter & Search Bar */}
                    <div className="flex items-center justify-between gap-3 mb-5 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap">
                        <div className="search-wrap w-64">
                          <Search size={14} />
                          <input className="field !py-2 text-xs" placeholder="Search AWS, Okta, GitHub, Jamf…" value={search} onChange={e => setSearch(e.target.value)} />
                        </div>
                        <div className="inline-flex bg-[#ececed] p-1 rounded-xl gap-1">
                          {[['all', 'All'], ['Connected', 'Connected'], ['Available', 'Available']].map(([k, l]) => (
                            <button key={k} onClick={() => setStatusFilter(k)} className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${statusFilter === k ? 'bg-white text-[#1d1d1f] shadow-sm' : 'text-[#6e6e73]'}`}>
                              {l}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button onClick={() => setCatFilter('all')} className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${catFilter === 'all' ? 'bg-[#0064e0] text-white border-[#0064e0]' : 'bg-white border-[#e5e5ea] text-[#515154]'}`}>
                          All Categories
                        </button>
                        {CONNECTOR_CATEGORIES.map(cat => (
                          <button key={cat} onClick={() => setCatFilter(cat)} className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${catFilter === cat ? 'bg-[#0064e0] text-white border-[#0064e0]' : 'bg-white border-[#e5e5ea] text-[#515154]'}`}>
                            {cat.split(' ')[0]}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Connector Grid with Brand Logos */}
                    {!filtered.length ? (
                      <Empty text="No integrations match your search." />
                    ) : (
                      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filtered.map(c => {
                          const isConn = c.status === 'Connected'
                          return (
                            <div key={c.id} className="bg-white rounded-2xl border border-[#e5e5ea] p-5 flex flex-col justify-between gap-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:border-[#b8d4f8] hover:shadow-[0_12px_28px_-14px_rgba(0,100,224,0.16)] transition-all">
                              <div>
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex items-center gap-3 min-w-0">
                                    <ConnectorLogo slug={c.slug} size={44} />
                                    <div className="min-w-0">
                                      <div className="font-bold text-sm text-[#1d1d1f] truncate">{c.name}</div>
                                      <div className="text-[11px] text-[#86868b]">{c.category} · {c.authType}</div>
                                    </div>
                                  </div>
                                  <Pill status={isConn ? 'Healthy' : 'Available'} />
                                </div>

                                <p className="text-xs text-[#6e6e73] mt-3 leading-relaxed line-clamp-2">{c.description}</p>

                                <div className="flex flex-wrap gap-1.5 mt-3">
                                  {(c.capabilities || []).slice(0, 3).map(cap => (
                                    <span key={cap} className="chip !text-[10px]">{cap}</span>
                                  ))}
                                </div>
                              </div>

                              <div className="pt-3 border-t border-[#f0f0f2] space-y-2.5">
                                <div className="flex items-center justify-between text-[11px] text-[#86868b]">
                                  {isConn ? (
                                    <>
                                      <span className="flex items-center gap-1 text-[#1a7f4b] font-medium"><CheckCircle2 size={11} /> {c.evidenceCount} artifacts</span>
                                      <span className="flex items-center gap-1"><Clock size={11} /> {c.latencyMs}ms · {c.syncFrequency}</span>
                                    </>
                                  ) : (
                                    <>
                                      <span>Syncs to: {(c.mappedModules || []).slice(0, 3).map(id => getModuleMeta(id).label.split(' ')[0]).join(', ')}</span>
                                      <span>{c.syncFrequency}</span>
                                    </>
                                  )}
                                </div>

                                {!isAuditor && (
                                  <div className="flex items-center gap-2">
                                    {isConn ? (
                                      <>
                                        <button
                                          disabled={busyId === c.id}
                                          onClick={() => syncOne(c)}
                                          className="btn-outline flex-1 justify-center !py-1.5 !px-3 !text-xs"
                                        >
                                          <RefreshCw size={12} className={busyId === c.id ? 'animate-spin' : ''} /> Test &amp; Sync
                                        </button>
                                        <button
                                          onClick={() => setConfigModal({ ...c, account: c.config?.account || '', region: c.config?.region || 'Global' })}
                                          className="btn-outline !py-1.5 !px-3 !text-xs"
                                          title="Configure"
                                        >
                                          <SlidersHorizontal size={12} />
                                        </button>
                                      </>
                                    ) : (
                                      <button
                                        onClick={() => setConfigModal({ ...c, account: c.config?.account || '', region: c.config?.region || 'Global' })}
                                        className="btn-blue w-full justify-center !py-2 !text-xs"
                                      >
                                        <Plug size={12} /> Connect {c.name.split(' ')[0]}
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </>
                )}

                {/* ===================== TAB 2: SYNC TELEMETRY ===================== */}
                {tab === 'telemetry' && (
                  <>
                    <Header
                      icon={Activity}
                      title="Evidence Sync Telemetry Stream"
                      sub="Real-time log of automated evidence pulls, health checks, and control attestations ingested from connected platforms."
                      right={!isAuditor && <button disabled={busyId === 'all'} onClick={syncAll} className="btn-blue !py-2 !px-4 !text-xs"><RefreshCw size={13} /> Sync All Now</button>}
                    />
                    <div className="bg-white rounded-2xl border border-[#e5e5ea] overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
                      <div className="divide-y divide-[#f0f0f2]">
                        {(data.syncLogs || []).map(ev => (
                          <div key={ev.id} className="p-4 flex items-center justify-between gap-4 flex-wrap hover:bg-[#fafbfc] transition">
                            <div className="flex items-center gap-3 min-w-0">
                              <ConnectorLogo slug={ev.slug} size={34} />
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-[#1d1d1f]">{ev.connectorName}</div>
                                <div className="text-xs text-[#6e6e73] truncate">{ev.event}</div>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 text-xs shrink-0">
                              <span className="status-pill pill-blue">+{ev.artifacts} artifacts</span>
                              <span className="font-mono text-[#6e6e73]">{ev.latencyMs}ms</span>
                              <Pill status={ev.status} />
                              <span className="text-[11px] text-[#86868b]">{new Date(ev.ts).toLocaleTimeString()}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* ===================== TAB 3: WEBHOOKS & API ===================== */}
                {tab === 'webhooks' && (
                  <>
                    <Header
                      icon={Webhook}
                      title="Webhooks & Event Streams"
                      sub="Configure signed inbound and outbound HMAC webhooks for BGV partners, SIEM log forwarders, and custom HRIS workflows."
                      right={!isAuditor && <button onClick={() => setShowWebhookModal(true)} className="btn-blue !py-2 !px-4 !text-xs"><Plus size={14} /> Add Webhook</button>}
                    />
                    <div className="space-y-3">
                      {(data.webhooks || []).map(wh => (
                        <div key={wh.id} className="bg-white rounded-2xl border border-[#e5e5ea] p-5 flex items-start justify-between gap-4 flex-wrap shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-xs text-[#0064e0] font-bold">{wh.id}</span>
                              <span className={`status-pill ${wh.direction === 'Inbound' ? 'pill-blue' : 'pill-green'}`}>{wh.direction}</span>
                              <Pill status={wh.status} />
                            </div>
                            <div className="text-sm font-bold text-[#1d1d1f] mt-1">{wh.name}</div>
                            <div className="text-xs font-mono text-[#515154] mt-1 break-all">{wh.url}</div>
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {(wh.events || []).map(ev => <span key={ev} className="fw-badge fw-soc">{ev}</span>)}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button onClick={() => copyText(wh.secret, 'Signing secret')} className="btn-outline !py-1.5 !px-3 !text-xs"><Copy size={12} /> Copy Secret</button>
                            {!isAuditor && (
                              <button onClick={() => deleteWebhook(wh)} className="btn-outline !py-1.5 !px-2.5 !text-xs !text-[#c0392b]"><Trash2 size={13} /></button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </main>
      </div>

      {/* Configure / Connect Modal */}
      {configModal && (
        <Modal
          title={`${configModal.status === 'Connected' ? 'Configure' : 'Connect'} ${configModal.name}`}
          onClose={() => setConfigModal(null)}
          footer={
            <>
              {configModal.status === 'Connected' && (
                <button disabled={busyId === configModal.id} onClick={() => disconnect(configModal)} className="btn-outline !py-2 !text-xs !text-[#c0392b] mr-auto">
                  Disconnect
                </button>
              )}
              <button onClick={() => setConfigModal(null)} className="btn-outline !py-2 !text-xs">Cancel</button>
              <button disabled={busyId === configModal.id} onClick={saveConnect} className="btn-blue !py-2 !text-xs">
                <CheckCircle2 size={13} /> {configModal.status === 'Connected' ? 'Save & Re-Verify' : 'Connect & Sync Now'}
              </button>
            </>
          }
        >
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3.5 rounded-xl bg-[#f7f8fa] border border-[#ececed]">
              <ConnectorLogo slug={configModal.slug} size={42} />
              <div>
                <div className="font-bold text-sm text-[#1d1d1f]">{configModal.name}</div>
                <div className="text-xs text-[#6e6e73]">{configModal.authType} · {configModal.category}</div>
              </div>
            </div>
            <Field label={`${configModal.authType} / Workspace Identifier`}>
              <input className="field font-mono text-xs" placeholder={`e.g. ${configModal.slug}-prod-account`} value={configModal.account} onChange={e => setConfigModal({ ...configModal, account: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Region / Scope">
                <input className="field" value={configModal.region} onChange={e => setConfigModal({ ...configModal, region: e.target.value })} />
              </Field>
              <Field label="Sync Cadence">
                <select className="field" value={configModal.syncFrequency} onChange={e => setConfigModal({ ...configModal, syncFrequency: e.target.value })}>
                  <option>Real-time</option>
                  <option>Every 15 min</option>
                  <option>Hourly</option>
                  <option>Every 6 hours</option>
                </select>
              </Field>
            </div>
          </div>
        </Modal>
      )}

      {/* New Webhook Modal */}
      {showWebhookModal && (
        <Modal
          title="Register Webhook Endpoint"
          onClose={() => setShowWebhookModal(false)}
          footer={
            <>
              <button onClick={() => setShowWebhookModal(false)} className="btn-outline !py-2 !text-xs">Cancel</button>
              <button disabled={busyId === 'wh'} onClick={createWebhook} className="btn-blue !py-2 !text-xs"><Plus size={13} /> Create Webhook</button>
            </>
          }
        >
          <div className="space-y-3">
            <Field label="Webhook Name*"><input className="field" placeholder="e.g. CrowdStrike Alert Forwarder" value={whForm.name} onChange={e => setWhForm({ ...whForm, name: e.target.value })} /></Field>
            <Field label="Direction">
              <select className="field" value={whForm.direction} onChange={e => setWhForm({ ...whForm, direction: e.target.value })}>
                <option>Outbound</option>
                <option>Inbound</option>
              </select>
            </Field>
            <Field label="Endpoint URL*"><input className="field font-mono text-xs" placeholder="https://hooks.example.com/scero" value={whForm.url} onChange={e => setWhForm({ ...whForm, url: e.target.value })} /></Field>
            <Field label="Subscribed Events (comma-separated)"><input className="field font-mono text-xs" value={whForm.eventsText} onChange={e => setWhForm({ ...whForm, eventsText: e.target.value })} /></Field>
          </div>
        </Modal>
      )}

      <Copilot api={api} context={`Integrations > ${activeNavLabel}`} />
    </div>
  )
}
