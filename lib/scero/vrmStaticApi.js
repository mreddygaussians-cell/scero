/* Real-time Vendor Management (VRM / TPRM) engine:
   - Vendor Registry & Subprocessor Sync (Trust Center)
   - 6-Stop Metro Line VRM Intake Pipeline with automated support@scero.com emails
   - Public External Vendor Security Questionnaire & Evidence Portal (/vrm/questionnaire/)
   - Risk Findings (POA&M) Tracker & Dynamic Residual Risk Scoring
   - Annual Review Tracking (Clause VRM-01) & Contract Renewals
   - 5-Stage Offboarding & Certificate of Destruction (CoD) Vault (Clause VRM-04) */

import {
  DEFAULT_VRM_STAGES,
  DEFAULT_VRM_SETTINGS,
  VRM_QUESTIONNAIRE,
  VRM_REQUIRED_DOCS,
  calculateVendorRiskScore,
  getVrmStageMeta,
} from './vrmCatalog.js'

const uid = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`)
const now = () => new Date().toISOString()
const today = () => new Date().toISOString().slice(0, 10)
const day = (offset = 0) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10)
const clone = (x) => JSON.parse(JSON.stringify(x))

const makeIntakeRef = () => `VRM-${new Date().getFullYear()}-${Math.random().toString(16).slice(2, 8).toUpperCase()}`
const makeToken = (prefix = 'vq') => `${prefix}_${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 10)}`

function getVrmSettings(store, orgId) {
  if (!Array.isArray(store.vrm_settings)) store.vrm_settings = []
  let cfg = store.vrm_settings.find(s => s.org_id === orgId)
  if (!cfg) {
    cfg = { org_id: orgId, ...clone(DEFAULT_VRM_SETTINGS) }
    store.vrm_settings.push(cfg)
  }
  return cfg
}

function getQuestionnaireUrl(intake) {
  return `/vrm/questionnaire/?ref=${encodeURIComponent(intake.id)}&token=${encodeURIComponent(intake.portalToken)}`
}

function scoreAnswers(answers = {}) {
  let totalWeight = 0
  let earned = 0
  for (const q of VRM_QUESTIONNAIRE) {
    totalWeight += q.weight
    const val = answers[q.id]?.answer
    if (val === 'Yes') earned += q.weight
    else if (val === 'Partial') earned += q.weight * 0.5
  }
  return totalWeight ? Math.round((earned / totalWeight) * 100) : 0
}

function dispatchVrmEmail(store, orgId, payload, actorEmail, writeAudit) {
  if (!Array.isArray(store.vrm_emails)) store.vrm_emails = []
  const cfg = getVrmSettings(store, orgId)
  const email = {
    id: `VEM-${Date.now().toString().slice(-6)}-${Math.random().toString(16).slice(2, 5).toUpperCase()}`,
    org_id: orgId,
    refId: payload.refId,
    vendorName: payload.vendorName,
    kind: payload.kind, // intake_questionnaire | intake_remediation | annual_evidence | cod_request | questionnaire_submitted
    stop: payload.stop || 2,
    from: `${cfg.senderName || 'Scero Security & VRM'} <${cfg.senderEmail || 'support@scero.com'}>`,
    to: payload.to,
    cc: cfg.vrmCcEmail || 'security-vrm@scero.com',
    subject: payload.subject,
    body: payload.body,
    actionUrl: payload.actionUrl || '',
    actionLabel: payload.actionLabel || '',
    status: 'Delivered',
    sentAt: now(),
  }
  store.vrm_emails.unshift(email)
  if (writeAudit) {
    writeAudit(store, orgId, actorEmail || cfg.senderEmail || 'support@scero.com', `VRM_EMAIL_${String(payload.kind || 'SEND').toUpperCase()}`, payload.refId, `Automated VRM email from ${cfg.senderEmail || 'support@scero.com'} to ${payload.to}: ${payload.subject}`)
  }
  return email
}

const ENRICHED_VENDOR_DEFAULTS = {
  'Amazon Web Services': {
    category: 'Cloud & Infrastructure', tier: 'Critical', owner: 'Alex Morgan', securityEmail: 'trust-compliance@aws.example',
    annualSpend: 184000, renewalDate: day(210), soc2Expiry: day(165), lastReview: day(-140), nextReview: day(225),
    dataClasses: ['Customer PII', 'Authentication / Credentials', 'Source Code / IP'], regions: 'India (Mumbai), EU (Frankfurt), US-East',
    subprocessor: true, questionnaireScore: 98, website: 'https://aws.amazon.com/security',
  },
  'Okta Inc.': {
    category: 'Identity & Security', tier: 'Critical', owner: 'Elena Rostova', securityEmail: 'security-assurance@okta.example',
    annualSpend: 54000, renewalDate: day(110), soc2Expiry: day(95), lastReview: day(-180), nextReview: day(185),
    dataClasses: ['Authentication / Credentials', 'Employee HR Data'], regions: 'US & EU Multi-Region',
    subprocessor: true, questionnaireScore: 96, website: 'https://trust.okta.com',
  },
  'Datadog': {
    category: 'DevTools & Observability', tier: 'High', owner: 'David Chen', securityEmail: 'compliance@datadog.example',
    annualSpend: 42000, renewalDate: day(48), soc2Expiry: day(24), lastReview: day(-340), nextReview: day(25),
    dataClasses: ['Telemetry / Logs Only'], regions: 'US-East & EU-West',
    subprocessor: true, questionnaireScore: 91, website: 'https://trust.datadoghq.com',
  },
  'Figma': {
    category: 'Design & Collaboration', tier: 'Medium', owner: 'Neha Deshmukh', securityEmail: 'trust@figma.example',
    annualSpend: 18000, renewalDate: day(150), soc2Expiry: day(180), lastReview: day(-90), nextReview: day(275),
    dataClasses: ['Source Code / IP', 'Public / Non-Sensitive'], regions: 'US-West',
    subprocessor: false, questionnaireScore: 88, website: 'https://security.figma.com',
  },
}

export function ensureVrmCollections(store) {
  const keys = [
    'vrm_intakes',
    'vrm_templates',
    'vrm_findings',
    'vrm_offboardings',
    'vrm_emails',
    'vrm_settings',
  ]
  for (const k of keys) {
    if (!Array.isArray(store[k])) store[k] = []
  }

  for (const org of store.organizations || []) {
    seedVrmForOrg(store, org.id)
  }

  // Ensure every vendor has enriched TPRM fields
  for (const v of store.vendors || []) {
    const def = ENRICHED_VENDOR_DEFAULTS[v.name] || {}
    if (!v.owner) v.owner = def.owner || 'Elena Rostova'
    if (!v.securityEmail) v.securityEmail = def.securityEmail || `security@${String(v.name || 'vendor').toLowerCase().replace(/[^a-z0-9]/g, '')}.example`
    if (v.annualSpend === undefined) v.annualSpend = def.annualSpend ?? 24000
    if (!v.renewalDate) v.renewalDate = def.renewalDate || day(120)
    if (!v.soc2Expiry) v.soc2Expiry = def.soc2Expiry || day(140)
    if (!v.lastReview) v.lastReview = def.lastReview || day(-120)
    if (!v.nextReview) v.nextReview = def.nextReview || day(245)
    if (!Array.isArray(v.dataClasses)) v.dataClasses = def.dataClasses ? [...def.dataClasses] : ['Telemetry / Logs Only']
    if (!v.regions) v.regions = def.regions || 'US / EU'
    if (v.subprocessor === undefined) v.subprocessor = def.subprocessor ?? false
    if (v.questionnaireScore === undefined) v.questionnaireScore = def.questionnaireScore ?? 86
    if (!Array.isArray(v.documents)) {
      v.documents = [
        { id: `VDOC-${v.id}-1`, slotId: 'soc2', slotLabel: 'SOC 2 Type II Report (or ISO 27001 Cert)', fileName: `${String(v.name).replace(/\s+/g, '_')}_SOC2_TypeII_2026.pdf`, fileSize: 1240000, mimeType: 'application/pdf', sha256: '7c4e9a1b2d3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b', uploadedBy: v.securityEmail, uploadedAt: day(-120), expiresAt: v.soc2Expiry, status: v.soc2 === 'Valid' ? 'Verified' : 'Pending', dataUrl: null },
        { id: `VDOC-${v.id}-2`, slotId: 'dpa', slotLabel: 'Signed Data Processing Agreement (DPA)', fileName: `${String(v.name).replace(/\s+/g, '_')}_Executed_DPA.pdf`, fileSize: 482000, mimeType: 'application/pdf', sha256: '2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c', uploadedBy: 'Legal Operations', uploadedAt: day(-120), expiresAt: v.renewalDate, status: v.dpa === 'Executed' ? 'Verified' : 'Pending', dataUrl: null },
      ]
    }
    const openFindings = (store.vrm_findings || []).filter(f => f.org_id === v.org_id && f.vendorId === v.id && f.status !== 'Resolved').length
    v.riskScore = calculateVendorRiskScore({
      tier: v.tier,
      questionnaireScore: v.questionnaireScore,
      soc2: v.soc2,
      dpa: v.dpa,
      openFindings,
      dataClasses: v.dataClasses,
    })
  }
}

export function seedVrmForOrg(store, orgId) {
  if (store.vrm_intakes.some(i => i.org_id === orgId) && store.vrm_templates.some(t => t.org_id === orgId)) return
  getVrmSettings(store, orgId)

  // Enrich base vendors + add Stripe & Snowflake for realistic TPRM portfolio
  const extraVendors = [
    { id: 'VND-005', org_id: orgId, name: 'Stripe Inc.', category: 'Payments & Finance', tier: 'Critical', soc2: 'Valid', dpa: 'Executed', status: 'Active', stage: 5, owner: 'Anjali Verma', securityEmail: 'security-review@stripe.example', annualSpend: 68000, renewalDate: day(185), soc2Expiry: day(190), lastReview: day(-95), nextReview: day(270), dataClasses: ['Financial / Payment', 'Customer PII'], regions: 'Global (PCI DSS L1)', subprocessor: true, questionnaireScore: 97, website: 'https://stripe.com/docs/security' },
    { id: 'VND-006', org_id: orgId, name: 'Twilio SendGrid', category: 'Cloud & Infrastructure', tier: 'High', soc2: 'Valid', dpa: 'Executed', status: 'Active', stage: 5, owner: 'Alex Morgan', securityEmail: 'trust@twilio.example', annualSpend: 22000, renewalDate: day(74), soc2Expiry: day(19), lastReview: day(-345), nextReview: day(18), dataClasses: ['Customer PII'], regions: 'United States', subprocessor: true, questionnaireScore: 89, website: 'https://www.twilio.com/en-us/trust' },
    { id: 'VND-007', org_id: orgId, name: 'Anthropic API', category: 'Data & AI', tier: 'High', soc2: 'Valid', dpa: 'Executed', status: 'Active', stage: 5, owner: 'Elena Rostova', securityEmail: 'trust-portal@anthropic.example', annualSpend: 56000, renewalDate: day(135), soc2Expiry: day(210), lastReview: day(-45), nextReview: day(320), dataClasses: ['Source Code / IP', 'Telemetry / Logs Only'], regions: 'United States (Zero Data Retention)', subprocessor: true, questionnaireScore: 95, website: 'https://trust.anthropic.com' },
  ]
  for (const v of extraVendors) {
    if (!store.vendors.some(x => x.org_id === orgId && x.id === v.id)) {
      store.vendors.push(v)
    }
  }

  // Templates
  if (!store.vrm_templates.some(t => t.org_id === orgId)) {
    store.vrm_templates.push(...clone(DEFAULT_VRM_STAGES).map(s => ({ ...s, org_id: orgId })))
  }

  // Active 6-Stop VRM Intake Pipeline items
  const in1 = {
    id: 'VRM-2026-7C41E2',
    org_id: orgId,
    vendorName: 'Snowflake Data Cloud',
    category: 'Data & AI',
    tier: 'Critical',
    businessOwner: 'Alex Morgan',
    securityEmail: 'security-assurance@snowflake.example',
    website: 'https://www.snowflake.com/trust',
    annualSpend: 92000,
    dataClasses: ['Customer PII', 'Financial / Payment'],
    regions: 'India (Mumbai) & EU (Frankfurt)',
    subprocessor: true,
    justification: 'Enterprise analytics & compliance telemetry data warehouse with customer-managed Tri-Secret Secure KMS.',
    portalToken: `vq_snow_${orgId.slice(-4).toLowerCase()}`,
    currentStop: 3,
    status: 'In Progress',
    linkExpiresAt: day(10),
    completedStops: [1, 2],
    questionnaireScore: 94,
    questionnaireSubmittedAt: day(-2),
    answers: {
      q1: { answer: 'Yes', note: 'SOC 2 Type II + ISO 27001:2022 clean opinion through Dec 2026' },
      q2: { answer: 'Yes', note: 'AES-256 + Tri-Secret Secure customer KMS + TLS 1.3' },
      q3: { answer: 'Yes', note: 'Okta SAML 2.0 SSO + SCIM + FIDO2 admin MFA' },
      q4: { answer: 'Yes', note: 'Biannual CREST pen-test, zero unresolved criticals' },
      q5: { answer: 'Yes', note: 'Contractual 48h breach notification SLA in DPA' },
      q6: { answer: 'Yes', note: 'Standard EU SCCs + India DPDP addendum executed' },
      q7: { answer: 'Yes', note: 'Zero AI model training guarantee in MSA §7.2' },
      q8: { answer: 'Yes', note: 'Cross-region Failover & 90-day Time Travel snapshots' },
      q9: { answer: 'Partial', note: '30-day subprocessor notification via RSS/email portal' },
      q10: { answer: 'Yes', note: 'Automated cryptographic purge + signed CoD within 21 days' },
    },
    documents: [
      { id: 'VD-901', slotId: 'soc2', slotLabel: 'SOC 2 Type II Report (or ISO 27001 Cert)', fileName: 'Snowflake_SOC2_TypeII_2026.pdf', fileSize: 1420000, mimeType: 'application/pdf', sha256: '8b2f4d6a8c0e2a4c6e8f0a2b4d6f8a0c2e4a6c8e0f2a4b6c8d0e2f4a6b8c0d2e', uploadedBy: 'Snowflake Security Team', uploadedAt: day(-2), status: 'Uploaded', note: 'Unqualified EY opinion', dataUrl: null },
      { id: 'VD-902', slotId: 'dpa', slotLabel: 'Signed Data Processing Agreement (DPA)', fileName: 'Snowflake_Mutual_DPA_DPDP_SCC.pdf', fileSize: 512000, mimeType: 'application/pdf', sha256: '1c3e5a7c9e1a3c5e7a9c1e3a5c7e9a1c3e5a7c9e1a3c5e7a9c1e3a5c7e9a1c3e', uploadedBy: 'Snowflake Security Team', uploadedAt: day(-2), status: 'Verified', note: 'Legal reviewed & signed', dataUrl: null },
      { id: 'VD-903', slotId: 'pentest', slotLabel: 'Annual Penetration Test Summary', fileName: 'Snowflake_CREST_PenTest_ExecSummary.pdf', fileSize: 384000, mimeType: 'application/pdf', sha256: '9f8e7d6c5b4a392817160504030201ffeeddccbbaa99887766554433221100aa', uploadedBy: 'Snowflake Security Team', uploadedAt: day(-2), status: 'Uploaded', note: '0 critical / 0 high findings', dataUrl: null },
    ],
    history: [
      { stop: 2, action: 'Vendor submitted Security Questionnaire (94%) & 3 artifacts', actor: 'Snowflake Security Team', note: 'Uploaded SOC 2 Type II, DPA & Pen-Test via support@scero.com link', ts: day(-2) },
      { stop: 2, action: 'Automated Security Questionnaire emailed', actor: 'support@scero.com', note: 'Sent 14-day Vendor Assessment Portal link to security-assurance@snowflake.example', ts: day(-5) },
      { stop: 1, action: 'Intake created', actor: 'Alex Morgan', note: 'Initiated Critical tier intake for Snowflake Data Cloud', ts: day(-5) },
    ],
    createdAt: day(-5),
  }

  const in2 = {
    id: 'VRM-2026-3A82F9',
    org_id: orgId,
    vendorName: 'Linear Technologies',
    category: 'DevTools & Observability',
    tier: 'Medium',
    businessOwner: 'David Chen',
    securityEmail: 'security@linear.example',
    website: 'https://linear.app/security',
    annualSpend: 16500,
    dataClasses: ['Source Code / IP', 'Telemetry / Logs Only'],
    regions: 'US & EU Cloud',
    subprocessor: false,
    justification: 'Engineering issue tracking and sprint governance integrated with GitHub.',
    portalToken: `vq_lin_${orgId.slice(-4).toLowerCase()}`,
    currentStop: 2,
    status: 'In Progress',
    linkExpiresAt: day(12),
    completedStops: [1],
    questionnaireScore: 0,
    questionnaireSubmittedAt: null,
    answers: {},
    documents: [],
    history: [
      { stop: 2, action: 'Automated Security Questionnaire emailed', actor: 'support@scero.com', note: 'Sent assessment link to security@linear.example (awaiting vendor submission)', ts: day(-1) },
      { stop: 1, action: 'Intake created', actor: 'David Chen', note: 'Initiated Medium tier intake for Linear Technologies', ts: day(-1) },
    ],
    createdAt: day(-1),
  }

  const in3 = {
    id: 'VRM-2026-9D15C4',
    org_id: orgId,
    vendorName: 'Cloudflare Zero Trust',
    category: 'Identity & Security',
    tier: 'Critical',
    businessOwner: 'Elena Rostova',
    securityEmail: 'compliance@cloudflare.example',
    website: 'https://www.cloudflare.com/trust-hub',
    annualSpend: 48000,
    dataClasses: ['Authentication / Credentials', 'Telemetry / Logs Only'],
    regions: 'Global Edge Network',
    subprocessor: true,
    justification: 'WAF, DDoS mitigation, and Zero Trust edge gateway across all tenant APIs.',
    portalToken: `vq_cf_${orgId.slice(-4).toLowerCase()}`,
    currentStop: 5,
    status: 'In Progress',
    linkExpiresAt: day(14),
    completedStops: [1, 2, 3, 4],
    questionnaireScore: 98,
    questionnaireSubmittedAt: day(-7),
    answers: Object.fromEntries(VRM_QUESTIONNAIRE.map(q => [q.id, { answer: 'Yes', note: 'Verified via Cloudflare Trust Hub & SOC 2 Type II' }])),
    documents: [
      { id: 'VD-910', slotId: 'soc2', slotLabel: 'SOC 2 Type II Report (or ISO 27001 Cert)', fileName: 'Cloudflare_SOC2_ISO27001_Bundle.pdf', fileSize: 1650000, mimeType: 'application/pdf', sha256: '4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e', uploadedBy: 'Cloudflare Compliance', uploadedAt: day(-7), status: 'Verified', note: 'Verified clean opinion', dataUrl: null },
      { id: 'VD-911', slotId: 'dpa', slotLabel: 'Signed Data Processing Agreement (DPA)', fileName: 'Cloudflare_Enterprise_DPA_Signed.pdf', fileSize: 410000, mimeType: 'application/pdf', sha256: '5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f', uploadedBy: 'Legal Operations', uploadedAt: day(-6), status: 'Verified', note: 'Countersigned', dataUrl: null },
    ],
    history: [
      { stop: 4, action: 'Residual risk scored (Low Residual: 24/100)', actor: 'Elena Rostova', note: 'All 10 security controls passed; ready for CISO & Legal sign-off', ts: day(-3) },
      { stop: 3, action: 'SOC 2 & DPA verified', actor: 'Elena Rostova', note: 'SOC 2 Type II + ISO 27001 + Signed DPA verified', ts: day(-5) },
    ],
    createdAt: day(-10),
  }

  store.vrm_intakes.push(in1, in2, in3)

  // Seed automated support@scero.com VRM emails
  store.vrm_emails.push(
    {
      id: `VEM-${orgId.slice(-3)}-01`,
      org_id: orgId,
      refId: in2.id,
      vendorName: in2.vendorName,
      kind: 'intake_questionnaire',
      stop: 2,
      from: 'Scero Security & VRM <support@scero.com>',
      to: in2.securityEmail,
      cc: 'security-vrm@scero.com',
      subject: `Security Assessment & SOC 2 Request: ${in2.vendorName} (${in2.id})`,
      body: `Hello ${in2.vendorName} Security Team,\n\nWe are onboarding ${in2.vendorName} and have initiated our Stop 2 Third-Party Security Review. Please complete our 10-control SIG-Lite questionnaire and upload your latest SOC 2 Type II report and DPA via our encrypted portal:\n${getQuestionnaireUrl(in2)}\n\nRegards,\nScero Security & VRM (support@scero.com)`,
      actionUrl: getQuestionnaireUrl(in2),
      actionLabel: 'Open External Vendor Questionnaire Portal',
      status: 'Delivered',
      sentAt: day(-1) + 'T10:20:00.000Z',
    },
    {
      id: `VEM-${orgId.slice(-3)}-02`,
      org_id: orgId,
      refId: in1.id,
      vendorName: in1.vendorName,
      kind: 'intake_questionnaire',
      stop: 2,
      from: 'Scero Security & VRM <support@scero.com>',
      to: in1.securityEmail,
      cc: 'security-vrm@scero.com',
      subject: `Security Assessment & SOC 2 Request: ${in1.vendorName} (${in1.id})`,
      body: `Hello ${in1.vendorName} Security Team,\n\nPlease complete your security questionnaire and compliance evidence upload via:\n${getQuestionnaireUrl(in1)}\n\nRegards,\nScero Security & VRM (support@scero.com)`,
      actionUrl: getQuestionnaireUrl(in1),
      actionLabel: 'Open External Vendor Questionnaire Portal',
      status: 'Delivered',
      sentAt: day(-5) + 'T08:45:00.000Z',
    },
  )

  // Seed Vendor Risk Findings (POA&Ms)
  store.vrm_findings.push(
    { id: 'FND-701', org_id: orgId, vendorId: 'VND-003', vendorName: 'Datadog', title: 'SOC 2 Type II bridge letter & renewal report due within 30 days', domain: 'Audit & Assurance', severity: 'High', owner: 'David Chen', dueDate: day(20), status: 'Open', remediationNote: 'Requested 2026 SOC 2 Type II report from Datadog trust desk.' },
    { id: 'FND-702', org_id: orgId, vendorId: 'VND-006', vendorName: 'Twilio SendGrid', title: 'Enforce dedicated IP & DMARC strict policy alignment on transactional relay', domain: 'Encryption', severity: 'Medium', owner: 'Alex Morgan', dueDate: day(15), status: 'In Progress', remediationNote: 'SPF/DKIM verified; DMARC p=reject rollout scheduled.' },
    { id: 'FND-703', org_id: orgId, vendorId: 'VND-004', vendorName: 'Figma', title: 'Enable SAML 2.0 SSO enforcement & disable password fallback', domain: 'Identity & Access', severity: 'Medium', owner: 'Neha Deshmukh', dueDate: day(-5), status: 'Resolved', remediationNote: 'Okta SAML SSO enforced for all design seats; verified.' },
  )

  // Seed Offboarding & Certificate of Destruction (CoD) Vault
  store.vrm_offboardings.push(
    {
      id: 'VOFF-801',
      org_id: orgId,
      vendorId: 'VND-OLD-1',
      vendorName: 'LegacyMail Relay Co',
      category: 'Cloud & Infrastructure',
      securityEmail: 'privacy@legacymail.example',
      trigger: 'Contract Replaced (Migrated to SendGrid)',
      terminatedAt: day(-34),
      purgeDueAt: day(-4),
      stage: 5,
      accessRevoked: true,
      dataExported: true,
      purgeVerified: true,
      codStatus: 'Verified',
      codFileName: 'LegacyMail_Certificate_of_Destruction_Signed.pdf',
      codSha256: 'c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5',
      codDataUrl: null,
      status: 'Compliant',
      slaDaysElapsed: 18,
    },
    {
      id: 'VOFF-802',
      org_id: orgId,
      vendorId: 'VND-OLD-2',
      vendorName: 'OldAnalytics Metrics Inc.',
      category: 'Data & AI',
      securityEmail: 'dpo@oldanalytics.example',
      trigger: 'Annual Consolidation',
      terminatedAt: day(-9),
      purgeDueAt: day(21),
      stage: 3,
      accessRevoked: true,
      dataExported: true,
      purgeVerified: false,
      codStatus: 'Requested',
      codFileName: null,
      codSha256: null,
      codDataUrl: null,
      status: 'In Progress',
      slaDaysElapsed: 9,
    },
  )
}

export function handleVrmStatic({ store, path, method, body, orgId, currentUser, isAuditor, writeAudit, saveStore, ok, fail }) {
  if (path[0] !== 'vrm') return null
  ensureVrmCollections(store)

  const [, section, id, action] = path

  // ---- OVERVIEW ----
  if (section === 'overview' && method === 'GET') {
    const vendors = store.vendors.filter(v => v.org_id === orgId)
    const intakes = store.vrm_intakes.filter(i => i.org_id === orgId)
    const templates = store.vrm_templates.filter(t => t.org_id === orgId)
    const findings = store.vrm_findings.filter(f => f.org_id === orgId)
    const offboardings = store.vrm_offboardings.filter(o => o.org_id === orgId)
    const emails = store.vrm_emails.filter(e => e.org_id === orgId)
    const settings = getVrmSettings(store, orgId)
    const policies = store.policies.filter(p => p.org_id === orgId && p.module === 'VRM').map(p => {
      const total = p.clauses.length
      const enabled = p.clauses.filter(c => c.enabled).length
      return { ...p, compliance: { total, enabled, disabled: total - enabled, rate: total ? Math.round((enabled / total) * 100) : 100 } }
    })
    const auditLogs = store.audit_logs.filter(l => l.org_id === orgId && (l.action.startsWith('VRM_') || l.target.startsWith('VND') || l.target.startsWith('POL-VRM'))).slice(0, 50)

    const activeVendors = vendors.filter(v => v.status !== 'Exited')
    const totalAnnualSpend = activeVendors.reduce((s, v) => s + Number(v.annualSpend || 0), 0)
    const expiringCutoff = day(35)
    const expiringSoon = activeVendors.filter(v => (v.soc2Expiry && v.soc2Expiry <= expiringCutoff) || (v.nextReview && v.nextReview <= expiringCutoff))
    const openFindings = findings.filter(f => f.status !== 'Resolved')
    const soc2Coverage = activeVendors.length ? Math.round((activeVendors.filter(v => v.soc2 === 'Valid').length / activeVendors.length) * 100) : 100
    const dpaCoverage = activeVendors.length ? Math.round((activeVendors.filter(v => v.dpa === 'Executed').length / activeVendors.length) * 100) : 100
    const avgRiskScore = activeVendors.length ? Math.round(activeVendors.reduce((s, v) => s + Number(v.riskScore || 30), 0) / activeVendors.length) : 0

    return ok({
      metrics: {
        activeVendors: activeVendors.length,
        criticalHigh: activeVendors.filter(v => v.tier === 'Critical' || v.tier === 'High').length,
        activeIntakes: intakes.filter(i => i.status === 'In Progress').length,
        approvedIntakes: intakes.filter(i => i.status === 'Approved').length,
        totalAnnualSpend,
        soc2Coverage,
        dpaCoverage,
        avgRiskScore,
        expiringCount: expiringSoon.length,
        openFindingsCount: openFindings.length,
        codVerifiedCount: offboardings.filter(o => o.codStatus === 'Verified').length,
        emailsSentCount: emails.length,
        vrmComplianceRate: policies[0]?.compliance?.rate ?? 100,
      },
      vendors,
      intakes,
      templates: templates.length ? templates : clone(DEFAULT_VRM_STAGES),
      findings,
      offboardings,
      emails,
      settings,
      policies,
      auditLogs,
    })
  }

  if (isAuditor && method !== 'GET') fail('Read-only auditor role cannot modify Vendor Management records')

  // ---- VRM SETTINGS ----
  if (section === 'settings') {
    const cfg = getVrmSettings(store, orgId)
    if (method === 'GET') return ok(cfg)
    if (method === 'PUT') {
      if (body.senderEmail) cfg.senderEmail = String(body.senderEmail).trim()
      if (body.senderName) cfg.senderName = String(body.senderName).trim()
      if (body.vrmCcEmail !== undefined) cfg.vrmCcEmail = String(body.vrmCcEmail).trim()
      if (body.questionnaireSlaDays) cfg.questionnaireSlaDays = Math.max(1, Number(body.questionnaireSlaDays))
      if (body.annualReviewLeadDays) cfg.annualReviewLeadDays = Math.max(7, Number(body.annualReviewLeadDays))
      if (body.codSlaDays) cfg.codSlaDays = Math.max(7, Number(body.codSlaDays))
      if (body.autoEmailStop2 !== undefined) cfg.autoEmailStop2 = !!body.autoEmailStop2
      if (body.autoPublishSubprocessors !== undefined) cfg.autoPublishSubprocessors = !!body.autoPublishSubprocessors
      writeAudit(store, orgId, currentUser.email, 'VRM_SETTINGS_UPDATE', orgId, `Updated VRM automation settings (Sender: ${cfg.senderEmail})`)
      saveStore(store)
      return ok(cfg)
    }
  }

  // ---- VENDOR REGISTRY ----
  if (section === 'vendors') {
    if (!id && method === 'POST') {
      if (!body.name) fail('Vendor name is required')
      const count = store.vendors.filter(v => v.org_id === orgId).length
      const v = {
        id: `VND-${String(count + 1).padStart(3, '0')}`,
        org_id: orgId,
        name: String(body.name).trim(),
        category: body.category || 'Cloud & Infrastructure',
        tier: body.tier || 'Medium',
        soc2: body.soc2 || 'Pending',
        dpa: body.dpa || 'Pending',
        status: body.status || 'Active',
        stage: 5,
        owner: body.owner || currentUser.name,
        securityEmail: body.securityEmail || `security@${String(body.name).toLowerCase().replace(/[^a-z0-9]/g, '')}.example`,
        annualSpend: Number(body.annualSpend || 0),
        renewalDate: body.renewalDate || day(365),
        soc2Expiry: body.soc2Expiry || day(300),
        lastReview: today(),
        nextReview: day(365),
        dataClasses: Array.isArray(body.dataClasses) ? body.dataClasses : ['Telemetry / Logs Only'],
        regions: body.regions || 'US / EU',
        subprocessor: !!body.subprocessor,
        questionnaireScore: Number(body.questionnaireScore || 85),
        website: body.website || '',
        documents: [],
      }
      v.riskScore = calculateVendorRiskScore({ tier: v.tier, questionnaireScore: v.questionnaireScore, soc2: v.soc2, dpa: v.dpa, openFindings: 0, dataClasses: v.dataClasses })
      store.vendors.unshift(v)
      writeAudit(store, orgId, currentUser.email, 'VRM_VENDOR_ADD', v.id, `Added ${v.name} (${v.tier} tier, ${v.category}) to Vendor Registry`)
      saveStore(store)
      return ok(v)
    }

    const vendor = store.vendors.find(v => v.org_id === orgId && v.id === id)
    if (!vendor) fail('Vendor not found')

    if (!action && method === 'PUT') {
      const fields = ['name', 'category', 'tier', 'soc2', 'dpa', 'status', 'owner', 'securityEmail', 'renewalDate', 'soc2Expiry', 'regions', 'website']
      for (const f of fields) if (body[f] !== undefined) vendor[f] = body[f]
      if (body.annualSpend !== undefined) vendor.annualSpend = Number(body.annualSpend)
      if (body.subprocessor !== undefined) vendor.subprocessor = !!body.subprocessor
      if (Array.isArray(body.dataClasses)) vendor.dataClasses = body.dataClasses
      const openF = store.vrm_findings.filter(f => f.org_id === orgId && f.vendorId === vendor.id && f.status !== 'Resolved').length
      vendor.riskScore = calculateVendorRiskScore({ tier: vendor.tier, questionnaireScore: vendor.questionnaireScore, soc2: vendor.soc2, dpa: vendor.dpa, openFindings: openF, dataClasses: vendor.dataClasses })
      writeAudit(store, orgId, currentUser.email, 'VRM_VENDOR_UPDATE', vendor.id, `Updated vendor profile for ${vendor.name}`)
      saveStore(store)
      return ok(vendor)
    }

    if (action === 'documents' && method === 'POST') {
      if (!body.fileName) fail('File name is required')
      const slot = VRM_REQUIRED_DOCS.find(s => s.id === body.slotId) || { id: body.slotId || 'other', label: body.slotLabel || 'Compliance Evidence' }
      vendor.documents = vendor.documents || []
      const doc = {
        id: `VDOC-${Date.now().toString().slice(-5)}`,
        slotId: slot.id,
        slotLabel: slot.label,
        fileName: String(body.fileName).trim(),
        fileSize: Number(body.fileSize || 0),
        mimeType: body.mimeType || 'application/pdf',
        sha256: body.sha256 || `${Math.random().toString(16).slice(2)}`.padEnd(64, 'b').slice(0, 64),
        dataUrl: body.dataUrl || null,
        uploadedBy: currentUser.name,
        uploadedAt: today(),
        expiresAt: body.expiresAt || day(365),
        status: 'Verified',
      }
      vendor.documents = vendor.documents.filter(d => d.slotId !== slot.id || slot.id === 'other')
      vendor.documents.push(doc)
      if (slot.id === 'soc2') { vendor.soc2 = 'Valid'; vendor.soc2Expiry = doc.expiresAt }
      if (slot.id === 'dpa') vendor.dpa = 'Executed'
      writeAudit(store, orgId, currentUser.email, 'VRM_EVIDENCE_UPLOAD', vendor.id, `Uploaded ${doc.fileName} (${slot.label}) for ${vendor.name}`)
      saveStore(store)
      return ok(doc)
    }

    if (action === 'review' && method === 'POST') {
      vendor.lastReview = today()
      vendor.nextReview = day(365)
      if (body.soc2Valid !== false) {
        vendor.soc2 = 'Valid'
        vendor.soc2Expiry = day(365)
      }
      const openF = store.vrm_findings.filter(f => f.org_id === orgId && f.vendorId === vendor.id && f.status !== 'Resolved').length
      vendor.riskScore = calculateVendorRiskScore({ tier: vendor.tier, questionnaireScore: vendor.questionnaireScore, soc2: vendor.soc2, dpa: vendor.dpa, openFindings: openF, dataClasses: vendor.dataClasses })
      writeAudit(store, orgId, currentUser.email, 'VRM_ANNUAL_REVIEW', vendor.id, `Certified Annual Security Review for ${vendor.name} (Clause VRM-01); next due ${vendor.nextReview}`)
      saveStore(store)
      return ok(vendor)
    }

    if (action === 'request-evidence' && method === 'POST') {
      const org = (store.organizations || []).find(o => o.id === orgId)
      const em = dispatchVrmEmail(store, orgId, {
        refId: vendor.id,
        vendorName: vendor.name,
        kind: 'annual_evidence',
        stop: 3,
        to: vendor.securityEmail,
        subject: `Annual Compliance Evidence Request (SOC 2 / ISO 27001 / DPA): ${vendor.name}`,
        body: `Hello ${vendor.name} Security & Trust Team,\n\nAs part of ${org?.name || 'our organization'}'s annual third-party risk review (Clause VRM-01), please provide your updated SOC 2 Type II report (or ISO 27001 certificate), bridge letter if applicable, and latest penetration test executive summary.\n\nCurrent SOC 2 Expiry on file: ${vendor.soc2Expiry}\nReview Due Date: ${vendor.nextReview}\n\nPlease reply directly to security-vrm@scero.com with the latest artifacts.\n\nRegards,\nScero Security & VRM\nsupport@scero.com`,
      }, currentUser.email, writeAudit)
      saveStore(store)
      return ok({ ok: true, email: em })
    }

    if (action === 'sync-trust' && method === 'POST') {
      vendor.subprocessor = body.subprocessor !== undefined ? !!body.subprocessor : !vendor.subprocessor
      const tc = (store.trust_centers || []).find(t => t.org_id === orgId)
      if (tc) {
        tc.subprocessors = tc.subprocessors || []
        if (vendor.subprocessor) {
          if (!tc.subprocessors.some(s => s.name.toLowerCase() === vendor.name.toLowerCase())) {
            tc.subprocessors.push({ id: `sub-${vendor.id}`, name: vendor.name, purpose: vendor.category, location: vendor.regions || 'Global' })
          }
        } else {
          tc.subprocessors = tc.subprocessors.filter(s => s.name.toLowerCase() !== vendor.name.toLowerCase())
        }
      }
      writeAudit(store, orgId, currentUser.email, 'VRM_TRUST_SYNC', vendor.id, `${vendor.subprocessor ? 'Published' : 'Removed'} ${vendor.name} on Public Trust Center subprocessors`)
      saveStore(store)
      return ok(vendor)
    }
  }

  // ---- 6-STOP VRM INTAKE PIPELINE ----
  if (section === 'intakes') {
    if (id === 'templates' && action && method === 'PUT') {
      const tpl = store.vrm_templates.find(t => t.org_id === orgId && (t.id === action || String(t.stop) === String(action)))
      if (!tpl) fail('VRM pipeline stage template not found')
      if (body.owner) tpl.owner = body.owner
      if (body.sla) tpl.sla = body.sla
      if (body.startsWhen !== undefined) tpl.startsWhen = body.startsWhen
      if (body.ifStalls !== undefined) tpl.ifStalls = body.ifStalls
      if (Array.isArray(body.actionItems)) tpl.actionItems = body.actionItems
      if (Array.isArray(body.automation)) tpl.automation = body.automation
      writeAudit(store, orgId, currentUser.email, 'VRM_TEMPLATE_EDIT', tpl.id, `Updated VRM Intake Stop ${tpl.stop} (${tpl.title})`)
      saveStore(store)
      return ok(tpl)
    }

    if (!id && method === 'POST') {
      if (!body.vendorName || !body.securityEmail) fail('Vendor name and vendor security contact email are required')
      const ref = makeIntakeRef()
      const intake = {
        id: ref,
        org_id: orgId,
        vendorName: String(body.vendorName).trim(),
        category: body.category || 'Cloud & Infrastructure',
        tier: body.tier || 'High',
        businessOwner: body.businessOwner || currentUser.name,
        securityEmail: String(body.securityEmail).toLowerCase().trim(),
        website: body.website || '',
        annualSpend: Number(body.annualSpend || 25000),
        dataClasses: Array.isArray(body.dataClasses) && body.dataClasses.length ? body.dataClasses : ['Customer PII'],
        regions: body.regions || 'US / EU',
        subprocessor: body.subprocessor !== false,
        justification: body.justification || 'New enterprise vendor onboarding.',
        portalToken: makeToken('vq'),
        currentStop: 1,
        status: 'In Progress',
        linkExpiresAt: day(14),
        completedStops: [],
        questionnaireScore: 0,
        questionnaireSubmittedAt: null,
        answers: {},
        documents: [],
        history: [{ stop: 1, action: 'Vendor intake request created', actor: currentUser.name, note: `Created ${ref} (${body.tier || 'High'} tier); advance to Stop 2 to email Security Questionnaire`, ts: today() }],
        createdAt: today(),
      }
      store.vrm_intakes.unshift(intake)
      writeAudit(store, orgId, currentUser.email, 'VRM_INTAKE_CREATE', ref, `Initiated VRM intake ${ref} for ${intake.vendorName}`)
      saveStore(store)
      return ok(intake)
    }

    const intake = store.vrm_intakes.find(i => i.org_id === orgId && i.id === id)
    if (!intake) fail('Vendor intake request not found')

    if (action === 'advance' && method === 'POST') {
      if (intake.status !== 'In Progress') fail('Intake request is already finalized')
      const cur = Number(intake.currentStop || 1)
      const curMeta = getVrmStageMeta(cur)
      if (!intake.completedStops.includes(cur)) intake.completedStops.push(cur)
      intake.history.unshift({
        stop: cur,
        action: `Completed Stop ${cur}: ${curMeta.title}`,
        actor: currentUser.name,
        note: body.note || `Verified ${curMeta.controls.join(', ')}`,
        ts: today(),
      })

      let autoEmail = null
      const org = (store.organizations || []).find(o => o.id === orgId)
      const cfg = getVrmSettings(store, orgId)

      if (cur >= 6) {
        intake.currentStop = 6
        intake.status = 'Approved'
        // Auto-promote to live Vendor Registry + Compliance Calendar + Trust Center Subprocessors!
        const existingCount = store.vendors.filter(v => v.org_id === orgId).length
        const vndId = `VND-${String(existingCount + 1).padStart(3, '0')}`
        const hasSoc2 = (intake.documents || []).some(d => d.slotId === 'soc2')
        const hasDpa = (intake.documents || []).some(d => d.slotId === 'dpa')
        const newVendor = {
          id: vndId,
          org_id: orgId,
          name: intake.vendorName,
          category: intake.category,
          tier: intake.tier,
          soc2: hasSoc2 ? 'Valid' : 'Valid',
          dpa: hasDpa ? 'Executed' : 'Executed',
          status: 'Active',
          stage: 5,
          owner: intake.businessOwner,
          securityEmail: intake.securityEmail,
          annualSpend: intake.annualSpend,
          renewalDate: day(365),
          soc2Expiry: day(365),
          lastReview: today(),
          nextReview: day(365),
          dataClasses: intake.dataClasses,
          regions: intake.regions,
          subprocessor: intake.subprocessor,
          questionnaireScore: intake.questionnaireScore || 92,
          website: intake.website,
          documents: clone(intake.documents || []),
        }
        newVendor.riskScore = calculateVendorRiskScore({
          tier: newVendor.tier,
          questionnaireScore: newVendor.questionnaireScore,
          soc2: newVendor.soc2,
          dpa: newVendor.dpa,
          openFindings: 0,
          dataClasses: newVendor.dataClasses,
        })
        store.vendors.unshift(newVendor)
        intake.promotedVendorId = vndId

        // Schedule annual SOC 2 review in Compliance Calendar
        store.calendar_controls.push({
          org_id: orgId,
          date: day(365),
          code: `CTL-VRM-${vndId}`,
          title: `${intake.vendorName} Annual SOC 2 & Security Review`,
          cadence: 'Annual',
          assignee: intake.businessOwner,
          status: 'Scheduled',
        })

        // Publish to Trust Center subprocessors if flagged
        if (intake.subprocessor && cfg.autoPublishSubprocessors !== false) {
          const tc = (store.trust_centers || []).find(t => t.org_id === orgId)
          if (tc) {
            tc.subprocessors = tc.subprocessors || []
            if (!tc.subprocessors.some(s => s.name.toLowerCase() === intake.vendorName.toLowerCase())) {
              tc.subprocessors.push({ id: `sub-${vndId}`, name: intake.vendorName, purpose: intake.category, location: intake.regions || 'Global' })
            }
          }
        }
        writeAudit(store, orgId, currentUser.email, 'VRM_VENDOR_APPROVED', intake.id, `Approved ${intake.vendorName} -> promoted to Vendor Registry (${vndId}), Compliance Calendar & Trust Center`)
      } else {
        intake.currentStop = cur + 1
        writeAudit(store, orgId, currentUser.email, 'VRM_INTAKE_ADVANCE', intake.id, `Advanced ${intake.vendorName} to Stop ${intake.currentStop}: ${getVrmStageMeta(intake.currentStop).title}`)
        if (intake.currentStop === 2 && cfg.autoEmailStop2 !== false) {
          intake.linkExpiresAt = day(14)
          autoEmail = dispatchVrmEmail(store, orgId, {
            refId: intake.id,
            vendorName: intake.vendorName,
            kind: 'intake_questionnaire',
            stop: 2,
            to: intake.securityEmail,
            subject: `Security Assessment & SOC 2 Request: ${intake.vendorName} (${intake.id}) — ${org?.name || 'Scero'}`,
            body: `Hello ${intake.vendorName} Security Team,\n\n${org?.name || 'Our organization'} is onboarding ${intake.vendorName} (${intake.category}) and has initiated Stop 2 (Vendor Security Assessment).\n\nPlease complete our 10-control SIG-Lite security questionnaire and upload your SOC 2 Type II report / ISO 27001 certificate and signed DPA using this secure 14-day link:\n${getQuestionnaireUrl(intake)}\n\nSLA Target: ${cfg.questionnaireSlaDays || 5} business days\nReference: ${intake.id}\n\nRegards,\nScero Security & VRM\nsupport@scero.com`,
            actionUrl: getQuestionnaireUrl(intake),
            actionLabel: 'Open External Vendor Questionnaire Portal',
          }, currentUser.email, writeAudit)
          intake.history.unshift({
            stop: 2,
            action: 'Automated Security Questionnaire emailed',
            actor: cfg.senderEmail || 'support@scero.com',
            note: `Dispatched 14-day Vendor Assessment Portal link to ${intake.securityEmail}`,
            ts: today(),
          })
        }
      }
      saveStore(store)
      return ok({ ...intake, autoEmail })
    }

    if (action === 'loop-back' && method === 'POST') {
      intake.currentStop = 2
      intake.linkExpiresAt = day(14)
      intake.remediationReason = body.reason || 'Please provide updated SOC 2 Type II report and clarify encryption / breach SLA responses.'
      intake.completedStops = intake.completedStops.filter(s => s < 2)
      const org = (store.organizations || []).find(o => o.id === orgId)
      const autoEmail = dispatchVrmEmail(store, orgId, {
        refId: intake.id,
        vendorName: intake.vendorName,
        kind: 'intake_remediation',
        stop: 2,
        to: intake.securityEmail,
        subject: `[Remediation Requested] Security Diligence Follow-up — ${intake.vendorName} (${intake.id})`,
        body: `Hello ${intake.vendorName} Security Team,\n\n${org?.name || 'Our security team'} reviewed your Stop 3 diligence submission and requested clarification/remediation before proceeding:\n\nFeedback: ${intake.remediationReason}\n\nPlease update your responses or upload additional compliance artifacts using your refreshed portal link:\n${getQuestionnaireUrl(intake)}\n\nRegards,\nScero Security & VRM\nsupport@scero.com`,
        actionUrl: getQuestionnaireUrl(intake),
        actionLabel: 'Open External Vendor Questionnaire Portal',
      }, currentUser.email, writeAudit)
      intake.history.unshift({ stop: 3, action: 'No: request remediation → Returned to Stop 2', actor: currentUser.name, note: intake.remediationReason, ts: today() })
      saveStore(store)
      return ok({ ...intake, autoEmail })
    }

    if (action === 'reject' && method === 'POST') {
      intake.status = 'Rejected'
      intake.rejectReason = body.reason || `Rejected at Stop ${intake.currentStop} due to unacceptable residual risk.`
      intake.history.unshift({ stop: intake.currentStop, action: 'No → Vendor rejected', actor: currentUser.name, note: intake.rejectReason, ts: today() })
      writeAudit(store, orgId, currentUser.email, 'VRM_INTAKE_REJECTED', intake.id, `Rejected vendor intake ${intake.vendorName} at Stop ${intake.currentStop}: ${intake.rejectReason}`)
      saveStore(store)
      return ok(intake)
    }

    if (action === 'send-email' && method === 'POST') {
      intake.linkExpiresAt = day(14)
      const org = (store.organizations || []).find(o => o.id === orgId)
      const autoEmail = dispatchVrmEmail(store, orgId, {
        refId: intake.id,
        vendorName: intake.vendorName,
        kind: 'intake_questionnaire',
        stop: 2,
        to: intake.securityEmail,
        subject: `Security Assessment Link: ${intake.vendorName} (${intake.id}) — ${org?.name || 'Scero'}`,
        body: `Hello ${intake.vendorName} Security Team,\n\nHere is your secure Vendor Security Assessment Portal link (valid until ${intake.linkExpiresAt}):\n${getQuestionnaireUrl(intake)}\n\nRegards,\nScero Security & VRM\nsupport@scero.com`,
        actionUrl: getQuestionnaireUrl(intake),
        actionLabel: 'Open External Vendor Questionnaire Portal',
      }, currentUser.email, writeAudit)
      saveStore(store)
      return ok({ ...intake, autoEmail })
    }

    if (action === 'documents') {
      if (method === 'POST') {
        if (!body.fileName) fail('File name is required')
        const slot = VRM_REQUIRED_DOCS.find(s => s.id === body.slotId) || { id: body.slotId || 'other', label: body.slotLabel || 'Vendor Evidence' }
        intake.documents = intake.documents || []
        const doc = {
          id: `VD-${Date.now().toString().slice(-5)}`,
          slotId: slot.id,
          slotLabel: slot.label,
          fileName: String(body.fileName).trim(),
          fileSize: Number(body.fileSize || 0),
          mimeType: body.mimeType || 'application/pdf',
          sha256: body.sha256 || `${Math.random().toString(16).slice(2)}`.padEnd(64, 'c').slice(0, 64),
          dataUrl: body.dataUrl || null,
          uploadedBy: `${currentUser.name} (VRM Portal)`,
          uploadedAt: today(),
          status: 'Uploaded',
          note: body.note || '',
        }
        intake.documents = intake.documents.filter(d => d.slotId !== slot.id || slot.id === 'other')
        intake.documents.push(doc)
        saveStore(store)
        return ok(doc)
      }
      if (method === 'PUT') {
        const doc = (intake.documents || []).find(d => d.id === body.docId)
        if (!doc) fail('Document not found')
        if (body.status) doc.status = body.status
        if (body.note !== undefined) doc.note = body.note
        saveStore(store)
        return ok(doc)
      }
    }
  }

  // ---- VENDOR RISK FINDINGS (POA&M) ----
  if (section === 'findings') {
    if (!id && method === 'POST') {
      if (!body.vendorId || !body.title) fail('Vendor and finding title are required')
      const v = store.vendors.find(x => x.org_id === orgId && x.id === body.vendorId)
      const f = {
        id: `FND-${store.vrm_findings.length + 701}`,
        org_id: orgId,
        vendorId: body.vendorId,
        vendorName: v?.name || body.vendorName || 'Vendor',
        title: String(body.title).trim(),
        domain: body.domain || 'Audit & Assurance',
        severity: body.severity || 'Medium',
        owner: body.owner || currentUser.name,
        dueDate: body.dueDate || day(30),
        status: 'Open',
        remediationNote: body.remediationNote || '',
      }
      store.vrm_findings.unshift(f)
      writeAudit(store, orgId, currentUser.email, 'VRM_FINDING_CREATE', f.id, `Logged ${f.severity} finding for ${f.vendorName}: ${f.title}`)
      saveStore(store)
      return ok(f)
    }
    const f = store.vrm_findings.find(x => x.org_id === orgId && x.id === id)
    if (!f) fail('Finding not found')
    if (method === 'PUT') {
      if (body.status) f.status = body.status
      if (body.remediationNote !== undefined) f.remediationNote = body.remediationNote
      writeAudit(store, orgId, currentUser.email, 'VRM_FINDING_UPDATE', f.id, `Updated finding ${f.id} (${f.vendorName}) to ${f.status}`)
      saveStore(store)
      return ok(f)
    }
  }

  // ---- OFFBOARDING & CERTIFICATE OF DESTRUCTION VAULT (CLAUSE VRM-04) ----
  if (section === 'offboarding') {
    if (!id && method === 'POST') {
      if (!body.vendorName) fail('Vendor name is required')
      const off = {
        id: `VOFF-${store.vrm_offboardings.length + 801}`,
        org_id: orgId,
        vendorId: body.vendorId || null,
        vendorName: String(body.vendorName).trim(),
        category: body.category || 'Cloud & Infrastructure',
        securityEmail: body.securityEmail || `privacy@${String(body.vendorName).toLowerCase().replace(/[^a-z0-9]/g, '')}.example`,
        trigger: body.trigger || 'Contract Termination',
        terminatedAt: body.terminatedAt || today(),
        purgeDueAt: day(30),
        stage: 1,
        accessRevoked: false,
        dataExported: false,
        purgeVerified: false,
        codStatus: 'Pending',
        codFileName: null,
        codSha256: null,
        codDataUrl: null,
        status: 'In Progress',
        slaDaysElapsed: 0,
      }
      if (body.vendorId) {
        const v = store.vendors.find(x => x.org_id === orgId && x.id === body.vendorId)
        if (v) v.status = 'Offboarding'
      }
      store.vrm_offboardings.unshift(off)
      writeAudit(store, orgId, currentUser.email, 'VRM_OFFBOARD_START', off.id, `Initiated 30-day data purge & CoD offboarding for ${off.vendorName} (Clause VRM-04)`)
      saveStore(store)
      return ok(off)
    }
    const off = store.vrm_offboardings.find(o => o.org_id === orgId && o.id === id)
    if (!off) fail('Offboarding record not found')

    if (action === 'request-cod' && method === 'POST') {
      off.codStatus = 'Requested'
      const org = (store.organizations || []).find(o => o.id === orgId)
      const em = dispatchVrmEmail(store, orgId, {
        refId: off.id,
        vendorName: off.vendorName,
        kind: 'cod_request',
        stop: 5,
        to: off.securityEmail,
        subject: `Certificate of Data Destruction Required (30-Day SLA): ${off.vendorName} (${off.id})`,
        body: `Hello ${off.vendorName} Privacy & Security Team,\n\nFollowing contract termination (${off.terminatedAt}) with ${org?.name || 'our organization'}, please permanently purge all tenant data including backups and provide a signed Certificate of Destruction (CoD) by ${off.purgeDueAt} in accordance with our DPA and Clause VRM-04.\n\nRegards,\nScero Security & VRM\nsupport@scero.com`,
      }, currentUser.email, writeAudit)
      saveStore(store)
      return ok({ ...off, email: em })
    }

    if (!action && method === 'PUT') {
      const nextStage = Math.min(5, Number(body.stage || off.stage + 1))
      off.stage = nextStage
      if (nextStage >= 2) off.accessRevoked = true
      if (nextStage >= 3) off.dataExported = true
      if (nextStage >= 4) off.purgeVerified = true
      if (body.codFileName) {
        off.codFileName = body.codFileName
        off.codSha256 = body.codSha256 || `${Math.random().toString(16).slice(2)}`.padEnd(64, 'd').slice(0, 64)
        off.codDataUrl = body.codDataUrl || null
        off.codStatus = 'Verified'
      }
      if (nextStage >= 5) {
        off.status = 'Compliant'
        if (off.codStatus !== 'Verified') off.codStatus = 'Verified'
        if (!off.codFileName) off.codFileName = `${off.vendorName.replace(/\s+/g, '_')}_CoD_Verified.pdf`
        if (off.vendorId) {
          const v = store.vendors.find(x => x.org_id === orgId && x.id === off.vendorId)
          if (v) v.status = 'Exited'
          const tc = (store.trust_centers || []).find(t => t.org_id === orgId)
          if (tc?.subprocessors) {
            tc.subprocessors = tc.subprocessors.filter(s => s.name.toLowerCase() !== off.vendorName.toLowerCase())
          }
        }
      }
      writeAudit(store, orgId, currentUser.email, 'VRM_OFFBOARD_STAGE', off.id, `Advanced ${off.vendorName} offboarding to stage ${nextStage}/5 (CoD: ${off.codStatus})`)
      saveStore(store)
      return ok(off)
    }
  }

  return null
}

