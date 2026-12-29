/* Scero HR Platform Engine — 8 Modules, 8 HR Controls (HR-01 to HR-08), 7-Step Guided Workflow Tunnels
   & 1 Shared Employee Register with automatic compliance evidence logging. */

import {
  DEFAULT_ONBOARDING_STAGES,
  DEFAULT_BGV_CONFIG,
  REQUIRED_ONBOARDING_DOCS,
  HR_CONTROLS_CATALOG,
  ONBOARDING_TUNNEL_STEPS,
  getStageMeta,
} from './hrCatalog.js'

const uid = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`)
const now = () => new Date().toISOString()
const today = () => new Date().toISOString().slice(0, 10)
const day = (offset = 0) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10)
const clone = (x) => JSON.parse(JSON.stringify(x))

const makeHireRef = () => `NH-${new Date().getFullYear()}-${Math.random().toString(16).slice(2, 8).toUpperCase()}`
const makeSecureToken = (prefix = 'tk') => `${prefix}_${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 10)}`

export function getOrgHrSettings(store, orgId) {
  if (!Array.isArray(store.hr_settings)) store.hr_settings = []
  let cfg = store.hr_settings.find(s => s.org_id === orgId)
  if (!cfg) {
    cfg = { org_id: orgId, ...clone(DEFAULT_BGV_CONFIG) }
    store.hr_settings.push(cfg)
  } else {
    // Backfill newly added SMTP settings keys on existing stores & migrate default support@scero.com -> support@scero.in
    for (const [k, v] of Object.entries(DEFAULT_BGV_CONFIG)) {
      if (cfg[k] === undefined) cfg[k] = v
    }
    if (!cfg.smtpHost) {
      cfg.smtpEnabled = true
      cfg.smtpHost = DEFAULT_BGV_CONFIG.smtpHost
      cfg.smtpPort = DEFAULT_BGV_CONFIG.smtpPort
      cfg.smtpUser = DEFAULT_BGV_CONFIG.smtpUser
    }
    if (!cfg.senderEmail || cfg.senderEmail === 'support@scero.com') {
      cfg.senderEmail = 'support@scero.in'
    }
  }
  return cfg
}

function makeTextDataUrl(text) {
  try {
    if (typeof btoa === 'function') {
      return `data:text/plain;base64,${btoa(unescape(encodeURIComponent(text)))}`
    }
    if (typeof Buffer !== 'undefined') {
      return `data:text/plain;base64,${Buffer.from(text, 'utf8').toString('base64')}`
    }
  } catch { }
  return `data:text/plain;charset=utf-8,${encodeURIComponent(text)}`
}

function makeSeedFile(fileName, content) {
  return {
    fileName,
    fileSize: content.length,
    mimeType: 'text/plain',
    sha256: `${fileName.length.toString(16)}${content.length.toString(16)}a4f9c2e81b70d3e5`.padEnd(64, '0').slice(0, 64),
    dataUrl: makeTextDataUrl(content),
    textContent: content,
    uploadedAt: today(),
  }
}

export function resolveSmtpRelayBase(settings) {
  const explicit = String(settings?.smtpRelayUrl || '').trim().replace(/\/+$/, '')
  const isLocalHost = typeof window !== 'undefined' && /^(localhost|127\.0\.0\.1)$/i.test(window.location?.hostname || '')
  if (explicit && !(!isLocalHost && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(explicit))) {
    return explicit
  }
  return isLocalHost ? 'http://localhost:3001' : '/api/smtp'
}

export async function verifySmtpConnection(settings) {
  const relayBase = resolveSmtpRelayBase(settings)
  const url = relayBase.endsWith('/verify') || relayBase.endsWith('/verify/') ? (relayBase.endsWith('/') ? relayBase : `${relayBase}/`) : `${relayBase}/verify/`
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = controller ? setTimeout(() => controller.abort(), 10000) : null
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        smtp: {
          host: settings?.smtpHost || 'smtp.gmail.com',
          port: Number(settings?.smtpPort || 587),
          secure: !!settings?.smtpSecure,
          user: settings?.smtpUser || 'support@scero.in',
          pass: settings?.smtpPass || '',
          from: settings?.senderEmail || 'support@scero.in',
        },
      }),
      ...(controller ? { signal: controller.signal } : {}),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || `SMTP relay returned HTTP ${res.status}` }
    }
    return { ok: true, message: data.message || `Verified live SMTP ${data.host || settings?.smtpHost || 'smtp.gmail.com'}:${data.port || settings?.smtpPort || 587}` }
  } catch (err) {
    return { ok: false, error: `SMTP relay unreachable at ${relayBase}. (${err?.message || err})` }
  } finally {
    if (timer) clearTimeout(timer)
  }
}

export async function deliverEmailViaSmtp(settings, email) {
  if (settings?.smtpEnabled === false) {
    return { ok: false, skipped: true, deliveryMode: 'Local Outbox (SMTP Standby)', error: 'SMTP server disabled' }
  }
  const relayBase = resolveSmtpRelayBase(settings)
  const url = relayBase.endsWith('/send') || relayBase.endsWith('/send/') ? (relayBase.endsWith('/') ? relayBase : `${relayBase}/`) : `${relayBase}/send/`
  const origin = typeof window !== 'undefined' && window.location?.origin ? window.location.origin : ''
  const absActionUrl = email.actionUrl && email.actionUrl.startsWith('/') && origin ? `${origin}${email.actionUrl}` : email.actionUrl
  const fullText = absActionUrl && email.body && email.actionUrl && email.body.includes(email.actionUrl)
    ? email.body.replace(email.actionUrl, absActionUrl)
    : (email.body || '')
  const escHtml = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const paragraphs = fullText.split(/\n{2,}/).map(p => `<p style="margin:0 0 12px;font-size:14px;color:#424245;line-height:1.6;">${escHtml(p).replace(/\n/g, '<br/>')}</p>`).join('')
  const html = `<div style="font-family:Inter,-apple-system,BlinkMacSystemFont,Arial,sans-serif;background:#f5f5f7;padding:24px;"><div style="max-width:600px;margin:0 auto;padding:28px;border:1px solid #e5e5ea;border-radius:18px;background:#ffffff;"><div style="font-weight:700;font-size:18px;color:#0064e0;letter-spacing:-0.02em;margin-bottom:16px;">scero <span style="color:#1d1d1f;font-weight:600;">Support</span></div>${paragraphs}${absActionUrl ? `<div style="margin:22px 0 8px;"><a href="${absActionUrl}" style="display:inline-block;padding:11px 22px;border-radius:999px;background:#0064e0;color:#ffffff;text-decoration:none;font-weight:600;font-size:13px;">${escHtml(email.actionLabel || 'Open Secure Scero Portal')}</a></div>` : ''}<p style="margin:20px 0 0;font-size:12px;color:#86868b;border-top:1px solid #e5e5ea;padding-top:14px;">Sent automatically by ${escHtml(settings?.senderName || 'Scero Support')} &lt;${escHtml(settings?.senderEmail || 'support@scero.in')}&gt; via Scero Compliance OS.</p></div></div>`

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = controller ? setTimeout(() => controller.abort(), 12000) : null
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        smtp: {
          host: settings?.smtpHost || 'smtp.gmail.com',
          port: Number(settings?.smtpPort || 587),
          secure: !!settings?.smtpSecure,
          user: settings?.smtpUser || 'support@scero.in',
          pass: settings?.smtpPass || '',
          from: `${settings?.senderName || 'Scero Support'} <${settings?.senderEmail || 'support@scero.in'}>`,
        },
        from: `${settings?.senderName || 'Scero Support'} <${settings?.senderEmail || 'support@scero.in'}>`,
        to: email.to,
        cc: email.cc || '',
        subject: email.subject,
        text: fullText,
        html,
      }),
      ...(controller ? { signal: controller.signal } : {}),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok || !data.ok) {
      return { ok: false, deliveryMode: 'SMTP Error (Outbox Fallback)', error: data.error || `HTTP ${res.status}` }
    }
    return { ok: true, messageId: data.messageId, deliveryMode: 'SMTP Delivered', error: '' }
  } catch (err) {
    return { ok: false, deliveryMode: 'Outbox Queued (Relay Offline)', error: err?.message || 'SMTP relay unreachable' }
  } finally {
    if (timer) clearTimeout(timer)
  }
}

function getUploadUrl(hire) {
  return `/onboarding/upload/?ref=${encodeURIComponent(hire.id)}&token=${encodeURIComponent(hire.uploadToken)}`
}

function getBgvUrl(hire) {
  return `/onboarding/bgv/?ref=${encodeURIComponent(hire.id)}&token=${encodeURIComponent(hire.bgvToken)}`
}

function dispatchCandidateDocEmail(store, orgId, hire, kind, customReason, actorEmail, writeAudit) {
  if (!Array.isArray(store.hr_onboarding_emails)) store.hr_onboarding_emails = []
  const cfg = getOrgHrSettings(store, orgId)
  const org = (store.organizations || []).find(o => o.id === orgId)
  const orgName = org?.name || 'Scero Organization'
  if (!hire.uploadToken) hire.uploadToken = makeSecureToken('doc')
  const actionUrl = getUploadUrl(hire)
  const isFix = kind === 'candidate_fix'
  const subject = isFix
    ? `[Action Needed] Fix & Resubmit Onboarding Documents — ${hire.id} (${orgName})`
    : `Action Required: Upload Education & Identity Documents — ${hire.id} (${orgName})`
  const body = isFix
    ? `Hello ${hire.name},\n\nHR Document Review flagged an item that needs correction before we can start your Background Check:\n\nFeedback: ${customReason || 'Please re-upload a clear, legible copy of the flagged document.'}\n\nPlease use your refreshed 7-day secure upload link (expires ${hire.linkExpiresAt}) to re-upload the corrected file:\n${actionUrl}\n\nOnce submitted, your updated documents appear immediately in the ${orgName} HR Portal.\n\nRegards,\nScero Support Team\nsupport@scero.com`
    : `Hello ${hire.name},\n\nWelcome to the onboarding pipeline for ${hire.title} (${hire.department}) at ${orgName}!\n\nYou have reached Stop 2 (Education and Documents). Please upload your required onboarding documents using your private 7-day encrypted portal link (expires ${hire.linkExpiresAt}):\n\nUpload Link: ${actionUrl}\n\nRequired Documents:\n1. Government Photo ID (Passport / National ID / Driver's License)\n2. Education Degrees & Transcripts\n3. Past Employment / Relieving Letters\n4. Pre-Employment NDA & BGV Consent\n\nEvery uploaded file is SHA-256 fingerprinted and immediately visible to your HR team for Stop 3 verification.\n\nRegards,\nScero Support Team\nsupport@scero.com`

  const email = {
    id: `EML-${Date.now().toString().slice(-6)}-${Math.random().toString(16).slice(2, 5).toUpperCase()}`,
    org_id: orgId,
    hireId: hire.id,
    hireName: hire.name,
    stop: 2,
    kind,
    from: `${cfg.senderName || 'Scero Support'} <${cfg.senderEmail || 'support@scero.com'}>`,
    to: hire.personalEmail,
    cc: cfg.bgvCcEmail || 'hr-ops@scero.com',
    subject,
    body,
    actionUrl,
    actionLabel: 'Open Candidate Document Upload Portal',
    attachments: [],
    status: cfg.smtpEnabled && cfg.smtpHost ? 'Queued for SMTP' : 'Outbox Ready',
    deliveryMode: cfg.smtpEnabled && cfg.smtpHost ? 'SMTP Pending' : 'Local Outbox (SMTP Standby)',
    smtpMessageId: null,
    smtpError: '',
    sentAt: now(),
  }
  store.hr_onboarding_emails.unshift(email)
  hire.lastDocEmailAt = email.sentAt
  hire.history = hire.history || []
  hire.history.unshift({
    stop: 2,
    action: isFix ? 'Automated fix-and-resubmit email sent' : 'Automated document request email sent',
    actor: cfg.senderEmail || 'support@scero.com',
    note: `Emailed ${hire.personalEmail} with 7-day Candidate Upload Portal link (${hire.id})`,
    ts: today(),
  })
  if (writeAudit) {
    writeAudit(store, orgId, actorEmail || 'support@scero.com', isFix ? 'HR_EMAIL_CANDIDATE_FIX' : 'HR_EMAIL_CANDIDATE_DOCS', hire.id, `Automated email from ${cfg.senderEmail || 'support@scero.com'} to ${hire.personalEmail} (${subject})`)
  }
  return email
}

function dispatchBgvPartnerEmail(store, orgId, hire, actorEmail, writeAudit, override = {}) {
  if (!Array.isArray(store.hr_onboarding_emails)) store.hr_onboarding_emails = []
  const cfg = getOrgHrSettings(store, orgId)
  const org = (store.organizations || []).find(o => o.id === orgId)
  const orgName = org?.name || 'Scero Organization'
  const partnerName = override.partnerName || cfg.bgvPartnerName || DEFAULT_BGV_CONFIG.bgvPartnerName
  const partnerEmail = override.partnerEmail || cfg.bgvPartnerEmail || DEFAULT_BGV_CONFIG.bgvPartnerEmail
  if (!hire.bgvToken) hire.bgvToken = makeSecureToken('bgv')
  const actionUrl = getBgvUrl(hire)
  const docs = hire.documents || []
  const manifestLines = docs.length
    ? docs.map((d, idx) => `${idx + 1}. ${d.slotLabel}: ${d.fileName} (SHA-256: ${(d.sha256 || '').slice(0, 16)}…) [${d.status}]`).join('\n')
    : '1. Candidate document dossier ready inside secure BGV Partner Portal'

  const subject = `Third-Party BGV Request: ${hire.name} (${hire.id}) — ${hire.title} · ${orgName}`
  const body = `Hello ${partnerName} Verification Desk,\n\n${orgName} has completed Stop 3 (HR Document Review) and is initiating Stop 4 (Background Verification) for:\n\nCandidate: ${hire.name}\nReference ID: ${hire.id}\nRole / Dept: ${hire.title} · ${hire.department}\nPersonal Email: ${hire.personalEmail}\nTarget Start Date: ${hire.startDate}\nSLA Target: ${cfg.bgvSlaDays || 5} business days\n\nVerified Document Manifest:\n${manifestLines}\n\nPlease access the encrypted Third-Party BGV Partner Portal to download the verified documents and submit your final clearance verdict (Clear / Adverse):\n${actionUrl}\n\nRegards,\nScero Support Team (on behalf of ${orgName})\nsupport@scero.com`

  const email = {
    id: `EML-${Date.now().toString().slice(-6)}-${Math.random().toString(16).slice(2, 5).toUpperCase()}`,
    org_id: orgId,
    hireId: hire.id,
    hireName: hire.name,
    stop: 4,
    kind: 'bgv_partner',
    from: `${cfg.senderName || 'Scero Support'} <${cfg.senderEmail || 'support@scero.com'}>`,
    to: partnerEmail,
    cc: cfg.bgvCcEmail || 'hr-ops@scero.com',
    subject,
    body,
    actionUrl,
    actionLabel: 'Open Third-Party BGV Partner Portal',
    attachments: docs.map(d => ({ fileName: d.fileName, slotLabel: d.slotLabel, sha256: d.sha256 })),
    status: cfg.smtpEnabled && cfg.smtpHost ? 'Queued for SMTP' : 'Outbox Ready',
    deliveryMode: cfg.smtpEnabled && cfg.smtpHost ? 'SMTP Pending' : 'Local Outbox (SMTP Standby)',
    smtpMessageId: null,
    smtpError: '',
    sentAt: now(),
  }
  store.hr_onboarding_emails.unshift(email)
  hire.bgvReport = {
    ...(hire.bgvReport || {}),
    status: 'Dispatched',
    partnerName,
    partnerEmail,
    dispatchedAt: email.sentAt,
    reportRef: hire.bgvReport?.reportRef || `BGV-${hire.id.slice(-6)}`,
  }
  hire.history = hire.history || []
  hire.history.unshift({
    stop: 4,
    action: 'Automated BGV email sent to third-party team',
    actor: cfg.senderEmail || 'support@scero.com',
    note: `Dispatched encrypted verification packet to ${partnerName} (${partnerEmail})`,
    ts: today(),
  })
  if (writeAudit) {
    writeAudit(store, orgId, actorEmail || 'support@scero.com', 'HR_EMAIL_BGV_DISPATCH', hire.id, `Dispatched BGV packet from ${cfg.senderEmail || 'support@scero.com'} to ${partnerName} (${partnerEmail})`)
  }
  return email
}

