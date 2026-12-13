'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import {
  Check, ChevronLeft, ChevronRight, Plus, RotateCcw, XCircle, CheckCircle2,
  Mail, Pencil, SlidersHorizontal, ExternalLink, Copy, Send, Eye, FileText,
  FolderOpen, ShieldCheck, X,
} from 'lucide-react'
import { Pill, Modal, Field, Empty } from '@/components/scero/ui'
import { VRM_CATEGORIES, VRM_DATA_CLASSES, VRM_INTAKE_LINES, VRM_QUESTIONNAIRE, VRM_REQUIRED_DOCS, VRM_TIERS, DEFAULT_VRM_SETTINGS } from '@/lib/scero/vrmCatalog'

/* 6-Stop S-curve Metro Map for Vendor Intake & Diligence */
const VRM_NODE_POS = {
  1: { x: 130, y: 140, label: ['Intake request'] },
  2: { x: 380, y: 140, label: ['Security', 'questionnaire'] },
  3: { x: 640, y: 140, label: ['SOC 2 & DPA', 'review'] },
  4: { x: 860, y: 235, label: ['Residual risk', 'scoring'], side: 'left' },
  5: { x: 580, y: 340, label: ['CISO & Legal', 'sign-off'] },
  6: { x: 250, y: 340, label: ['Approved & live'] },
}

