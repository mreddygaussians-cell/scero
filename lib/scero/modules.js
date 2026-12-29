/* Shared catalog of Scero modules, plans, pricing, and RBAC permission helpers. */

export const MODULE_CATALOG = [
  { id: 'hr', label: 'HR Suite', badge: 'HR MANAGEMENT', category: 'People & Access', policyModule: 'HR', monthlyPrice: 180, core: true, tag: 'End-to-end HR: Recruitment, 12-stop Onboarding Pipeline, People Directory, Org Chart, Absences, Payroll, HR Governance, HR Policies & HR Compliance.' },
  { id: 'train', label: 'Employee Trainings', badge: 'AWARENESS ACADEMY', category: 'People & Access', policyModule: 'TRAIN', monthlyPrice: 120, core: true, tag: 'Awareness Academy: 23+ narrated security, privacy, AI, PoSH & ethics courses with animated presenters, interactive drills, quizzes, certificates & studio.' },
  { id: 'iam', label: 'Access Management', badge: 'IAM & PIM', category: 'People & Access', policyModule: 'IAM', monthlyPrice: 240, core: false, tag: 'Ticket-backed provisioning, UAR & FIDO2 privileged access.' },
  { id: 'vrm', label: 'Vendor Management', badge: 'VRM / TPRM', category: 'Third-Party & Data', policyModule: 'VRM', monthlyPrice: 220, core: false, tag: 'End-to-end TPRM: 6-stop VRM Intake Pipeline, automated Security Questionnaires, Evidence Vault, Risk Findings, Annual Reviews & CoD Vault.' },
  { id: 'prv', label: 'Privacy Requirements', badge: 'GDPR / CCPA', category: 'Third-Party & Data', policyModule: 'PRV', monthlyPrice: 190, core: false, tag: 'DSAR intake, erasure SLAs & DPIA risk registry.' },
  { id: 'cust', label: 'Customer Management', badge: 'LIFECYCLE', category: 'Third-Party & Data', policyModule: 'CUST', monthlyPrice: 160, core: false, tag: 'Tenant isolation, KMS verification & data-purge SLAs.' },
  { id: 'bcp', label: 'Backups Engine', badge: 'DR / BCP', category: 'Infrastructure & Resilience', policyModule: 'BCP', monthlyPrice: 150, core: false, tag: 'WORM-immutable snapshots with RTO/RPO restore drills.' },
  { id: 'cfg', label: 'Baseline Configs', badge: 'CIS HARDENING', category: 'Infrastructure & Resilience', policyModule: 'CFG', monthlyPrice: 170, core: false, tag: 'CIS device profiles, golden images & IaC sentinel rules.' },
  { id: 'asset', label: 'Asset Register', badge: 'HARDWARE', category: 'Infrastructure & Resilience', policyModule: null, monthlyPrice: 110, core: false, tag: 'Fleet tracking, custodians & encryption state.' },
  { id: 'mdm', label: 'MDM Device Control', badge: 'JAMF / INTUNE', category: 'Infrastructure & Resilience', policyModule: null, monthlyPrice: 160, core: false, tag: 'Jamf/Intune remote wipe & lock telemetry.' },
  { id: 'vuln', label: 'Vulnerability Mgmt', badge: 'SECOPS', category: 'Detection & Operations', policyModule: null, monthlyPrice: 210, core: false, tag: 'Weekly CVE scans with a 7-day remediation SLA.' },
  { id: 'siem', label: 'SIEM & Audit Logging', badge: 'RETENTION', category: 'Detection & Operations', policyModule: null, monthlyPrice: 250, core: false, tag: 'Immutable WORM event streams & retention.' },
  { id: 'snow', label: 'ServiceDesk ITSM', badge: 'TICKETS', category: 'Detection & Operations', policyModule: null, monthlyPrice: 140, core: false, tag: 'Organization-wide ITSM ticketing: anyone-to-anyone assignment, Manager Team workload balancing, AI Smart Triage, SLAs, War Rooms, CAB & Knowledge Base.' },
  { id: 'integrations', label: 'Integrations', badge: 'CONNECTORS', category: 'Detection & Operations', policyModule: null, monthlyPrice: 140, core: true, tag: 'Connect AWS, Okta, GitHub, Jamf, CrowdStrike, Slack, Jira, Workday & webhooks with real-time evidence sync.' },
  { id: 'cal', label: 'Compliance Calendar', badge: 'SCHEDULE', category: 'Detection & Operations', policyModule: null, monthlyPrice: 90, core: true, tag: 'Recurring control scheduler with evidence milestones.' },
  { id: 'grc', label: 'Risk & Controls', badge: 'GRC MATRIX', category: 'Governance', policyModule: null, monthlyPrice: 260, core: false, tag: 'Risk register, master controls & framework cross-walk.' },
  { id: 'pol', label: 'Policies Library', badge: 'GOVERNANCE', category: 'Governance', policyModule: null, monthlyPrice: 150, core: true, tag: 'Master governance docs with live clause telemetry.' },
  { id: 'hub', label: 'Compliance Hub', badge: 'SOC 2 / ISO', category: 'Governance', policyModule: null, monthlyPrice: 200, core: true, tag: 'Continuous posture & CPA evidence export.' },
  { id: 'resilience', label: 'Business Resilience', badge: 'BCP / DR / BIA', category: 'Resilience & Trust', policyModule: 'BCP', monthlyPrice: 280, core: false, tag: 'BCP & DR plans, business impact analysis and tabletop exercises.' },
  { id: 'trust', label: 'Trust Center', badge: 'PUBLIC TRUST', category: 'Resilience & Trust', policyModule: null, monthlyPrice: 220, core: false, tag: 'Public trust page, gated security reports and AI questionnaire answers.' },
]