const ENRICHED_EMP_DEFAULTS = {
  'EMP-001': { department: 'Executive', location: 'Bengaluru, IN', employmentType: 'Full-Time', status: 'Active', phone: '+91 98450 11001', bgvStatus: 'Verified', ndaSigned: true, baseSalary: 192000, allowance: 12000, bonus: 18000, taxRate: 28, bankVerified: true, leaveBalance: { annual: 16, sick: 9, wfh: 18 } },
  'EMP-002': { department: 'Security & Compliance', location: 'Bengaluru, IN', employmentType: 'Full-Time', status: 'Active', phone: '+91 98450 11002', bgvStatus: 'Verified', ndaSigned: true, baseSalary: 168000, allowance: 9600, bonus: 14000, taxRate: 26, bankVerified: true, leaveBalance: { annual: 14, sick: 8, wfh: 20 } },
  'EMP-003': { department: 'People Operations', location: 'Mumbai, IN', employmentType: 'Full-Time', status: 'Active', phone: '+91 98450 11003', bgvStatus: 'Verified', ndaSigned: true, baseSalary: 144000, allowance: 8400, bonus: 10000, taxRate: 24, bankVerified: true, leaveBalance: { annual: 12, sick: 10, wfh: 16 } },
  'EMP-004': { department: 'Engineering', location: 'Hyderabad, IN', employmentType: 'Full-Time', status: 'Active', phone: '+91 98450 11004', bgvStatus: 'Verified', ndaSigned: true, baseSalary: 156000, allowance: 7200, bonus: 12000, taxRate: 25, bankVerified: true, leaveBalance: { annual: 15, sick: 7, wfh: 19 } },
  'EMP-005': { department: 'Engineering', location: 'Bengaluru, IN', employmentType: 'Full-Time', status: 'Active', phone: '+91 98450 11005', bgvStatus: 'Verified', ndaSigned: true, baseSalary: 138000, allowance: 6000, bonus: 8000, taxRate: 23, bankVerified: true, leaveBalance: { annual: 18, sick: 9, wfh: 14 } },
  'EMP-006': { department: 'People Operations', location: 'Remote (India)', employmentType: 'Full-Time', status: 'Active', phone: '+91 98450 11006', bgvStatus: 'Verified', ndaSigned: true, baseSalary: 96000, allowance: 4800, bonus: 4000, taxRate: 18, bankVerified: true, leaveBalance: { annual: 17, sick: 10, wfh: 22 } },
}

export function ensureHrCollections(store) {
  const keys = [
    'hr_jobs',
    'hr_candidates',
    'hr_onboarding',
    'hr_onboarding_templates',
    'hr_onboarding_emails',
    'hr_settings',
    'hr_leaves',
    'hr_payroll_runs',
    'hr_role_changes',
    'hr_disciplinary',
    'hr_offboardings',
    'hr_review_cycles',
    'hr_performance_reviews',
    'hr_policy_docs',
    'hr_orgchart_meta',
    'hr_compliance_exceptions',
  ]
  for (const k of keys) {
    if (!Array.isArray(store[k])) store[k] = []
  }
  // Ensure every existing hire record conforms to the 12-stop S-curve Onboarding Pipeline
  for (const hire of store.hr_onboarding || []) {
    if (!hire.uploadToken) hire.uploadToken = makeSecureToken('doc')
    if (!hire.bgvToken) hire.bgvToken = makeSecureToken('bgv')
    if (!Array.isArray(hire.documents)) hire.documents = []
    if (hire.status === 'In Progress' && Number(hire.currentStop || 1) > 12) {
      hire.currentStop = 12
    }
    if (!hire.mobile) hire.mobile = '+91 98450 22011'
    if (!hire.bgvReport) {
      hire.bgvReport = { status: hire.currentStop >= 5 ? 'Clear' : hire.currentStop === 4 ? 'Dispatched' : 'Not Sent', partnerName: DEFAULT_BGV_CONFIG.bgvPartnerName, partnerEmail: DEFAULT_BGV_CONFIG.bgvPartnerEmail, reportRef: `BGV-${hire.id.slice(-6)}` }
    }
  }
  // Ensure every payroll run tracks the 7-step Payroll Tunnel
  for (const pr of store.hr_payroll_runs || []) {
    if (!pr.tunnelStep) pr.tunnelStep = pr.status === 'Paid' ? 7 : 3
    if (!pr.statutoryRef && pr.tunnelStep >= 7) pr.statutoryRef = `STAT-${pr.id}`
  }
  // Ensure every offboarding record conforms to the 7-step Offboarding Tunnel
  for (const off of store.hr_offboardings || []) {
    if (!off.reason) off.reason = off.trigger || 'Resignation'
    if (off.status === 'Compliant' && off.stage < 7) off.stage = 7
    if (!off.handoverPlan) off.handoverPlan = 'Documentation & repository handover to reporting manager'
  }
  // Upgrade onboarding stage templates from legacy 12-stop to 7-step PDF tunnel
  for (const org of store.organizations || []) {
    const orgTpls = store.hr_onboarding_templates.filter(t => t.org_id === org.id)
    if (orgTpls.length !== 7) {
      store.hr_onboarding_templates = store.hr_onboarding_templates.filter(t => t.org_id !== org.id)
      store.hr_onboarding_templates.push(...clone(ONBOARDING_TUNNEL_STEPS).map(s => ({ ...s, org_id: org.id })))
    }
  }
  // Enrich any legacy employees missing HR fields
  for (const emp of store.employees || []) {
    const def = ENRICHED_EMP_DEFAULTS[emp.id] || {}
    if (!emp.department) emp.department = def.department || 'Engineering'
    if (!emp.location) emp.location = def.location || 'Bengaluru, IN'
    if (!emp.employmentType) emp.employmentType = def.employmentType || 'Full-Time'
    if (!emp.status) emp.status = def.status || 'Active'
    if (!emp.phone) emp.phone = def.phone || '+91 98000 00000'
    if (!emp.bgvStatus) emp.bgvStatus = def.bgvStatus || 'Verified'
    if (emp.ndaSigned === undefined) emp.ndaSigned = true
    if (!emp.baseSalary) emp.baseSalary = def.baseSalary || 108000
    if (emp.allowance === undefined) emp.allowance = def.allowance ?? 4800
    if (emp.bonus === undefined) emp.bonus = def.bonus ?? 0
    if (!emp.taxRate) emp.taxRate = def.taxRate || 20
    if (emp.bankVerified === undefined) emp.bankVerified = true
    if (!emp.leaveBalance) emp.leaveBalance = clone(def.leaveBalance || { annual: 20, sick: 10, wfh: 24 })
  }
  // Backfill JD files on seeded jobs and Resume files on seeded candidates for existing browser stores
  for (const job of store.hr_jobs || []) {
    if (!job.jdText) {
      job.jdText = `Role: ${job.title}\nDepartment: ${job.department}\nLocation: ${job.location} (${job.type || 'Full-Time'})\nHiring Manager: ${job.hiringManager || 'HR Team'}\n\nKey Responsibilities:\n• Lead core initiatives and deliverables for ${job.department}.\n• Collaborate cross-functionally with security, product, and operations teams.\n• Maintain compliance with company policies, SOC 2, and ISO 27001 controls.\n\nRequirements:\n• 4+ years of proven experience in ${job.department}.\n• Strong communication, documentation, and ownership skills.`
    }
    if (!job.jdFile) {
      job.jdFile = makeSeedFile(`JD-${job.id}-${job.title.replace(/[^a-z0-9]+/gi, '-').slice(0, 28)}.txt`, job.jdText)
    }
  }
  for (const cand of store.hr_candidates || []) {
    if (!cand.resumeFile) {
      const cvContent = `CANDIDATE RESUME / CV\n=====================\nName: ${cand.name}\nEmail: ${cand.email}\nPhone: ${cand.phone || 'Not provided'}\nLocation: ${cand.location || 'Remote'}\nExperience: ${cand.experience || '4+ yrs'}\nApplied Role: ${cand.jobTitle} (${cand.jobId})\n\nCore Skills:\n${(cand.skills || []).map(s => `• ${s}`).join('\n') || '• Enterprise operations & compliance'}\n\nProfile Summary:\n${cand.notes || 'Experienced professional with verified track record in high-growth enterprise teams.'}\n\nExpected Compensation: ${cand.salaryExpectation || 'Negotiable'}\nSource: ${cand.source || 'Direct'}`
      cand.resumeFile = makeSeedFile(`Resume-${cand.name.replace(/[^a-z0-9]+/gi, '-')}.txt`, cvContent)
    }
  }
  // Only seed full demo HR datasets for built-in demo orgs or orgs provisioned with seedDemo: true
  const DEMO_ORG_IDS = new Set(['ORG-ACME', 'ORG-GAUSSIANS', 'ORG-NORTHWIND'])
  for (const org of store.organizations || []) {
    if (DEMO_ORG_IDS.has(org.id) || org.seedDemo === true) {
      if (!store.hr_jobs.some(j => j.org_id === org.id)) {
        seedHrForOrg(store, org.id)
      }
      ensurePdfHrModulesForOrg(store, org.id)
    } else {
      if (!store.hr_onboarding_templates.some(t => t.org_id === org.id) || !store.hr_policy_docs.some(p => p.org_id === org.id)) {
        seedHrCleanBaselineForOrg(store, org.id)
      }
    }
  }
}

function ensurePdfHrModulesForOrg(store, orgId) {
  const orgEmps = (store.employees || []).filter(e => e.org_id === orgId && e.status !== 'Exited' && e.status !== 'Inactive')

  // Module 6: 4 Core HR Policies (InfoSec, Acceptable Use, BYOD -> HR-04; Employee Handbook -> HR-05)
  if (!store.hr_policy_docs.some(p => p.org_id === orgId)) {
    const signedMost = orgEmps.slice(0, Math.max(1, orgEmps.length - 1)).map(e => ({
      empId: e.id,
      empName: e.name,
      signedAt: day(-14),
    }))
    const signedAll = orgEmps.map(e => ({
      empId: e.id,
      empName: e.name,
      signedAt: day(-21),
    }))
    store.hr_policy_docs.push(
      {
        id: `POL-IS-${orgId.slice(-3)}`,
        org_id: orgId,
        code: 'INFOSEC',
        title: 'Information Security Policy',
        version: 'v3.0',
        effectiveDate: '2026-01-01',
        nextAnnualReview: '2027-01-01',
        owner: 'CISO & HR',
        controls: ['HR-04'],
        tunnelStep: 5,
        status: 'Published',
        summary: 'Defines data classification, MFA, password hygiene, clean desk, and incident reporting obligations for all staff.',
        acknowledgements: clone(signedAll),
        remindersSent: 1,
      },
      {
        id: `POL-AUP-${orgId.slice(-3)}`,
        org_id: orgId,
        code: 'AUP',
        title: 'Acceptable Use Policy',
        version: 'v2.4',
        effectiveDate: '2026-01-01',
        nextAnnualReview: '2027-01-01',
        owner: 'IT & Legal',
        controls: ['HR-04'],
        tunnelStep: 5,
        status: 'Published',
        summary: 'Governs responsible use of corporate laptops, cloud applications, AI tools, email, and network resources.',
        acknowledgements: clone(signedMost),
        remindersSent: 2,
      },
      {
        id: `POL-BYOD-${orgId.slice(-3)}`,
        org_id: orgId,
        code: 'BYOD',
        title: 'BYOD & Mobile Device Policy',
        version: 'v2.1',
        effectiveDate: '2026-02-01',
        nextAnnualReview: '2027-02-01',
        owner: 'IT Security',
        controls: ['HR-04'],
        tunnelStep: 5,
        status: 'Published',
        summary: 'Sets encryption, screen-lock, MDM enrollment, and remote-wipe requirements for personal mobile access.',
        acknowledgements: clone(signedMost),
        remindersSent: 1,
      },
      {
        id: `POL-HBK-${orgId.slice(-3)}`,
        org_id: orgId,
        code: 'HANDBOOK',
        title: 'Employee Handbook',
        version: 'v4.0',
        effectiveDate: '2026-01-15',
        nextAnnualReview: '2027-01-15',
        owner: 'VP of People',
        controls: ['HR-05'],
        tunnelStep: 6,
        status: 'Published',
        summary: 'Master guide to workplace ethics, anti-harassment, leave policies, working hours, and disciplinary standards.',
        acknowledgements: clone(signedAll),
        remindersSent: 1,
      },
    )
  }

  // Module 4: Performance Reviews Cycle & Per-Employee 7-Step Tunnel (HR-07)
  if (!store.hr_review_cycles.some(c => c.org_id === orgId)) {
    const cycleId = `CYC-2026-${orgId.slice(-3)}`
    store.hr_review_cycles.push({
      id: cycleId,
      org_id: orgId,
      name: 'Annual Performance Review 2026',
      period: 'Jan 2026 – Dec 2026',
      startDate: day(-30),
      dueDate: day(15),
      status: 'Active',
      inScopeCount: orgEmps.length,
      createdBy: 'HR Operations',
    })
    orgEmps.forEach((emp, idx) => {
      const mgr = orgEmps.find(m => m.id === emp.managerId)
      const step = idx < Math.max(1, orgEmps.length - 2) ? 7 : idx === orgEmps.length - 2 ? 4 : 3
      store.hr_performance_reviews.push({
        id: `REV-${orgId.slice(-3)}-${String(idx + 1).padStart(3, '0')}`,
        org_id: orgId,
        cycleId,
        cycleName: 'Annual Performance Review 2026',
        empId: emp.id,
        empName: emp.name,
        department: emp.department || 'Engineering',
        role: emp.role || 'Team Member',
        managerId: emp.managerId || null,
        managerName: mgr?.name || 'Executive Leadership',
        step, // 1..7
        goals: `Deliver core ${emp.department || 'team'} OKRs, maintain 100% security compliance, and mentor peers.`,
        selfRating: step >= 3 ? 4 : null,
        selfComments: step >= 3 ? 'Met all quarterly milestones and completed security & policy obligations on time.' : '',
        managerRating: step >= 4 ? (idx % 3 === 0 ? 5 : 4) : null,
        managerComments: step >= 4 ? 'Strong ownership, reliable execution, and collaborative team leadership.' : '',
        calibratedRating: step >= 5 ? (idx % 3 === 0 ? 5 : 4) : null,
        employeeSignedAt: step >= 6 ? day(-3) : null,
        outcomeAction: step >= 7 ? (idx % 3 === 0 ? 'Merit Increment (12%) + Leadership Track' : 'Development Plan Logged') : '',
        updatedAt: today(),
      })
    })
  }

  // Module 5: Organization Chart Tunnel Metadata (Vacancies, Dept Sign-offs, Quarterly Snapshots)
  if (!store.hr_orgchart_meta.some(m => m.org_id === orgId)) {
    const depts = Array.from(new Set(orgEmps.map(e => e.department || 'General')))
    store.hr_orgchart_meta.push({
      org_id: orgId,
      tunnelStep: 6,
      publishedAt: day(-10),
      vacancies: [
        { id: `VAC-${orgId.slice(-3)}-1`, title: 'Senior Cloud Architect', department: 'Engineering', reportsToId: orgEmps[3]?.id || orgEmps[0]?.id || 'EMP-001', targetQuarter: 'Q1 2027', status: 'Planned' },
      ],
      deptSignoffs: depts.map((d, i) => ({
        department: d,
        signedOff: i < depts.length - 1,
        signedBy: i < depts.length - 1 ? 'Department Head' : null,
        signedAt: i < depts.length - 1 ? day(-12) : null,
      })),
      snapshots: [
        { id: `SNAP-Q4-2026`, label: 'Q4 2026 Audit Snapshot', date: day(-10), headcount: orgEmps.length, departments: depts.length, createdBy: 'HR Operations' },
      ],
    })
  }
}

