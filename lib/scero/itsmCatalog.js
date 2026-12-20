/* Enterprise ITSM & Organization-Wide Ticketing Catalog:
   Ticket Types, ITIL Priority & SLA Matrix, Status Lifecycle, Service Catalog Templates,
   Canned Response Macros, and Smart AI Triage / Auto-Routing Analyzer. */

export const TICKET_TYPES = [
  { id: 'INC', label: 'Incident', prefix: 'INC', color: '#c0392b', bg: '#fdeceb', desc: 'Unplanned interruption or degradation of a service or device.' },
  { id: 'REQ', label: 'Service Request', prefix: 'REQ', color: '#0064e0', bg: '#eef4ff', desc: 'Standard request for software, hardware, access, or information.' },
  { id: 'CHG', label: 'Change Request', prefix: 'CHG', color: '#7c3aed', bg: '#f3ecff', desc: 'Planned infrastructure, deployment, or policy change (CAB).' },
  { id: 'PRB', label: 'Problem', prefix: 'PRB', color: '#b76e00', bg: '#fef3e0', desc: 'Root-cause investigation for recurring incidents.' },
  { id: 'SEC', label: 'Security Alert', prefix: 'SEC', color: '#be123c', bg: '#fff1f2', desc: 'Phishing report, suspicious login, DLP or security concern.' },
  { id: 'HRQ', label: 'HR & People Query', prefix: 'HRQ', color: '#0d9488', bg: '#e6f7f5', desc: 'Payroll, benefits, onboarding, leave or workplace assistance.' },
]

export const TICKET_STATUSES = [
  { id: 'New', label: 'New', color: '#0064e0', bg: '#eef4ff' },
  { id: 'Assigned', label: 'Assigned', color: '#7c3aed', bg: '#f3ecff' },
  { id: 'In Progress', label: 'In Progress', color: '#b76e00', bg: '#fef3e0' },
  { id: 'Pending Info', label: 'Pending Info', color: '#6e6e73', bg: '#f2f2f7' },
  { id: 'Resolved', label: 'Resolved', color: '#1a7f4b', bg: '#e3f6ec' },
  { id: 'Closed', label: 'Closed', color: '#515154', bg: '#ececed' },
]

export const TICKET_PRIORITIES = [
  { id: 'P1', label: 'P1 · Critical', short: 'P1 Critical', color: '#c0392b', bg: '#fdeceb', responseHrs: 0.5, resolutionHrs: 4 },
  { id: 'P2', label: 'P2 · High', short: 'P2 High', color: '#c25e00', bg: '#fef3e0', responseHrs: 2, resolutionHrs: 8 },
  { id: 'P3', label: 'P3 · Medium', short: 'P3 Medium', color: '#0064e0', bg: '#eef4ff', responseHrs: 8, resolutionHrs: 24 },
  { id: 'P4', label: 'P4 · Low', short: 'P4 Low', color: '#515154', bg: '#f2f2f7', responseHrs: 24, resolutionHrs: 72 },
]

export const TICKET_CATEGORIES = [
  'IT & Endpoints',
  'Identity & Access (IAM)',
  'Cloud & DevOps',
  'Security & Compliance',
  'HR & Payroll',
  'Finance & Procurement',
  'Workplace & Facilities',
  'Customer Escalation',
]

export const IMPACT_LEVELS = ['Enterprise-Wide', 'Department / Team', 'Single User']
export const URGENCY_LEVELS = ['Critical (Work Stopped)', 'High (Degraded)', 'Normal', 'Low']

export function calculateItilPriority(impact, urgency) {
  if (impact === 'Enterprise-Wide' && (urgency === 'Critical (Work Stopped)' || urgency === 'High (Degraded)')) return 'P1'
  if (urgency === 'Critical (Work Stopped)' && impact === 'Department / Team') return 'P1'
  if (impact === 'Enterprise-Wide' || urgency === 'Critical (Work Stopped)') return 'P2'
  if (impact === 'Department / Team' && urgency === 'High (Degraded)') return 'P2'
  if (impact === 'Single User' && urgency === 'Low') return 'P4'
  return 'P3'
}