export function VrmIntakePipelineView({ data, api, reload, isAuditor, openNewIntakeSignal, onClearSignal }) {
  const [subTab, setSubTab] = useState('map') // map | design | board | emails
  const [selectedStop, setSelectedStop] = useState(1)
  const [checkedMap, setCheckedMap] = useState({})
  const [showNew, setShowNew] = useState(false)
  const [editStage, setEditStage] = useState(null)
  const [inspectId, setInspectId] = useState(null)
  const [previewEmail, setPreviewEmail] = useState(null)
  const [busy, setBusy] = useState(false)

  const vrmCfg = data.settings || DEFAULT_VRM_SETTINGS
  const [cfgForm, setCfgForm] = useState({
    senderEmail: vrmCfg.senderEmail || 'support@scero.com',
    senderName: vrmCfg.senderName || 'Scero Security & VRM',
    vrmCcEmail: vrmCfg.vrmCcEmail || 'security-vrm@scero.com',
    questionnaireSlaDays: vrmCfg.questionnaireSlaDays || 5,
    codSlaDays: vrmCfg.codSlaDays || 30,
    autoEmailStop2: vrmCfg.autoEmailStop2 !== false,
    autoPublishSubprocessors: vrmCfg.autoPublishSubprocessors !== false,
  })

  const [form, setForm] = useState({
    vendorName: '', category: VRM_CATEGORIES[0], tier: 'High', businessOwner: 'Elena Rostova',
    securityEmail: '', website: '', annualSpend: 32000, regions: 'US & EU',
    subprocessor: true, dataClasses: ['Customer PII'], justification: '',
  })

  if (openNewIntakeSignal && !showNew) {
    setShowNew(true)
    onClearSignal && onClearSignal()
  }

  const stages = (data.templates || []).slice().sort((a, b) => a.stop - b.stop)
  const activeStage = stages.find(s => s.stop === selectedStop) || stages[0]
  const activeLine = VRM_INTAKE_LINES[activeStage?.line || 'discovery']
  const intakes = data.intakes || []
  const activeIntakes = intakes.filter(i => i.status === 'In Progress')
  const emails = data.emails || []
  const inspectIntake = inspectId ? intakes.find(i => i.id === inspectId) : null

  const countAtStop = (stop) => activeIntakes.filter(i => i.currentStop === stop).length
  const portalUrl = (it) => `/vrm/questionnaire/?ref=${encodeURIComponent(it.id)}&token=${encodeURIComponent(it.portalToken || '')}`

  const copyLink = (rel) => {
    const full = typeof window !== 'undefined' ? `${window.location.origin}${rel}` : rel
    if (typeof navigator !== 'undefined' && navigator.clipboard) navigator.clipboard.writeText(full).catch(() => {})
    toast.success('Vendor assessment link copied', { description: full })
  }

  const createIntake = async () => {
    if (!form.vendorName.trim() || !form.securityEmail.trim()) {
      toast.error('Vendor name and security contact email are required')
      return
    }
    setBusy(true)
    try {
      const it = await api('/vrm/intakes', { method: 'POST', body: JSON.stringify(form) })
      toast.success(`Created intake ${it.id}`, { description: `Advance Stop 1 → Stop 2 to email Security Questionnaire to ${it.securityEmail}` })
      setShowNew(false)
      setForm({ vendorName: '', category: VRM_CATEGORIES[0], tier: 'High', businessOwner: 'Elena Rostova', securityEmail: '', website: '', annualSpend: 32000, regions: 'US & EU', subprocessor: true, dataClasses: ['Customer PII'], justification: '' })
      setSubTab('board')
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const advanceIntake = async (it) => {
    setBusy(true)
    try {
      const upd = await api(`/vrm/intakes/${it.id}/advance`, { method: 'POST', body: JSON.stringify({}) })
      if (upd.status === 'Approved') {
        toast.success(`${it.vendorName} approved & live!`, { description: 'Promoted to Vendor Registry, Compliance Calendar & Trust Center Subprocessors.' })
      } else if (upd.autoEmail?.kind === 'intake_questionnaire') {
        toast.success(`Security Questionnaire emailed to ${it.vendorName}!`, { description: `Sent from ${upd.autoEmail.from} → ${upd.autoEmail.to}` })
      } else {
        toast.success(`${it.vendorName} advanced to Stop ${upd.currentStop}`)
      }
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const loopBack = async (it) => {
    const reason = window.prompt(`Specify remediation / missing artifacts for ${it.vendorName}:`, 'Please upload current SOC 2 Type II report and confirm 72h breach notification SLA.')
    if (reason === null) return
    setBusy(true)
    try {
      await api(`/vrm/intakes/${it.id}/loop-back`, { method: 'POST', body: JSON.stringify({ reason }) })
      toast.warning(`Returned ${it.vendorName} to Stop 2`, { description: `Remediation email sent from support@scero.com → ${it.securityEmail}` })
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const rejectIntake = async (it) => {
    const reason = window.prompt(`Reason for rejecting ${it.vendorName} at Stop ${it.currentStop}:`, 'Unacceptable residual risk / missing SOC 2 & DPA.')
    if (reason === null) return
    setBusy(true)
    try {
      await api(`/vrm/intakes/${it.id}/reject`, { method: 'POST', body: JSON.stringify({ reason }) })
      toast.error(`Vendor intake ${it.id} rejected`)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const resendEmail = async (it) => {
    setBusy(true)
    try {
      const res = await api(`/vrm/intakes/${it.id}/send-email`, { method: 'POST', body: JSON.stringify({}) })
      toast.success('Assessment link emailed', { description: `From ${res.autoEmail?.from || 'support@scero.com'} → ${it.securityEmail}` })
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const saveSettings = async () => {
    setBusy(true)
    try {
      await api('/vrm/settings', { method: 'PUT', body: JSON.stringify(cfgForm) })
      toast.success('VRM automation settings saved')
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  const saveTemplate = async () => {
    if (!editStage) return
    setBusy(true)
    try {
      await api(`/vrm/intakes/templates/${editStage.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          owner: editStage.owner,
          sla: editStage.sla,
          startsWhen: editStage.startsWhen,
          ifStalls: editStage.ifStalls,
          actionItems: String(editStage.actionItemsText || '').split('\n').map(s => s.trim()).filter(Boolean),
          automation: String(editStage.automationText || '').split('\n').map(s => s.trim()).filter(Boolean),
        }),
      })
      toast.success(`Updated Stop ${editStage.stop} template`)
      setEditStage(null)
      await reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-4 flex-wrap mb-5">
        <div>
          <div className="text-xs text-[#86868b] font-medium mb-1">
            Vendor Management <span className="mx-1.5">/</span> <span className="text-[#1d1d1f] font-semibold">VRM Intake Pipeline</span>
          </div>
          <h2 className="text-[1.6rem] font-bold text-[#1d1d1f] tracking-tight leading-tight">6-Stop Vendor Intake Pipeline</h2>
          <p className="text-sm text-[#6e6e73] mt-1 max-w-2xl leading-relaxed">
            Automated third-party diligence from intake to production subprocessor approval. Reaching Stop 2 emails the vendor from <strong className="text-[#1d1d1f]">{vrmCfg.senderEmail || 'support@scero.com'}</strong> with a secure Security Questionnaire &amp; SOC 2 Upload Portal.
          </p>
        </div>
        {!isAuditor && (
          <div className="flex items-center gap-2.5 flex-wrap">
            <button onClick={() => setSubTab('design')} className="btn-outline !py-2 !px-4 !text-xs !rounded-xl">
              <SlidersHorizontal size={13} /> Configure Automation
            </button>
            <button onClick={() => setShowNew(true)} className="btn-blue !py-2 !px-4 !text-xs !rounded-xl">
              <Plus size={14} /> New Vendor Intake
            </button>
          </div>
        )}
      </div>

      {/* Sub-tabs */}
      <div className="inline-flex bg-[#ececed] p-1 rounded-xl gap-1 mb-5 flex-wrap">
        {[
          ['map', 'Pipeline map'],
          ['design', 'Workflow design'],
          ['board', `Active intakes (${activeIntakes.length})`],
          ['emails', `Automated Emails (${emails.length})`],
        ].map(([k, l]) => (
          <button
            key={k}
            onClick={() => setSubTab(k)}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${subTab === k ? 'bg-white text-[#1d1d1f] shadow-sm' : 'text-[#6e6e73] hover:text-[#1d1d1f]'}`}
          >
            {l}
          </button>
        ))}
      </div>

      {/* ===================== SUBTAB 1: 6-STOP METRO MAP ===================== */}
      {subTab === 'map' && activeStage && (
        <div className="space-y-5">
          <div className="flex items-center gap-4 flex-wrap text-xs text-[#515154]">
            {Object.values(VRM_INTAKE_LINES).map(l => (
              <span key={l.id} className="inline-flex items-center gap-1.5 font-medium">
                <span className="w-4 h-1 rounded-full inline-block" style={{ background: l.color }} /> {l.label}
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="w-3 h-3 rounded-full border-[2.5px] border-[#1d1d1f] bg-white inline-block" /> Change of owner
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="w-5 border-t-2 border-dashed border-[#86868b] inline-block" /> Remediation / Reject branch
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-[#e5e5ea] p-4 md:p-6 overflow-x-auto scero-scroll shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <svg viewBox="0 0 1000 420" className="w-full min-w-[740px] h-auto select-none">
              <defs>
                <pattern id="vrmDots" width="22" height="22" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="0.9" fill="#e5e5ea" />
                </pattern>
              </defs>
              <rect x="0" y="0" width="1000" height="420" rx="14" fill="url(#vrmDots)" opacity="0.55" />

              {/* Return loop 3 -> 2 */}
              <path d="M 640 122 C 600 50, 420 50, 380 122" fill="none" stroke="#9ca3af" strokeWidth="2.4" strokeDasharray="6 5" />
              <polygon points="380,122 374,110 387,113" fill="#9ca3af" />
              <text x="510" y="54" textAnchor="middle" fontSize="11.5" fill="#6e6e73" fontWeight="600">No: request remediation (re-emails vendor)</text>

              {/* Reject exit off Stop 4 */}
              <line x1="880" y1="235" x2="940" y2="235" stroke="#dc2626" strokeWidth="2.4" strokeDasharray="6 5" />
              <rect x="940" y="224" width="6" height="22" rx="3" fill="#dc2626" />
              <text x="910" y="225" textAnchor="middle" fontSize="11" fill="#dc2626" fontWeight="700">No</text>
              <text x="942" y="264" textAnchor="middle" fontSize="11.5" fill="#dc2626" fontWeight="700">Rejected</text>

              {/* Reject exit off Stop 5 */}
              <line x1="580" y1="360" x2="580" y2="398" stroke="#dc2626" strokeWidth="2.4" strokeDasharray="6 5" />
              <rect x="569" y="398" width="22" height="6" rx="3" fill="#dc2626" />
              <text x="635" y="405" fontSize="11.5" fill="#dc2626" fontWeight="700">No → Rejected</text>

              {/* Discovery line (Blue): 1 -> 2 */}
              <path d="M 130 140 L 380 140" fill="none" stroke="#0064e0" strokeWidth="8.5" strokeLinecap="round" />
              <text x="132" y="110" fontSize="12" fill="#0064e0" fontWeight="700">Discovery line</text>

              {/* Diligence line (Purple): 2 -> 3 -> curve -> 4 */}
              <path d="M 380 140 L 800 140 Q 860 140 860 198 L 860 235" fill="none" stroke="#7c3aed" strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round" />
              <text x="640" y="110" fontSize="12" fill="#7c3aed" fontWeight="700">Diligence line</text>

              {/* Approval line (Green): 4 -> curve -> 5 -> 6 */}
              <path d="M 860 235 L 860 290 Q 860 340 806 340 L 250 340" fill="none" stroke="#1a7f4b" strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round" />
              <text x="340" y="310" fontSize="12" fill="#1a7f4b" fontWeight="700">Approval line</text>

              {stages.map(st => {
                const pos = VRM_NODE_POS[st.stop]
                if (!pos) return null
                const color = VRM_INTAKE_LINES[st.line]?.color || '#0064e0'
                const isSel = selectedStop === st.stop
                const count = countAtStop(st.stop)
                const r = isSel ? 20 : st.changeOfOwner ? 18 : 16
                return (
                  <g key={st.stop} onClick={() => setSelectedStop(st.stop)} className="cursor-pointer">
                    {isSel && <circle cx={pos.x} cy={pos.y} r="27" fill={color} opacity="0.18" />}
                    <circle cx={pos.x} cy={pos.y} r={r} fill={isSel ? color : '#ffffff'} stroke={st.changeOfOwner && !isSel ? '#1d1d1f' : color} strokeWidth={st.changeOfOwner ? 3.5 : 3} />
                    <text x={pos.x} y={pos.y + 4.5} textAnchor="middle" fontSize="13" fontWeight="700" fill={isSel ? '#ffffff' : '#1d1d1f'}>{st.stop}</text>
                    {count > 0 && (
                      <g>
                        <circle cx={pos.x + 17} cy={pos.y - 16} r="9.5" fill="#ee6b1f" stroke="#ffffff" strokeWidth="2" />
                        <text x={pos.x + 17} y={pos.y - 12.5} textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#ffffff">{count}</text>
                      </g>
                    )}
                    {pos.side === 'left' ? pos.label.map((txt, idx) => (
                      <text key={idx} x={pos.x - 28} y={pos.y + idx * 15} textAnchor="end" fontSize="12.5" fontWeight={isSel ? '700' : '600'} fill={isSel ? color : '#1d1d1f'}>{txt}</text>
                    )) : pos.label.map((txt, idx) => (
                      <text key={idx} x={pos.x} y={pos.y + 36 + idx * 15} textAnchor="middle" fontSize="12.5" fontWeight={isSel ? '700' : '600'} fill={isSel ? color : '#1d1d1f'}>{txt}</text>
                    ))}
                  </g>
                )
              })}
            </svg>
          </div>

          {/* Station Inspector Card */}
          <div className="bg-white rounded-2xl border border-[#e5e5ea] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <div className="flex items-start justify-between gap-4 flex-wrap mb-4">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0" style={{ background: activeLine.color }}>{activeStage.stop}</div>
                <div>
                  <div className="text-xs text-[#6e6e73] font-medium">{activeLine.label} · stop {activeStage.stop} of 6</div>
                  <h3 className="text-lg font-bold text-[#1d1d1f]">{activeStage.title}</h3>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="status-pill pill-blue">{activeStage.owner}</span>
                <span className="chip">{activeStage.sla}</span>
                {activeStage.changeOfOwner && <span className="status-pill pill-amber">Owner Hand-off</span>}
              </div>
            </div>

            <div className="text-sm text-[#424245] mb-4">
              <strong className="text-[#1d1d1f]">Starts when:</strong> {activeStage.startsWhen}
            </div>

            <div className="grid md:grid-cols-12 gap-5 p-5 rounded-2xl bg-[#f7f8fa] border border-[#ececed]">
              <div className="md:col-span-5">
                <div className="text-xs font-bold text-[#0064e0] mb-2.5">Action items</div>
                <div className="space-y-2.5">
                  {(activeStage.actionItems || []).map((item, idx) => {
                    const checked = !!checkedMap[`${activeStage.stop}-${idx}`]
                    return (
                      <label key={idx} className="flex items-start gap-2.5 text-sm text-[#1d1d1f] cursor-pointer">
                        <input type="checkbox" checked={checked} onChange={() => setCheckedMap(m => ({ ...m, [`${activeStage.stop}-${idx}`]: !checked }))} className="mt-1 accent-[#0064e0] w-4 h-4 rounded" />
                        <span className={checked ? 'line-through text-[#86868b]' : ''}>{item}</span>
                      </label>
                    )
                  })}
                </div>
              </div>
              <div className="md:col-span-5">
                <div className="text-xs font-bold text-[#1a7f4b] mb-2.5">Automation</div>
                <div className="space-y-2.5">
                  {(activeStage.automation || []).map((auto, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-sm text-[#424245]">
                      <Check size={15} className="text-[#1a7f4b] shrink-0 mt-0.5" />
                      <span>{auto}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="md:col-span-2">
                <div className="text-xs font-bold text-[#515154] mb-2.5">Controls</div>
                <div className="flex flex-wrap gap-1.5">
                  {(activeStage.controls || []).map(c => (
                    <span key={c} className={`fw-badge ${c.startsWith('SOC') ? 'fw-soc' : c.startsWith('ISO') ? 'fw-iso' : 'fw-nist'}`}>{c}</span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 px-4 py-3 rounded-xl bg-[#fef8ed] border border-[#f5dfa8] text-xs text-[#7a4b00]">
              <strong className="text-[#b76e00]">If it stalls:</strong> {activeStage.ifStalls}
            </div>

            <div className="mt-5 pt-4 border-t border-[#f0f0f2] flex items-center justify-between">
              <button disabled={selectedStop <= 1} onClick={() => setSelectedStop(s => Math.max(1, s - 1))} className="btn-outline !py-2 !px-4 !text-xs !rounded-xl disabled:opacity-40"><ChevronLeft size={14} /> Previous stop</button>
              <span className="text-xs text-[#86868b]">Stop {selectedStop} of 6</span>
              <button disabled={selectedStop >= 6} onClick={() => setSelectedStop(s => Math.min(6, s + 1))} className="btn-blue !py-2 !px-4 !text-xs !rounded-xl disabled:opacity-40">Next stop <ChevronRight size={14} /></button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== SUBTAB 2: WORKFLOW DESIGN & AUTOMATION SETTINGS ===================== */}
      {subTab === 'design' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-[#e5e5ea] p-6">
            <div className="flex items-start justify-between gap-4 flex-wrap mb-4">
              <div>
                <h3 className="text-base font-bold text-[#1d1d1f] flex items-center gap-2"><Mail size={16} className="text-[#0064e0]" /> Automated VRM Email &amp; Trust Sync Settings</h3>
                <p className="text-xs text-[#6e6e73] mt-0.5">Configure outbound questionnaire emails (`support@scero.com`), review SLAs, and automatic Trust Center subprocessor publishing.</p>
              </div>
              {!isAuditor && (
                <button disabled={busy} onClick={saveSettings} className="btn-blue !py-2 !px-4 !text-xs"><CheckCircle2 size={13} /> Save Settings</button>
              )}
            </div>
            <div className="grid md:grid-cols-3 gap-3">
              <Field label="Automated Sender Email"><input className="field" value={cfgForm.senderEmail} onChange={e => setCfgForm({ ...cfgForm, senderEmail: e.target.value })} disabled={isAuditor} /></Field>
              <Field label="Security / VRM CC Email"><input className="field" value={cfgForm.vrmCcEmail} onChange={e => setCfgForm({ ...cfgForm, vrmCcEmail: e.target.value })} disabled={isAuditor} /></Field>
              <Field label="Questionnaire SLA (Days)"><input type="number" className="field" value={cfgForm.questionnaireSlaDays} onChange={e => setCfgForm({ ...cfgForm, questionnaireSlaDays: Number(e.target.value) })} disabled={isAuditor} /></Field>
              <Field label="CoD Destruction SLA (Days)"><input type="number" className="field" value={cfgForm.codSlaDays} onChange={e => setCfgForm({ ...cfgForm, codSlaDays: Number(e.target.value) })} disabled={isAuditor} /></Field>
              <div className="md:col-span-2 flex flex-col justify-center gap-2 pt-3">
                <label className="flex items-center gap-2 text-xs text-[#1d1d1f] cursor-pointer">
                  <input type="checkbox" checked={cfgForm.autoEmailStop2} onChange={e => setCfgForm({ ...cfgForm, autoEmailStop2: e.target.checked })} disabled={isAuditor} className="accent-[#0064e0]" />
                  Auto-email vendor Security Questionnaire from support@scero.com at Stop 2
                </label>
                <label className="flex items-center gap-2 text-xs text-[#1d1d1f] cursor-pointer">
                  <input type="checkbox" checked={cfgForm.autoPublishSubprocessors} onChange={e => setCfgForm({ ...cfgForm, autoPublishSubprocessors: e.target.checked })} disabled={isAuditor} className="accent-[#0064e0]" />
                  Auto-publish approved subprocessors to Public Trust Center at Stop 6
                </label>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {stages.map(st => {
              const ln = VRM_INTAKE_LINES[st.line]
              return (
                <div key={st.id} className="bg-white rounded-2xl border border-[#e5e5ea] p-4 flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0" style={{ background: ln.color }}>{st.stop}</div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-[#1d1d1f]">{st.title}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: ln.light, color: ln.color }}>{ln.label}</span>
                        <span className="chip">{st.owner}</span>
                        <span className="chip">SLA: {st.sla}</span>
                      </div>
                      <div className="text-xs text-[#6e6e73] mt-1">{st.startsWhen}</div>
                    </div>
                  </div>
                  {!isAuditor && (
                    <button onClick={() => setEditStage({ ...st, actionItemsText: (st.actionItems || []).join('\n'), automationText: (st.automation || []).join('\n') })} className="btn-outline !py-1.5 !px-3 !text-xs">
                      <Pencil size={12} /> Configure
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ===================== SUBTAB 3: ACTIVE INTAKES BOARD ===================== */}
      {subTab === 'board' && (
        <div className="space-y-4">
          {!intakes.length ? (
            <Empty text="No vendor intakes yet. Click 'New Vendor Intake' to start a 6-stop diligence flow." />
          ) : intakes.map(it => {
            const st = stages.find(s => s.stop === it.currentStop) || stages[0]
            const ln = VRM_INTAKE_LINES[st?.line || 'discovery']
            return (
              <div key={it.id} className="bg-white rounded-2xl border border-[#e5e5ea] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
                <div className="flex items-start justify-between gap-4 flex-wrap pb-4 border-b border-[#f0f0f2]">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs text-[#0064e0] font-bold">{it.id}</span>
                      <Pill status={it.status} />
                      <Pill status={it.tier} />
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full" style={{ background: ln.light, color: ln.color }}>
                        Stop {it.currentStop}/6 · {st?.title}
                      </span>
                      {it.questionnaireScore > 0 && <span className="status-pill pill-green">Score: {it.questionnaireScore}%</span>}
                    </div>
                    <h3 className="text-base font-bold text-[#1d1d1f] mt-1.5">{it.vendorName} · <span className="font-medium text-[#515154]">{it.category}</span></h3>
                    <div className="text-xs text-[#86868b] mt-0.5">
                      Security Contact: <strong className="text-[#1d1d1f]">{it.securityEmail}</strong> · Owner: {it.businessOwner} · Spend: ${Number(it.annualSpend || 0).toLocaleString()}/yr
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button onClick={() => setInspectId(it.id)} className="btn-outline !py-1.5 !px-3 !text-xs">
                      <FolderOpen size={13} className="text-[#0064e0]" /> Questionnaire &amp; Vault ({(it.documents || []).length})
                    </button>
                    {!isAuditor && it.status === 'In Progress' && (
                      <>
                        {it.currentStop === 2 && (
                          <button disabled={busy} onClick={() => resendEmail(it)} className="btn-outline !py-1.5 !px-3 !text-xs"><Mail size={13} className="text-[#0064e0]" /> Email Vendor</button>
                        )}
                        {it.currentStop === 3 && (
                          <button disabled={busy} onClick={() => loopBack(it)} className="btn-outline !py-1.5 !px-3 !text-xs !text-[#b76e00]"><RotateCcw size={13} /> Request Remediation</button>
                        )}
                        {(it.currentStop === 4 || it.currentStop === 5) && (
                          <button disabled={busy} onClick={() => rejectIntake(it)} className="btn-outline !py-1.5 !px-3 !text-xs !text-[#c0392b]"><XCircle size={13} /> Reject Vendor</button>
                        )}
                        <button disabled={busy} onClick={() => advanceIntake(it)} className="btn-blue !py-1.5 !px-3.5 !text-xs">
                          <CheckCircle2 size={13} />
                          {it.currentStop >= 6 ? 'Approve & Publish Vendor' : it.currentStop === 1 ? 'Send Questionnaire (Stop 2) →' : `Complete Stop ${it.currentStop} →`}
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Quick Portal & Artifact Bar */}
                <div className="mt-3 p-3 rounded-xl bg-[#f7f8fa] border border-[#ececed] flex items-center justify-between gap-3 flex-wrap text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-[#1d1d1f]">Evidence Artifacts:</span>
                    {(it.documents || []).length ? it.documents.map(d => (
                      <span key={d.id} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-[#e5e5ea] text-[11px]">
                        <FileText size={11} className="text-[#0064e0]" /> {d.slotLabel}
                      </span>
                    )) : <span className="text-[#86868b]">Awaiting vendor evidence submission</span>}
                  </div>
                  <a href={portalUrl(it)} target="_blank" rel="noopener noreferrer" className="text-[#0064e0] font-semibold hover:underline inline-flex items-center gap-1">
                    Open External Vendor Portal <ExternalLink size={11} />
                  </a>
                </div>

                {/* 6-Stop Progress Bar */}
                <div className="mt-4 flex items-center gap-1.5">
                  {stages.map(s => {
                    const done = it.completedStops?.includes(s.stop) || it.status === 'Approved'
                    const current = it.currentStop === s.stop && it.status === 'In Progress'
                    const c = VRM_INTAKE_LINES[s.line].color
                    return (
                      <button key={s.stop} onClick={() => { setSelectedStop(s.stop); setSubTab('map') }} className="flex-1 flex flex-col items-center gap-1">
                        <div className="w-full h-2 rounded-full" style={{ background: done || current ? c : '#ececed', opacity: current ? 0.55 : 1 }} />
                        <span className={`text-[10px] font-semibold ${current ? 'text-[#1d1d1f]' : 'text-[#86868b]'}`}>{s.stop}. {s.title}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ===================== SUBTAB 4: AUTOMATED VRM EMAILS OUTBOX ===================== */}
      {subTab === 'emails' && (
        <div className="space-y-3">
          {!emails.length ? <Empty text="No automated VRM emails dispatched yet." /> : emails.map(em => (
            <div key={em.id} className="bg-white rounded-2xl border border-[#e5e5ea] p-4 flex items-start justify-between gap-4 flex-wrap">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="status-pill pill-blue">{em.kind.replace(/_/g, ' ')}</span>
                  <span className="font-mono text-[11px] text-[#0064e0] font-semibold">{em.refId}</span>
                  <span className="status-pill pill-green">{em.status}</span>
                  <span className="text-[11px] text-[#86868b]">{new Date(em.sentAt).toLocaleString()}</span>
                </div>
                <div className="text-sm font-bold text-[#1d1d1f] mt-1">{em.subject}</div>
                <div className="text-xs text-[#6e6e73] mt-0.5 space-x-3">
                  <span><strong>From:</strong> {em.from}</span>
                  <span><strong>To:</strong> {em.to}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setPreviewEmail(em)} className="btn-outline !py-1.5 !px-3 !text-xs"><Eye size={12} /> View Email</button>
                {em.actionUrl && (
                  <a href={em.actionUrl} target="_blank" rel="noopener noreferrer" className="btn-blue !py-1.5 !px-3 !text-xs">
                    Open Portal <ExternalLink size={12} />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SLIDE-OVER INSPECTOR: QUESTIONNAIRE ANSWERS & EVIDENCE VAULT */}
      {inspectIntake && (
        <>
          <div className="drill-overlay" onClick={() => setInspectId(null)} />
          <aside className="drill-panel scero-scroll !max-w-2xl">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-[#e5e5ea] sticky top-0 bg-white/95 backdrop-blur z-10">
              <div className="w-9 h-9 rounded-xl grad-teal flex items-center justify-center shrink-0"><ShieldCheck size={16} className="text-white" /></div>
              <div className="min-w-0">
                <div className="text-[10px] uppercase text-[#86868b] font-semibold">{inspectIntake.id} · Stop {inspectIntake.currentStop}/6</div>
                <div className="font-bold text-[#1d1d1f] truncate">{inspectIntake.vendorName} — Diligence Dossier</div>
              </div>
              <button onClick={() => setInspectId(null)} className="ml-auto text-[#86868b] hover:text-[#1d1d1f]"><X size={18} /></button>
            </div>
            <div className="p-5 space-y-5">
              <div className="p-4 rounded-2xl bg-[#eef4ff] border border-[#c6dcf7] space-y-2">
                <div className="text-xs font-bold text-[#0064e0]">External Vendor Assessment Link (from {vrmCfg.senderEmail || 'support@scero.com'})</div>
                <div className="text-xs text-[#424245]">Sent to <strong>{inspectIntake.securityEmail}</strong> · Valid until {inspectIntake.linkExpiresAt}</div>
                <div className="flex items-center gap-2 flex-wrap pt-1">
                  <a href={portalUrl(inspectIntake)} target="_blank" rel="noopener noreferrer" className="btn-blue !py-1.5 !px-3 !text-xs"><ExternalLink size={12} /> Open Vendor Questionnaire Portal</a>
                  <button onClick={() => copyLink(portalUrl(inspectIntake))} className="btn-outline !py-1.5 !px-3 !text-xs bg-white"><Copy size={12} /> Copy Link</button>
                  {!isAuditor && <button disabled={busy} onClick={() => resendEmail(inspectIntake)} className="btn-outline !py-1.5 !px-3 !text-xs bg-white"><Send size={12} /> Email Link</button>}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#515154]">10-Control SIG-Lite Questionnaire Responses</h4>
                  <span className="status-pill pill-green">Score: {inspectIntake.questionnaireScore || 0}%</span>
                </div>
                <div className="space-y-2">
                  {VRM_QUESTIONNAIRE.map((q, idx) => {
                    const ans = inspectIntake.answers?.[q.id]
                    return (
                      <div key={q.id} className="p-3 rounded-xl bg-white border border-[#e5e5ea]">
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-xs font-medium text-[#1d1d1f]"><span className="text-[#86868b] mr-1">{idx + 1}.</span>{q.text}</div>
                          <span className={`status-pill shrink-0 ${ans?.answer === 'Yes' ? 'pill-green' : ans?.answer === 'Partial' ? 'pill-amber' : ans?.answer === 'No' ? 'pill-red' : 'pill-blue'}`}>
                            {ans?.answer || 'Pending'}
                          </span>
                        </div>
                        {ans?.note && <div className="text-[11px] text-[#6e6e73] mt-1">{ans.note}</div>}
                      </div>
                    )
                  })}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#515154] mb-2">Uploaded Compliance Evidence ({(inspectIntake.documents || []).length})</h4>
                <div className="space-y-2">
                  {VRM_REQUIRED_DOCS.map(slot => {
                    const doc = (inspectIntake.documents || []).find(d => d.slotId === slot.id)
                    return (
                      <div key={slot.id} className="p-3 rounded-xl bg-white border border-[#e5e5ea] flex items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-[#1d1d1f]">{slot.label}</div>
                          <div className="text-[11px] text-[#6e6e73]">{doc ? `${doc.fileName} · SHA-256 ${(doc.sha256 || '').slice(0, 14)}…` : 'Not uploaded yet'}</div>
                        </div>
                        <span className={`status-pill ${doc ? 'pill-green' : 'pill-amber'}`}>{doc ? doc.status : 'Awaiting'}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </aside>
        </>
      )}

      {/* NEW INTAKE MODAL */}
      {showNew && (
        <Modal wide title="New Vendor Intake Request · Stop 1 of 6" onClose={() => setShowNew(false)} footer={
          <>
            <button onClick={() => setShowNew(false)} className="btn-outline !py-2 !text-sm">Cancel</button>
            <button disabled={busy} onClick={createIntake} className="btn-blue !py-2 !text-sm"><Plus size={14} /> Create Intake Reference</button>
          </>
        }>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Vendor Name*"><input className="field" placeholder="e.g. MongoDB Atlas" value={form.vendorName} onChange={e => setForm({ ...form, vendorName: e.target.value })} /></Field>
            <Field label="Vendor Security Contact Email*"><input className="field" type="email" placeholder="security@vendor.com" value={form.securityEmail} onChange={e => setForm({ ...form, securityEmail: e.target.value })} /></Field>
            <Field label="Category"><select className="field" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>{VRM_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Preliminary Risk Tier"><select className="field" value={form.tier} onChange={e => setForm({ ...form, tier: e.target.value })}>{VRM_TIERS.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}</select></Field>
            <Field label="Business Owner"><input className="field" value={form.businessOwner} onChange={e => setForm({ ...form, businessOwner: e.target.value })} /></Field>
            <Field label="Estimated Annual Spend (USD)"><input type="number" className="field" value={form.annualSpend} onChange={e => setForm({ ...form, annualSpend: Number(e.target.value) })} /></Field>
            <Field label="Data Hosting Regions"><input className="field" value={form.regions} onChange={e => setForm({ ...form, regions: e.target.value })} /></Field>
            <Field label="Trust Portal / Website"><input className="field" placeholder="https://trust.vendor.com" value={form.website} onChange={e => setForm({ ...form, website: e.target.value })} /></Field>
            <div className="sm:col-span-2">
              <label className="field-label">Data Classifications Shared</label>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {VRM_DATA_CLASSES.map(dc => {
                  const active = form.dataClasses.includes(dc)
                  return (
                    <button key={dc} type="button" onClick={() => setForm(f => ({ ...f, dataClasses: active ? f.dataClasses.filter(x => x !== dc) : [...f.dataClasses, dc] }))}
                      className={`px-2.5 py-1 rounded-full text-xs font-medium border transition ${active ? 'bg-[#eef4ff] border-[#0064e0] text-[#0064e0]' : 'bg-white border-[#e5e5ea] text-[#515154]'}`}>
                      {dc}
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="sm:col-span-2">
              <Field label="Business Justification"><textarea className="field !h-20 resize-none" placeholder="Describe business need and systems integrated…" value={form.justification} onChange={e => setForm({ ...form, justification: e.target.value })} /></Field>
            </div>
          </div>
        </Modal>
      )}

      {/* EMAIL PREVIEW MODAL */}
      {previewEmail && (
        <Modal wide title={`Automated VRM Email · ${previewEmail.id}`} onClose={() => setPreviewEmail(null)} footer={
          <>
            {previewEmail.actionUrl && <a href={previewEmail.actionUrl} target="_blank" rel="noopener noreferrer" className="btn-blue !py-2 !text-xs">{previewEmail.actionLabel || 'Open Portal'} <ExternalLink size={12} /></a>}
            <button onClick={() => setPreviewEmail(null)} className="btn-outline !py-2 !text-xs">Close</button>
          </>
        }>
          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[#f7f8fa] border border-[#e5e5ea] space-y-1">
              <div><strong>From:</strong> <span className="text-[#0064e0] font-semibold">{previewEmail.from}</span></div>
              <div><strong>To:</strong> {previewEmail.to}</div>
              <div><strong>Subject:</strong> {previewEmail.subject}</div>
            </div>
            <pre className="p-4 rounded-xl bg-white border border-[#e5e5ea] whitespace-pre-wrap font-sans text-xs text-[#1d1d1f] leading-relaxed">{previewEmail.body}</pre>
          </div>
        </Modal>
      )}

      {/* EDIT STAGE TEMPLATE MODAL */}
      {editStage && (
        <Modal wide title={`Configure Stop ${editStage.stop}: ${editStage.title}`} onClose={() => setEditStage(null)} footer={
          <>
            <button onClick={() => setEditStage(null)} className="btn-outline !py-2 !text-sm">Cancel</button>
            <button disabled={busy} onClick={saveTemplate} className="btn-blue !py-2 !text-sm">Save Template</button>
          </>
        }>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Owner"><input className="field" value={editStage.owner} onChange={e => setEditStage({ ...editStage, owner: e.target.value })} /></Field>
              <Field label="SLA"><input className="field" value={editStage.sla} onChange={e => setEditStage({ ...editStage, sla: e.target.value })} /></Field>
            </div>
            <Field label="Starts When"><input className="field" value={editStage.startsWhen} onChange={e => setEditStage({ ...editStage, startsWhen: e.target.value })} /></Field>
            <Field label="Action Items (one per line)"><textarea className="field !h-24 resize-none" value={editStage.actionItemsText} onChange={e => setEditStage({ ...editStage, actionItemsText: e.target.value })} /></Field>
            <Field label="Automation Rules (one per line)"><textarea className="field !h-24 resize-none" value={editStage.automationText} onChange={e => setEditStage({ ...editStage, automationText: e.target.value })} /></Field>
            <Field label="If It Stalls"><input className="field" value={editStage.ifStalls} onChange={e => setEditStage({ ...editStage, ifStalls: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
    </div>
  )
}