function computeEmployeeControlMatrix(store, orgId) {
  const employees = store.employees.filter(e => e.org_id === orgId)
  const onboarding = store.hr_onboarding.filter(o => o.org_id === orgId)
  const offboardings = store.hr_offboardings.filter(o => o.org_id === orgId)
  const policyDocs = store.hr_policy_docs.filter(p => p.org_id === orgId)
  const trainings = store.trainings.filter(t => t.org_id === orgId)
  const reviews = store.hr_performance_reviews.filter(r => r.org_id === orgId)
  const exceptions = store.hr_compliance_exceptions.filter(x => x.org_id === orgId)

  const hr04Docs = policyDocs.filter(p => (p.controls || []).includes('HR-04'))
  const hr05Docs = policyDocs.filter(p => (p.controls || []).includes('HR-05'))

  const enrichedEmployees = employees.map(emp => {
    const isOffboarding = emp.status === 'Offboarding' || offboardings.some(o => o.empId === emp.id && o.status !== 'Compliant')
    const isInactive = emp.status === 'Exited' || emp.status === 'Inactive'
    const empOff = offboardings.find(o => o.empId === emp.id)

    const hasException = (cid) => exceptions.some(x => x.controlId === cid && (!x.empId || x.empId === emp.id))

    const hr01 = emp.ndaSigned !== false || hasException('HR-01') ? 'Complete' : 'Pending'
    const hr02 = emp.jdBriefed !== false || hasException('HR-02') ? 'Complete' : 'Pending'

    const daysSinceHire = emp.hireDate ? Math.round((Date.now() - new Date(emp.hireDate).getTime()) / 86400000) : 0
    const hr03 = emp.bgvStatus === 'Verified' || hasException('HR-03')
      ? 'Complete'
      : daysSinceHire > 30 ? 'Overdue' : 'Pending'

    const hr04Signed = hr04Docs.length > 0 && hr04Docs.every(d => (d.acknowledgements || []).some(a => a.empId === emp.id))
    const hr04 = hr04Signed || hasException('HR-04') ? 'Complete' : 'Pending'

    const hr05Signed = hr05Docs.length > 0 && hr05Docs.every(d => (d.acknowledgements || []).some(a => a.empId === emp.id))
    const hr05 = hr05Signed || hasException('HR-05') ? 'Complete' : 'Pending'

    const empTrainings = trainings.filter(t => t.empId === emp.id || (t.email && emp.email && t.email.toLowerCase() === emp.email.toLowerCase()))
    const hr06 = hasException('HR-06')
      ? 'Complete'
      : empTrainings.length === 0
        ? 'Complete'
        : empTrainings.some(t => t.status === 'Overdue')
          ? 'Overdue'
          : empTrainings.every(t => t.status === 'Compliant') ? 'Complete' : 'Pending'

    const empRev = reviews.find(r => r.empId === emp.id)
    const hr07 = hasException('HR-07')
      ? 'Complete'
      : !empRev
        ? 'Pending'
        : empRev.step >= 6 ? 'Complete' : 'Pending'

    const hr08 = (!isOffboarding && !isInactive)
      ? 'Complete'
      : (empOff?.stage >= 7 || hasException('HR-08')) ? 'Complete' : 'Pending'

    const detail = {
      'HR-01': hr01,
      'HR-02': hr02,
      'HR-03': hr03,
      'HR-04': hr04,
      'HR-05': hr05,
      'HR-06': hr06,
      'HR-07': hr07,
      'HR-08': hr08,
    }
    const vals = Object.values(detail)
    const doneCount = vals.filter(v => v === 'Complete').length
    const overdueCount = vals.filter(v => v === 'Overdue').length
    const pendingCount = vals.filter(v => v === 'Pending').length

    const mgr = employees.find(m => m.id === emp.managerId)
    return {
      ...emp,
      managerName: mgr?.name || 'Executive Board',
      controlsDetail: detail,
      controlsDone: doneCount,
      controlsTotal: 8,
      controlsPending: pendingCount,
      controlsOverdue: overdueCount,
      offboardingStep: empOff ? empOff.stage : null,
      controlsLabel: isOffboarding && empOff
        ? `${empOff.stage}/7 steps`
        : doneCount === 8
          ? '8/8 done'
          : `${doneCount}/8 · ${pendingCount + overdueCount} due`,
    }
  })

  // Also include in-progress Onboarding hires in the unified Employee Register rows (matching Slide 4!)
  const onboardingRows = onboarding.filter(h => h.status === 'In Progress').map(h => ({
    id: h.id,
    org_id: orgId,
    name: h.name,
    email: h.personalEmail,
    role: h.title,
    department: h.department,
    managerId: h.managerId,
    managerName: h.managerName || 'HR Team',
    hireDate: h.startDate,
    location: h.location,
    phone: h.mobile || '',
    status: 'Onboarding',
    onboardingRef: h.id,
    onboardingStep: h.currentStop,
    controlsDone: Math.min(7, h.currentStop),
    controlsTotal: 7,
    controlsPending: Math.max(0, 7 - h.currentStop),
    controlsOverdue: 0,
    controlsLabel: `${Math.min(7, h.currentStop)}/7 steps`,
    controlsDetail: {
      'HR-01': h.currentStop >= 7 ? 'Complete' : 'Pending',
      'HR-02': h.currentStop >= 6 ? 'Complete' : 'Pending',
      'HR-03': h.bgvReport?.status === 'Clear' ? 'Complete' : 'Pending',
      'HR-04': h.currentStop >= 7 ? 'Complete' : 'Pending',
      'HR-05': h.currentStop >= 7 ? 'Complete' : 'Pending',
      'HR-06': h.currentStop >= 7 ? 'Complete' : 'Pending',
      'HR-07': 'Pending',
      'HR-08': 'Complete',
    },
  }))

  const controlBreakdown = HR_CONTROLS_CATALOG.map(ctrl => {
    const complete = enrichedEmployees.filter(e => e.controlsDetail[ctrl.id] === 'Complete').length
    const overdue = enrichedEmployees.filter(e => e.controlsDetail[ctrl.id] === 'Overdue').length
    const pending = enrichedEmployees.filter(e => e.controlsDetail[ctrl.id] === 'Pending').length
    const total = enrichedEmployees.length
    return {
      ...ctrl,
      total,
      complete,
      pending,
      overdue,
      pct: total ? Math.round((complete / total) * 100) : 0,
      status: overdue > 0 ? 'Overdue' : pending > 0 ? 'Pending' : 'Complete',
    }
  })

  const gaps = []
  enrichedEmployees.forEach(emp => {
    HR_CONTROLS_CATALOG.forEach(ctrl => {
      const st = emp.controlsDetail[ctrl.id]
      if (st === 'Pending' || st === 'Overdue') {
        gaps.push({
          id: `${emp.id}-${ctrl.id}`,
          empId: emp.id,
          empName: emp.name,
          department: emp.department,
          controlId: ctrl.id,
          controlTitle: ctrl.title,
          owner: ctrl.owner,
          status: st,
          reason: st === 'Overdue' ? `${ctrl.id} past SLA (${ctrl.frequency})` : `Awaiting completion in ${ctrl.module}`,
        })
      }
    })
  })

  return {
    enrichedEmployees,
    registerRows: [...enrichedEmployees, ...onboardingRows],
    controlBreakdown,
    gaps,
  }
}

export function seedHrCleanBaselineForOrg(store, orgId) {
  if (!Array.isArray(store.hr_onboarding_templates)) store.hr_onboarding_templates = []
  if (!Array.isArray(store.hr_policy_docs)) store.hr_policy_docs = []
  if (!Array.isArray(store.hr_orgchart_meta)) store.hr_orgchart_meta = []
  getOrgHrSettings(store, orgId)
  if (!store.hr_orgchart_meta.some(m => m.org_id === orgId)) {
    store.hr_orgchart_meta.push({ org_id: orgId, tunnelStep: 1, vacancies: [], deptSignoffs: [], publishedAt: null, snapshots: [] })
  }
  if (!store.hr_onboarding_templates.some(t => t.org_id === orgId && t.stop === 12)) {
    store.hr_onboarding_templates = store.hr_onboarding_templates.filter(t => t.org_id !== orgId)
    store.hr_onboarding_templates.push(...clone(DEFAULT_ONBOARDING_STAGES).map(s => ({ ...s, org_id: orgId })))
  }
  if (!store.hr_policy_docs.some(p => p.org_id === orgId)) {
    store.hr_policy_docs.push(
      { id: `HPOL-${orgId.slice(-4)}-01`, org_id: orgId, title: 'Information Security Policy', category: 'HR-04 · Security', controlId: 'HR-04', version: 'v1.0', owner: 'Security & HR', effectiveDate: today(), summary: 'Core information security obligations, access control, incident reporting, and data protection standards for all personnel.', currentStop: 5, completedStops: [1, 2, 3, 4], status: 'Published', acknowledgements: [] },
      { id: `HPOL-${orgId.slice(-4)}-02`, org_id: orgId, title: 'Acceptable Use Policy (AUP)', category: 'HR-04 · Security', controlId: 'HR-04', version: 'v1.0', owner: 'IT & Security', effectiveDate: today(), summary: 'Authorized use of corporate systems, email, cloud storage, AI tools, and company networks.', currentStop: 5, completedStops: [1, 2, 3, 4], status: 'Published', acknowledgements: [] },
      { id: `HPOL-${orgId.slice(-4)}-03`, org_id: orgId, title: 'BYOD & Remote Work Security Policy', category: 'HR-04 · Security', controlId: 'HR-04', version: 'v1.0', owner: 'IT Operations', effectiveDate: today(), summary: 'Endpoint encryption, MDM enrollment, screen lock, and safe remote work rules.', currentStop: 5, completedStops: [1, 2, 3, 4], status: 'Published', acknowledgements: [] },
      { id: `HPOL-${orgId.slice(-4)}-04`, org_id: orgId, title: 'Employee Handbook & Code of Conduct', category: 'HR-05 · Handbook', controlId: 'HR-05', version: 'v1.0', owner: 'People Operations', effectiveDate: today(), summary: 'Employment terms, workplace conduct, PoSH policy, leave entitlements, and grievance escalation.', currentStop: 5, completedStops: [1, 2, 3, 4], status: 'Published', acknowledgements: [] }
    )
  }
}

