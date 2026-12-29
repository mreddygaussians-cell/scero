'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  Building2, CreditCard, Inbox, LayoutDashboard, Plus, RefreshCw, ScrollText,
  ShieldCheck, Users, Check, X, DollarSign, Layers, Search, Power, Ban,
  CheckCircle2, AlertTriangle, ArrowUpRight, Sparkles, SlidersHorizontal, KeyRound,
  Mail, Trash2, Receipt
} from 'lucide-react'
import { Header, Metrics, Pill, Modal, Field, Empty, Tabs } from '@/components/scero/ui'
import { AdminShell, ModuleIconTile } from './AdminShell'
import {
  ALL_MODULE_IDS,
  MODULE_CATALOG,
  MODULE_CATEGORIES,
  PLAN_TIERS,
  calculateSubscriptionBilling,
  getModuleMeta,
} from '@/lib/scero/modules'

const fmtMoney = (n) => `$${Number(n || 0).toLocaleString()}`

export function ProductAdminPortal({ auth, api, onLogout }) {
  const [tab, setTab] = useState('overview')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [selOrgId, setSelOrgId] = useState(null)
  const [orgSubTab, setOrgSubTab] = useState('modules')
  const [searchOrg, setSearchOrg] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [auditOrgFilter, setAuditOrgFilter] = useState('all')
  const [invOrgFilter, setInvOrgFilter] = useState('all')

  // Provision Org Modal
  const [showCreateOrg, setShowCreateOrg] = useState(false)
  const [newOrg, setNewOrg] = useState({
    name: '', slug: '', industry: 'SaaS & Technology', region: 'India (Mumbai)',
    plan: 'Custom', cycle: 'annual', seatLimit: 50, status: 'active', paymentStatus: 'Paid',
    enabledModules: ['hr', 'train', 'snow', 'pol', 'hub'],
    superAdminName: '', superAdminEmail: '', superAdminPassword: '', billingEmail: '',
    seedDemo: false,
  })
  const [busy, setBusy] = useState(false)

  // Local module draft for selected org
  const [draftMods, setDraftMods] = useState([])
  const [modsDirty, setModsDirty] = useState(false)

  // Allot account modal
  const [showAddUser, setShowAddUser] = useState(false)
  const [newUser, setNewUser] = useState({ name: '', email: '', title: 'Organization Super Admin', role: 'org_superadmin', password: '' })

  // Issue Invoice modal
  const [showAddInv, setShowAddInv] = useState(false)
  const [newInv, setNewInv] = useState({ org_id: '', amount: '', description: '', status: 'Pending' })

  // Org settings draft
  const [orgForm, setOrgForm] = useState(null)

  const load = useCallback(async () => {
    try {
      const res = await api('/hq/overview')
      setData(res)
      if (!selOrgId && res.organizations?.length) {
        setSelOrgId(res.organizations[0].id)
      }
    } catch (e) {
      toast.error('Failed to load Scero HQ', { description: e.message })
    } finally {
      setLoading(false)
    }
  }, [api, selOrgId])

  useEffect(() => { load() }, [load])

  const selectedOrg = useMemo(
    () => data?.organizations?.find(o => o.id === selOrgId) || data?.organizations?.[0] || null,
    [data, selOrgId]
  )

  useEffect(() => {
    if (selectedOrg) {
      setDraftMods(selectedOrg.enabledModules || [])
      setModsDirty(false)
      setOrgForm({
        name: selectedOrg.name,
        industry: selectedOrg.industry || '',
        region: selectedOrg.region || 'India (Mumbai)',
        plan: selectedOrg.plan || 'Custom',
        status: selectedOrg.status || 'active',
        cycle: selectedOrg.billing?.cycle || 'monthly',
        seatLimit: selectedOrg.billing?.seatLimit || 50,
        paymentStatus: selectedOrg.billing?.paymentStatus || 'Paid',
        paymentMethod: selectedOrg.billing?.paymentMethod || 'Corporate Invoice',
        billingEmail: selectedOrg.billing?.billingEmail || '',
        renewalDate: selectedOrg.billing?.renewalDate || '',
      })
    }
  }, [selectedOrg])

  const draftBillingPreview = useMemo(() => {
    if (!selectedOrg) return null
    return calculateSubscriptionBilling(
      orgForm?.plan || selectedOrg.plan,
      draftMods,
      orgForm?.cycle || selectedOrg.billing?.cycle || 'monthly',
      orgForm?.seatLimit || selectedOrg.billing?.seatLimit || 50
    )
  }, [selectedOrg, draftMods, orgForm])

  const newOrgBilling = useMemo(
    () => calculateSubscriptionBilling(newOrg.plan, newOrg.enabledModules, newOrg.cycle, newOrg.seatLimit),
    [newOrg.plan, newOrg.enabledModules, newOrg.cycle, newOrg.seatLimit]
  )

  const toggleDraftMod = (id) => {
    setDraftMods(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
      setModsDirty(true)
      return next
    })
  }

  const saveOrgModules = async () => {
    if (!selectedOrg) return
    setBusy(true)
    try {
      await api(`/hq/orgs/${selectedOrg.id}/modules`, {
        method: 'PUT',
        body: JSON.stringify({ enabledModules: draftMods }),
      })
      toast.success('Module entitlements synced', { description: `${selectedOrg.name} now has ${draftMods.length} active modules` })
      setModsDirty(false)
      await load()
    } catch (e) {
      toast.error('Update failed', { description: e.message })
    } finally {
      setBusy(false)
    }
  }

  const saveOrgSettings = async () => {
    if (!selectedOrg || !orgForm) return
    setBusy(true)
    try {
      await api(`/hq/orgs/${selectedOrg.id}`, {
        method: 'PUT',
        body: JSON.stringify(orgForm),
      })
      toast.success('Organization settings saved', { description: `${orgForm.name} updated` })
      await load()
    } catch (e) {
      toast.error('Failed to save settings', { description: e.message })
    } finally {
      setBusy(false)
    }
  }

  const toggleTenantSuspend = async (org) => {
    const nextStatus = org.status === 'suspended' ? 'active' : 'suspended'
    setBusy(true)
    try {
      await api(`/hq/orgs/${org.id}`, { method: 'PUT', body: JSON.stringify({ status: nextStatus }) })
      toast[nextStatus === 'suspended' ? 'warning' : 'success'](
        nextStatus === 'suspended' ? `${org.name} suspended` : `${org.name} reactivated`,
        { description: nextStatus === 'suspended' ? 'Client logins are blocked until reactivated.' : 'Workspace access restored.' }
      )
      await load()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  const createOrganization = async () => {
    if (!newOrg.name.trim() || !newOrg.slug.trim()) {
      toast.error('Company name and tenant slug are required')
      return
    }
    if (!newOrg.enabledModules.length) {
      toast.error('Select at least one module for the organization')
      return
    }
    setBusy(true)
    try {
      const res = await api('/hq/orgs', { method: 'POST', body: JSON.stringify(newOrg) })
      toast.success('Organization provisioned', {
        description: `${res.org.name} created with ${res.org.enabledModules.length} modules${res.superAdmin ? ` · Super Admin: ${res.superAdmin.email}` : ''}`,
      })
      setShowCreateOrg(false)
      setSelOrgId(res.org.id)
      setTab('orgs')
      setNewOrg({
        name: '', slug: '', industry: 'SaaS & Technology', region: 'India (Mumbai)',
        plan: 'Custom', cycle: 'annual', seatLimit: 50, status: 'active', paymentStatus: 'Paid',
        enabledModules: [...PLAN_TIERS.Enterprise.includedModules],
        superAdminName: '', superAdminEmail: '', superAdminPassword: '', billingEmail: '',
      })
      await load()
    } catch (e) {
      toast.error('Provisioning failed', { description: e.message })
    } finally {
      setBusy(false)
    }
  }

  const allotAccount = async () => {
    if (!selectedOrg || !newUser.name.trim() || !newUser.email.trim()) {
      toast.error('Name and email are required')
      return
    }
    setBusy(true)
    try {
      await api(`/hq/orgs/${selectedOrg.id}/users`, { method: 'POST', body: JSON.stringify(newUser) })
      toast.success('Account allotted', { description: `${newUser.email} added to ${selectedOrg.name}` })
      setShowAddUser(false)
      setNewUser({ name: '', email: '', title: 'Organization Super Admin', role: 'org_superadmin', password: '' })
      await load()
    } catch (e) {
      toast.error('Failed to allot account', { description: e.message })
    } finally {
      setBusy(false)
    }
  }

  const toggleUserStatus = async (u) => {
    try {
      const next = u.status === 'suspended' ? 'active' : 'suspended'
      await api(`/hq/users/${u.id}`, { method: 'PUT', body: JSON.stringify({ status: next }) })
      toast.success(`${u.name} marked ${next}`)
      await load()
    } catch (e) { toast.error(e.message) }
  }

  const removeUser = async (u) => {
    if (!window.confirm(`Remove ${u.name} (${u.email})?`)) return
    try {
      await api(`/hq/users/${u.id}`, { method: 'DELETE' })
      toast.success('Account removed')
      await load()
    } catch (e) { toast.error(e.message) }
  }

  const createInvoice = async () => {
    const orgId = newInv.org_id || selectedOrg?.id
    if (!orgId) { toast.error('Select an organization'); return }
    setBusy(true)
    try {
      await api('/hq/invoices', { method: 'POST', body: JSON.stringify({ ...newInv, org_id: orgId, amount: Number(newInv.amount || 0) }) })
      toast.success('Invoice issued')
      setShowAddInv(false)
      setNewInv({ org_id: '', amount: '', description: '', status: 'Pending' })
      await load()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const updateInvoiceStatus = async (inv, status) => {
    try {
      await api(`/hq/invoices/${inv.id}`, { method: 'PUT', body: JSON.stringify({ status }) })
      toast.success(`${inv.id} marked ${status}`)
      await load()
    } catch (e) { toast.error(e.message) }
  }

  const decideUpgradeRequest = async (req, decision) => {
    const note = decision === 'reject' ? (window.prompt('Optional reason for declining:') || '') : 'Approved & provisioned by Scero HQ'
    setBusy(true)
    try {
      await api(`/hq/requests/${req.id}/decide`, { method: 'POST', body: JSON.stringify({ decision, note }) })
      toast.success(decision === 'approve' ? 'Request approved & module enabled' : 'Request declined', {
        description: decision === 'approve' ? `${req.moduleName} is now active for ${req.orgName}` : undefined,
      })
      await load()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const convertLeadToOrg = (lead) => {
    const slug = (lead.company || lead.name).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20)
    setNewOrg({
      name: lead.company || `${lead.name} Inc`,
      slug,
      industry: 'Enterprise SaaS',
      region: 'India (Mumbai)',
      plan: 'Enterprise',
      cycle: 'annual',
      seatLimit: 100,
      status: 'active',
      paymentStatus: 'Pending',
      enabledModules: [...PLAN_TIERS.Enterprise.includedModules],
      superAdminName: lead.name,
      superAdminEmail: lead.email,
      superAdminPassword: '',
      billingEmail: lead.email,
    })
    setShowCreateOrg(true)
    api(`/hq/leads/${lead.id}`, { method: 'PUT', body: JSON.stringify({ status: 'Converted' }) }).then(load).catch(() => {})
  }

  const navItems = [
    { id: 'overview', label: 'Platform Overview', icon: LayoutDashboard },
    { id: 'orgs', label: 'Client Organizations', icon: Building2, badge: data?.metrics?.totalOrgs || 0 },
    { id: 'billing', label: 'Billing & Invoices', icon: CreditCard, badge: data?.metrics?.unpaidInvoices || 0 },
    { id: 'requests', label: 'Upgrade Requests', icon: ArrowUpRight, badge: data?.metrics?.pendingUpgrades || 0 },
    { id: 'leads', label: 'Inbound Leads', icon: Inbox, badge: data?.metrics?.newLeads || 0 },
    { id: 'audit', label: 'Platform Audit Log', icon: ScrollText },
  ]

  const filteredOrgs = (data?.organizations || []).filter(o => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false
    if (searchOrg && !`${o.name} ${o.slug} ${o.industry}`.toLowerCase().includes(searchOrg.toLowerCase())) return false
    return true
  })

  const selectedOrgUsers = (data?.users || []).filter(u => u.org_id === selectedOrg?.id)
  const filteredInvoices = (data?.invoices || []).filter(i => invOrgFilter === 'all' || i.org_id === invOrgFilter)
  const filteredAudit = (data?.auditLogs || []).filter(l => auditOrgFilter === 'all' || l.org_id === auditOrgFilter)

  return (
    <AdminShell
      portalTitle="HQ"
      portalBadge="Product Control Plane"
      subtitle="Multi-client provisioning, module licensing & SaaS billing"
      auth={auth}
      navItems={navItems}
      activeTab={tab}
      onTabChange={setTab}
      onLogout={onLogout}
      headerRight={
        <button onClick={() => setShowCreateOrg(true)} className="btn-blue !py-1.5 !px-3.5 !text-xs">
          <Plus size={14} /> Provision Client
        </button>
      }
    >
      {loading || !data ? (
        <div className="card-plain p-10 text-center text-sm text-[#86868b]">Loading Scero HQ Control Plane…</div>
      ) : (
        <>
          {/* ===================== 1. OVERVIEW ===================== */}
          {tab === 'overview' && (
            <>
              <Header
                icon={ShieldCheck}
                title="Scero HQ · Product Control Plane"
                sub="Manage every client tenant, control purchased module entitlements, allot organization Super Admins, and track SaaS revenue."
                right={
                  <div className="flex gap-2">
                    <button onClick={load} className="btn-outline !py-2 !px-3.5 !text-xs"><RefreshCw size={14} /> Refresh</button>
                    <button onClick={() => setShowCreateOrg(true)} className="btn-blue !py-2 !px-4 !text-xs"><Plus size={14} /> New Organization</button>
                  </div>
                }
              />

              <Metrics items={[
                { label: 'Client Organizations', value: data.metrics.totalOrgs, icon: Building2 },
                { label: 'Active MRR', value: fmtMoney(data.metrics.totalMrr), color: 'text-[#1a7f4b]', icon: DollarSign },
                { label: 'Provisioned Seats', value: data.metrics.totalSeatsUsed, color: 'text-[#0064e0]', icon: Users },
                { label: 'Upgrade Requests', value: data.metrics.pendingUpgrades, color: data.metrics.pendingUpgrades ? 'text-[#b76e00]' : 'text-[#1d1d1f]', icon: ArrowUpRight },
              ]} />

              <div className="grid lg:grid-cols-3 gap-5 mb-6">
                {/* Client Roster Snapshot */}
                <div className="lg:col-span-2 card-plain bg-white rounded-2xl overflow-hidden">
                  <div className="flex items-center justify-between px-5 py-4 border-b border-[#ececed]">
                    <div>
                      <div className="font-semibold text-sm text-[#1d1d1f]">Client Organizations</div>
                      <div className="text-xs text-[#86868b]">Click any client to manage modules, Super Admins & billing</div>
                    </div>
                    <button onClick={() => setTab('orgs')} className="text-xs font-medium text-[#0064e0] hover:underline">Manage all →</button>
                  </div>
                  <div className="overflow-x-auto scero-scroll">
                    <table className="tbl">
                      <thead>
                        <tr><th>Organization</th><th>Plan</th><th>Modules</th><th>Seats</th><th>MRR</th><th>Status</th></tr>
                      </thead>
                      <tbody>
                        {data.organizations.map(o => (
                          <tr key={o.id} className="clickable" onClick={() => { setSelOrgId(o.id); setTab('orgs') }}>
                            <td>
                              <div className="font-semibold text-[#1d1d1f]">{o.name}</div>
                              <div className="text-xs text-[#86868b] font-mono">{o.slug} · {o.region}</div>
                            </td>
                            <td><span className="chip">{o.plan}</span></td>
                            <td><span className="font-semibold text-[#0064e0]">{o.enabledModules.length}</span><span className="text-[#86868b]">/19</span></td>
                            <td>{o.seatsUsed}/{o.billing?.seatLimit || 50}</td>
                            <td className="font-semibold">{fmtMoney(o.billing?.totalMrr)}</td>
                            <td><Pill status={o.status} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Action Queue */}
                <div className="card-plain bg-white rounded-2xl p-5 flex flex-col">
                  <div className="font-semibold text-sm text-[#1d1d1f] mb-1">Needs Product Attention</div>
                  <div className="text-xs text-[#86868b] mb-4">Pending module upgrades, unpaid invoices & new leads</div>
                  <div className="space-y-2.5 flex-1">
                    {data.requests.filter(r => r.status === 'Pending').map(r => (
                      <div key={r.id} className="card-flat p-3 rounded-xl">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#1d1d1f]">{r.orgName}</span>
                          <Pill status={r.urgency} />
                        </div>
                        <div className="text-xs text-[#515154] mt-1">Requested <strong>{r.moduleName}</strong></div>
                        <div className="flex gap-1.5 mt-2.5">
                          <button disabled={busy} onClick={() => decideUpgradeRequest(r, 'approve')} className="btn-blue !py-1 !px-2.5 !text-[11px]"><Check size={12} /> Enable</button>
                          <button disabled={busy} onClick={() => decideUpgradeRequest(r, 'reject')} className="btn-outline !py-1 !px-2.5 !text-[11px]">Decline</button>
                        </div>
                      </div>
                    ))}
                    {data.invoices.filter(i => i.status === 'Pending' || i.status === 'Overdue').slice(0, 2).map(inv => (
                      <div key={inv.id} className="card-flat p-3 rounded-xl flex items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-semibold text-[#1d1d1f]">{inv.orgName} · {fmtMoney(inv.amount)}</div>
                          <div className="text-[11px] text-[#86868b]">{inv.id} · due {inv.dueDate}</div>
                        </div>
                        <button onClick={() => updateInvoiceStatus(inv, 'Paid')} className="btn-outline !py-1 !px-2.5 !text-[11px]">Mark Paid</button>
                      </div>
                    ))}
                    {!data.metrics.pendingUpgrades && !data.metrics.unpaidInvoices && (
                      <div className="text-sm text-[#6e6e73] py-6 text-center">All caught up across tenants.</div>
                    )}
                  </div>
                </div>
              </div>

              {/* Module Adoption across Clients */}
              <div className="card-plain bg-white rounded-2xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="font-semibold text-sm text-[#1d1d1f]">Module Adoption Across Clients</div>
                    <div className="text-xs text-[#86868b]">Subscribed tenant count per Scero module</div>
                  </div>
                  <span className="chip">ARR: {fmtMoney(data.metrics.arr)}</span>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {data.moduleAdoption.map(m => {
                    const pct = data.metrics.totalOrgs ? Math.round((m.count / data.metrics.totalOrgs) * 100) : 0
                    return (
                      <div key={m.id} className="p-3 rounded-xl border border-[#ececed] bg-[#fafbfc]">
                        <div className="flex items-center gap-2 mb-2">
                          <ModuleIconTile moduleId={m.id} size="sm" />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-[#1d1d1f] truncate">{m.label}</div>
                            <div className="text-[10px] text-[#86868b]">{m.count}/{data.metrics.totalOrgs} orgs · {fmtMoney(getModuleMeta(m.id).monthlyPrice)}/mo</div>
                          </div>
                        </div>
                        <div className="h-1.5 rounded-full bg-[#e5e5ea] overflow-hidden">
                          <div className="h-full bg-[#0064e0] rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </>
          )}

          {/* ===================== 2. ORGANIZATIONS & MODULES ===================== */}
          {tab === 'orgs' && (
            <>
              <Header
                icon={Building2}
                title="Client Organizations & Module Licensing"
                sub="Provision multi-client workspaces, toggle purchased Scero modules ON/OFF per client, and allot Organization Super Admins."
                right={
                  <button onClick={() => setShowCreateOrg(true)} className="btn-blue !py-2 !px-4 !text-xs">
                    <Plus size={14} /> Provision Organization
                  </button>
                }
              />

              <div className="grid lg:grid-cols-12 gap-5">
                {/* Left Client List */}
                <div className="lg:col-span-4 space-y-3">
                  <div className="card-plain bg-white p-3.5 rounded-2xl space-y-2.5">
                    <div className="search-wrap">
                      <Search size={14} />
                      <input className="field !py-2 text-sm" placeholder="Search clients…" value={searchOrg} onChange={e => setSearchOrg(e.target.value)} />
                    </div>
                    <div className="flex gap-1.5 flex-wrap">
                      {['all', 'active', 'trial', 'suspended'].map(st => (
                        <button
                          key={st}
                          onClick={() => setStatusFilter(st)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize transition ${
                            statusFilter === st ? 'bg-[#0064e0] text-white' : 'bg-[#f5f5f7] text-[#515154] hover:bg-[#e5e5ea]'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    {filteredOrgs.map(o => {
                      const active = selectedOrg?.id === o.id
                      return (
                        <button
                          key={o.id}
                          onClick={() => setSelOrgId(o.id)}
                          className={`w-full text-left p-4 rounded-2xl border transition ${
                            active ? 'bg-white border-[#0064e0] ring-2 ring-[#0064e0]/15 shadow-sm' : 'bg-white border-[#e5e5ea] hover:border-[#d2d2d7]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-semibold text-sm text-[#1d1d1f] truncate">{o.name}</div>
                              <div className="text-xs text-[#86868b] font-mono">{o.slug} · {o.plan}</div>
                            </div>
                            <Pill status={o.status} />
                          </div>
                          <div className="mt-3 flex items-center justify-between text-xs text-[#6e6e73]">
                            <span><strong className="text-[#1d1d1f]">{o.enabledModules.length}</strong>/19 modules</span>
                            <span><strong className="text-[#1d1d1f]">{o.seatsUsed}</strong>/{o.billing?.seatLimit || 50} seats</span>
                            <span className="font-semibold text-[#1a7f4b]">{fmtMoney(o.billing?.totalMrr)}/mo</span>
                          </div>
                        </button>
                      )
                    })}
                    {!filteredOrgs.length && <Empty text="No organizations match this filter." />}
                  </div>
                </div>

                {/* Right Selected Client Workspace */}
                <div className="lg:col-span-8">
                  {selectedOrg ? (
                    <div className="card-plain bg-white rounded-2xl p-6">
                      <div className="flex items-start justify-between gap-4 flex-wrap pb-4 border-b border-[#ececed] mb-5">
                        <div>
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <h3 className="text-xl font-bold text-[#1d1d1f]">{selectedOrg.name}</h3>
                            <Pill status={selectedOrg.status} />
                            <span className="chip">{selectedOrg.plan}</span>
                          </div>
                          <div className="text-xs text-[#6e6e73] mt-1">
                            Tenant slug: <span className="font-mono text-[#0064e0]">{selectedOrg.slug}</span> · {selectedOrg.region} · {selectedOrg.industry} · Compliance: <strong className="text-[#1a7f4b]">{selectedOrg.complianceRate}%</strong>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            disabled={busy}
                            onClick={() => toggleTenantSuspend(selectedOrg)}
                            className={`btn-outline !py-1.5 !px-3 !text-xs ${selectedOrg.status === 'suspended' ? '!text-[#1a7f4b] !border-[#bfe6d0]' : '!text-[#c0392b] !border-[#f5c6c0]'}`}
                          >
                            {selectedOrg.status === 'suspended' ? <><CheckCircle2 size={13} /> Reactivate</> : <><Ban size={13} /> Suspend</>}
                          </button>
                        </div>
                      </div>

                      <Tabs
                        value={orgSubTab}
                        onChange={setOrgSubTab}
                        tabs={[
                          ['modules', `Purchased Modules (${draftMods.length}/19)`],
                          ['accounts', `Super Admins & Users (${selectedOrgUsers.length})`],
                          ['settings', 'Plan, Limits & Billing'],
                        ]}
                      />

                      {/* Sub-tab A: Module Entitlements Toggle Grid */}
                      {orgSubTab === 'modules' && (
                        <div>
                          <div className="flex items-center justify-between flex-wrap gap-3 mb-4 p-3.5 rounded-xl bg-[#f5f5f7]">
                            <div className="text-xs text-[#515154]">
                              Turning a module <strong>OFF</strong> immediately removes it from <strong>{selectedOrg.name}</strong>&apos;s Super Admin, Manager Groups, Users, and Scero OS Launchpad.
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => { setDraftMods([...ALL_MODULE_IDS]); setModsDirty(true) }}
                                className="text-xs font-medium text-[#0064e0] hover:underline"
                              >
                                Enable all 19
                              </button>
                              <span className="text-[#d2d2d7]">|</span>
                              <button
                                onClick={() => { setDraftMods(['hr', 'train', 'pol', 'hub']); setModsDirty(true) }}
                                className="text-xs font-medium text-[#6e6e73] hover:text-[#1d1d1f]"
                              >
                                Core only
                              </button>
                            </div>
                          </div>

                          <div className="space-y-5">
                            {MODULE_CATEGORIES.map(cat => {
                              const mods = MODULE_CATALOG.filter(m => m.category === cat)
                              return (
                                <div key={cat}>
                                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#86868b] mb-2">{cat}</div>
                                  <div className="grid sm:grid-cols-2 gap-2.5">
                                    {mods.map(m => {
                                      const on = draftMods.includes(m.id)
                                      return (
                                        <div
                                          key={m.id}
                                          onClick={() => toggleDraftMod(m.id)}
                                          className={`flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer transition ${
                                            on ? 'border-[#0064e0] bg-[#eef4ff]/60' : 'border-[#e5e5ea] bg-white hover:bg-[#fafbfc]'
                                          }`}
                                        >
                                          <div className="flex items-center gap-2.5 min-w-0">
                                            <ModuleIconTile moduleId={m.id} size="sm" muted={!on} />
                                            <div className="min-w-0">
                                              <div className="text-xs font-semibold text-[#1d1d1f] truncate">{m.label}</div>
                                              <div className="text-[11px] text-[#86868b]">{fmtMoney(m.monthlyPrice)}/mo · {m.badge}</div>
                                            </div>
                                          </div>
                                          <button
                                            type="button"
                                            className={`shrink-0 w-10 h-5 rounded-full relative transition ${on ? 'bg-[#0064e0]' : 'bg-[#d2d2d7]'}`}
                                          >
                                            <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} />
                                          </button>
                                        </div>
                                      )
                                    })}
                                  </div>
                                </div>
                              )
                            })}
                          </div>

                          <div className="mt-6 pt-4 border-t border-[#ececed] flex items-center justify-between flex-wrap gap-3">
                            <div className="text-sm text-[#515154]">
                              Estimated MRR: <strong className="text-[#1d1d1f]">{fmtMoney(draftBillingPreview?.totalMrr)}/mo</strong>
                              <span className="text-xs text-[#86868b] ml-2">({draftMods.length} modules · {selectedOrg.billing?.cycle})</span>
                            </div>
                            <button disabled={busy || !modsDirty} onClick={saveOrgModules} className="btn-blue !py-2 !px-5 !text-sm disabled:opacity-40">
                              <Check size={15} /> {busy ? 'Syncing…' : 'Save & Sync Modules'}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Sub-tab B: Super Admins & Accounts */}
                      {orgSubTab === 'accounts' && (
                        <div>
                          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                            <div className="text-xs text-[#6e6e73]">
                              Allot Organization Super Admins to hand over client self-management, or audit existing Managers & Users.
                            </div>
                            <button onClick={() => setShowAddUser(true)} className="btn-blue !py-1.5 !px-3.5 !text-xs">
                              <Plus size={14} /> Allot Super Admin / User
                            </button>
                          </div>
                          <div className="overflow-x-auto scero-scroll border border-[#ececed] rounded-xl">
                            <table className="tbl">
                              <thead><tr><th>User</th><th>Role</th><th>Group</th><th>Effective Apps</th><th>Status</th><th className="!text-right">Actions</th></tr></thead>
                              <tbody>
                                {selectedOrgUsers.map(u => (
                                  <tr key={u.id}>
                                    <td>
                                      <div className="font-semibold text-[#1d1d1f]">{u.name}</div>
                                      <div className="text-xs text-[#86868b]">{u.email}</div>
                                    </td>
                                    <td><Pill status={u.role === 'org_superadmin' ? 'Super Admin' : u.role} /></td>
                                    <td className="text-xs text-[#6e6e73]">{u.groupName || '—'}</td>
                                    <td className="text-xs font-semibold text-[#0064e0]">{u.effectiveApps?.length || 0} modules</td>
                                    <td><Pill status={u.status} /></td>
                                    <td className="text-right">
                                      <div className="inline-flex gap-1.5">
                                        <button onClick={() => toggleUserStatus(u)} className="btn-outline !py-1 !px-2 !text-[11px]">
                                          {u.status === 'suspended' ? 'Activate' : 'Suspend'}
                                        </button>
                                        <button onClick={() => removeUser(u)} className="btn-outline !py-1 !px-2 !text-[11px] !text-[#c0392b]" title="Remove">
                                          <Trash2 size={12} />
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {/* Sub-tab C: Plan, Limits & Billing */}
                      {orgSubTab === 'settings' && orgForm && (
                        <div className="space-y-4">
                          <div className="grid sm:grid-cols-2 gap-3.5">
                            <Field label="Company Name">
                              <input className="field" value={orgForm.name} onChange={e => setOrgForm({ ...orgForm, name: e.target.value })} />
                            </Field>
                            <Field label="Industry">
                              <input className="field" value={orgForm.industry} onChange={e => setOrgForm({ ...orgForm, industry: e.target.value })} />
                            </Field>
                            <Field label="Subscription Plan">
                              <select className="field" value={orgForm.plan} onChange={e => setOrgForm({ ...orgForm, plan: e.target.value })}>
                                {Object.keys(PLAN_TIERS).map(p => <option key={p} value={p}>{p} (Base {fmtMoney(PLAN_TIERS[p].basePrice)}/mo)</option>)}
                              </select>
                            </Field>
                            <Field label="Tenant Status">
                              <select className="field" value={orgForm.status} onChange={e => setOrgForm({ ...orgForm, status: e.target.value })}>
                                <option value="active">Active</option>
                                <option value="trial">Trial</option>
                                <option value="past_due">Past Due</option>
                                <option value="suspended">Suspended (Blocks Login)</option>
                              </select>
                            </Field>
                            <Field label="Billing Cycle">
                              <select className="field" value={orgForm.cycle} onChange={e => setOrgForm({ ...orgForm, cycle: e.target.value })}>
                                <option value="monthly">Monthly</option>
                                <option value="annual">Annual (15% discount)</option>
                              </select>
                            </Field>
                            <Field label="Seat Limit">
                              <input type="number" min="5" className="field" value={orgForm.seatLimit} onChange={e => setOrgForm({ ...orgForm, seatLimit: Number(e.target.value) })} />
                            </Field>
                            <Field label="Payment Status">
                              <select className="field" value={orgForm.paymentStatus} onChange={e => setOrgForm({ ...orgForm, paymentStatus: e.target.value })}>
                                <option value="Paid">Paid</option>
                                <option value="Pending">Pending</option>
                                <option value="Overdue">Overdue</option>
                              </select>
                            </Field>
                            <Field label="Data Residency Region">
                              <select className="field" value={orgForm.region} onChange={e => setOrgForm({ ...orgForm, region: e.target.value })}>
                                <option>India (Mumbai)</option>
                                <option>US (Virginia)</option>
                                <option>EU (Frankfurt)</option>
                              </select>
                            </Field>
                            <Field label="Billing Contact Email">
                              <input className="field" value={orgForm.billingEmail} onChange={e => setOrgForm({ ...orgForm, billingEmail: e.target.value })} />
                            </Field>
                            <Field label="Renewal Date">
                              <input type="date" className="field" value={orgForm.renewalDate} onChange={e => setOrgForm({ ...orgForm, renewalDate: e.target.value })} />
                            </Field>
                          </div>
                          <div className="card-flat p-4 flex items-center justify-between flex-wrap gap-3">
                            <div>
                              <div className="text-xs text-[#86868b] uppercase font-semibold">Calculated Subscription</div>
                              <div className="text-lg font-bold text-[#1d1d1f]">{fmtMoney(draftBillingPreview?.totalMrr)}<span className="text-xs font-normal text-[#86868b]"> / month · ACV {fmtMoney(draftBillingPreview?.annualContractValue)}</span></div>
                            </div>
                            <button disabled={busy} onClick={saveOrgSettings} className="btn-blue !py-2 !px-5 !text-sm">
                              {busy ? 'Saving…' : 'Save Tenant Configuration'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <Empty text="Select a client organization to inspect." />
                  )}
                </div>
              </div>
            </>
          )}

          {/* ===================== 3. BILLING & INVOICES ===================== */}
          {tab === 'billing' && (
            <>
              <Header
                icon={CreditCard}
                title="SaaS Billing, Subscriptions & Invoices"
                sub="Track recurring revenue per client, issue invoices, and record payment collection across tenants."
                right={
                  <button onClick={() => { setNewInv({ org_id: selectedOrg?.id || data.organizations[0]?.id || '', amount: selectedOrg?.billing?.totalMrr || 1499, description: 'Monthly Platform Subscription', status: 'Pending' }); setShowAddInv(true) }} className="btn-blue !py-2 !px-4 !text-xs">
                    <Plus size={14} /> Issue Invoice
                  </button>
                }
              />

              <Metrics items={[
                { label: 'Active MRR', value: fmtMoney(data.metrics.totalMrr), color: 'text-[#1a7f4b]', icon: DollarSign },
                { label: 'Annual Run Rate', value: fmtMoney(data.metrics.arr), color: 'text-[#0064e0]', icon: CreditCard },
                { label: 'Paid Invoices', value: data.invoices.filter(i => i.status === 'Paid').length, color: 'text-[#1a7f4b]', icon: CheckCircle2 },
                { label: 'Pending / Overdue', value: data.metrics.unpaidInvoices, color: data.metrics.unpaidInvoices ? 'text-[#c0392b]' : 'text-[#1d1d1f]', icon: AlertTriangle },
              ]} />

              <div className="flex items-center justify-between mb-3 gap-3 flex-wrap">
                <select className="field !w-64 !py-2 text-sm" value={invOrgFilter} onChange={e => setInvOrgFilter(e.target.value)}>
                  <option value="all">All Client Organizations</option>
                  {data.organizations.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
                <span className="text-xs text-[#86868b]">{filteredInvoices.length} invoice(s)</span>
              </div>

              <div className="card-plain bg-white rounded-2xl overflow-hidden">
                <div className="overflow-x-auto scero-scroll">
                  <table className="tbl">
                    <thead><tr><th>Invoice</th><th>Organization</th><th>Plan / Period</th><th>Amount</th><th>Due Date</th><th>Status</th><th className="!text-right">Actions</th></tr></thead>
                    <tbody>
                      {filteredInvoices.map(inv => (
                        <tr key={inv.id}>
                          <td className="font-mono text-xs text-[#0064e0] font-semibold">{inv.id}</td>
                          <td>
                            <div className="font-semibold text-[#1d1d1f]">{inv.orgName}</div>
                            <div className="text-xs text-[#86868b]">{inv.paymentMethod}</div>
                          </td>
                          <td><span className="chip mr-1.5">{inv.plan}</span><span className="text-xs text-[#6e6e73]">{inv.period}</span></td>
                          <td className="font-bold text-[#1d1d1f]">{fmtMoney(inv.amount)}</td>
                          <td className="text-xs text-[#6e6e73]">{inv.dueDate}</td>
                          <td><Pill status={inv.status} /></td>
                          <td className="text-right">
                            <div className="inline-flex gap-1.5">
                              {inv.status !== 'Paid' && (
                                <button onClick={() => updateInvoiceStatus(inv, 'Paid')} className="btn-blue !py-1 !px-2.5 !text-[11px]">Mark Paid</button>
                              )}
                              {inv.status === 'Pending' && (
                                <button onClick={() => updateInvoiceStatus(inv, 'Overdue')} className="btn-outline !py-1 !px-2.5 !text-[11px] !text-[#c0392b]">Overdue</button>
                              )}
                              {inv.status !== 'Void' && inv.status !== 'Paid' && (
                                <button onClick={() => updateInvoiceStatus(inv, 'Void')} className="btn-outline !py-1 !px-2 !text-[11px]">Void</button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* ===================== 4. CLIENT MODULE & SEAT UPGRADE REQUESTS ===================== */}
          {tab === 'requests' && (
            <>
              <Header
                icon={ArrowUpRight}
                title="Client Module & Seat Upgrade Requests"
                sub="Approve requests raised by Client Organization Super Admins to activate additional Scero modules or expand seats. Approved modules enable immediately."
              />
              {!data.requests.length ? (
                <Empty text="No module or seat upgrade requests from clients yet." />
              ) : (
                <div className="space-y-3">
                  {data.requests.map(r => (
                    <div key={r.id} className="card-plain bg-white rounded-2xl p-5">
                      <div className="flex items-start justify-between gap-4 flex-wrap">
                        <div className="flex items-start gap-3">
                          {r.moduleId ? <ModuleIconTile moduleId={r.moduleId} size="md" /> : <div className="w-9 h-9 rounded-xl bg-[#eef4ff] flex items-center justify-center"><Users size={18} className="text-[#0064e0]" /></div>}
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-[#1d1d1f]">{r.orgName}</span>
                              <span className="text-xs text-[#86868b]">requested</span>
                              <span className="font-semibold text-[#0064e0]">{r.moduleName}</span>
                              {r.moduleId && <span className="chip">{fmtMoney(getModuleMeta(r.moduleId).monthlyPrice)}/mo</span>}
                            </div>
                            <div className="text-xs text-[#86868b] mt-0.5">
                              {r.id} · By {r.requesterName} ({r.requesterEmail}) · {r.createdAt}
                            </div>
                            <p className="text-sm text-[#424245] mt-2">{r.justification}</p>
                            {r.reviewNote && <div className="text-xs text-[#6e6e73] mt-1.5 italic">Decision note: {r.reviewNote}</div>}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Pill status={r.urgency} />
                          <Pill status={r.status} />
                        </div>
                      </div>
                      {r.status === 'Pending' && (
                        <div className="flex gap-2 mt-4 pt-3 border-t border-[#f0f0f2]">
                          <button disabled={busy} onClick={() => decideUpgradeRequest(r, 'approve')} className="btn-blue !py-1.5 !px-3.5 !text-xs">
                            <Check size={14} /> Approve & Provision Now
                          </button>
                          <button disabled={busy} onClick={() => decideUpgradeRequest(r, 'reject')} className="btn-outline !py-1.5 !px-3.5 !text-xs !text-[#c0392b]">
                            <X size={14} /> Decline
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* ===================== 5. INBOUND LEADS ===================== */}
          {tab === 'leads' && (
            <>
              <Header
                icon={Inbox}
                title="Inbound Sales & Demo Leads"
                sub="Synced live with the Scero public marketing contact form (routed to inbox@gaussians.com). Convert qualified leads directly into provisioned client tenants."
              />
              {!data.leads.length ? (
                <Empty text="No contact form submissions yet." />
              ) : (
                <div className="space-y-3">
                  {data.leads.map(lead => (
                    <div key={lead.id} className="card-plain bg-white rounded-2xl p-5 flex items-start justify-between gap-4 flex-wrap">
                      <div className="max-w-2xl">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-[#1d1d1f]">{lead.company || lead.name}</span>
                          <span className="chip">{lead.topic}</span>
                          <Pill status={lead.status || 'New'} />
                        </div>
                        <div className="text-xs text-[#86868b] mt-1">{lead.name} · {lead.email}{lead.phone ? ` · ${lead.phone}` : ''}</div>
                        <p className="text-sm text-[#424245] mt-2">{lead.message}</p>
                      </div>
                      <div className="flex gap-2">
                        {lead.status !== 'Converted' && (
                          <button onClick={() => convertLeadToOrg(lead)} className="btn-blue !py-1.5 !px-3.5 !text-xs">
                            <Plus size={14} /> Convert to Client Org
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* ===================== 6. PLATFORM AUDIT LOG ===================== */}
          {tab === 'audit' && (
            <>
              <Header
                icon={ScrollText}
                title="Cross-Tenant Platform Audit Log"
                sub="Immutable record of all provisioning events, module entitlement toggles, Super Admin allotments, and billing actions."
                right={
                  <select className="field !w-56 !py-2 text-xs" value={auditOrgFilter} onChange={e => setAuditOrgFilter(e.target.value)}>
                    <option value="all">All Organizations</option>
                    {data.organizations.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                  </select>
                }
              />
              <div className="card-plain bg-white rounded-2xl p-2 max-h-[70vh] overflow-y-auto scero-scroll">
                {filteredAudit.map(l => (
                  <div key={l.id} className="flex items-start gap-3 p-3.5 border-b border-[#f0f0f2] last:border-0">
                    <div className="w-2 h-2 rounded-full bg-[#0064e0] mt-1.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="fw-badge fw-soc">{l.action}</span>
                        <span className="chip">{l.org_id}</span>
                        <span className="font-mono text-xs text-[#6e6e73]">{l.target}</span>
                      </div>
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

      {/* ===================== MODAL: PROVISION NEW ORGANIZATION ===================== */}
      {showCreateOrg && (
        <Modal
          wide
          title="Provision New Client Organization"
          onClose={() => setShowCreateOrg(false)}
          footer={
            <>
              <div className="mr-auto text-xs text-[#515154]">
                Calculated MRR: <strong className="text-[#1d1d1f]">{fmtMoney(newOrgBilling.totalMrr)}/mo</strong> ({newOrg.enabledModules.length} modules)
              </div>
              <button onClick={() => setShowCreateOrg(false)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={createOrganization} className="btn-blue !py-2 !text-sm">
                <Plus size={15} /> {busy ? 'Provisioning…' : 'Provision Organization'}
              </button>
            </>
          }
        >
          <div className="space-y-5">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#86868b] mb-2.5">1. Organization Profile & Plan</div>
              <div className="grid sm:grid-cols-2 gap-3">
                <Field label="Company Name*">
                  <input className="field" placeholder="e.g. Vertex FinTech" value={newOrg.name} onChange={e => setNewOrg({ ...newOrg, name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20) })} />
                </Field>
                <Field label="Tenant Slug*">
                  <input className="field font-mono" placeholder="vertex" value={newOrg.slug} onChange={e => setNewOrg({ ...newOrg, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })} />
                </Field>
                <Field label="Industry">
                  <input className="field" value={newOrg.industry} onChange={e => setNewOrg({ ...newOrg, industry: e.target.value })} />
                </Field>
                <Field label="Data Region">
                  <select className="field" value={newOrg.region} onChange={e => setNewOrg({ ...newOrg, region: e.target.value })}>
                    <option>India (Mumbai)</option><option>US (Virginia)</option><option>EU (Frankfurt)</option>
                  </select>
                </Field>
                <Field label="Plan Tier">
                  <select
                    className="field"
                    value={newOrg.plan}
                    onChange={e => {
                      const p = e.target.value
                      setNewOrg({ ...newOrg, plan: p, seatLimit: PLAN_TIERS[p].defaultSeats, enabledModules: [...PLAN_TIERS[p].includedModules] })
                    }}
                  >
                    {Object.keys(PLAN_TIERS).map(p => <option key={p} value={p}>{p} — Base {fmtMoney(PLAN_TIERS[p].basePrice)}/mo</option>)}
                  </select>
                </Field>
                <Field label="Billing Cycle & Seats">
                  <div className="grid grid-cols-2 gap-2">
                    <select className="field" value={newOrg.cycle} onChange={e => setNewOrg({ ...newOrg, cycle: e.target.value })}>
                      <option value="annual">Annual (-15%)</option><option value="monthly">Monthly</option>
                    </select>
                    <input type="number" min="5" className="field" placeholder="Seats" value={newOrg.seatLimit} onChange={e => setNewOrg({ ...newOrg, seatLimit: Number(e.target.value) })} />
                  </div>
                </Field>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="text-xs font-bold uppercase tracking-wider text-[#86868b]">2. Purchased Modules ({newOrg.enabledModules.length}/{ALL_MODULE_IDS.length})</div>
                <button
                  type="button"
                  onClick={() => setNewOrg(s => ({ ...s, enabledModules: s.enabledModules.length === ALL_MODULE_IDS.length ? ['hr', 'train', 'snow', 'pol', 'hub'] : [...ALL_MODULE_IDS] }))}
                  className="text-xs font-medium text-[#0064e0] hover:underline"
                >
                  {newOrg.enabledModules.length === ALL_MODULE_IDS.length ? 'Reset to Core' : `Select All ${ALL_MODULE_IDS.length}`}
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {MODULE_CATALOG.map(m => {
                  const checked = newOrg.enabledModules.includes(m.id)
                  return (
                    <label
                      key={m.id}
                      className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-xs cursor-pointer transition ${
                        checked ? 'border-[#0064e0] bg-[#eef4ff]' : 'border-[#e5e5ea] hover:bg-[#f5f5f7]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => setNewOrg(s => ({ ...s, enabledModules: checked ? s.enabledModules.filter(x => x !== m.id) : [...s.enabledModules, m.id] }))}
                        className="accent-[#0064e0]"
                      />
                      <ModuleIconTile moduleId={m.id} size="sm" muted={!checked} />
                      <span className="truncate font-medium text-[#1d1d1f]">{m.label}</span>
                    </label>
                  )
                })}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#86868b] mb-2.5">3. Allot Initial Organization Super Admin</div>
              <div className="grid sm:grid-cols-3 gap-3">
                <Field label="Super Admin Name">
                  <input className="field" placeholder="e.g. Vikram Mehta" value={newOrg.superAdminName} onChange={e => setNewOrg({ ...newOrg, superAdminName: e.target.value })} />
                </Field>
                <Field label="Super Admin Email">
                  <input className="field" placeholder="admin@company.com" value={newOrg.superAdminEmail} onChange={e => setNewOrg({ ...newOrg, superAdminEmail: e.target.value })} />
                </Field>
                <Field label="Temp Password">
                  <input className="field" value={newOrg.superAdminPassword} onChange={e => setNewOrg({ ...newOrg, superAdminPassword: e.target.value })} />
                </Field>
              </div>
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#86868b] mb-2">4. Workspace Initialization Mode</div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                <label className={`p-3 rounded-xl border cursor-pointer text-xs transition ${!newOrg.seedDemo ? 'border-[#0064e0] bg-[#eef4ff]' : 'border-[#e5e5ea] bg-white hover:bg-[#f5f5f7]'}`}>
                  <div className="flex items-center gap-2 font-semibold text-[#1d1d1f]">
                    <input type="radio" name="seedMode" checked={!newOrg.seedDemo} onChange={() => setNewOrg({ ...newOrg, seedDemo: false })} className="accent-[#0064e0]" />
                    Clean Production Tenant (Recommended)
                  </div>
                  <p className="text-[11px] text-[#6e6e73] mt-1 pl-5">Starts clean for real client onboarding: policies, SLA baselines &amp; Super Admin as EMP-001 — zero sample employees, tickets, or demo data.</p>
                </label>
                <label className={`p-3 rounded-xl border cursor-pointer text-xs transition ${newOrg.seedDemo ? 'border-[#0064e0] bg-[#eef4ff]' : 'border-[#e5e5ea] bg-white hover:bg-[#f5f5f7]'}`}>
                  <div className="flex items-center gap-2 font-semibold text-[#1d1d1f]">
                    <input type="radio" name="seedMode" checked={!!newOrg.seedDemo} onChange={() => setNewOrg({ ...newOrg, seedDemo: true })} className="accent-[#0064e0]" />
                    Include Sample Demo Data
                  </div>
                  <p className="text-[11px] text-[#6e6e73] mt-1 pl-5">Pre-populates sample employees, tickets, payroll runs, and training records for sales demos or sandbox evaluation.</p>
                </label>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* ===================== MODAL: ALLOT ACCOUNT ===================== */}
      {showAddUser && selectedOrg && (
        <Modal
          title={`Allot Account for ${selectedOrg.name}`}
          onClose={() => setShowAddUser(false)}
          footer={
            <>
              <button onClick={() => setShowAddUser(false)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={allotAccount} className="btn-blue !py-2 !text-sm"><Plus size={14} /> Create Account</button>
            </>
          }
        >
          <div className="space-y-3">
            <Field label="Full Name*"><input className="field" value={newUser.name} onChange={e => setNewUser({ ...newUser, name: e.target.value })} /></Field>
            <Field label="Corporate Email*"><input className="field" value={newUser.email} onChange={e => setNewUser({ ...newUser, email: e.target.value })} /></Field>
            <Field label="Job Title"><input className="field" value={newUser.title} onChange={e => setNewUser({ ...newUser, title: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Role">
                <select className="field" value={newUser.role} onChange={e => setNewUser({ ...newUser, role: e.target.value })}>
                  <option value="org_superadmin">Organization Super Admin</option>
                  <option value="manager">Team Manager</option>
                  <option value="user">Team User</option>
                  <option value="auditor">External Auditor (Read-Only)</option>
                </select>
              </Field>
              <Field label="Temporary Password">
                <input className="field" value={newUser.password} onChange={e => setNewUser({ ...newUser, password: e.target.value })} />
              </Field>
            </div>
          </div>
        </Modal>
      )}

      {/* ===================== MODAL: ISSUE INVOICE ===================== */}
      {showAddInv && (
        <Modal
          title="Issue Client Invoice"
          onClose={() => setShowAddInv(false)}
          footer={
            <>
              <button onClick={() => setShowAddInv(false)} className="btn-outline !py-2 !text-sm">Cancel</button>
              <button disabled={busy} onClick={createInvoice} className="btn-blue !py-2 !text-sm"><Receipt size={14} /> Issue Invoice</button>
            </>
          }
        >
          <div className="space-y-3">
            <Field label="Client Organization">
              <select className="field" value={newInv.org_id} onChange={e => setNewInv({ ...newInv, org_id: e.target.value })}>
                {(data?.organizations || []).map(o => <option key={o.id} value={o.id}>{o.name} ({fmtMoney(o.billing?.totalMrr)}/mo)</option>)}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Amount (USD)"><input type="number" className="field" value={newInv.amount} onChange={e => setNewInv({ ...newInv, amount: e.target.value })} /></Field>
              <Field label="Status">
                <select className="field" value={newInv.status} onChange={e => setNewInv({ ...newInv, status: e.target.value })}>
                  <option value="Pending">Pending</option><option value="Paid">Paid</option><option value="Overdue">Overdue</option>
                </select>
              </Field>
            </div>
            <Field label="Line Item Description"><input className="field" value={newInv.description} onChange={e => setNewInv({ ...newInv, description: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
    </AdminShell>
  )
}