export const ALL_MODULE_IDS = MODULE_CATALOG.map(m => m.id)

export const MODULE_CATEGORIES = [
  'People & Access',
  'Third-Party & Data',
  'Infrastructure & Resilience',
  'Detection & Operations',
  'Governance',
  'Resilience & Trust',
]

export const PLAN_TIERS = {
  Growth: {
    name: 'Growth',
    basePrice: 499,
    defaultSeats: 25,
    includedModules: ['hr', 'train', 'cal', 'pol', 'hub', 'integrations'],
    description: 'Core compliance baseline for scaling teams',
  },
  Enterprise: {
    name: 'Enterprise',
    basePrice: 1499,
    defaultSeats: 150,
    includedModules: ['hr', 'train', 'iam', 'vrm', 'prv', 'bcp', 'cfg', 'asset', 'cal', 'grc', 'pol', 'hub', 'resilience', 'trust', 'integrations'],
    description: 'Full compliance automation across SOC 2, ISO 27001 & NIST',
  },
  Scale: {
    name: 'Scale',
    basePrice: 2999,
    defaultSeats: 500,
    includedModules: ALL_MODULE_IDS,
    description: 'All 20 modules with dedicated KMS, SSO/SCIM & multi-entity support',
  },
  Custom: {
    name: 'Custom',
    basePrice: 750,
    defaultSeats: 100,
    includedModules: ['hr', 'train', 'pol', 'hub', 'integrations'],
    description: 'A-la-carte module selection tailored per client',
  },
}

export function getModuleMeta(id) {
  return MODULE_CATALOG.find(m => m.id === id) || { id, label: id.toUpperCase(), badge: id.toUpperCase(), category: 'Other', monthlyPrice: 150, tag: '' }
}