export const SERVICE_CATALOG_TEMPLATES = [
  {
    id: 'CAT-01',
    title: 'Software / SaaS Access Request',
    category: 'Identity & Access (IAM)',
    type: 'REQ',
    priority: 'P3',
    requiresApproval: true,
    eta: '4 hrs',
    defaultSubtasks: ['Verify manager approval', 'Provision SSO/RBAC group in Okta', 'Confirm user login & MFA'],
    description: 'Request access to AWS, GitHub, Jira, Figma, Slack channels, or enterprise SaaS licenses with automatic manager approval.',
    prefillDesc: 'Application / Tool requested:\nAccess level needed (Read / Write / Admin):\nBusiness justification:\nDuration (Permanent / Temporary):',
  },
  {
    id: 'CAT-02',
    title: 'Laptop / Hardware Malfunction',
    category: 'IT & Endpoints',
    type: 'INC',
    priority: 'P2',
    requiresApproval: false,
    eta: '4 hrs',
    defaultSubtasks: ['Run remote MDM diagnostic', 'Verify FileVault & backup state', 'Repair or issue loaner device'],
    description: 'Report broken display, battery failure, overheating, peripheral issue, or request a replacement company laptop.',
    prefillDesc: 'Device asset tag / serial:\nIssue symptoms:\nWhen did the issue start?\nWork blocked? (Yes / No):',
  },
  {
    id: 'CAT-03',
    title: 'VPN, Wi-Fi or Network Outage',
    category: 'Cloud & DevOps',
    type: 'INC',
    priority: 'P2',
    requiresApproval: false,
    eta: '2 hrs',
    defaultSubtasks: ['Check Zero Trust gateway telemetry', 'Validate DNS & SSL certificate', 'Verify connectivity restored'],
    description: 'Troubleshoot corporate VPN disconnects, office Wi-Fi issues, or cloud staging/production connectivity.',
    prefillDesc: 'Location (Office / Remote):\nNetwork / VPN Gateway:\nError message or screenshot details:',
  },
  {
    id: 'CAT-04',
    title: 'Production Change Request (CAB)',
    category: 'Cloud & DevOps',
    type: 'CHG',
    priority: 'P2',
    requiresApproval: true,
    eta: '24 hrs',
    defaultSubtasks: ['Peer review & security scan passed', 'Manager / CAB approval signed', 'Verify rollback plan tested', 'Post-deploy smoke check'],
    description: 'Schedule a production deployment, database migration, firewall rule update, or golden image rollout with Change Advisory review.',
    prefillDesc: 'Target service / environment:\nMaintenance window (UTC):\nChange summary:\nRollback procedure:',
  },
  {
    id: 'CAT-05',
    title: 'Report Phishing or Security Incident',
    category: 'Security & Compliance',
    type: 'SEC',
    priority: 'P1',
    requiresApproval: false,
    eta: '30 min',
    defaultSubtasks: ['Isolate affected endpoint / revoke token', 'Inspect SIEM & email headers', 'Block malicious sender/IOC', 'Document incident RCA'],
    description: 'Immediately escalate suspicious emails, credential exposure, lost devices, or anomalous cloud alerts to SecOps.',
    prefillDesc: 'Type of threat (Phishing / Lost Device / Unauthorized Access):\nTime noticed:\nAny links clicked or credentials entered?:',
  },
  {
    id: 'CAT-06',
    title: 'New Hire IT & Workstation Setup',
    category: 'IT & Endpoints',
    type: 'REQ',
    priority: 'P3',
    requiresApproval: true,
    eta: '24 hrs',
    defaultSubtasks: ['Allocate encrypted laptop from Asset Register', 'Create Google Workspace & Okta identity', 'Assign department Slack & GitHub teams', 'Ship welcome kit'],
    description: 'Coordinate Day-1 workstation allocation, MDM enrollment, and corporate identity provisioning for an incoming hire.',
    prefillDesc: 'New hire name & onboarding Ref (NH-...):\nStart date:\nDepartment & Reporting Manager:\nHardware preference (macOS / Windows):',
  },
  {
    id: 'CAT-07',
    title: 'Payroll, Tax or Leave Adjustment',
    category: 'HR & Payroll',
    type: 'HRQ',
    priority: 'P3',
    requiresApproval: false,
    eta: '12 hrs',
    defaultSubtasks: ['Review payroll / leave ledger', 'Verify supporting documents', 'Confirm update with employee'],
    description: 'Submit questions on payslips, bank verification, tax declarations, leave balance corrections, or employment letters.',
    prefillDesc: 'Topic (Payslip / Tax / Leave / Letter):\nPay period or dates affected:\nDetails:',
  },
  {
    id: 'CAT-08',
    title: 'Hardware / Vendor Procurement',
    category: 'Finance & Procurement',
    type: 'REQ',
    priority: 'P4',
    requiresApproval: true,
    eta: '48 hrs',
    defaultSubtasks: ['Confirm budget & manager sign-off', 'Verify vendor VRM compliance status', 'Issue PO & track delivery'],
    description: 'Request monitors, ergonomic accessories, team software subscriptions, or contractor tooling with manager approval.',
    prefillDesc: 'Item / Vendor name:\nEstimated cost:\nBusiness justification:\nDelivery address:',
  },
]