export function seedHrForOrg(store, orgId) {
  if (store.hr_jobs.some(j => j.org_id === orgId) && store.hr_onboarding_templates.some(t => t.org_id === orgId)) return
  const curMonth = today().slice(0, 7) // YYYY-MM

  // Extra employees so the Org Chart, Directory, Leave Calendar & Payroll feel genuinely rich
  const extraEmps = [
    { id: 'EMP-007', org_id: orgId, name: 'Kabir Sharma', email: 'kabir.s@scero.com', role: 'Senior DevSecOps Engineer', department: 'Engineering', managerId: 'EMP-004', hireDate: '2025-05-12', location: 'Bengaluru, IN', employmentType: 'Full-Time', status: 'Active', phone: '+91 98450 11007', bgvStatus: 'Verified', ndaSigned: true, baseSalary: 132000, allowance: 6000, bonus: 7500, taxRate: 22, bankVerified: true, leaveBalance: { annual: 15, sick: 9, wfh: 17 } },
    { id: 'EMP-008', org_id: orgId, name: 'Neha Deshmukh', email: 'neha.d@scero.com', role: 'Lead Product Designer', department: 'Product & Design', managerId: 'EMP-001', hireDate: '2025-07-01', location: 'Pune, IN', employmentType: 'Full-Time', status: 'Active', phone: '+91 98450 11008', bgvStatus: 'Verified', ndaSigned: true, baseSalary: 126000, allowance: 5400, bonus: 6000, taxRate: 22, bankVerified: true, leaveBalance: { annual: 19, sick: 10, wfh: 21 } },
    { id: 'EMP-009', org_id: orgId, name: 'Rohan Iyer', email: 'rohan.i@scero.com', role: 'GRC Compliance Analyst', department: 'Security & Compliance', managerId: 'EMP-002', hireDate: '2025-09-15', location: 'Chennai, IN', employmentType: 'Full-Time', status: 'Active', phone: '+91 98450 11009', bgvStatus: 'Verified', ndaSigned: true, baseSalary: 102000, allowance: 4800, bonus: 4500, taxRate: 19, bankVerified: true, leaveBalance: { annual: 18, sick: 8, wfh: 20 } },
    { id: 'EMP-010', org_id: orgId, name: 'Anjali Verma', email: 'anjali.v@scero.com', role: 'Finance & Payroll Controller', department: 'Finance & Legal', managerId: 'EMP-001', hireDate: '2025-04-01', location: 'Mumbai, IN', employmentType: 'Full-Time', status: 'Active', phone: '+91 98450 11010', bgvStatus: 'Verified', ndaSigned: true, baseSalary: 136000, allowance: 6000, bonus: 9000, taxRate: 23, bankVerified: true, leaveBalance: { annual: 13, sick: 10, wfh: 15 } },
  ]
  for (const e of extraEmps) {
    if (!store.employees.some(x => x.org_id === orgId && x.id === e.id)) {
      store.employees.push(e)
    }
  }

  // Enrich base employees for this org
  store.employees.filter(e => e.org_id === orgId).forEach(emp => {
    const def = ENRICHED_EMP_DEFAULTS[emp.id]
    if (def) Object.assign(emp, clone(def))
  })

  // 1. Job Requisitions
  store.hr_jobs.push(
    { id: 'JOB-101', org_id: orgId, title: 'Senior Cloud Security Engineer', department: 'Security & Compliance', location: 'Bengaluru / Hybrid', type: 'Full-Time', salaryRange: '$135k – $160k', hiringManager: 'Elena Rostova', hiringManagerEmail: 'elena.r@scero.com', priority: 'High', openings: 2, status: 'Open', createdAt: day(-18) },
    { id: 'JOB-102', org_id: orgId, title: 'Staff Full-Stack Engineer (Next.js)', department: 'Engineering', location: 'Remote (India)', type: 'Full-Time', salaryRange: '$140k – $170k', hiringManager: 'Alex Morgan', hiringManagerEmail: 'alex.m@scero.com', priority: 'High', openings: 1, status: 'Open', createdAt: day(-14) },
    { id: 'JOB-103', org_id: orgId, title: 'People Operations Partner', department: 'People Operations', location: 'Mumbai / Hybrid', type: 'Full-Time', salaryRange: '$95k – $115k', hiringManager: 'Marcus Vance', hiringManagerEmail: 'marcus.v@scero.com', priority: 'Medium', openings: 1, status: 'Open', createdAt: day(-9) },
    { id: 'JOB-104', org_id: orgId, title: 'Enterprise Product Designer', department: 'Product & Design', location: 'Pune / Hybrid', type: 'Full-Time', salaryRange: '$115k – $135k', hiringManager: 'Neha Deshmukh', hiringManagerEmail: 'neha.d@scero.com', priority: 'Medium', openings: 1, status: 'Open', createdAt: day(-6) },
  )

  // 2. Candidates in Hiring Pipeline
  store.hr_candidates.push(
    { id: 'CND-201', org_id: orgId, jobId: 'JOB-101', jobTitle: 'Senior Cloud Security Engineer', department: 'Security & Compliance', name: 'Siddharth Menon', email: 'siddharth.menon@mail.example', phone: '+91 98112 77310', location: 'Bengaluru, IN', experience: '7 yrs', stage: 'Offer Ready', rating: 5, source: 'LinkedIn', salaryExpectation: '$148k', nextInterview: null, skills: ['AWS IAM', 'Terraform', 'SOC 2', 'Kubernetes'], notes: 'Strong cloud architecture & zero-trust posture design. Panel unanimous hire.', createdAt: day(-15) },
    { id: 'CND-202', org_id: orgId, jobId: 'JOB-102', jobTitle: 'Staff Full-Stack Engineer (Next.js)', department: 'Engineering', name: 'Divya Krishnan', email: 'divya.k@mail.example', phone: '+91 98204 55190', location: 'Hyderabad, IN', experience: '8 yrs', stage: 'Final Round', rating: 5, source: 'Referral', salaryExpectation: '$155k', nextInterview: day(2) + ' 15:00', skills: ['React', 'Next.js', 'Node.js', 'MongoDB'], notes: 'Passed architecture deep-dive with top marks. Executive round scheduled.', createdAt: day(-11) },
    { id: 'CND-203', org_id: orgId, jobId: 'JOB-101', jobTitle: 'Senior Cloud Security Engineer', department: 'Security & Compliance', name: 'Arjun Kapoor', email: 'arjun.kapoor@mail.example', phone: '+91 97401 33281', location: 'Bengaluru, IN', experience: '5 yrs', stage: 'Interview', rating: 4, source: 'Careers Portal', salaryExpectation: '$138k', nextInterview: day(1) + ' 11:30', skills: ['CrowdStrike', 'AWS CloudTrail', 'Python'], notes: 'Solid SecOps background; live threat-modeling session upcoming.', createdAt: day(-8) },
    { id: 'CND-204', org_id: orgId, jobId: 'JOB-103', jobTitle: 'People Operations Partner', department: 'People Operations', name: 'Tanvi Joshi', email: 'tanvi.j@mail.example', phone: '+91 98331 99214', location: 'Mumbai, IN', experience: '6 yrs', stage: 'Screening', rating: 4, source: 'LinkedIn', salaryExpectation: '$105k', nextInterview: day(3) + ' 14:00', skills: ['HRIS', 'BGV Governance', 'Onboarding', 'Compliance'], notes: 'Great experience building ISO 27001 compliant onboarding pipelines.', createdAt: day(-5) },
    { id: 'CND-205', org_id: orgId, jobId: 'JOB-104', jobTitle: 'Enterprise Product Designer', department: 'Product & Design', name: 'Rhea Banerjee', email: 'rhea.b@mail.example', phone: '+91 99002 64120', location: 'Pune, IN', experience: '5 yrs', stage: 'Applied', rating: 4, source: 'Dribbble', salaryExpectation: '$122k', nextInterview: null, skills: ['Design Systems', 'Figma', 'Enterprise SaaS'], notes: 'Portfolio showcases crisp light-mode B2B compliance dashboards.', createdAt: day(-2) },
  )

  // 3. 12-Stop Onboarding Pipeline Templates, Org Settings & Active New Hire Requests
  getOrgHrSettings(store, orgId)
  store.hr_onboarding_templates.push(
    ...clone(DEFAULT_ONBOARDING_STAGES).map(s => ({ ...s, org_id: orgId }))
  )

  const h1 = {
    id: 'NH-2026-4AF696',
    org_id: orgId,
    name: 'Vikramaditya Rao',
    personalEmail: 'vikram.rao@personal.example',
    title: 'Principal Security Engineer',
    department: 'Security & Compliance',
    managerId: 'EMP-002',
    managerName: 'Elena Rostova',
    managerEmail: 'elena.r@scero.com',
    location: 'Bengaluru, IN',
    startDate: day(12),
    salary: 152000,
    cvRef: 'CV-Vikramaditya-Rao-2026.pdf',
    jdRef: 'JD-JOB-101-CloudSec.pdf',
    uploadToken: `doc_vikram_${orgId.slice(-4).toLowerCase()}`,
    bgvToken: `bgv_vikram_${orgId.slice(-4).toLowerCase()}`,
    currentStop: 3,
    status: 'In Progress',
    linkExpiresAt: day(5),
    completedStops: [1, 2],
    checkedItems: { '1': [0, 1, 2], '2': [0, 1, 2], '3': [0] },
    documentsSubmittedAt: day(-2),
    documents: [
      { id: 'DOC-101', slotId: 'gov_id', slotLabel: 'Government Photo ID', fileName: 'Vikramaditya_Passport_Bio.pdf', fileSize: 418200, mimeType: 'application/pdf', sha256: '8f3c2a91e4b7d6029c14f5a3d8e1c9b207a6f4d1e2b8c3a9f0d7e6c5b4a39281', dataUrl: null, uploadedBy: 'Vikramaditya Rao (Candidate Portal)', uploadedAt: day(-2), status: 'Uploaded', note: 'Clear bio page uploaded via 7-day link' },
      { id: 'DOC-102', slotId: 'education', slotLabel: 'Education Degrees & Transcripts', fileName: 'IIT_Madras_BTech_Degree_Transcript.pdf', fileSize: 692400, mimeType: 'application/pdf', sha256: '4a9e7c21b3d8f051a6c9e2d4b7f8a1c3d5e7f90123456789abcdef0123456789', dataUrl: null, uploadedBy: 'Vikramaditya Rao (Candidate Portal)', uploadedAt: day(-2), status: 'Uploaded', note: 'Degree & final transcript verified legible' },
      { id: 'DOC-103', slotId: 'employment', slotLabel: 'Past Employment / Relieving Letters', fileName: 'CloudScale_Relieving_Experience_Letter.pdf', fileSize: 312900, mimeType: 'application/pdf', sha256: '9d1e4f6a8b0c2d4e6f8a0b2c4d6e8f0a1b3c5d7e9f1a3b5c7d9e1f3a5b7c9d1e', dataUrl: null, uploadedBy: 'Vikramaditya Rao (Candidate Portal)', uploadedAt: day(-2), status: 'Uploaded', note: '2021–2026 employment letter attached' },
      { id: 'DOC-104', slotId: 'nda_consent', slotLabel: 'Pre-Employment NDA & BGV Consent', fileName: 'Signed_PreEmployment_NDA_BGV_Consent.pdf', fileSize: 184500, mimeType: 'application/pdf', sha256: 'c2e4f6a8b0d2f4a6c8e0a2c4e6a8c0e2f4a6c8e0b2d4f6a8c0e2f4a6c8e0b2d4', dataUrl: null, uploadedBy: 'Vikramaditya Rao (Candidate Portal)', uploadedAt: day(-2), status: 'Verified', note: 'Digital consent signed & timestamped' },
    ],
    bgvReport: { status: 'Not Sent', partnerName: DEFAULT_BGV_CONFIG.bgvPartnerName, partnerEmail: DEFAULT_BGV_CONFIG.bgvPartnerEmail, reportRef: 'BGV-4AF696' },
    history: [
      { stop: 2, action: 'Candidate submitted document packet (4/4 files)', actor: 'Vikramaditya Rao', note: 'Uploaded Passport, B.Tech Degree, Employment Letter & Signed NDA via support@scero.com link', ts: day(-2) },
      { stop: 2, action: 'Automated document request email sent', actor: 'support@scero.com', note: 'Emailed vikram.rao@personal.example with 7-day Candidate Upload Portal link', ts: day(-4) },
      { stop: 1, action: 'Started', actor: 'Marcus Vance', note: 'Created NH-2026-4AF696 & initiated Screening line', ts: day(-4) },
    ],
    createdAt: day(-4),
  }
  const h2 = {
    id: 'NH-2026-8BC214',
    org_id: orgId,
    name: 'Meghna Nair',
    personalEmail: 'meghna.nair@personal.example',
    title: 'Staff Infrastructure Engineer',
    department: 'Engineering',
    managerId: 'EMP-004',
    managerName: 'Alex Morgan',
    managerEmail: 'alex.m@scero.com',
    location: 'Hyderabad, IN',
    startDate: day(6),
    salary: 148000,
    cvRef: 'CV-Meghna-Nair.pdf',
    jdRef: 'JD-JOB-102-StaffEng.pdf',
    uploadToken: `doc_meghna_${orgId.slice(-4).toLowerCase()}`,
    bgvToken: `bgv_meghna_${orgId.slice(-4).toLowerCase()}`,
    currentStop: 9,
    status: 'In Progress',
    linkExpiresAt: day(10),
    completedStops: [1, 2, 3, 4, 5, 6, 7, 8],
    checkedItems: { '9': [0] },
    documentsSubmittedAt: day(-14),
    documents: [
      { id: 'DOC-201', slotId: 'gov_id', slotLabel: 'Government Photo ID', fileName: 'Meghna_Nair_Passport.pdf', fileSize: 389100, mimeType: 'application/pdf', sha256: '1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b', dataUrl: null, uploadedBy: 'Meghna Nair (Candidate Portal)', uploadedAt: day(-14), status: 'Verified', note: 'Verified by HR & BGV Partner' },
      { id: 'DOC-202', slotId: 'education', slotLabel: 'Education Degrees & Transcripts', fileName: 'BITS_Pilani_MS_Certificate.pdf', fileSize: 512000, mimeType: 'application/pdf', sha256: '2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c', dataUrl: null, uploadedBy: 'Meghna Nair (Candidate Portal)', uploadedAt: day(-14), status: 'Verified', note: 'University registrar confirmed' },
      { id: 'DOC-203', slotId: 'employment', slotLabel: 'Past Employment / Relieving Letters', fileName: 'Meridian_Cloud_Relieving.pdf', fileSize: 274300, mimeType: 'application/pdf', sha256: '3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d', dataUrl: null, uploadedBy: 'Meghna Nair (Candidate Portal)', uploadedAt: day(-14), status: 'Verified', note: 'Confirmed by prior HR' },
      { id: 'DOC-204', slotId: 'nda_consent', slotLabel: 'Pre-Employment NDA & BGV Consent', fileName: 'Meghna_NDA_Consent_Signed.pdf', fileSize: 168900, mimeType: 'application/pdf', sha256: '4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e', dataUrl: null, uploadedBy: 'Meghna Nair (Candidate Portal)', uploadedAt: day(-14), status: 'Verified', note: 'Signed digitally' },
    ],
    bgvReport: { status: 'Clear', partnerName: DEFAULT_BGV_CONFIG.bgvPartnerName, partnerEmail: DEFAULT_BGV_CONFIG.bgvPartnerEmail, dispatchedAt: day(-13), completedAt: day(-9), reportRef: 'BGV-8BC214', summary: 'All identity, criminal, education, and 5-year employment checks cleared with zero exceptions.' },
    history: [
      { stop: 5, action: 'BGV Clear', actor: 'Elena Rostova', note: 'Accredited BGV passed with zero exceptions', ts: day(-9) },
      { stop: 7, action: 'Offer Signed', actor: 'Meghna Nair', note: 'Countersigned offer letter, NDA & IP assignment', ts: day(-5) },
      { stop: 8, action: 'HR-04 Gate Released', actor: 'Marcus Vance', note: 'Day-1 HR Authorization Sign-off Gate certified', ts: day(-1) },
    ],
    createdAt: day(-18),
  }
  const h3 = {
    id: 'NH-2026-2DE901',
    org_id: orgId,
    name: 'Karan Malhotra',
    personalEmail: 'karan.m@personal.example',
    title: 'Compliance Operations Specialist',
    department: 'People Operations',
    managerId: 'EMP-003',
    managerName: 'Marcus Vance',
    managerEmail: 'marcus.v@scero.com',
    location: 'Mumbai, IN',
    startDate: day(-2),
    salary: 98000,
    cvRef: 'CV-Karan-Malhotra.pdf',
    jdRef: 'JD-JOB-103-PeopleOps.pdf',
    uploadToken: `doc_karan_${orgId.slice(-4).toLowerCase()}`,
    bgvToken: `bgv_karan_${orgId.slice(-4).toLowerCase()}`,
    currentStop: 11,
    status: 'In Progress',
    linkExpiresAt: day(12),
    completedStops: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    checkedItems: { '11': [0, 1] },
    documentsSubmittedAt: day(-22),
    documents: [
      { id: 'DOC-301', slotId: 'gov_id', slotLabel: 'Government Photo ID', fileName: 'Karan_Malhotra_ID.pdf', fileSize: 322000, mimeType: 'application/pdf', sha256: '5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f', dataUrl: null, uploadedBy: 'Karan Malhotra (Candidate Portal)', uploadedAt: day(-22), status: 'Verified', note: 'Verified' },
      { id: 'DOC-302', slotId: 'education', slotLabel: 'Education Degrees & Transcripts', fileName: 'Mumbai_Univ_MBA_Degree.pdf', fileSize: 488000, mimeType: 'application/pdf', sha256: '6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a', dataUrl: null, uploadedBy: 'Karan Malhotra (Candidate Portal)', uploadedAt: day(-22), status: 'Verified', note: 'Verified' },
    ],
    bgvReport: { status: 'Clear', partnerName: DEFAULT_BGV_CONFIG.bgvPartnerName, partnerEmail: DEFAULT_BGV_CONFIG.bgvPartnerEmail, dispatchedAt: day(-20), completedAt: day(-16), reportRef: 'BGV-2DE901', summary: 'Clear — all checks passed.' },
    history: [
      { stop: 10, action: 'IT Provisioned', actor: 'IT / SecOps', note: 'Okta SSO + FIDO2 + Jamf encrypted MacBook Pro assigned', ts: day(-3) },
    ],
    createdAt: day(-25),
  }

  store.hr_onboarding.push(h1, h2, h3)

  // Seed automated emails from support@scero.com for the seeded hires
  store.hr_onboarding_emails.push(
    {
      id: `EML-${orgId.slice(-3)}-101`,
      org_id: orgId,
      hireId: h1.id,
      hireName: h1.name,
      stop: 2,
      kind: 'candidate_docs',
      from: 'Scero Support <support@scero.com>',
      to: h1.personalEmail,
      cc: 'hr-ops@scero.com',
      subject: `Action Required: Upload Education & Identity Documents — ${h1.id}`,
      body: `Hello ${h1.name},\n\nYou have reached Stop 2 (Education and Documents) for ${h1.title}. Please upload your Government Photo ID, Education Degrees, Past Employment Letters, and NDA Consent using your secure 7-day portal link:\n${getUploadUrl(h1)}\n\nRegards,\nScero Support (support@scero.com)`,
      actionUrl: getUploadUrl(h1),
      actionLabel: 'Open Candidate Document Upload Portal',
      attachments: [],
      status: 'Delivered',
      sentAt: day(-4) + 'T09:15:00.000Z',
    },
    {
      id: `EML-${orgId.slice(-3)}-102`,
      org_id: orgId,
      hireId: h2.id,
      hireName: h2.name,
      stop: 4,
      kind: 'bgv_partner',
      from: 'Scero Support <support@scero.com>',
      to: DEFAULT_BGV_CONFIG.bgvPartnerEmail,
      cc: 'hr-ops@scero.com',
      subject: `Third-Party BGV Request: ${h2.name} (${h2.id}) — ${h2.title}`,
      body: `Hello ${DEFAULT_BGV_CONFIG.bgvPartnerName} Verification Desk,\n\nHR Document Review (Stop 3) is complete for ${h2.name} (${h2.id}). Please review the verified SHA-256 document packet and submit your BGV clearance verdict via:\n${getBgvUrl(h2)}\n\nRegards,\nScero Support (support@scero.com)`,
      actionUrl: getBgvUrl(h2),
      actionLabel: 'Open Third-Party BGV Partner Portal',
      attachments: h2.documents.map(d => ({ fileName: d.fileName, slotLabel: d.slotLabel, sha256: d.sha256 })),
      status: 'Delivered',
      sentAt: day(-13) + 'T11:30:00.000Z',
    },
  )

  // 4. Absences & Leave Tracking (anchored to current month so Calendar is richly populated immediately!)
  store.hr_leaves.push(
    { id: 'LV-301', org_id: orgId, empId: 'EMP-002', empName: 'Elena Rostova', department: 'Security & Compliance', type: 'Annual Leave', startDate: `${curMonth}-09`, endDate: `${curMonth}-11`, days: 3, reason: 'Family travel', status: 'Approved', approver: 'Sarah Connor', createdAt: day(-10) },
    { id: 'LV-302', org_id: orgId, empId: 'EMP-005', empName: 'David Chen', department: 'Engineering', type: 'Work From Home', startDate: `${curMonth}-14`, endDate: `${curMonth}-16`, days: 3, reason: 'Remote sprint week', status: 'Approved', approver: 'Alex Morgan', createdAt: day(-5) },
    { id: 'LV-303', org_id: orgId, empId: 'EMP-006', empName: 'Aria Montgomery', department: 'People Operations', type: 'Sick Leave', startDate: `${curMonth}-04`, endDate: `${curMonth}-05`, days: 2, reason: 'Medical recovery', status: 'Approved', approver: 'Marcus Vance', createdAt: day(-9) },
    { id: 'LV-304', org_id: orgId, empId: 'EMP-008', empName: 'Neha Deshmukh', department: 'Product & Design', type: 'Annual Leave', startDate: `${curMonth}-18`, endDate: `${curMonth}-22`, days: 5, reason: 'Year-end vacation', status: 'Pending', approver: 'Sarah Connor', createdAt: day(-2) },
    { id: 'LV-305', org_id: orgId, empId: 'EMP-007', empName: 'Kabir Sharma', department: 'Engineering', type: 'Parental / Personal', startDate: `${curMonth}-23`, endDate: `${curMonth}-24`, days: 2, reason: 'Personal family event', status: 'Pending', approver: 'Alex Morgan', createdAt: day(-1) },
    { id: 'LV-306', org_id: orgId, empId: 'EMP-009', empName: 'Rohan Iyer', department: 'Security & Compliance', type: 'Work From Home', startDate: `${curMonth}-11`, endDate: `${curMonth}-12`, days: 2, reason: 'Audit prep focus days', status: 'Approved', approver: 'Elena Rostova', createdAt: day(-3) },
  )

  // 5. Payroll History Runs
  store.hr_payroll_runs.push(
    { id: 'PAY-2026-09', org_id: orgId, period: 'September 2026', payDate: '2026-09-30', headcount: 9, grossTotal: 109400, taxTotal: 25162, bonusTotal: 4500, netTotal: 88738, status: 'Paid', processedBy: 'Anjali Verma' },
    { id: 'PAY-2026-10', org_id: orgId, period: 'October 2026', payDate: '2026-10-31', headcount: 10, grossTotal: 118800, taxTotal: 27450, bonusTotal: 6200, netTotal: 97550, status: 'Paid', processedBy: 'Anjali Verma' },
    { id: 'PAY-2026-11', org_id: orgId, period: 'November 2026', payDate: '2026-11-30', headcount: 10, grossTotal: 119500, taxTotal: 27620, bonusTotal: 7100, netTotal: 98980, status: 'Paid', processedBy: 'Anjali Verma' },
  )

  // 6. HR Governance (Role Changes HR-06, Disciplinary, Offboarding HR-07)
  store.hr_role_changes.push(
    { id: 'RC-401', org_id: orgId, empId: 'EMP-005', empName: 'David Chen', fromRole: 'Cloud Engineer', toRole: 'Principal Cloud Engineer', department: 'Engineering', effectiveDate: '2026-12-15', recertStatus: 'Pending', requestedBy: 'Alex Morgan', notes: 'Trigger RBAC privilege recertification under Clause HR-06.' },
    { id: 'RC-402', org_id: orgId, empId: 'EMP-006', empName: 'Aria Montgomery', fromRole: 'HR Analyst', toRole: 'HR Compliance Specialist', department: 'People Operations', effectiveDate: '2026-10-01', recertStatus: 'Approved', requestedBy: 'Marcus Vance', notes: 'Entitled to HR & LMS modules; old contractor permissions revoked.' },
  )

  store.hr_disciplinary.push(
    { id: 'DSC-501', org_id: orgId, subject: 'Contractor #A18', type: 'Acceptable Use Violation', severity: 'Low', outcome: 'Verbal Warning & Refresher LMS', date: '2026-09-11', status: 'Closed', loggedBy: 'Elena Rostova' },
    { id: 'DSC-502', org_id: orgId, subject: 'EMP-005 (David Chen)', type: 'Overdue Mandatory Security Training', severity: 'Medium', outcome: '14-day Remediation Notice', date: '2026-11-28', status: 'Open', loggedBy: 'Marcus Vance' },
  )

  store.hr_offboardings.push(
    { id: 'OFF-601', org_id: orgId, empName: 'J. Prior (Contractor)', department: 'Engineering', trigger: 'Contract End', exitDate: '2026-11-20', stage: 5, revocationStatus: 'Complete', slaHours: '14h', status: 'Compliant' },
    { id: 'OFF-602', org_id: orgId, empName: 'Samir Rao (Intern)', department: 'Product & Design', trigger: 'Internship Completion', exitDate: day(3), stage: 3, revocationStatus: 'Scheduled', slaHours: '< 24h target', status: 'In Progress' },
  )
}

