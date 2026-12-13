/* Shared Vendor Risk Management (VRM / TPRM) catalog: categories, risk tiers, 6-stop Intake Metro Pipeline,
   SIG-Lite 10-control Security Questionnaire, and required vendor evidence slots. */

export const VRM_CATEGORIES = [
  'Cloud & Infrastructure',
  'Identity & Security',
  'Data & AI',
  'Payments & Finance',
  'HR & Operations',
  'DevTools & Observability',
  'Design & Collaboration',
]

export const VRM_TIERS = [
  { id: 'Critical', label: 'Critical', color: '#c0392b', bg: '#fdeceb', minScore: 75 },
  { id: 'High', label: 'High', color: '#b76e00', bg: '#fef3e0', minScore: 50 },
  { id: 'Medium', label: 'Medium', color: '#0064e0', bg: '#eef4ff', minScore: 25 },
  { id: 'Low', label: 'Low', color: '#1a7f4b', bg: '#e3f6ec', minScore: 0 },
]

export const VRM_DATA_CLASSES = [
  'Customer PII',
  'Financial / Payment',
  'Authentication / Credentials',
  'Source Code / IP',
  'Employee HR Data',
  'Telemetry / Logs Only',
  'Public / Non-Sensitive',
]

export const VRM_REQUIRED_DOCS = [
  { id: 'soc2', label: 'SOC 2 Type II Report (or ISO 27001 Cert)', hint: 'Current independent audit opinion covering Security & Availability (PDF)', required: true },
  { id: 'dpa', label: 'Signed Data Processing Agreement (DPA)', hint: 'Executed DPA with SCCs / DPDP clauses & subprocessor notice terms (PDF)', required: true },
  { id: 'pentest', label: 'Annual Penetration Test Summary', hint: 'CREST/independent executive summary from last 12 months (PDF)', required: false },
  { id: 'coi', label: 'Cyber Liability Insurance (COI)', hint: 'Certificate of Insurance covering cyber & data breach liability (PDF)', required: false },
]

export const VRM_QUESTIONNAIRE = [
  { id: 'q1', domain: 'Audit & Assurance', weight: 12, text: 'Do you maintain an active SOC 2 Type II report or ISO/IEC 27001 certification with no unresolved qualified exceptions?' },
  { id: 'q2', domain: 'Encryption', weight: 12, text: 'Is all customer data encrypted at rest (AES-256) and in transit (TLS 1.2+ / 1.3) with managed key rotation?' },
  { id: 'q3', domain: 'Identity & Access', weight: 10, text: 'Do you support SAML 2.0 / OIDC SSO, enforce MFA for all internal administrative access, and follow least-privilege RBAC?' },
  { id: 'q4', domain: 'Vulnerability & Pen-Test', weight: 10, text: 'Do you perform independent penetration tests at least annually and remediate critical/high CVEs within defined SLAs?' },
  { id: 'q5', domain: 'Incident Response', weight: 12, text: 'Are you contractually committed to notifying us within 72 hours (or sooner) of confirming a security breach affecting our data?' },
  { id: 'q6', domain: 'Privacy & DPA', weight: 10, text: 'Will you execute our standard Data Processing Agreement (DPA) covering GDPR / India DPDP / CCPA erasure and transfer rights?' },
  { id: 'q7', domain: 'AI & Data Usage', weight: 10, text: 'Do you guarantee that our customer or enterprise data is NEVER used to train foundation or third-party AI models without opt-in?' },
  { id: 'q8', domain: 'Resilience & Backups', weight: 8, text: 'Are production backups encrypted, immutable/isolated, and tested for restoration (RTO/RPO) at least annually?' },
  { id: 'q9', domain: 'Subprocessors', weight: 8, text: 'Do you maintain a public subprocessor list and provide at least 30 days advance notice prior to onboarding new subprocessors?' },
  { id: 'q10', domain: 'Offboarding & Purge', weight: 8, text: 'Upon contract termination, do you purge all customer data (including backups) within 30 days and issue a signed Certificate of Destruction?' },
]