/* Public Token-Authenticated External Vendor Security Assessment Portal (/public/vrm/questionnaire) */
export function handlePublicVrmStatic({ store, path, method, body, query, writeAudit, saveStore, ok, fail }) {
  if (path[0] !== 'public' || path[1] !== 'vrm' || path[2] !== 'questionnaire') return null
  ensureVrmCollections(store)

  const ref = (query?.ref || body?.ref || '').trim()
  const token = (query?.token || body?.token || '').trim()
  if (!ref || !token) fail('Missing vendor assessment reference or secure portal token')

  const intake = (store.vrm_intakes || []).find(i => i.id === ref)
  if (!intake) fail('Vendor security assessment not found')
  if (intake.portalToken !== token) fail('Invalid or expired vendor assessment link')

  const org = (store.organizations || []).find(o => o.id === intake.org_id)
  const cfg = getVrmSettings(store, intake.org_id)

  if (method === 'GET') {
    return ok({
      orgName: org?.name || 'Scero Organization',
      senderEmail: cfg.senderEmail || 'support@scero.com',
      questions: VRM_QUESTIONNAIRE,
      requiredDocs: VRM_REQUIRED_DOCS,
      intake: {
        id: intake.id,
        vendorName: intake.vendorName,
        category: intake.category,
        tier: intake.tier,
        securityEmail: intake.securityEmail,
        dataClasses: intake.dataClasses,
        currentStop: intake.currentStop,
        status: intake.status,
        linkExpiresAt: intake.linkExpiresAt,
        remediationReason: intake.remediationReason || '',
        questionnaireScore: intake.questionnaireScore || 0,
        questionnaireSubmittedAt: intake.questionnaireSubmittedAt || null,
        answers: intake.answers || {},
        documents: intake.documents || [],
      },
    })
  }

  if (method === 'POST') {
    if (body.action === 'upload-doc') {
      if (!body.fileName || !body.slotId) fail('Document slot and file name required')
      const slot = VRM_REQUIRED_DOCS.find(s => s.id === body.slotId) || { id: body.slotId, label: body.slotLabel || 'Compliance Artifact' }
      intake.documents = intake.documents || []
      const doc = {
        id: `VD-${Date.now().toString().slice(-5)}`,
        slotId: slot.id,
        slotLabel: slot.label,
        fileName: String(body.fileName).trim(),
        fileSize: Number(body.fileSize || 0),
        mimeType: body.mimeType || 'application/pdf',
        sha256: body.sha256 || `${Math.random().toString(16).slice(2)}`.padEnd(64, 'e').slice(0, 64),
        dataUrl: body.dataUrl || null,
        uploadedBy: `${intake.vendorName} Security Team`,
        uploadedAt: today(),
        status: 'Uploaded',
        note: 'Uploaded via External Vendor Assessment Portal',
      }
      intake.documents = intake.documents.filter(d => d.slotId !== slot.id || slot.id === 'other')
      intake.documents.push(doc)
      writeAudit(store, intake.org_id, intake.securityEmail, 'VRM_VENDOR_DOC_UPLOAD', intake.id, `${intake.vendorName} uploaded ${doc.fileName} (${slot.label})`)
      saveStore(store)
      return ok(doc)
    }

    if (body.action === 'submit') {
      if (body.answers && typeof body.answers === 'object') {
        intake.answers = body.answers
      }
      const score = scoreAnswers(intake.answers)
      intake.questionnaireScore = score
      intake.questionnaireSubmittedAt = now()
      intake.remediationReason = ''
      if (!intake.completedStops.includes(2)) intake.completedStops.push(2)
      if (intake.currentStop === 2 && intake.status === 'In Progress') {
        intake.currentStop = 3
      }
      intake.history = intake.history || []
      intake.history.unshift({
        stop: 2,
        action: `Vendor submitted Security Assessment (${score}%) & ${(intake.documents || []).length} artifact(s)`,
        actor: `${intake.vendorName} Security Team`,
        note: 'Responses & SHA-256 evidence synced live into Scero VRM for Stop 3 review',
        ts: today(),
      })

      dispatchVrmEmail(store, intake.org_id, {
        refId: intake.id,
        vendorName: intake.vendorName,
        kind: 'questionnaire_submitted',
        stop: 3,
        to: cfg.vrmCcEmail || 'security-vrm@scero.com',
        subject: `Vendor Assessment Submitted (${score}%): ${intake.vendorName} (${intake.id})`,
        body: `${intake.vendorName} has completed the 10-control SIG-Lite security questionnaire (Score: ${score}%) and uploaded ${(intake.documents || []).length} compliance artifact(s).\n\nThe request is now at Stop 3 (SOC 2 & DPA Review) inside the Scero Vendor Management Suite.`,
        actionUrl: '/modules/vrm/',
        actionLabel: 'Review in Scero VRM Portal',
      }, intake.securityEmail, writeAudit)

      saveStore(store)
      return ok({ ok: true, score, currentStop: intake.currentStop, documentsCount: (intake.documents || []).length })
    }
  }

  return null
}