export const CANNED_MACROS = [
  {
    id: 'mac-ack',
    label: 'Acknowledge & Investigating',
    body: 'Hi there — I have picked up your ticket and started investigating. I will share the next update shortly.',
  },
  {
    id: 'mac-info',
    label: 'Request Additional Details',
    body: 'Could you please share a screenshot of the error message and confirm the exact timestamp when this occurred so we can reproduce and resolve it quickly?',
  },
  {
    id: 'mac-access',
    label: 'Access Provisioned (SSO)',
    body: 'Your requested access has been provisioned via Okta SSO with MFA enforced. Please sign out and sign back in, and confirm everything works as expected.',
  },
  {
    id: 'mac-resolve',
    label: 'Confirm Resolution & Close',
    body: 'We have completed the fix and verified service health. Please test on your end and rate your support experience — feel free to reply if anything else comes up!',
  },
]

export const DEFAULT_SLA_POLICIES = [
  { priority: 'P1', name: 'Critical / Major Incident', responseMins: 30, resolutionMins: 240, escalateAtPct: 75, businessHoursOnly: false },
  { priority: 'P2', name: 'High Priority', responseMins: 120, resolutionMins: 480, escalateAtPct: 80, businessHoursOnly: false },
  { priority: 'P3', name: 'Standard Business Request', responseMins: 480, resolutionMins: 1440, escalateAtPct: 85, businessHoursOnly: true },
  { priority: 'P4', name: 'Low Priority / Planned', responseMins: 1440, resolutionMins: 4320, escalateAtPct: 90, businessHoursOnly: true },
]

/* Real-time Smart AI Triage: classifies ticket title + description, recommends Type, Category,
   Priority, best-fit Assignee (balancing skill match + lowest current workload), matching KB articles,
   and a ready-to-send response suggestion. */