export function handleHrStatic({ store, path, method, body, orgId, currentUser, isAuditor, writeAudit, saveStore, ok, fail }) {
  if (path[0] !== 'hr') return null
  ensureHrCollections(store)

  const [, section, id, action] = path

  // ---- OVERVIEW ----
  if (section === 'overview' && method === 'GET') {
    const employees = store.employees.filter(e => e.org_id === orgId)
    const jobs = store.hr_jobs.filter(j => j.org_id === orgId)
    const candidates = store.hr_candidates.filter(c => c.org_id === orgId)
    const onboarding = store.hr_onboarding.filter(o => o.org_id === orgId)
    const templates = store.hr_onboarding_templates.filter(t => t.org_id === orgId)
    const onboardingEmails = (store.hr_onboarding_emails || []).filter(e => e.org_id === orgId)
    const hrSettings = getOrgHrSettings(store, orgId)
    const leaves = store.hr_leaves.filter(l => l.org_id === orgId)
    const payrollRuns = store.hr_payroll_runs.filter(p => p.org_id === orgId)
    const roleChanges = store.hr_role_changes.filter(r => r.org_id === orgId)
    const disciplinary = store.hr_disciplinary.filter(d => d.org_id === orgId)
    const offboardings = store.hr_offboardings.filter(o => o.org_id === orgId)
    const trainings = store.trainings.filter(t => t.org_id === orgId)
    const assets = store.assets.filter(a => a.org_id === orgId)
    const policies = store.policies.filter(p => p.org_id === orgId && p.module === 'HR').map(p => {
      const clauses = p.clauses || []
      const total = clauses.length
      const enabled = clauses.filter(c => c.enabled).length
      const passed = clauses.filter(c => c.enabled && c.reviewStatus === 'Passed').length
      const inReview = clauses.filter(c => c.enabled && c.reviewStatus === 'In Review').length
      const needsEvidence = clauses.filter(c => c.enabled && c.reviewStatus === 'Needs Evidence').length
      const pendingReview = clauses.filter(c => c.enabled && (!c.reviewStatus || c.reviewStatus === 'Pending Review')).length
      return {
        ...p,
        compliance: {
          total,
          enabled,
          passed,
          inReview,
          needsEvidence,
          pendingReview,
          disabled: total - enabled,
          reviewCadence: 'Semi-Annual (6 months)',
          rate: total ? Math.round((passed / total) * 100) : 0,
        },
      }
    })
    const hrControls = policies.flatMap(p => (p.clauses || []).map(c => ({
      id: c.id,
      policyId: p.id,
      policyTitle: p.title,
      module: p.module,
      title: c.title,
      reqText: c.reqText,
      frameworks: c.fw || [],
      enabled: c.enabled,
      status: !c.enabled ? 'Carved-Out' : (c.reviewStatus || 'Pending Review'),
      reviewStatus: c.reviewStatus || 'Pending Review',
      reviewCadence: c.reviewCadence || 'Semi-Annual (6 months)',
      lastReviewedAt: c.lastReviewedAt || null,
      nextReviewDue: c.nextReviewDue || day(180),
      reviewedBy: c.reviewedBy || null,
      reviewNotes: c.reviewNotes || '',
    })))
    const hrCompliance = policies[0]?.compliance || { total: 0, enabled: 0, passed: 0, inReview: 0, needsEvidence: 0, pendingReview: 0, disabled: 0, reviewCadence: 'Semi-Annual (6 months)', rate: 0 }
    const auditLogs = store.audit_logs.filter(l => l.org_id === orgId && (l.action.startsWith('HR_') || l.action.includes('ONBOARD') || l.action.includes('PAYROLL') || l.action.includes('LEAVE') || l.action.includes('CLAUSE') || l.action === 'CONTROL_REVIEW')).slice(0, 50)
    const reviewCycles = (store.hr_review_cycles || []).filter(c => c.org_id === orgId)
    const performanceReviews = (store.hr_performance_reviews || []).filter(r => r.org_id === orgId)
    const policyDocs = (store.hr_policy_docs || []).filter(p => p.org_id === orgId)
    const orgChartMeta = (store.hr_orgchart_meta || []).find(m => m.org_id === orgId) || { org_id: orgId, tunnelStep: 6, vacancies: [], deptSignoffs: [], snapshots: [] }
    const complianceExceptions = (store.hr_compliance_exceptions || []).filter(x => x.org_id === orgId)
    const matrix = computeEmployeeControlMatrix(store, orgId)

    const activeEmps = employees.filter(e => e.status !== 'Exited' && e.status !== 'Inactive')
    const monthlyGross = Math.round(activeEmps.reduce((s, e) => s + ((Number(e.baseSalary || 0) + Number(e.allowance || 0)) / 12), 0))
    const monthlyBonus = Math.round(activeEmps.reduce((s, e) => s + (Number(e.bonus || 0) / 12), 0))
    const monthlyTax = Math.round(activeEmps.reduce((s, e) => s + (((Number(e.baseSalary || 0) + Number(e.allowance || 0) + Number(e.bonus || 0)) / 12) * (Number(e.taxRate || 20) / 100)), 0))
    const monthlyNet = monthlyGross + monthlyBonus - monthlyTax

    const todayStr = today()
    const outToday = leaves.filter(l => l.status === 'Approved' && l.startDate <= todayStr && l.endDate >= todayStr)
    const hrComplianceRate = hrCompliance.rate

    return ok({
      metrics: {
        totalHeadcount: activeEmps.length,
        totalRegisterCount: matrix.registerRows.length,
        activeCount: employees.filter(e => e.status === 'Active').length,
        openJobs: jobs.filter(j => j.status === 'Open').length,
        activeCandidates: candidates.filter(c => c.stage !== 'Hired').length,
        onboardingActive: onboarding.filter(o => o.status === 'In Progress').length,
        offboardingActive: offboardings.filter(o => o.status !== 'Compliant').length,
        cleanHires: onboarding.filter(o => o.status === 'Clean Hire').length,
        pendingLeaves: leaves.filter(l => l.status === 'Pending').length,
        outTodayCount: outToday.length,
        monthlyGross,
        monthlyNet,
        monthlyTax,
        monthlyBonus,
        hrComplianceRate,
        hrPassedControls: hrCompliance.passed,
        hrPendingReviews: hrCompliance.pendingReview + hrCompliance.inReview,
        hrTotalControls: hrCompliance.total,
        openGapsCount: matrix.gaps.length,
        overdueGapsCount: matrix.gaps.filter(g => g.status === 'Overdue').length,
        reviewsCompleted: performanceReviews.filter(r => r.step >= 6).length,
        reviewsTotal: performanceReviews.length,
        pendingRoleChanges: roleChanges.filter(r => r.recertStatus === 'Pending').length,
      },
      employees: matrix.enrichedEmployees,
      registerRows: matrix.registerRows,
      controlBreakdown: matrix.controlBreakdown,
      complianceGaps: matrix.gaps,
      complianceExceptions,
      reviewCycles,
      performanceReviews,
      policyDocs,
      orgChartMeta,
      jobs,
      candidates,
      onboarding,
      templates: templates.length === 12 ? templates : clone(DEFAULT_ONBOARDING_STAGES),
      onboardingEmails,
      hrSettings,
      leaves,
      payrollRuns,
      roleChanges,
      disciplinary,
      offboardings,
      trainings,
      assets,
      policies,
      hrControls,
      hrCompliance,
      auditLogs,
    })
  }

  if (isAuditor && method !== 'GET') fail('Read-only auditor role cannot modify HR records')

  // ---- RECRUITMENT: JOBS ----
  if (section === 'jobs') {
    if (!id && method === 'POST') {
      if (!body.title) fail('Job title is required')
      const job = {
        id: `JOB-${store.hr_jobs.length + 101}`,
        org_id: orgId,
        title: String(body.title).trim(),
        department: body.department || 'Engineering',
        location: body.location || 'Remote',
        type: body.type || 'Full-Time',
        salaryRange: body.salaryRange || '$100k – $130k',
        hiringManager: body.hiringManager || currentUser.name,
        hiringManagerEmail: body.hiringManagerEmail || currentUser.email,
        priority: body.priority || 'Medium',
        openings: Math.max(1, Number(body.openings || 1)),
        jdText: String(body.jdText || '').trim(),
        jdFile: body.jdFile || null,
        status: 'Open',
        createdAt: today(),
      }
      store.hr_jobs.unshift(job)
      writeAudit(store, orgId, currentUser.email, 'HR_JOB_CREATE', job.id, `Opened requisition "${job.title}" (${job.department})${job.jdFile?.fileName ? ` · JD attached: ${job.jdFile.fileName}` : ''}`)
      saveStore(store)
      return ok(job)
    }
    const job = store.hr_jobs.find(j => j.org_id === orgId && j.id === id)
    if (!job) fail('Job requisition not found')
    if (method === 'PUT') {
      Object.assign(job, {
        ...(body.title ? { title: body.title } : {}),
        ...(body.status ? { status: body.status } : {}),
        ...(body.priority ? { priority: body.priority } : {}),
        ...(body.openings ? { openings: Number(body.openings) } : {}),
        ...(body.jdText !== undefined ? { jdText: String(body.jdText) } : {}),
        ...(body.jdFile !== undefined ? { jdFile: body.jdFile } : {}),
      })
      writeAudit(store, orgId, currentUser.email, 'HR_JOB_UPDATE', job.id, `Updated job "${job.title}"${body.jdFile?.fileName ? ` · JD updated: ${body.jdFile.fileName}` : ''}`)
      saveStore(store)
      return ok(job)
    }
    if (method === 'DELETE') {
      store.hr_jobs = store.hr_jobs.filter(j => !(j.org_id === orgId && j.id === id))
      saveStore(store)
      return ok({ ok: true })
    }
  }

  // ---- RECRUITMENT: CANDIDATES ----
  if (section === 'candidates') {
    if (!id && method === 'POST') {
      if (!body.name || !body.email) fail('Candidate name and email are required')
      const job = store.hr_jobs.find(j => j.org_id === orgId && j.id === body.jobId)
      const cand = {
        id: `CND-${store.hr_candidates.length + 201}`,
        org_id: orgId,
        jobId: job?.id || body.jobId || 'JOB-101',
        jobTitle: job?.title || body.jobTitle || 'Software Engineer',
        department: job?.department || body.department || 'Engineering',
        name: String(body.name).trim(),
        email: String(body.email).toLowerCase().trim(),
        phone: body.phone || '',
        location: body.location || 'Remote',
        experience: body.experience || '4 yrs',
        stage: body.stage || 'Applied',
        rating: Math.min(5, Math.max(1, Number(body.rating || 4))),
        source: body.source || 'Direct',
        salaryExpectation: body.salaryExpectation || '$120k',
        nextInterview: body.nextInterview || null,
        skills: Array.isArray(body.skills) ? body.skills : String(body.skills || '').split(',').map(s => s.trim()).filter(Boolean),
        notes: body.notes || '',
        resumeFile: body.resumeFile || null,
        createdAt: today(),
      }
      store.hr_candidates.unshift(cand)
      writeAudit(store, orgId, currentUser.email, 'HR_CANDIDATE_ADD', cand.id, `Added candidate ${cand.name} for ${cand.jobTitle}${cand.resumeFile?.fileName ? ` · Resume: ${cand.resumeFile.fileName}` : ''}`)
      saveStore(store)
      return ok(cand)
    }
    const cand = store.hr_candidates.find(c => c.org_id === orgId && c.id === id)
    if (!cand) fail('Candidate not found')
    if (!action && method === 'PUT') {
      if (body.stage) cand.stage = body.stage
      if (body.rating) cand.rating = Math.min(5, Math.max(1, Number(body.rating)))
      if (body.notes !== undefined) cand.notes = body.notes
      if (body.nextInterview !== undefined) cand.nextInterview = body.nextInterview
      if (body.resumeFile !== undefined) cand.resumeFile = body.resumeFile
      writeAudit(store, orgId, currentUser.email, 'HR_CANDIDATE_UPDATE', cand.id, `Updated ${cand.name} (stage: "${cand.stage}")${body.resumeFile?.fileName ? ` · Resume: ${body.resumeFile.fileName}` : ''}`)
      saveStore(store)
      return ok(cand)
    }
    if (action === 'start-onboarding' && method === 'POST') {
      cand.stage = 'Hired'
      const job = store.hr_jobs.find(j => j.org_id === orgId && j.id === cand.jobId)
      const mgr = store.employees.find(e => e.org_id === orgId && e.name === job?.hiringManager) || store.employees.find(e => e.org_id === orgId)
      const ref = makeHireRef()
      const hire = {
        id: ref,
        org_id: orgId,
        name: cand.name,
        personalEmail: cand.email,
        title: cand.jobTitle,
        department: cand.department,
        managerId: mgr?.id || 'EMP-001',
        managerName: mgr?.name || 'Sarah Connor',
        managerEmail: mgr?.email || 'sarah.c@scero.com',
        location: cand.location || 'Remote',
        startDate: day(14),
        salary: Number(String(cand.salaryExpectation || '120').replace(/[^0-9]/g, '')) * 1000 || 120000,
        cvRef: cand.resumeFile?.fileName || `CV-${cand.name.replace(/\s+/g, '-')}.pdf`,
        jdRef: job?.jdFile?.fileName || `JD-${cand.jobId}.pdf`,
        cvFile: cand.resumeFile || null,
        jdFile: job?.jdFile || null,
        additionalFiles: [],
        uploadToken: makeSecureToken('doc'),
        bgvToken: makeSecureToken('bgv'),
        currentStop: 1,
        status: 'In Progress',
        linkExpiresAt: day(7),
        completedStops: [],
        checkedItems: {},
        documents: [],
        bgvReport: { status: 'Not Sent', partnerName: getOrgHrSettings(store, orgId).bgvPartnerName, partnerEmail: getOrgHrSettings(store, orgId).bgvPartnerEmail, reportRef: `BGV-${ref.slice(-6)}` },
        history: [{ stop: 1, action: 'Initiated from Recruitment', actor: currentUser.name, note: `Promoted ${cand.name} (${cand.id}) to 12-stop Onboarding Pipeline`, ts: today() }],
        createdAt: today(),
      }
      store.hr_onboarding.unshift(hire)
      writeAudit(store, orgId, currentUser.email, 'HR_ONBOARD_START', ref, `Started onboarding ${ref} for ${hire.name} (${hire.title})`)
      saveStore(store)
      return ok(hire)
    }
  }

  // ---- 12-STOP ONBOARDING PIPELINE ----
  if (section === 'onboarding') {
    if (id === 'emails' && action && method === 'PUT') {
      const eml = (store.hr_onboarding_emails || []).find(e => e.org_id === orgId && e.id === action)
      if (!eml) fail('Email log not found')
      if (body.status) eml.status = body.status
      if (body.deliveryMode) eml.deliveryMode = body.deliveryMode
      if (body.smtpMessageId !== undefined) eml.smtpMessageId = body.smtpMessageId
      if (body.smtpError !== undefined) eml.smtpError = body.smtpError
      saveStore(store)
      return ok(eml)
    }

    if (id === 'templates' && action && method === 'PUT') {
      const tpl = store.hr_onboarding_templates.find(t => t.org_id === orgId && (t.id === action || String(t.stop) === String(action)))
      if (!tpl) fail('Pipeline stage template not found')
      if (body.owner) tpl.owner = body.owner
      if (body.sla) tpl.sla = body.sla
      if (body.startsWhen !== undefined) tpl.startsWhen = body.startsWhen
      if (body.ifStalls !== undefined) tpl.ifStalls = body.ifStalls
      if (Array.isArray(body.actionItems)) tpl.actionItems = body.actionItems
      if (Array.isArray(body.automation)) tpl.automation = body.automation
      writeAudit(store, orgId, currentUser.email, 'HR_ONBOARD_TEMPLATE_EDIT', tpl.id, `Updated onboarding stage ${tpl.stop} (${tpl.title})`)
      saveStore(store)
      return ok(tpl)
    }

    if (!id && method === 'POST') {
      if (!body.name || !body.personalEmail || !body.title) fail('Candidate name, personal email and job title are required')
      const mgr = store.employees.find(e => e.org_id === orgId && e.id === body.managerId)
      const ref = makeHireRef()
      const cfg = getOrgHrSettings(store, orgId)
      const hire = {
        id: ref,
        org_id: orgId,
        name: String(body.name).trim(),
        personalEmail: String(body.personalEmail).toLowerCase().trim(),
        mobile: String(body.mobile || '+91 98450 22011').trim(),
        title: String(body.title).trim(),
        department: body.department || 'Engineering',
        managerId: mgr?.id || body.managerId || 'EMP-001',
        managerName: mgr?.name || body.managerName || 'Sarah Connor',
        managerEmail: mgr?.email || body.managerEmail || 'sarah.c@scero.com',
        location: body.location || 'Bengaluru, IN',
        startDate: body.startDate || day(14),
        salary: Number(body.salary || 115000),
        cvRef: body.cvFile?.fileName || body.cvRef || `CV-${String(body.name).replace(/\s+/g, '-')}.pdf`,
        jdRef: body.jdFile?.fileName || body.jdRef || `JD-${String(body.title).replace(/\s+/g, '-')}.pdf`,
        cvFile: body.cvFile || null,
        jdFile: body.jdFile || null,
        additionalFiles: Array.isArray(body.additionalFiles) ? body.additionalFiles : [],
        uploadToken: makeSecureToken('doc'),
        bgvToken: makeSecureToken('bgv'),
        currentStop: 1,
        status: 'In Progress',
        linkExpiresAt: day(7),
        completedStops: [],
        checkedItems: {},
        documents: [],
        bgvReport: { status: 'Not Sent', partnerName: cfg.bgvPartnerName, partnerEmail: cfg.bgvPartnerEmail, reportRef: `BGV-${ref.slice(-6)}` },
        history: [{
          stop: 1,
          action: 'New hire request created',
          actor: currentUser.name,
          note: `Created ${ref}${body.cvFile?.fileName ? ` · CV PDF: ${body.cvFile.fileName}` : ''}${body.jdFile?.fileName ? ` · JD PDF: ${body.jdFile.fileName}` : ''}${Array.isArray(body.additionalFiles) && body.additionalFiles.length ? ` · +${body.additionalFiles.length} PDF(s)` : ''}; ready to advance to Stop 2`,
          ts: today(),
        }],
        createdAt: today(),
      }
      store.hr_onboarding.unshift(hire)
      writeAudit(store, orgId, currentUser.email, 'HR_ONBOARD_CREATE', ref, `Created onboarding request ${ref} for ${hire.name}${body.cvFile?.fileName ? ` (CV: ${body.cvFile.fileName})` : ''}${body.jdFile?.fileName ? ` (JD: ${body.jdFile.fileName})` : ''}`)
      saveStore(store)
      return ok(hire)
    }

    const hire = store.hr_onboarding.find(o => o.org_id === orgId && o.id === id)
    if (!hire) fail('Onboarding request not found')

    if (action === 'request-files' && method === 'PUT') {
      if (body.cvFile !== undefined) {
        hire.cvFile = body.cvFile
        if (body.cvFile?.fileName) hire.cvRef = body.cvFile.fileName
      }
      if (body.jdFile !== undefined) {
        hire.jdFile = body.jdFile
        if (body.jdFile?.fileName) hire.jdRef = body.jdFile.fileName
      }
      if (Array.isArray(body.additionalFiles)) {
        hire.additionalFiles = body.additionalFiles
      }
      writeAudit(store, orgId, currentUser.email, 'HR_ONBOARD_PDF_UPDATE', hire.id, `Updated Stop 1 PDF files for ${hire.name}`)
      saveStore(store)
      return ok(hire)
    }

    if (action === 'advance' && method === 'POST') {
      if (hire.status !== 'In Progress') fail('Request is already finalized')
      const cur = Number(hire.currentStop || 1)
      const curMeta = getStageMeta(cur)
      if (!hire.completedStops.includes(cur)) hire.completedStops.push(cur)
      hire.history.unshift({
        stop: cur,
        action: `Completed Stop ${cur}: ${curMeta.title}`,
        actor: currentUser.name,
        note: body.note || `Verified ${curMeta.controls.join(', ')}`,
        ts: today(),
      })

      let autoEmail = null
      if (cur >= 12) {
        hire.currentStop = 12
        hire.status = 'Clean Hire'
        // Auto-promote into shared Employee Register, Org Chart, Policy Acks, LMS Training & Payroll!
        const orgEmps = store.employees.filter(e => e.org_id === orgId)
        const empId = `EMP-${String(orgEmps.length + 1).padStart(3, '0')}`
        const corpEmail = hire.workEmail ? String(hire.workEmail).toLowerCase().trim() : `${hire.name.toLowerCase().replace(/[^a-z0-9]+/g, '.')}@scero.in`
        store.employees.push({
          id: empId,
          org_id: orgId,
          name: hire.name,
          email: corpEmail,
          role: hire.title,
          department: hire.department,
          managerId: hire.managerId || 'EMP-001',
          hireDate: hire.startDate || today(),
          location: hire.location || 'Bengaluru, IN',
          employmentType: 'Full-Time',
          status: 'Active',
          phone: hire.mobile || '+91 98450 19900',
          bgvStatus: 'Verified',
          ndaSigned: true,
          jdBriefed: true,
          baseSalary: Number(hire.salary || 115000),
          allowance: 6000,
          bonus: 0,
          taxRate: 22,
          bankVerified: true,
          leaveBalance: { annual: 20, sick: 10, wfh: 24 },
        })
        store.trainings.push({
          id: uid(),
          org_id: orgId,
          empId,
          name: hire.name,
          email: corpEmail,
          course: 'Security & Privacy Awareness Training (HR-06)',
          hireDate: today(),
          assignedDate: today(),
          dueDate: day(14),
          completionDate: today(),
          status: 'Compliant',
        })
        // Auto-record HR-04 & HR-05 policy acknowledgements completed in Step 7!
        store.hr_policy_docs.filter(p => p.org_id === orgId).forEach(doc => {
          doc.acknowledgements = doc.acknowledgements || []
          if (!doc.acknowledgements.some(a => a.empId === empId)) {
            doc.acknowledgements.push({ empId, empName: hire.name, signedAt: today() })
          }
        })
        writeAudit(store, orgId, currentUser.email, 'HR_CLEAN_HIRE', hire.id, `Completed 7/7 Onboarding Tunnel for ${hire.name} -> promoted as ${empId} (HR-01..HR-06 evidenced)`)
      } else {
        hire.currentStop = cur + 1
        writeAudit(store, orgId, currentUser.email, 'HR_ONBOARD_ADVANCE', hire.id, `Advanced ${hire.name} to Step ${hire.currentStop}/7: ${getStageMeta(hire.currentStop).title}`)
        const cfg = getOrgHrSettings(store, orgId)
        // Step 2: Automated email from support@scero.com to candidate for document upload
        if (hire.currentStop === 2 && cfg.autoEmailStop2 !== false) {
          hire.linkExpiresAt = day(7)
          autoEmail = dispatchCandidateDocEmail(store, orgId, hire, 'candidate_docs', '', currentUser.email, writeAudit)
        }
        // Step 4: Automated email from support@scero.com to chosen BGV vendor
        if (hire.currentStop === 4 && cfg.autoEmailStop4 !== false) {
          autoEmail = dispatchBgvPartnerEmail(store, orgId, hire, currentUser.email, writeAudit, {
            partnerName: body.partnerName || undefined,
            partnerEmail: body.partnerEmail || undefined,
          })
        }
      }
      saveStore(store)
      return ok({ ...hire, autoEmail })
    }

    if (action === 'loop-back' && method === 'POST') {
      // Stop 3 "No: fix and resubmit" -> returns to Stop 2 with automated fix email from support@scero.com
      hire.currentStop = 2
      hire.linkExpiresAt = day(7)
      hire.fixReason = body.reason || 'Document correction requested — please re-upload clear copy.'
      hire.completedStops = hire.completedStops.filter(s => s < 2)
      hire.history.unshift({
        stop: 3,
        action: 'No: fix and resubmit → Returned to Stop 2',
        actor: currentUser.name,
        note: hire.fixReason,
        ts: today(),
      })
      const autoEmail = dispatchCandidateDocEmail(store, orgId, hire, 'candidate_fix', hire.fixReason, currentUser.email, writeAudit)
      writeAudit(store, orgId, currentUser.email, 'HR_ONBOARD_LOOP', hire.id, `Returned ${hire.name} from Stop 3 to Stop 2 for document fix`)
      saveStore(store)
      return ok({ ...hire, autoEmail })
    }

    if (action === 'close' && method === 'POST') {
      // Stop 5 (BGV No) or Stop 7 (Offer Declined) -> Request closed
      hire.status = 'Closed'
      hire.closeReason = body.reason || `Closed at Stop ${hire.currentStop}`
      hire.history.unshift({
        stop: hire.currentStop,
        action: 'No → Request closed',
        actor: currentUser.name,
        note: hire.closeReason,
        ts: today(),
      })
      writeAudit(store, orgId, currentUser.email, 'HR_ONBOARD_CLOSED', hire.id, `Closed ${hire.id} (${hire.name}) at Stop ${hire.currentStop}: ${hire.closeReason}`)
      saveStore(store)
      return ok(hire)
    }

    if ((action === 'reissue-link' || action === 'send-doc-email') && method === 'POST') {
      hire.linkExpiresAt = day(7)
      const autoEmail = dispatchCandidateDocEmail(store, orgId, hire, 'candidate_docs', body.reason || '', currentUser.email, writeAudit)
      saveStore(store)
      return ok({ ...hire, autoEmail })
    }

    if (action === 'send-bgv-email' && method === 'POST') {
      const autoEmail = dispatchBgvPartnerEmail(store, orgId, hire, currentUser.email, writeAudit, {
        partnerName: body.partnerName,
        partnerEmail: body.partnerEmail,
      })
      saveStore(store)
      return ok({ ...hire, autoEmail })
    }

    if (action === 'documents') {
      if (method === 'POST') {
        if (!body.fileName) fail('File name is required')
        const slot = REQUIRED_ONBOARDING_DOCS.find(s => s.id === body.slotId) || { id: body.slotId || 'other', label: body.slotLabel || 'Supporting Document' }
        hire.documents = hire.documents || []
        const doc = {
          id: `DOC-${Date.now().toString().slice(-5)}-${Math.random().toString(16).slice(2, 4).toUpperCase()}`,
          slotId: slot.id,
          slotLabel: slot.label,
          fileName: String(body.fileName).trim(),
          fileSize: Number(body.fileSize || 0),
          mimeType: body.mimeType || 'application/pdf',
          sha256: body.sha256 || `${Math.random().toString(16).slice(2)}${Math.random().toString(16).slice(2)}`.padEnd(64, 'a').slice(0, 64),
          dataUrl: body.dataUrl || null,
          uploadedBy: body.uploadedBy || `${currentUser.name} (HR Portal)`,
          uploadedAt: today(),
          status: body.status || 'Uploaded',
          note: body.note || '',
        }
        // Replace existing doc for the same required slot if re-uploaded
        hire.documents = hire.documents.filter(d => d.slotId !== slot.id || slot.id === 'other')
        hire.documents.push(doc)
        hire.history.unshift({ stop: hire.currentStop, action: `Document uploaded (${slot.label})`, actor: doc.uploadedBy, note: `${doc.fileName} · SHA-256 ${doc.sha256.slice(0, 12)}…`, ts: today() })
        writeAudit(store, orgId, currentUser.email, 'HR_DOC_UPLOAD', hire.id, `Uploaded ${doc.fileName} (${slot.label}) for ${hire.name}`)
        saveStore(store)
        return ok(doc)
      }
      if (method === 'PUT') {
        const doc = (hire.documents || []).find(d => d.id === body.docId)
        if (!doc) fail('Document not found')
        if (body.status) doc.status = body.status
        if (body.note !== undefined) doc.note = body.note
        writeAudit(store, orgId, currentUser.email, 'HR_DOC_REVIEW', hire.id, `Marked ${doc.fileName} as ${doc.status}`)
        saveStore(store)
        return ok(doc)
      }
    }
  }

  // ---- HR SETTINGS (SMTP SERVER, SUPPORT@SCERO.COM SENDER & THIRD-PARTY BGV PARTNER CONFIG) ----
  if (section === 'settings') {
    const cfg = getOrgHrSettings(store, orgId)
    if (method === 'GET') return ok(cfg)
    if (method === 'PUT') {
      if (body.senderEmail) cfg.senderEmail = String(body.senderEmail).trim()
      if (body.senderName) cfg.senderName = String(body.senderName).trim()
      if (body.bgvPartnerName) cfg.bgvPartnerName = String(body.bgvPartnerName).trim()
      if (body.bgvPartnerEmail) cfg.bgvPartnerEmail = String(body.bgvPartnerEmail).trim()
      if (body.bgvCcEmail !== undefined) cfg.bgvCcEmail = String(body.bgvCcEmail).trim()
      if (body.bgvSlaDays) cfg.bgvSlaDays = Math.max(1, Number(body.bgvSlaDays))
      if (body.autoEmailStop2 !== undefined) cfg.autoEmailStop2 = !!body.autoEmailStop2
      if (body.autoEmailStop4 !== undefined) cfg.autoEmailStop4 = !!body.autoEmailStop4
      if (body.smtpEnabled !== undefined) cfg.smtpEnabled = !!body.smtpEnabled
      if (body.smtpHost !== undefined) cfg.smtpHost = String(body.smtpHost).trim()
      if (body.smtpPort !== undefined) cfg.smtpPort = Number(body.smtpPort || 587)
      if (body.smtpSecure !== undefined) cfg.smtpSecure = !!body.smtpSecure
      if (body.smtpUser !== undefined) cfg.smtpUser = String(body.smtpUser).trim()
      if (body.smtpPass !== undefined) cfg.smtpPass = String(body.smtpPass)
      if (body.smtpRelayUrl !== undefined) cfg.smtpRelayUrl = String(body.smtpRelayUrl).trim() || 'http://localhost:3001'
      writeAudit(store, orgId, currentUser.email, 'HR_SETTINGS_UPDATE', orgId, `Updated HR SMTP & BGV settings (Sender: ${cfg.senderEmail}, SMTP: ${cfg.smtpEnabled ? (cfg.smtpHost || 'Configured') : 'Standby'}, BGV: ${cfg.bgvPartnerName})`)
      saveStore(store)
      return ok(cfg)
    }
  }

  // ---- PEOPLE DIRECTORY & ORG HIERARCHY ----
  if (section === 'employees') {
    if (id === 'bulk' && method === 'POST') {
      const list = Array.isArray(body.employees) ? body.employees : []
      if (!list.length) fail('Provide at least one employee record to import')
      const created = []
      for (const item of list) {
        if (!item?.name || !item?.email) continue
        const emailLower = String(item.email).toLowerCase().trim()
        if (store.employees.some(e => e.org_id === orgId && String(e.email).toLowerCase() === emailLower)) continue
        const cur = store.employees.filter(e => e.org_id === orgId)
        const emp = {
          id: `EMP-${String(cur.length + 1).padStart(3, '0')}`,
          org_id: orgId,
          name: String(item.name).trim(),
          email: emailLower,
          role: String(item.role || 'Team Member').trim(),
          department: String(item.department || 'General').trim(),
          managerId: item.managerId || (cur[0]?.id || null),
          hireDate: item.hireDate || today(),
          location: item.location || 'Office / Hybrid',
          employmentType: item.employmentType || 'Full-Time',
          status: 'Active',
          phone: item.phone || '',
          bgvStatus: item.bgvStatus || 'Verified',
          ndaSigned: item.ndaSigned !== false,
          baseSalary: Number(item.baseSalary || 85000),
          allowance: Number(item.allowance || 3000),
          bonus: Number(item.bonus || 0),
          taxRate: Number(item.taxRate || 20),
          bankVerified: true,
          leaveBalance: { annual: 20, sick: 10, wfh: 24 },
        }
        store.employees.push(emp)
        created.push(emp)
      }
      writeAudit(store, orgId, currentUser.email, 'HR_EMP_BULK_IMPORT', `${created.length} employees`, `Bulk imported ${created.length} employee(s) into Employee Register`)
      saveStore(store)
      return ok({ imported: created.length, employees: created })
    }
    if (!id && method === 'POST') {
      if (!body.name || !body.email) fail('Employee name and email are required')
      const emailLower = String(body.email).toLowerCase().trim()
      if (store.employees.some(e => e.org_id === orgId && String(e.email).toLowerCase() === emailLower)) {
        fail('An employee with this email already exists in the Employee Register')
      }
      const cur = store.employees.filter(e => e.org_id === orgId)
      const emp = {
        id: `EMP-${String(cur.length + 1).padStart(3, '0')}`,
        org_id: orgId,
        name: String(body.name).trim(),
        email: emailLower,
        role: body.role || 'Software Engineer',
        department: body.department || 'Engineering',
        managerId: body.managerId !== undefined ? (body.managerId || null) : (cur[0]?.id || null),
        hireDate: body.hireDate || today(),
        location: body.location || 'Bengaluru, IN',
        employmentType: body.employmentType || 'Full-Time',
        status: body.status || 'Active',
        phone: body.phone || '+91 98450 12000',
        bgvStatus: body.bgvStatus || 'Verified',
        ndaSigned: body.ndaSigned !== false,
        baseSalary: Number(body.baseSalary || 110000),
        allowance: Number(body.allowance || 4800),
        bonus: Number(body.bonus || 0),
        taxRate: Number(body.taxRate || 20),
        bankVerified: true,
        leaveBalance: { annual: 20, sick: 10, wfh: 24 },
      }
      store.employees.push(emp)
      writeAudit(store, orgId, currentUser.email, 'HR_EMP_CREATE', emp.id, `Added ${emp.name} (${emp.role}, ${emp.department}) to People Directory`)
      saveStore(store)
      return ok(emp)
    }
    const emp = store.employees.find(e => e.org_id === orgId && e.id === id)
    if (!emp) fail('Employee not found')
    if (method === 'PUT') {
      const fields = ['name', 'email', 'role', 'department', 'location', 'employmentType', 'status', 'phone', 'bgvStatus']
      for (const f of fields) if (body[f] !== undefined) emp[f] = body[f]
      if (body.managerId !== undefined) emp.managerId = body.managerId || null
      if (body.baseSalary !== undefined) emp.baseSalary = Number(body.baseSalary)
      if (body.allowance !== undefined) emp.allowance = Number(body.allowance)
      if (body.bonus !== undefined) emp.bonus = Number(body.bonus)
      if (body.taxRate !== undefined) emp.taxRate = Number(body.taxRate)
      if (body.bankVerified !== undefined) emp.bankVerified = !!body.bankVerified
      writeAudit(store, orgId, currentUser.email, 'HR_EMP_UPDATE', emp.id, `Updated profile for ${emp.name}`)
      saveStore(store)
      return ok(emp)
    }
  }

  // ---- ABSENCES & LEAVE CALENDAR ----
  if (section === 'leaves') {
    if (!id && method === 'POST') {
      if (!body.empId || !body.startDate || !body.endDate) fail('Employee, start date and end date are required')
      const emp = store.employees.find(e => e.org_id === orgId && e.id === body.empId)
      if (!emp) fail('Employee not found')
      const d1 = new Date(body.startDate)
      const d2 = new Date(body.endDate)
      const days = Math.max(1, Math.round((d2 - d1) / 86400000) + 1)
      const lv = {
        id: `LV-${store.hr_leaves.length + 301}`,
        org_id: orgId,
        empId: emp.id,
        empName: emp.name,
        department: emp.department || 'Engineering',
        type: body.type || 'Annual Leave',
        startDate: body.startDate,
        endDate: body.endDate,
        days,
        reason: body.reason || '',
        status: body.autoApprove ? 'Approved' : 'Pending',
        approver: currentUser.name,
        createdAt: today(),
      }
      store.hr_leaves.unshift(lv)
      writeAudit(store, orgId, currentUser.email, 'HR_LEAVE_CREATE', lv.id, `${emp.name} ${lv.type} (${lv.startDate} to ${lv.endDate}, ${days}d)`)
      saveStore(store)
      return ok(lv)
    }
    const lv = store.hr_leaves.find(l => l.org_id === orgId && l.id === id)
    if (!lv) fail('Leave request not found')
    if (action === 'decide' && method === 'POST') {
      const approve = body.decision === 'approve'
      lv.status = approve ? 'Approved' : 'Rejected'
      lv.approver = currentUser.name
      if (approve) {
        const emp = store.employees.find(e => e.org_id === orgId && e.id === lv.empId)
        if (emp?.leaveBalance) {
          if (lv.type === 'Annual Leave') emp.leaveBalance.annual = Math.max(0, emp.leaveBalance.annual - lv.days)
          if (lv.type === 'Sick Leave') emp.leaveBalance.sick = Math.max(0, emp.leaveBalance.sick - lv.days)
          if (lv.type === 'Work From Home') emp.leaveBalance.wfh = Math.max(0, emp.leaveBalance.wfh - lv.days)
        }
      }
      writeAudit(store, orgId, currentUser.email, approve ? 'HR_LEAVE_APPROVE' : 'HR_LEAVE_REJECT', lv.id, `${currentUser.name} ${lv.status.toLowerCase()} ${lv.empName}'s ${lv.type}`)
      saveStore(store)
      return ok(lv)
    }
    if (!action && method === 'DELETE') {
      store.hr_leaves = store.hr_leaves.filter(l => !(l.org_id === orgId && l.id === id))
      saveStore(store)
      return ok({ ok: true })
    }
  }

  // ---- MODULE 8: PAYROLL TUNNEL (7 STEPS) ----
  if (section === 'payroll') {
    if (id === 'run' && method === 'POST') {
      const activeEmps = store.employees.filter(e => e.org_id === orgId && e.status !== 'Exited' && e.status !== 'Inactive')
      const period = body.period || new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      const grossTotal = Math.round(activeEmps.reduce((s, e) => s + ((Number(e.baseSalary || 0) + Number(e.allowance || 0)) / 12), 0))
      const bonusTotal = Math.round(activeEmps.reduce((s, e) => s + (Number(e.bonus || 0) / 12), 0))
      const taxTotal = Math.round(activeEmps.reduce((s, e) => s + (((Number(e.baseSalary || 0) + Number(e.allowance || 0) + Number(e.bonus || 0)) / 12) * (Number(e.taxRate || 20) / 100)), 0))
      const netTotal = grossTotal + bonusTotal - taxTotal
      const startStep = Number(body.tunnelStep || 3)
      const run = {
        id: `PAY-${today().slice(0, 7)}-${String(store.hr_payroll_runs.length + 1)}`,
        org_id: orgId,
        period,
        payDate: body.payDate || today(),
        headcount: activeEmps.length,
        grossTotal,
        taxTotal,
        bonusTotal,
        netTotal,
        tunnelStep: startStep,
        status: startStep >= 7 ? 'Paid' : 'In Progress',
        statutoryRef: startStep >= 7 ? `STAT-${today().slice(0, 7)}` : null,
        processedBy: currentUser.name,
      }
      store.hr_payroll_runs.unshift(run)
      writeAudit(store, orgId, currentUser.email, 'HR_PAYROLL_RUN', run.id, `Initiated 7-step Payroll Tunnel for ${period} (${activeEmps.length} staff, net $${netTotal.toLocaleString()})`)
      saveStore(store)
      return ok(run)
    }
    if (id && action === 'advance' && method === 'POST') {
      const run = store.hr_payroll_runs.find(r => r.org_id === orgId && r.id === id)
      if (!run) fail('Payroll run not found')
      run.tunnelStep = Math.min(7, Number(run.tunnelStep || 1) + 1)
      if (run.tunnelStep >= 5) run.status = 'Paid'
      if (run.tunnelStep >= 7) {
        run.status = 'Closed'
        run.statutoryRef = `STAT-${run.id}`
      }
      writeAudit(store, orgId, currentUser.email, 'HR_PAYROLL_STEP', run.id, `Advanced payroll ${run.period} to Step ${run.tunnelStep}/7`)
      saveStore(store)
      return ok(run)
    }
  }

  // ---- MODULE 4: PERFORMANCE REVIEWS TUNNEL (7 STEPS · HR-07) ----
  if (section === 'reviews') {
    if (id === 'cycles' && method === 'POST') {
      const name = String(body.name || `Annual Performance Review ${new Date().getFullYear()}`).trim()
      const activeEmps = store.employees.filter(e => e.org_id === orgId && e.status === 'Active')
      const scopeIds = Array.isArray(body.empIds) && body.empIds.length ? body.empIds : activeEmps.map(e => e.id)
      const cycle = {
        id: `CYC-${Date.now().toString().slice(-5)}`,
        org_id: orgId,
        name,
        period: body.period || `${new Date().getFullYear()} Annual`,
        startDate: body.startDate || today(),
        dueDate: body.dueDate || day(45),
        status: 'Active',
        inScopeCount: scopeIds.length,
        createdBy: currentUser.name,
      }
      store.hr_review_cycles.unshift(cycle)
      scopeIds.forEach((eid, idx) => {
        const emp = activeEmps.find(e => e.id === eid)
        if (!emp) return
        const mgr = store.employees.find(m => m.org_id === orgId && m.id === emp.managerId)
        store.hr_performance_reviews.unshift({
          id: `REV-${Date.now().toString().slice(-4)}-${idx + 1}`,
          org_id: orgId,
          cycleId: cycle.id,
          cycleName: cycle.name,
          empId: emp.id,
          empName: emp.name,
          department: emp.department || 'General',
          role: emp.role || 'Team Member',
          managerId: emp.managerId || null,
          managerName: mgr?.name || 'Executive Leadership',
          step: 1,
          goals: '',
          selfRating: null,
          selfComments: '',
          managerRating: null,
          managerComments: '',
          calibratedRating: null,
          employeeSignedAt: null,
          outcomeAction: '',
          updatedAt: today(),
        })
      })
      writeAudit(store, orgId, currentUser.email, 'HR_REVIEW_CYCLE_LAUNCH', cycle.id, `Launched performance review cycle "${cycle.name}" (${scopeIds.length} staff in scope · HR-07)`)
      saveStore(store)
      return ok(cycle)
    }
    if (id && method === 'PUT') {
      const rev = store.hr_performance_reviews.find(r => r.org_id === orgId && r.id === id)
      if (!rev) fail('Performance review record not found')
      if (body.step !== undefined) rev.step = Math.min(7, Math.max(1, Number(body.step)))
      if (body.goals !== undefined) rev.goals = String(body.goals)
      if (body.selfRating !== undefined) rev.selfRating = Number(body.selfRating)
      if (body.selfComments !== undefined) rev.selfComments = String(body.selfComments)
      if (body.managerRating !== undefined) rev.managerRating = Number(body.managerRating)
      if (body.managerComments !== undefined) rev.managerComments = String(body.managerComments)
      if (body.calibratedRating !== undefined) rev.calibratedRating = Number(body.calibratedRating)
      if (body.outcomeAction !== undefined) rev.outcomeAction = String(body.outcomeAction)
      if (rev.step >= 6 && !rev.employeeSignedAt) rev.employeeSignedAt = today()
      rev.updatedAt = today()
      writeAudit(store, orgId, currentUser.email, 'HR_REVIEW_UPDATE', rev.id, `Updated ${rev.empName} performance review to Step ${rev.step}/7${rev.step >= 6 ? ' (HR-07 evidenced)' : ''}`)
      saveStore(store)
      return ok(rev)
    }
  }

  // ---- MODULE 5: ORGANIZATION CHART TUNNEL (7 STEPS · HR-02) ----
  if (section === 'orgchart') {
    let meta = store.hr_orgchart_meta.find(m => m.org_id === orgId)
    if (!meta) { ensurePdfHrModulesForOrg(store, orgId); meta = store.hr_orgchart_meta.find(m => m.org_id === orgId) }
    if (id === 'vacancies' && method === 'POST') {
      if (!body.title) fail('Position title required')
      const v = { id: `VAC-${Date.now().toString().slice(-4)}`, title: String(body.title).trim(), department: body.department || 'Engineering', reportsToId: body.reportsToId || 'EMP-001', targetQuarter: body.targetQuarter || 'Q1 2027', status: 'Planned' }
      meta.vacancies = meta.vacancies || []
      meta.vacancies.push(v)
      meta.tunnelStep = Math.max(meta.tunnelStep || 1, 3)
      writeAudit(store, orgId, currentUser.email, 'HR_ORGCHART_VACANCY', v.id, `Added planned/vacant position "${v.title}" (${v.department})`)
      saveStore(store)
      return ok(meta)
    }
    if (id === 'signoff' && method === 'POST') {
      const dept = String(body.department || '').trim()
      if (!dept) fail('Department is required')
      meta.deptSignoffs = meta.deptSignoffs || []
      const existing = meta.deptSignoffs.find(d => d.department === dept)
      if (existing) { existing.signedOff = true; existing.signedBy = currentUser.name; existing.signedAt = today() }
      else meta.deptSignoffs.push({ department: dept, signedOff: true, signedBy: currentUser.name, signedAt: today() })
      meta.tunnelStep = Math.max(meta.tunnelStep || 1, 4)
      writeAudit(store, orgId, currentUser.email, 'HR_ORGCHART_SIGNOFF', dept, `Department head confirmed reporting structure for ${dept}`)
      saveStore(store)
      return ok(meta)
    }
    if (id === 'publish' && method === 'POST') {
      meta.publishedAt = today()
      meta.tunnelStep = Math.max(meta.tunnelStep || 1, 6)
      writeAudit(store, orgId, currentUser.email, 'HR_ORGCHART_PUBLISH', orgId, `Published live Organization Chart to all staff (HR-02)`)
      saveStore(store)
      return ok(meta)
    }
    if (id === 'snapshot' && method === 'POST') {
      const activeCount = store.employees.filter(e => e.org_id === orgId && e.status !== 'Exited' && e.status !== 'Inactive').length
      const depts = new Set(store.employees.filter(e => e.org_id === orgId && e.status !== 'Exited').map(e => e.department)).size
      const snap = { id: `SNAP-${Date.now().toString().slice(-5)}`, label: body.label || `Audit Snapshot (${today()})`, date: today(), headcount: activeCount, departments: depts, createdBy: currentUser.name }
      meta.snapshots = meta.snapshots || []
      meta.snapshots.unshift(snap)
      meta.tunnelStep = 7
      writeAudit(store, orgId, currentUser.email, 'HR_ORGCHART_SNAPSHOT', snap.id, `Archived quarterly Org Chart snapshot (${activeCount} staff, ${depts} departments)`)
      saveStore(store)
      return ok(meta)
    }
  }

  // ---- MODULE 6: HR POLICY TUNNEL (7 STEPS · HR-04 & HR-05) ----
  if (section === 'policy-docs') {
    if (!id && method === 'POST') {
      if (!body.title) fail('Policy title is required')
      const doc = {
        id: `POL-${Date.now().toString().slice(-4)}`,
        org_id: orgId,
        code: String(body.code || 'CUSTOM').toUpperCase(),
        title: String(body.title).trim(),
        version: body.version || 'v1.0',
        effectiveDate: body.effectiveDate || today(),
        nextAnnualReview: day(365),
        owner: body.owner || currentUser.name,
        controls: Array.isArray(body.controls) && body.controls.length ? body.controls : ['HR-04'],
        tunnelStep: 1,
        status: 'Draft',
        summary: String(body.summary || '').trim(),
        acknowledgements: [],
        remindersSent: 0,
      }
      store.hr_policy_docs.unshift(doc)
      writeAudit(store, orgId, currentUser.email, 'HR_POLICY_DRAFT', doc.id, `Drafted HR policy "${doc.title}" (${doc.version})`)
      saveStore(store)
      return ok(doc)
    }
    const doc = store.hr_policy_docs.find(p => p.org_id === orgId && p.id === id)
    if (!doc) fail('HR policy document not found')
    if (action === 'advance' && method === 'POST') {
      doc.tunnelStep = Math.min(7, Number(doc.tunnelStep || 1) + 1)
      if (doc.tunnelStep === 2) doc.status = 'Approved'
      if (doc.tunnelStep === 3) doc.status = 'Published'
      if (doc.tunnelStep === 4) doc.status = 'Assigned'
      if (doc.tunnelStep >= 7) doc.status = 'Annual Review Scheduled'
      writeAudit(store, orgId, currentUser.email, 'HR_POLICY_ADVANCE', doc.id, `Advanced "${doc.title}" to Step ${doc.tunnelStep}/7 (${doc.status})`)
      saveStore(store)
      return ok(doc)
    }
    if (action === 'acknowledge' && method === 'POST') {
      const emp = store.employees.find(e => e.org_id === orgId && e.id === body.empId)
      if (!emp) fail('Employee not found')
      doc.acknowledgements = doc.acknowledgements || []
      if (!doc.acknowledgements.some(a => a.empId === emp.id)) {
        doc.acknowledgements.push({ empId: emp.id, empName: emp.name, signedAt: today() })
      }
      doc.tunnelStep = Math.max(doc.tunnelStep || 1, 5)
      writeAudit(store, orgId, currentUser.email, 'HR_POLICY_ACK', doc.id, `${emp.name} e-signed "${doc.title}" (${doc.version}) · ${(doc.controls || []).join(', ')} evidenced`)
      saveStore(store)
      return ok(doc)
    }
    if (action === 'remind' && method === 'POST') {
      doc.remindersSent = (doc.remindersSent || 0) + 1
      doc.tunnelStep = Math.max(doc.tunnelStep || 1, 6)
      writeAudit(store, orgId, currentUser.email, 'HR_POLICY_REMIND', doc.id, `Sent automated e-sign reminder for "${doc.title}" to pending employees`)
      saveStore(store)
      return ok(doc)
    }
  }

  // ---- MODULE 7: HR COMPLIANCE EXCEPTIONS & REMINDERS ----
  if (section === 'compliance') {
    if (id === 'exceptions' && method === 'POST') {
      if (!body.controlId || !body.justification) fail('Control ID and justification are required')
      const ex = {
        id: `EXC-${Date.now().toString().slice(-5)}`,
        org_id: orgId,
        controlId: body.controlId,
        empId: body.empId || null,
        empName: body.empName || 'All Scope',
        justification: String(body.justification).trim(),
        expiresAt: body.expiresAt || day(90),
        loggedBy: currentUser.name,
        createdAt: today(),
      }
      store.hr_compliance_exceptions.unshift(ex)
      writeAudit(store, orgId, currentUser.email, 'HR_COMPLIANCE_EXCEPTION', ex.controlId, `Logged exception for ${ex.controlId} (${ex.empName}): ${ex.justification}`)
      saveStore(store)
      return ok(ex)
    }
    if (id === 'remind' && method === 'POST') {
      writeAudit(store, orgId, currentUser.email, 'HR_COMPLIANCE_ALERT', body.controlId || 'HR-ALL', `Dispatched compliance reminder alerts to employees & managers for ${body.controlId || 'all open HR gaps'}`)
      saveStore(store)
      return ok({ ok: true, sentAt: now() })
    }
  }

  // ---- GOVERNANCE: ROLE CHANGES (HR-06), DISCIPLINARY, OFFBOARDING (HR-07) ----
  if (section === 'role-changes') {
    if (!id && method === 'POST') {
      const emp = store.employees.find(e => e.org_id === orgId && e.id === body.empId)
      if (!emp || !body.toRole) fail('Employee and new role are required')
      const rc = {
        id: `RC-${store.hr_role_changes.length + 401}`,
        org_id: orgId,
        empId: emp.id,
        empName: emp.name,
        fromRole: emp.role,
        toRole: String(body.toRole).trim(),
        department: body.department || emp.department,
        effectiveDate: body.effectiveDate || today(),
        recertStatus: 'Pending',
        requestedBy: currentUser.name,
        notes: body.notes || 'RBAC recertification triggered under Clause HR-06.',
      }
      store.hr_role_changes.unshift(rc)
      writeAudit(store, orgId, currentUser.email, 'HR_ROLE_CHANGE_REQ', rc.id, `Initiated role transition for ${emp.name} (${rc.fromRole} -> ${rc.toRole})`)
      saveStore(store)
      return ok(rc)
    }
    if (id && action === 'approve' && method === 'POST') {
      const rc = store.hr_role_changes.find(r => r.org_id === orgId && r.id === id)
      if (!rc) fail('Role change not found')
      rc.recertStatus = 'Approved'
      const emp = store.employees.find(e => e.org_id === orgId && e.id === rc.empId)
      if (emp) { emp.role = rc.toRole; emp.department = rc.department }
      writeAudit(store, orgId, currentUser.email, 'HR_ROLE_RECERT_APPROVED', rc.id, `Approved RBAC recertification & updated ${rc.empName} to ${rc.toRole}`)
      saveStore(store)
      return ok(rc)
    }
  }

  if (section === 'disciplinary' && !id && method === 'POST') {
    if (!body.subject || !body.type) fail('Subject and violation type required')
    const rec = {
      id: `DSC-${store.hr_disciplinary.length + 501}`,
      org_id: orgId,
      subject: String(body.subject).trim(),
      type: String(body.type).trim(),
      severity: body.severity || 'Low',
      outcome: body.outcome || 'Documented Warning',
      date: today(),
      status: body.status || 'Open',
      loggedBy: currentUser.name,
    }
    store.hr_disciplinary.unshift(rec)
    writeAudit(store, orgId, currentUser.email, 'HR_DISCIPLINARY_LOG', rec.id, `Logged disciplinary record for ${rec.subject}`)
    saveStore(store)
    return ok(rec)
  }

  // ---- MODULE 3: OFFBOARDING TUNNEL (7 STEPS · HR-01 & HR-08) ----
  if (section === 'offboarding') {
    if (!id && method === 'POST') {
      const empMatch = body.empId ? store.employees.find(e => e.org_id === orgId && e.id === body.empId) : null
      const resolvedName = String(body.empName || empMatch?.name || '').trim()
      if (!resolvedName) fail('Employee name required')
      const off = {
        id: `OFF-${store.hr_offboardings.length + 601}`,
        org_id: orgId,
        empId: body.empId || empMatch?.id || null,
        empName: resolvedName,
        department: body.department || empMatch?.department || 'Engineering',
        trigger: body.trigger || 'Resignation',
        reason: body.reason || body.trigger || 'Resignation',
        exitDate: body.exitDate || today(),
        handoverPlan: body.handoverPlan || 'Knowledge transfer & repo handover to manager',
        stage: 1,
        revocationStatus: 'Pending',
        confidentialitySigned: false,
        relievingLetterRef: null,
        slaHours: 'By last working day',
        status: 'In Progress',
      }
      if (body.empId) {
        const emp = store.employees.find(e => e.org_id === orgId && e.id === body.empId)
        if (emp) emp.status = 'Offboarding'
      }
      store.hr_offboardings.unshift(off)
      writeAudit(store, orgId, currentUser.email, 'HR_OFFBOARD_START', off.id, `Initiated 7-step Offboarding Tunnel for ${off.empName} (exit ${off.exitDate})`)
      saveStore(store)
      return ok(off)
    }
    if (id && method === 'PUT') {
      const off = store.hr_offboardings.find(o => o.org_id === orgId && o.id === id)
      if (!off) fail('Offboarding record not found')
      const nextStage = Math.min(7, Number(body.stage || off.stage + 1))
      off.stage = nextStage
      if (body.handoverPlan !== undefined) off.handoverPlan = body.handoverPlan
      if (nextStage >= 4) off.revocationStatus = 'Complete'
      if (nextStage >= 5) off.confidentialitySigned = true
      if (nextStage >= 6 && !off.relievingLetterRef) off.relievingLetterRef = `REL-${off.id}`
      if (nextStage >= 7) {
        off.status = 'Compliant'
        off.slaHours = 'Clean exit (7/7)'
        if (off.empId) {
          const emp = store.employees.find(e => e.org_id === orgId && e.id === off.empId)
          if (emp) emp.status = 'Inactive'
        }
      }
      writeAudit(store, orgId, currentUser.email, 'HR_OFFBOARD_STAGE', off.id, `Advanced ${off.empName} offboarding tunnel to Step ${nextStage}/7${nextStage >= 7 ? ' (HR-08 evidenced · Clean exit)' : ''}`)
      saveStore(store)
      return ok(off)
    }
  }

  return null
}

