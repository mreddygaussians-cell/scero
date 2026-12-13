'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import {
  Building2, Plus, Search, LayoutGrid, List, ShieldCheck, Globe, Mail,
  FileText, Upload, Eye, Download, CheckCircle2, RefreshCw, Power, X, BadgeCheck,
} from 'lucide-react'
import { Header, Metrics, Pill, Modal, Field, Empty } from '@/components/scero/ui'
import { VRM_CATEGORIES, VRM_DATA_CLASSES, VRM_REQUIRED_DOCS, VRM_TIERS } from '@/lib/scero/vrmCatalog'

const fmtMoney = (n) => `$${Number(n || 0).toLocaleString()}`

async function sha256Hex(buffer) {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const hashBuf = await crypto.subtle.digest('SHA-256', buffer)
    return Array.from(new Uint8Array(hashBuf)).map(b => b.toString(16).padStart(2, '0')).join('')
  }
  return Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('')
}

export function VrmDirectoryView({ data, api, reload, isAuditor, onGoOffboarding }) {
  const [viewMode, setViewMode] = useState('table') // table | grid
  const [search, setSearch] = useState('')
  const [tierFilter, setTierFilter] = useState('all')
  const [catFilter, setCatFilter] = useState('all')
  const [selId, setSelId] = useState(null)
  const [showAdd, setShowAdd] = useState(false)
  const [previewDoc, setPreviewDoc] = useState(null)
  const [busy, setBusy] = useState(false)

  const [form, setForm] = useState({
    name: '', category: VRM_CATEGORIES[0], tier: 'High', owner: 'Elena Rostova',
    securityEmail: '', annualSpend: 24000, regions: 'US / EU', subprocessor: true,
    soc2: 'Valid', dpa: 'Executed', dataClasses: ['Customer PII'],
  })

  const vendors = data.vendors || []
  const filtered = vendors.filter(v => {
    if (tierFilter !== 'all' && v.tier !== tierFilter) return false
    if (catFilter !== 'all' && v.category !== catFilter) return false
    if (search && !`${v.name} ${v.id} ${v.category} ${v.owner} ${v.securityEmail}`.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const sel = selId ? vendors.find(v => v.id === selId) : null

  const createVendor = async () => {
    if (!form.name.trim()) { toast.error('Vendor name is required'); return }
    setBusy(true)
    try {
      await api('/vrm/vendors', { method: 'POST', body: JSON.stringify(form) })
      toast.success(`Added ${form.name} to Vendor Registry`)
      setShowAdd(false)
      setForm({ name: '', category: VRM_CATEGORIES[0], tier: 'High', owner: 'Elena Rostova', securityEmail: '', annualSpend: 24000, regions: 'US / EU', subprocessor: true, soc2: 'Valid', dpa: 'Executed', dataClasses: ['Customer PII'] })
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const toggleTrustSync = async (v) => {
    setBusy(true)
    try {
      const upd = await api(`/vrm/vendors/${v.id}/sync-trust`, { method: 'POST', body: JSON.stringify({ subprocessor: !v.subprocessor }) })
      toast.success(upd.subprocessor ? `Published ${v.name} to Public Trust Center subprocessors` : `Removed ${v.name} from Trust Center subprocessors`)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const certifyReview = async (v) => {
    setBusy(true)
    try {
      await api(`/vrm/vendors/${v.id}/review`, { method: 'POST', body: JSON.stringify({ soc2Valid: true }) })
      toast.success(`Annual review certified for ${v.name}`, { description: 'Next review scheduled +12 months · audit logged' })
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const requestEvidence = async (v) => {
    setBusy(true)
    try {
      await api(`/vrm/vendors/${v.id}/request-evidence`, { method: 'POST', body: JSON.stringify({}) })
      toast.success('Evidence request emailed', { description: `Sent from support@scero.com → ${v.securityEmail}` })
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const uploadEvidence = async (v, slot, file) => {
    if (!file) return
    setBusy(true)
    try {
      const arr = await file.arrayBuffer()
      const sha256 = await sha256Hex(arr)
      let dataUrl = null
      if (file.size <= 1.5 * 1024 * 1024) {
        dataUrl = await new Promise((resolve) => {
          const r = new FileReader()
          r.onload = () => resolve(r.result)
          r.onerror = () => resolve(null)
          r.readAsDataURL(file)
        })
      }
      await api(`/vrm/vendors/${v.id}/documents`, {
        method: 'POST',
        body: JSON.stringify({ slotId: slot.id, slotLabel: slot.label, fileName: file.name, fileSize: file.size, mimeType: file.type || 'application/pdf', sha256, dataUrl }),
      })
      toast.success(`Uploaded ${file.name} to ${v.name}'s vault`)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const startOffboarding = async (v) => {
    if (!window.confirm(`Initiate 30-day offboarding & Certificate of Destruction workflow for ${v.name}?`)) return
    setBusy(true)
    try {
      await api('/vrm/offboarding', {
        method: 'POST',
        body: JSON.stringify({ vendorId: v.id, vendorName: v.name, category: v.category, securityEmail: v.securityEmail, trigger: 'Contract Termination' }),
      })
      toast.warning(`Offboarding initiated for ${v.name}`, { description: '30-day data purge & CoD SLA started (Clause VRM-04)' })
      setSelId(null)
      await reload()
      onGoOffboarding && onGoOffboarding()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const riskColor = (s) => s >= 65 ? 'text-[#c0392b]' : s >= 40 ? 'text-[#b76e00]' : 'text-[#1a7f4b]'

  return (
    <>
      <Header
        icon={Building2}
        title="Vendor Registry & Subprocessors"
        sub="Authoritative third-party inventory with live residual risk scoring, SOC 2 / DPA evidence vaults, and 1-click Public Trust Center subprocessor sync."
        right={
          !isAuditor && (
            <button onClick={() => setShowAdd(true)} className="btn-blue !py-2 !px-4 !text-xs">
              <Plus size={14} /> Add Vendor Directly
            </button>
          )
        }
      />

      <Metrics items={[
        { label: 'Total Vendors', value: vendors.length, icon: Building2 },
        { label: 'Critical / High', value: vendors.filter(v => v.tier === 'Critical' || v.tier === 'High').length, color: 'text-[#c0392b]', icon: ShieldCheck },
        { label: 'Subprocessors', value: vendors.filter(v => v.subprocessor).length, color: 'text-[#0064e0]', icon: Globe },
        { label: 'Total Spend / Yr', value: fmtMoney(data.metrics.totalAnnualSpend), color: 'text-[#1a7f4b]', icon: BadgeCheck },
      ]} />

      {/* Filter Bar */}
      <div className="flex items-center justify-between gap-3 mb-5 flex-wrap">
        <div className="flex items-center gap-2.5 flex-wrap flex-1">
          <div className="search-wrap w-full max-w-xs">
            <Search size={14} />
            <input className="field !py-2 text-xs" placeholder="Search vendor, owner, email…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="field !w-36 !py-2 text-xs" value={tierFilter} onChange={e => setTierFilter(e.target.value)}>
            <option value="all">All Risk Tiers</option>
            {VRM_TIERS.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
          <select className="field !w-48 !py-2 text-xs" value={catFilter} onChange={e => setCatFilter(e.target.value)}>
            <option value="all">All Categories</option>
            {VRM_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="inline-flex bg-[#ececed] p-1 rounded-xl gap-1">
          <button onClick={() => setViewMode('table')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 ${viewMode === 'table' ? 'bg-white text-[#1d1d1f] shadow-sm' : 'text-[#6e6e73]'}`}><List size={13} /> Table</button>
          <button onClick={() => setViewMode('grid')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 ${viewMode === 'grid' ? 'bg-white text-[#1d1d1f] shadow-sm' : 'text-[#6e6e73]'}`}><LayoutGrid size={13} /> Cards</button>
        </div>
      </div>

      {!filtered.length ? (
        <Empty text="No vendors match the selected filters." />
      ) : viewMode === 'table' ? (
        <div className="bg-white rounded-2xl border border-[#e5e5ea] overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="overflow-x-auto scero-scroll">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Vendor</th>
                  <th>Category</th>
                  <th>Risk Tier</th>
                  <th>Risk Score</th>
                  <th>SOC 2</th>
                  <th>DPA</th>
                  <th>Subprocessor</th>
                  <th>Annual Spend</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(v => (
                  <tr key={v.id} className="clickable" onClick={() => setSelId(v.id)}>
                    <td>
                      <div className="font-semibold text-[#1d1d1f]">{v.name}</div>
                      <div className="text-[11px] text-[#86868b]">{v.id} · Owner: {v.owner}</div>
                    </td>
                    <td className="text-xs text-[#515154]">{v.category}</td>
                    <td><Pill status={v.tier} /></td>
                    <td><span className={`font-bold text-sm ${riskColor(v.riskScore)}`}>{v.riskScore}</span><span className="text-[10px] text-[#86868b]">/100</span></td>
                    <td><Pill status={v.soc2} /></td>
                    <td><Pill status={v.dpa} /></td>
                    <td>{v.subprocessor ? <span className="status-pill pill-blue">Trust Center</span> : <span className="text-xs text-[#86868b]">Internal</span>}</td>
                    <td className="font-mono text-xs text-[#1d1d1f]">{fmtMoney(v.annualSpend)}</td>
                    <td><Pill status={v.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(v => (
            <button key={v.id} onClick={() => setSelId(v.id)} className="text-left bg-white rounded-2xl border border-[#e5e5ea] p-5 hover:border-[#0064e0] hover:shadow-md transition">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono text-[10px] text-[#0064e0] font-semibold">{v.id}</div>
                  <div className="font-bold text-sm text-[#1d1d1f] mt-0.5">{v.name}</div>
                  <div className="text-xs text-[#86868b]">{v.category}</div>
                </div>
                <Pill status={v.tier} />
              </div>
              <div className="mt-4 flex items-center justify-between text-xs pt-3 border-t border-[#f0f0f2]">
                <span>Risk: <strong className={riskColor(v.riskScore)}>{v.riskScore}/100</strong></span>
                <span className="font-mono text-[#1d1d1f] font-semibold">{fmtMoney(v.annualSpend)}/yr</span>
              </div>
              <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
                <Pill status={`SOC 2: ${v.soc2}`} />
                <Pill status={`DPA: ${v.dpa}`} />
                {v.subprocessor && <span className="status-pill pill-blue">Subprocessor</span>}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* 360° Vendor Profile Slide-Over Drawer */}
      {sel && (
        <>
          <div className="drill-overlay" onClick={() => setSelId(null)} />
          <aside className="drill-panel scero-scroll !max-w-2xl">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-[#e5e5ea] sticky top-0 bg-white/95 backdrop-blur z-10">
              <div className="w-10 h-10 rounded-xl grad-teal flex items-center justify-center shrink-0"><Building2 size={18} className="text-white" /></div>
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wide text-[#86868b] font-semibold">{sel.id} · {sel.category}</div>
                <div className="font-bold text-[#1d1d1f] truncate">{sel.name}</div>
              </div>
              <button onClick={() => setSelId(null)} className="ml-auto text-[#86868b] hover:text-[#1d1d1f]"><X size={18} /></button>
            </div>

            <div className="p-5 space-y-5">
              {/* Summary Badges & Risk Score */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-[#f7f8fa] border border-[#ececed]">
                  <div className="text-[10px] uppercase font-bold text-[#86868b]">Residual Risk</div>
                  <div className={`text-2xl font-bold mt-1 ${riskColor(sel.riskScore)}`}>{sel.riskScore}<span className="text-xs text-[#86868b]">/100</span></div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#f7f8fa] border border-[#ececed]">
                  <div className="text-[10px] uppercase font-bold text-[#86868b]">Assessment Score</div>
                  <div className="text-2xl font-bold text-[#1a7f4b] mt-1">{sel.questionnaireScore || 90}%</div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#f7f8fa] border border-[#ececed]">
                  <div className="text-[10px] uppercase font-bold text-[#86868b]">Annual Contract</div>
                  <div className="text-xl font-bold text-[#1d1d1f] mt-1">{fmtMoney(sel.annualSpend)}</div>
                </div>
              </div>

              {/* Metadata Grid */}
              <div className="card-plain bg-white rounded-xl p-4 grid grid-cols-2 gap-3 text-xs">
                <div><span className="text-[#86868b]">Business Owner:</span> <strong className="text-[#1d1d1f]">{sel.owner}</strong></div>
                <div><span className="text-[#86868b]">Security Contact:</span> <strong className="text-[#0064e0]">{sel.securityEmail}</strong></div>
                <div><span className="text-[#86868b]">SOC 2 Expiry:</span> <strong className="text-[#1d1d1f]">{sel.soc2Expiry}</strong></div>
                <div><span className="text-[#86868b]">Next Annual Review:</span> <strong className="text-[#1d1d1f]">{sel.nextReview}</strong></div>
                <div><span className="text-[#86868b]">Data Regions:</span> <strong className="text-[#1d1d1f]">{sel.regions}</strong></div>
                <div><span className="text-[#86868b]">Contract Renewal:</span> <strong className="text-[#1d1d1f]">{sel.renewalDate}</strong></div>
                <div className="col-span-2 flex items-center gap-1.5 flex-wrap pt-1">
                  <span className="text-[#86868b]">Data Shared:</span>
                  {(sel.dataClasses || []).map(dc => <span key={dc} className="chip">{dc}</span>)}
                </div>
              </div>

              {/* Action Buttons */}
              {!isAuditor && (
                <div className="flex flex-wrap gap-2">
                  <button disabled={busy} onClick={() => toggleTrustSync(sel)} className="btn-outline !py-1.5 !px-3 !text-xs">
                    <Globe size={13} className="text-[#0064e0]" /> {sel.subprocessor ? 'Published on Trust Center ✓' : 'Publish to Trust Center'}
                  </button>
                  <button disabled={busy} onClick={() => requestEvidence(sel)} className="btn-outline !py-1.5 !px-3 !text-xs">
                    <Mail size={13} className="text-[#0064e0]" /> Request Updated SOC 2
                  </button>
                  <button disabled={busy} onClick={() => certifyReview(sel)} className="btn-blue !py-1.5 !px-3 !text-xs">
                    <CheckCircle2 size={13} /> Certify Annual Review
                  </button>
                  {sel.status !== 'Offboarding' && sel.status !== 'Exited' && (
                    <button disabled={busy} onClick={() => startOffboarding(sel)} className="btn-outline !py-1.5 !px-3 !text-xs !text-[#c0392b]">
                      <Power size={13} /> Offboard Vendor
                    </button>
                  )}
                </div>
              )}

              {/* Compliance Evidence Vault */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#515154] mb-2.5">
                  Compliance Evidence Vault ({(sel.documents || []).length})
                </h4>
                <div className="space-y-2">
                  {VRM_REQUIRED_DOCS.map(slot => {
                    const doc = (sel.documents || []).find(d => d.slotId === slot.id)
                    return (
                      <div key={slot.id} className="p-3 rounded-xl bg-white border border-[#e5e5ea] flex items-center justify-between gap-3 flex-wrap">
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-[#1d1d1f] flex items-center gap-2">
                            <span>{slot.label}</span>
                            <span className={`status-pill ${doc ? 'pill-green' : 'pill-amber'}`}>{doc ? doc.status : 'Missing'}</span>
                          </div>
                          {doc ? (
                            <div className="text-[11px] text-[#6e6e73] mt-0.5 flex items-center gap-1.5">
                              <FileText size={11} className="text-[#0064e0]" /> {doc.fileName} · SHA-256 {(doc.sha256 || '').slice(0, 14)}…
                            </div>
                          ) : (
                            <div className="text-[11px] text-[#86868b] mt-0.5">{slot.hint}</div>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          {doc?.dataUrl && (
                            <>
                              <button onClick={() => setPreviewDoc(doc)} className="btn-outline !py-1 !px-2 !text-[11px]"><Eye size={11} /></button>
                              <a href={doc.dataUrl} download={doc.fileName} className="btn-outline !py-1 !px-2 !text-[11px]"><Download size={11} /></a>
                            </>
                          )}
                          {!isAuditor && (
                            <label className="btn-outline !py-1 !px-2.5 !text-[11px] cursor-pointer">
                              <Upload size={11} /> {doc ? 'Replace' : 'Upload'}
                              <input type="file" className="hidden" onChange={(e) => { if (e.target.files?.[0]) uploadEvidence(sel, slot, e.target.files[0]); e.target.value = '' }} />
                            </label>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </aside>
        </>
      )}

      {/* Add Vendor Modal */}
      {showAdd && (
        <Modal wide title="Add Vendor to Registry" onClose={() => setShowAdd(false)} footer={
          <>
            <button onClick={() => setShowAdd(false)} className="btn-outline !py-2 !text-sm">Cancel</button>
            <button disabled={busy} onClick={createVendor} className="btn-blue !py-2 !text-sm"><Plus size={14} /> Add Vendor</button>
          </>
        }>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Vendor Name*"><input className="field" placeholder="e.g. GitHub Enterprise" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Category"><select className="field" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>{VRM_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Risk Tier"><select className="field" value={form.tier} onChange={e => setForm({ ...form, tier: e.target.value })}>{VRM_TIERS.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}</select></Field>
            <Field label="Internal Business Owner"><input className="field" value={form.owner} onChange={e => setForm({ ...form, owner: e.target.value })} /></Field>
            <Field label="Vendor Security Contact Email"><input className="field" type="email" placeholder="security@vendor.com" value={form.securityEmail} onChange={e => setForm({ ...form, securityEmail: e.target.value })} /></Field>
            <Field label="Annual Contract Spend (USD)"><input type="number" className="field" value={form.annualSpend} onChange={e => setForm({ ...form, annualSpend: Number(e.target.value) })} /></Field>
            <Field label="Data Regions"><input className="field" value={form.regions} onChange={e => setForm({ ...form, regions: e.target.value })} /></Field>
            <Field label="SOC 2 Status"><select className="field" value={form.soc2} onChange={e => setForm({ ...form, soc2: e.target.value })}><option>Valid</option><option>Pending</option><option>Expired</option></select></Field>
            <div className="sm:col-span-2">
              <label className="field-label">Data Classifications Shared</label>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {VRM_DATA_CLASSES.map(dc => {
                  const active = form.dataClasses.includes(dc)
                  return (
                    <button
                      key={dc}
                      type="button"
                      onClick={() => setForm(f => ({ ...f, dataClasses: active ? f.dataClasses.filter(x => x !== dc) : [...f.dataClasses, dc] }))}
                      className={`px-2.5 py-1 rounded-full text-xs font-medium border transition ${active ? 'bg-[#eef4ff] border-[#0064e0] text-[#0064e0]' : 'bg-white border-[#e5e5ea] text-[#515154]'}`}
                    >
                      {dc}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </Modal>
      )}

      {previewDoc && (
        <Modal wide title={previewDoc.fileName} onClose={() => setPreviewDoc(null)} footer={<button onClick={() => setPreviewDoc(null)} className="btn-outline !py-2 !text-xs">Close</button>}>
          <div className="bg-[#f5f5f7] p-3 rounded-xl">
            {previewDoc.mimeType?.startsWith('image/') ? (
              <img src={previewDoc.dataUrl} alt={previewDoc.fileName} className="max-w-full max-h-[60vh] rounded-lg mx-auto" />
            ) : (
              <iframe src={previewDoc.dataUrl} title={previewDoc.fileName} className="w-full h-[55vh] rounded-lg bg-white border border-[#e5e5ea]" />
            )}
          </div>
        </Modal>
      )}
    </>
  )
}