export const VRM_INTAKE_LINES = {
  discovery: { id: 'discovery', label: 'Discovery line', color: '#0064e0', light: '#eef4ff' },
  diligence: { id: 'diligence', label: 'Diligence line', color: '#7c3aed', light: '#f3ecff' },
  approval: { id: 'approval', label: 'Approval line', color: '#1a7f4b', light: '#e3f6ec' },
}

export const DEFAULT_VRM_STAGES = [
  {
    stop: 1,
    id: 'intake_request',
    line: 'discovery',
    title: 'Intake request',
    owner: 'Business Owner',
    sla: 'Instant',
    changeOfOwner: false,
    startsWhen: 'Business owner submits a new vendor intake with data scope, spend, and security contact.',
    actionItems: [
      'Capture vendor name, category, annual spend, and business justification',
      'Classify data types shared (PII, Financial, Credentials, Source Code)',
      'Provide vendor security contact email for automated assessment',
    ],
    automation: [
      'Generates unique reference ID (e.g. VRM-2026-4B91A2)',
      'Computes preliminary Inherent Risk Tier (Critical / High / Medium / Low)',
      'Creates immutable intake record mapped to Clause VRM-01',
    ],
    controls: ['SOC 2: CC9.2', 'ISO 27001: A.5.19'],
    ifStalls: 'Procurement Lead alerted if scope classification is incomplete for > 24h.',
  },
  {
    stop: 2,
    id: 'security_questionnaire',
    line: 'discovery',
    title: 'Security questionnaire',
    owner: 'Vendor Security',
    sla: '5 days',
    changeOfOwner: true,
    startsWhen: 'Intake advances to Stop 2; Scero automatically emails the vendor from support@scero.com.',
    actionItems: [
      'Vendor opens encrypted Security Assessment Portal link from support@scero.com',
      'Complete 10-control SIG-Lite / SOC 2 security questionnaire',
      'Upload SOC 2 Type II report, ISO 27001 cert, Signed DPA & Pen-Test summary',
    ],
    automation: [
      'Auto-emails vendor security contact from support@scero.com with 14-day portal link',
      'SHA-256 fingerprints every uploaded compliance artifact live into Scero VRM',
      'Auto-scores security responses (0–100%) and advances to Stop 3 on submission',
    ],
    controls: ['SOC 2: CC9.2', 'ISO 27001: A.5.20', 'NIST CSF: GV.SC-06'],
    ifStalls: 'Automated reminder sent at day 3 and day 5; owner can reissue link anytime.',
  },
  {
    stop: 3,
    id: 'evidence_review',
    line: 'diligence',
    title: 'SOC 2 & DPA review',
    owner: 'Security & Legal',
    sla: '48h',
    changeOfOwner: false,
    branchType: 'loop',
    branchLabel: 'No: request remediation',
    startsWhen: 'Vendor submits questionnaire responses and compliance evidence.',
    actionItems: [
      'Verify SOC 2 Type II audit period, opinion, and complementary user entity controls',
      'Confirm DPA execution, breach notification SLA (≤ 72h), and AI opt-out',
      'Approve diligence or return to Stop 2 ("Request remediation") with itemized gaps',
    ],
    automation: [
      'If returned, emails vendor itemized gap list from support@scero.com',
      'Flags missing or expiring SOC 2 / DPA artifacts automatically',
      'Records reviewer verification signature in immutable audit log',
    ],
    controls: ['SOC 2: CC9.2', 'ISO 27001: A.5.21'],
    ifStalls: 'Escalates to Head of GRC if security diligence exceeds 48 business hours.',
  },
  {
    stop: 4,
    id: 'risk_scoring',
    line: 'diligence',
    title: 'Residual risk scoring',
    owner: 'GRC / InfoSec',
    sla: '24h',
    changeOfOwner: false,
    branchType: 'close',
    branchLabel: 'No → Vendor rejected',
    startsWhen: 'SOC 2 & DPA diligence passes and open findings are logged.',
    actionItems: [
      'Review calculated Residual Risk Score and open POA&M findings',
      'Assign compensating controls or remediation deadlines for medium/high gaps',
      'Confirm residual risk is within organizational appetite or reject vendor',
    ],
    automation: [
      'Calculates dynamic Residual Risk Score from inherent tier, questionnaire score & findings',
      'Links unresolved findings directly to the Enterprise Risk Register',
      'On Reject: archives adverse assessment record for procurement compliance',
    ],
    controls: ['SOC 2: CC3.2', 'ISO 27001: A.5.22', 'NIST CSF: ID.RA-05'],
    ifStalls: 'CISO notified if Critical/High vendor awaits risk acceptance > 24h.',
  },
  {
    stop: 5,
    id: 'infosec_approval',
    line: 'approval',
    title: 'CISO & Legal sign-off',
    owner: 'CISO & Legal',
    sla: '24h',
    changeOfOwner: true,
    branchType: 'close',
    branchLabel: 'No → Vendor rejected',
    startsWhen: 'Residual risk score is finalized and within risk appetite.',
    actionItems: [
      'CISO certifies security posture & compensating control conditions',
      'Legal confirms MSA, DPA, and data-destruction clauses (Clause VRM-04)',
      'Approve vendor onboarding or reject with documented audit rationale',
    ],
    automation: [
      'Locks digital CISO + Legal approval hash to vendor compliance dossier',
      'Prepares Trust Center Subprocessor entry if vendor processes customer data',
      'Unlocks final Stop 6 production onboarding seal',
    ],
    controls: ['SOC 2: CC9.2', 'ISO 27001: A.5.19'],
    ifStalls: 'Executive escalation fires if sign-off remains pending past SLA.',
  },
  {
    stop: 6,
    id: 'approved_vendor',
    line: 'approval',
    title: 'Approved & live',
    owner: 'VRM Automation',
    sla: 'Instant',
    changeOfOwner: true,
    startsWhen: 'CISO & Legal sign-off gate is sealed.',
    actionItems: [
      'Promote vendor to active Vendor Registry with assigned risk tier & owner',
      'Schedule recurring Annual SOC 2 / Security Review (+12 months)',
      'Publish subprocessor to public Trust Center (if customer data in scope)',
    ],
    automation: [
      'Auto-adds vendor to live Vendor Registry & Evidence Vault',
      'Auto-creates Annual Review milestone in Compliance Calendar',
      'Auto-syncs subprocessor to Trust Center & writes VRM_VENDOR_APPROVED to audit log',
    ],
    controls: ['SOC 2: CC9.2', 'ISO 27001: A.5.22', 'NIST CSF: GV.SC-09'],
    ifStalls: 'Completes immediately upon sealing Stop 6.',
  },
]