export function calculateSubscriptionBilling(planName, enabledModules = [], cycle = 'monthly', seatLimit = 50) {
  const tier = PLAN_TIERS[planName] || PLAN_TIERS.Custom
  const uniqueMods = Array.from(new Set(enabledModules.filter(id => ALL_MODULE_IDS.includes(id))))
  const includedSet = new Set(tier.includedModules)
  const addonModules = uniqueMods.filter(id => !includedSet.has(id))
  const moduleAddonsPrice = planName === 'Custom'
    ? uniqueMods.reduce((sum, id) => sum + (getModuleMeta(id).monthlyPrice || 0), 0)
    : addonModules.reduce((sum, id) => sum + (getModuleMeta(id).monthlyPrice || 0), 0)
  const extraSeats = Math.max(0, Number(seatLimit || 0) - tier.defaultSeats)
  const seatOveragePrice = extraSeats * 8
  const rawMonthly = tier.basePrice + moduleAddonsPrice + seatOveragePrice
  const discountRate = cycle === 'annual' ? 0.15 : 0
  const totalMrr = Math.round(rawMonthly * (1 - discountRate))
  return {
    basePrice: tier.basePrice,
    moduleAddonsPrice,
    seatOveragePrice,
    addonModules,
    discountRate,
    totalMrr,
    annualContractValue: totalMrr * 12,
  }
}

/* Role normalization: supports legacy roles ('superadmin', 'admin') seamlessly alongside new 4-tier roles. */
export function normalizeRole(role) {
  if (role === 'superadmin' || role === 'platform_admin') return 'platform_admin'
  if (role === 'admin' || role === 'org_superadmin') return 'org_superadmin'
  if (role === 'manager') return 'manager'
  if (role === 'user') return 'user'
  if (role === 'auditor') return 'auditor'
  return 'user'
}

export const ROLE_META = {
  platform_admin: { label: 'Scero HQ Admin', short: 'Platform Admin', portalPath: '/admin/hq/', portalName: 'Scero HQ · Control Plane', pill: 'pill-blue' },
  org_superadmin: { label: 'Org Super Admin', short: 'Super Admin', portalPath: '/admin/org/', portalName: 'Organization Admin', pill: 'pill-blue' },
  manager: { label: 'Team Manager', short: 'Manager', portalPath: '/admin/manager/', portalName: 'Manager Portal', pill: 'pill-amber' },
  user: { label: 'Team Member', short: 'User', portalPath: '/admin/user/', portalName: 'User Workspace', pill: 'pill-green' },
  auditor: { label: 'External Auditor', short: 'Auditor', portalPath: '/', portalName: 'Auditor Console', pill: 'pill-amber' },
}

export function getRoleMeta(role) {
  return ROLE_META[normalizeRole(role)] || ROLE_META.user
}

/**
 * Computes effective accessible module IDs for any user by intersecting:
 *   Product-side Org enabled modules ∩ Manager Group allowed modules ∩ User allowed modules.
 */
export function computeEffectiveApps(user, org, groups = []) {
  const role = normalizeRole(user?.role)
  const orgMods = Array.isArray(org?.enabledModules) ? org.enabledModules : ALL_MODULE_IDS

  if (role === 'platform_admin') return ALL_MODULE_IDS
  if (role === 'auditor') {
    const auditorDefaults = ['hub', 'grc', 'pol']
    return auditorDefaults.filter(id => orgMods.includes(id))
  }
  if (role === 'org_superadmin') {
    if (Array.isArray(user?.apps)) return user.apps.filter(id => orgMods.includes(id))
    return [...orgMods]
  }

  const orgGroups = groups.filter(g => g.org_id === user?.org_id && g.status !== 'disabled')
  if (role === 'manager') {
    const myGroups = orgGroups.filter(g => g.id === user?.groupId || (Array.isArray(g.managerIds) && g.managerIds.includes(user?.id)))
    if (myGroups.length > 0) {
      const union = new Set()
      myGroups.forEach(g => (g.allowedModules || []).forEach(m => { if (orgMods.includes(m)) union.add(m) }))
      return Array.from(union)
    }
    if (Array.isArray(user?.apps)) return user.apps.filter(id => orgMods.includes(id))
    return []
  }

  // Standard User: must be within org enabled modules AND their group's allowed modules AND explicitly granted by manager
  const userGroup = orgGroups.find(g => g.id === user?.groupId)
  const groupMods = userGroup ? (userGroup.allowedModules || []) : orgMods
  const userMods = Array.isArray(user?.apps) ? user.apps : []
  return userMods.filter(id => orgMods.includes(id) && groupMods.includes(id))
}