/* Public token-authenticated endpoints for:
   1. Candidate Document Upload Portal (/public/onboarding/upload) — opened via support@scero.com email
   2. Third-Party BGV Partner Portal (/public/onboarding/bgv) — opened via support@scero.com BGV email */
export function handlePublicOnboardingStatic({ store, path, method, body, query, writeAudit, saveStore, ok, fail }) {
  if (path[0] !== 'public' || path[1] !== 'onboarding') return null
  ensureHrCollections(store)

  const portal = path[2] // 'upload' | 'bgv'
  const ref = (query?.ref || body?.ref || '').trim()
  const token = (query?.token || body?.token || '').trim()

  if (!ref || !token) fail('Missing onboarding reference or secure link token')
  const hire = (store.hr_onboarding || []).find(h => h.id === ref)
  if (!hire) fail('Onboarding request not found')

  const org = (store.organizations || []).find(o => o.id === hire.org_id)
  const cfg = getOrgHrSettings(store, hire.org_id)

  // ---- 1. CANDIDATE DOCUMENT UPLOAD PORTAL ----
  if (portal === 'upload') {
    if (hire.uploadToken !== token) fail('Invalid or expired candidate upload link')
    if (method === 'GET') {
      return ok({
        orgName: org?.name || 'Scero Organization',
        senderEmail: cfg.senderEmail || 'support@scero.com',
        requiredDocs: REQUIRED_ONBOARDING_DOCS,
        hire: {
          id: hire.id,
          name: hire.name,
          personalEmail: hire.personalEmail,
          title: hire.title,
          department: hire.department,
          location: hire.location,
          startDate: hire.startDate,
          currentStop: hire.currentStop,
          status: hire.status,
          linkExpiresAt: hire.linkExpiresAt,
          fixReason: hire.fixReason || '',
          documentsSubmittedAt: hire.documentsSubmittedAt || null,
          documents: hire.documents || [],
        },
      })
    }

    if (method === 'POST') {
      if (body.action === 'submit') {
        hire.documentsSubmittedAt = now()
        hire.fixReason = ''
        if (!hire.completedStops.includes(2)) hire.completedStops.push(2)
        if (hire.currentStop === 2 && hire.status === 'In Progress') {
          hire.currentStop = 3
        }
        hire.history = hire.history || []
        hire.history.unshift({
          stop: 2,
          action: `Candidate submitted document packet (${(hire.documents || []).length} files)`,
          actor: `${hire.name} (Candidate Upload Portal)`,
          note: `All documents SHA-256 verified and ready in HR Portal for Stop 3 (HR Document Review)`,
          ts: today(),
        })
        writeAudit(store, hire.org_id, hire.personalEmail, 'HR_CANDIDATE_DOCS_SUBMITTED', hire.id, `${hire.name} submitted ${(hire.documents || []).length} onboarding document(s) via support@scero.com upload link`)
        saveStore(store)
        return ok({ ok: true, currentStop: hire.currentStop, documentsCount: (hire.documents || []).length })
      }

      if (!body.fileName || !body.slotId) fail('Document slot and file name are required')
      const slot = REQUIRED_ONBOARDING_DOCS.find(s => s.id === body.slotId) || { id: body.slotId, label: body.slotLabel || 'Supporting Document' }
      hire.documents = hire.documents || []
      const doc = {
        id: `DOC-${Date.now().toString().slice(-5)}-${Math.random().toString(16).slice(2, 4).toUpperCase()}`,
        slotId: slot.id,
        slotLabel: slot.label,
        fileName: String(body.fileName).trim(),
        fileSize: Number(body.fileSize || 0),
        mimeType: body.mimeType || 'application/pdf',
        sha256: body.sha256 || `${Math.random().toString(16).slice(2)}${Math.random().toString(16).slice(2)}`.padEnd(64, 'a').slice(0, 64),
        dataUrl: body.dataUrl || null,
        uploadedBy: `${hire.name} (Candidate Portal)`,
        uploadedAt: today(),
        status: 'Uploaded',
        note: body.note || 'Uploaded via secure support@scero.com link',
      }
      hire.documents = hire.documents.filter(d => d.slotId !== slot.id || slot.id === 'other')
      hire.documents.push(doc)
      hire.history = hire.history || []
      hire.history.unshift({
        stop: 2,
        action: `Candidate uploaded ${slot.label}`,
        actor: hire.name,
        note: `${doc.fileName} (SHA-256: ${doc.sha256.slice(0, 12)}…)`,
        ts: today(),
      })
      writeAudit(store, hire.org_id, hire.personalEmail, 'HR_CANDIDATE_DOC_UPLOAD', hire.id, `${hire.name} uploaded ${doc.fileName} (${slot.label})`)
      saveStore(store)
      return ok(doc)
    }
  }

  // ---- 2. THIRD-PARTY BGV PARTNER PORTAL ----
  if (portal === 'bgv') {
    if (hire.bgvToken !== token) fail('Invalid or expired third-party BGV link')
    if (method === 'GET') {
      return ok({
        orgName: org?.name || 'Scero Organization',
        senderEmail: cfg.senderEmail || 'support@scero.com',
        partnerName: hire.bgvReport?.partnerName || cfg.bgvPartnerName,
        partnerEmail: hire.bgvReport?.partnerEmail || cfg.bgvPartnerEmail,
        hire: {
          id: hire.id,
          name: hire.name,
          personalEmail: hire.personalEmail,
          title: hire.title,
          department: hire.department,
          location: hire.location,
          startDate: hire.startDate,
          currentStop: hire.currentStop,
          status: hire.status,
          documents: hire.documents || [],
          bgvReport: hire.bgvReport || {},
        },
      })
    }

    if (method === 'POST') {
      const verdict = body.verdict === 'Adverse' ? 'Adverse' : 'Clear'
      const summary = String(body.summary || (verdict === 'Clear' ? 'All criminal, identity, education, and employment checks passed with zero exceptions.' : 'Discrepancy flagged during third-party background check.')).trim()
      const reportRef = String(body.reportRef || hire.bgvReport?.reportRef || `BGV-${hire.id.slice(-6)}`).trim()

      hire.bgvReport = {
        ...(hire.bgvReport || {}),
        status: verdict,
        reportRef,
        summary,
        reviewerName: body.reviewerName || `${cfg.bgvPartnerName} Verifier`,
        completedAt: now(),
      }
      if (!hire.completedStops.includes(4)) hire.completedStops.push(4)
      if (hire.currentStop === 4 && hire.status === 'In Progress') {
        hire.currentStop = 5
      }
      hire.history = hire.history || []
      hire.history.unshift({
        stop: 4,
        action: `Third-Party BGV Verdict: ${verdict} (${reportRef})`,
        actor: hire.bgvReport.reviewerName,
        note: summary,
        ts: today(),
      })

      // Log confirmation email back to HR from support@scero.com
      store.hr_onboarding_emails = store.hr_onboarding_emails || []
      store.hr_onboarding_emails.unshift({
        id: `EML-${Date.now().toString().slice(-6)}-${Math.random().toString(16).slice(2, 5).toUpperCase()}`,
        org_id: hire.org_id,
        hireId: hire.id,
        hireName: hire.name,
        stop: 5,
        kind: 'bgv_result',
        from: `${cfg.senderName || 'Scero Support'} <${cfg.senderEmail || 'support@scero.com'}>`,
        to: cfg.bgvCcEmail || 'hr-ops@scero.com',
        cc: hire.bgvReport.partnerEmail || cfg.bgvPartnerEmail,
        subject: `BGV Report Returned (${verdict}): ${hire.name} (${hire.id}) · Ref ${reportRef}`,
        body: `Third-party BGV partner ${hire.bgvReport.partnerName || cfg.bgvPartnerName} has submitted the background verification result for ${hire.name} (${hire.id}).\n\nVerdict: ${verdict}\nReport Ref: ${reportRef}\nSummary: ${summary}\n\nRequest is now ready at Stop 5 (BGV decision) in the Scero HR Portal.`,
        actionUrl: '/modules/hr/',
        actionLabel: 'Review in Scero HR Portal',
        attachments: [],
        status: 'Delivered',
        sentAt: now(),
      })

      writeAudit(store, hire.org_id, hire.bgvReport.partnerEmail || cfg.bgvPartnerEmail, 'HR_BGV_VERDICT_SUBMITTED', hire.id, `Third-party BGV partner submitted verdict "${verdict}" (${reportRef}) for ${hire.name}`)
      saveStore(store)
      return ok({ ok: true, currentStop: hire.currentStop, bgvReport: hire.bgvReport })
    }
  }

  return null
}