export const DEFAULT_VRM_SETTINGS = {
  senderEmail: 'support@scero.com',
  senderName: 'Scero Security & VRM',
  vrmCcEmail: 'security-vrm@scero.com',
  questionnaireSlaDays: 5,
  annualReviewLeadDays: 30,
  codSlaDays: 30,
  autoEmailStop2: true,
  autoPublishSubprocessors: true,
}

export function getVrmStageMeta(stop) {
  return DEFAULT_VRM_STAGES.find(s => s.stop === Number(stop)) || DEFAULT_VRM_STAGES[0]
}

export function calculateVendorRiskScore({ tier = 'Medium', questionnaireScore = 80, soc2 = 'Valid', dpa = 'Executed', openFindings = 0, dataClasses = [] }) {
  let score = 20
  if (tier === 'Critical') score += 35
  else if (tier === 'High') score += 24
  else if (tier === 'Medium') score += 14
  else score += 6

  if (dataClasses.includes('Customer PII') || dataClasses.includes('Authentication / Credentials') || dataClasses.includes('Financial / Payment')) {
    score += 12
  }
  if (soc2 !== 'Valid') score += 18
  if (dpa !== 'Executed') score += 12
  score += Math.min(25, Number(openFindings || 0) * 9)
  // Good questionnaire lowers residual risk
  const qPenalty = Math.round(((100 - Math.min(100, Math.max(0, Number(questionnaireScore || 0)))) / 100) * 28)
  score = Math.max(8, Math.min(98, score - 14 + qPenalty))
  return score
}