export function analyzeTicketSmartTriage({ title = '', description = '', people = [], kbArticles = [] }) {
  const text = `${title} ${description}`.toLowerCase()

  let type = 'REQ'
  let category = 'IT & Endpoints'
  let priority = 'P3'
  let requiresApproval = false
  let targetDepts = ['Engineering', 'Security & Compliance']
  let reasoning = []

  if (/(phish|breach|malware|ransom|hack|leak|suspicious|unauthori|compromis|lost laptop|stolen)/i.test(text)) {
    type = 'SEC'
    category = 'Security & Compliance'
    priority = 'P1'
    targetDepts = ['Security & Compliance']
    reasoning.push('Detected security threat keywords → routed as P1 Security Alert to Security & Compliance.')
  } else if (/(outage|down|crash|500|502|503|production|prod|cannot login|broken|unavailable|emergency)/i.test(text)) {
    type = 'INC'
    category = 'Cloud & DevOps'
    priority = /(production|prod|all users|enterprise|outage)/i.test(text) ? 'P1' : 'P2'
    targetDepts = ['Engineering', 'Security & Compliance']
    reasoning.push(`Detected service disruption signals → classified as ${priority} Incident.`)
  } else if (/(deploy|migration|firewall|release|upgrade|cab|schema|certificate|rollout)/i.test(text)) {
    type = 'CHG'
    category = 'Cloud & DevOps'
    priority = 'P2'
    requiresApproval = true
    targetDepts = ['Engineering']
    reasoning.push('Detected planned infrastructure/deployment change → flagged for Change Approval (CAB).')
  } else if (/(access|permission|role|okta|sso|github|aws|license|admin|mfa|password|vpn)/i.test(text)) {
    type = 'REQ'
    category = 'Identity & Access (IAM)'
    priority = 'P3'
    requiresApproval = /(admin|aws|prod|production|license)/i.test(text)
    targetDepts = ['Security & Compliance', 'Engineering']
    reasoning.push('Detected identity/access provisioning request → categorized under IAM.')
  } else if (/(payroll|salary|payslip|leave|pto|holiday|onboard|offboard|hr|benefit|tax|offer)/i.test(text)) {
    type = 'HRQ'
    category = 'HR & Payroll'
    priority = 'P3'
    targetDepts = ['People Operations', 'Finance & Legal']
    reasoning.push('Detected People Ops / Payroll keywords → routed to HR & Payroll.')
  } else if (/(invoice|budget|purchase|procure|vendor|reimburse|expense|po )/i.test(text)) {
    type = 'REQ'
    category = 'Finance & Procurement'
    priority = 'P4'
    requiresApproval = true
    targetDepts = ['Finance & Legal']
    reasoning.push('Detected procurement/finance terms → requires manager budget approval.')
  } else if (/(laptop|macbook|monitor|keyboard|wifi|printer|slow|screen|battery|zoom|slack)/i.test(text)) {
    type = 'INC'
    category = 'IT & Endpoints'
    priority = 'P3'
    targetDepts = ['Engineering']
    reasoning.push('Detected endpoint/workstation issue → assigned to IT & Endpoints.')
  } else {
    reasoning.push('General internal request → standard P3 SLA applied.')
  }

  // Pick best-fit assignee: matches target department AND has lowest active ticket load
  const deptMatches = people.filter(p => targetDepts.some(d => (p.department || '').toLowerCase().includes(d.toLowerCase())))
  const pool = deptMatches.length ? deptMatches : people
  const sorted = [...pool].sort((a, b) => (a.activeTickets || 0) - (b.activeTickets || 0))
  const recommendedAssignee = sorted[0] || null
  if (recommendedAssignee) {
    reasoning.push(`Lowest-load specialist: ${recommendedAssignee.name} (${recommendedAssignee.department}, ${recommendedAssignee.activeTickets || 0} active).`)
  }

  // Match relevant KB articles for instant self-service deflection
  const words = text.split(/[^a-z0-9]+/).filter(w => w.length >= 3)
  const matchedKb = kbArticles
    .map(article => {
      const hay = `${article.title} ${article.category} ${(article.tags || []).join(' ')} ${article.summary}`.toLowerCase()
      const score = words.reduce((acc, w) => acc + (hay.includes(w) ? 1 : 0), 0)
      return { article, score }
    })
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(x => x.article)

  const draftReply = type === 'SEC'
    ? 'Security Operations has received this alert as P1 Critical. Please disconnect the affected session/device immediately while we inspect CloudTrail/EDR telemetry and verify token revocation.'
    : type === 'CHG'
      ? 'Change Request logged for CAB review. Please confirm rollback validation and maintenance window stakeholders prior to execution.'
      : type === 'HRQ'
        ? 'Thank you for reaching out to People Operations. We are reviewing your HR/payroll record and will confirm the adjustment within the SLA window.'
        : 'Thanks for reporting this! We have triaged your ticket, verified the target SLA, and assigned an owner to resolve it promptly.'

  return {
    type,
    category,
    priority,
    requiresApproval,
    recommendedAssignee,
    matchedKb,
    draftReply,
    reasoning,
  }
}
