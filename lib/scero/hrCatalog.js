/* Scero HR Catalog — 8 Modules, 8 HR Controls (HR-01 to HR-08), and 7-Step Guided Workflow Tunnels
   Faithfully aligned to the Scero HR Product Overview specification. */

export const HR_DEPARTMENTS = [
  'Executive',
  'Engineering',
  'HR',
  'Sales',
  'Product',
  'Finance',
  'Operations',
  'Marketing',
  'Security & Compliance',
]

export const EMPLOYMENT_TYPES = ['Full-Time', 'Contractor', 'Part-Time', 'Intern']

export const HIRING_STAGES = [
  { id: 'Applied', label: 'Applied', color: '#6e6e73', bg: '#f5f5f7' },
  { id: 'Screening', label: 'HR Screening', color: '#0064e0', bg: '#eef4ff' },
  { id: 'Interview', label: 'Technical / Panel', color: '#7c3aed', bg: '#f3ecff' },
  { id: 'Final Round', label: 'Final Round', color: '#b76e00', bg: '#fef3e0' },
  { id: 'Offer Ready', label: 'Offer Ready', color: '#1a7f4b', bg: '#e3f6ec' },
  { id: 'Hired', label: 'Sent to Onboarding', color: '#0f766e', bg: '#e6f7f5' },
]

export const LEAVE_TYPES = [
  { id: 'Annual Leave', label: 'Annual PTO', color: '#0064e0', bg: '#e7f1fd', border: '#b8d4f8', defaultAllowance: 20 },
  { id: 'Sick Leave', label: 'Sick Leave', color: '#b76e00', bg: '#fef3e0', border: '#f5d49c', defaultAllowance: 10 },
  { id: 'Work From Home', label: 'Remote / WFH', color: '#0d9488', bg: '#e6f7f5', border: '#99e6dc', defaultAllowance: 24 },
  { id: 'Parental / Personal', label: 'Personal / Parental', color: '#7c3aed', bg: '#f3ecff', border: '#d6bdfc', defaultAllowance: 8 },
  { id: 'Public Holiday', label: 'Company Holiday', color: '#515154', bg: '#f2f2f7', border: '#d2d2d7', defaultAllowance: 12 },
]

/* Exact 8 HR Controls proven by the 8 Scero HR Workflow Tunnels (Slide 3) */
export const HR_CONTROLS_CATALOG = [
  { id: 'HR-01', title: 'Employee Agreement + Confidentiality Agreement', detail: 'Executed at onboarding and re-affirmed at exit interview.', owner: 'HR', frequency: 'At hire & exit', module: 'Onboarding & Offboarding' },
  { id: 'HR-02', title: 'Roles & responsibilities communicated', detail: 'At onboarding, via the job description and published live Org Chart.', owner: 'HR', frequency: 'At hire & role change', module: 'Onboarding & Org Chart' },
  { id: 'HR-03', title: 'Background verification', detail: 'Prior to hire, or within 30 days of start date.', owner: 'HR / BGV Vendor', frequency: 'Before hire / ≤30 days', module: 'Onboarding' },
  { id: 'HR-04', title: 'Policy acknowledgement', detail: 'InfoSec · Acceptable Use · BYOD — new hires + annual renewal.', owner: 'HR & All Staff', frequency: 'New hires + annual', module: 'HR Policy & Onboarding' },
  { id: 'HR-05', title: 'Employee Handbook acknowledgement', detail: 'Current Employee Handbook read and e-signed with timestamp.', owner: 'HR & All Staff', frequency: 'New hires + annual', module: 'HR Policy & Onboarding' },
  { id: 'HR-06', title: 'Security & privacy awareness training', detail: 'Mandatory security & privacy awareness induction + annual refresh.', owner: 'Security & HR', frequency: 'New hires + annual', module: 'Onboarding & LMS' },
  { id: 'HR-07', title: 'Annual performance evaluations', detail: 'Structured annual cycle: goals, self-assessment, manager rating, calibration & sign-off.', owner: 'HR & Managers', frequency: 'Annual', module: 'Performance Reviews' },
  { id: 'HR-08', title: 'Offboarding completion', detail: 'Asset return, access revoked by last day, settlement & register closed.', owner: 'HR, IT & Finance', frequency: 'Every separation', module: 'Offboarding' },
]

/* Owner role pill colors matching PDF slides */
export const TUNNEL_OWNER_STYLES = {
  HR: { bg: '#e8f1fd', color: '#0064e0' },
  Candidate: { bg: '#fef3e0', color: '#b76e00' },
  'BGV vendor': { bg: '#f3ecff', color: '#7c3aed' },
  Employee: { bg: '#e8f1fd', color: '#0064e0' },
  Manager: { bg: '#fdebf3', color: '#c02669' },
  Management: { bg: '#fdebf3', color: '#c02669' },
  IT: { bg: '#e6f7f5', color: '#0f766e' },
  Finance: { bg: '#e3f6ec', color: '#1a7f4b' },
  System: { bg: '#f0f2f5', color: '#515154' },
}

/* MODULE 2 · ONBOARDING TUNNEL (7 Steps · Slide 5) */
export const ONBOARDING_TUNNEL_STEPS = [
  {
    stop: 1,
    id: 'new_hire_request',
    owner: 'HR',
    title: 'New Hire Request',
    desc: 'HR fills name, email, mobile, job title, hire date, manager and department.',
    tag: 'Form submitted',
    controls: [],
    sla: 'Instant',
    actionItems: [
      'Enter candidate full name, personal email, mobile, job title, hire date, manager & department',
      'Upload Candidate CV (PDF) and Job Description (PDF)',
      'Create onboarding reference ID (NH-2026-XXXXXX)',
    ],
    automation: [
      'Generates unique onboarding reference and encrypted SHA-256 PDF vault',
      'Logs candidate in shared Employee Register with status "Onboarding"',
    ],
    ifStalls: 'HR verifies email and advances to Step 2 to send document request.',
  },
  {
    stop: 2,
    id: 'document_upload',
    owner: 'Candidate',
    title: 'Document upload',
    desc: 'Auto-email asks for education, identity and experience documents.',
    tag: 'HR notified',
    controls: [],
    sla: '3 days',
    actionItems: [
      'Candidate receives automated email from support@scero.in with 7-day upload link',
      'Candidate uploads Government Photo ID, Education Degrees & Past Experience documents',
      'Candidate digitally signs BGV consent & submits packet',
    ],
    automation: [
      'Auto-emails candidate from support@scero.in via configured SMTP server',
      'SHA-256 fingerprints every uploaded file and notifies HR immediately',
    ],
    ifStalls: 'HR re-sends the 7-day secure upload link from the candidate vault.',
  },
  {
    stop: 3,
    id: 'review_send_bgv',
    owner: 'HR',
    title: 'Review & send to BGV',
    desc: 'HR reviews documents and picks a BGV vendor; the vendor is emailed automatically.',
    tag: 'HR-03',
    controls: ['HR-03'],
    sla: '24h',
    actionItems: [
      'Verify Government ID, academic certificates, and prior experience letters',
      'Flag any unclear scan back to Step 2 (fix & resubmit) if needed',
      'Select accredited BGV vendor and dispatch encrypted verification packet',
    ],
    automation: [
      'Automatically emails selected BGV vendor from support@scero.in with secure BGV Portal link',
      'Records HR-03 screening initiation in immutable audit log',
    ],
    ifStalls: 'Escalates if document review exceeds 24 business hours.',
  },
  {
    stop: 4,
    id: 'bgv_report',
    owner: 'BGV vendor',
    title: 'BGV report',
    desc: 'Vendor submits the background verification report back to HR.',
    tag: 'Before hire / ≤30 days',
    controls: ['HR-03'],
    sla: '≤30 days',
    actionItems: [
      'BGV vendor verifies criminal, identity, education, and employment history',
      'Vendor submits Clear / Adverse verdict & report reference via BGV Portal',
      'Ensure completion before hire date or within 30 days (HR-03 SLA)',
    ],
    automation: [
      'Captures BGV partner verdict live and notifies HR Operations',
      'Files BGV report reference automatically as HR-03 audit evidence',
    ],
    ifStalls: 'Flags HR-03 Overdue alert on HR Compliance Dashboard if past 30 days.',
  },
  {
    stop: 5,
    id: 'hire_confirmed',
    owner: 'HR',
    title: 'Hire confirmed',
    desc: 'HR reviews the BGV result, finalises the hire date and sends confirmation.',
    tag: 'Hire date locked',
    controls: [],
    sla: '24h',
    actionItems: [
      'Review BGV clearance verdict and approve onboarding continuation',
      'Lock official start date and compensation record',
      'Send final joining confirmation & Day-1 welcome instructions',
    ],
    automation: [
      'Locks hire date on Employee Register and triggers IT workstation readiness',
      'If BGV is Adverse, HR can close request cleanly with documented rationale',
    ],
    ifStalls: 'Pending HR approval on BGV decision.',
  },
  {
    stop: 6,
    id: 'jd_role_briefing',
    owner: 'HR',
    title: 'JD & role briefing',
    desc: 'Job description, roles and responsibilities shared with the new hire.',
    tag: 'HR-02',
    controls: ['HR-02'],
    sla: 'Day 1',
    actionItems: [
      'Share signed Job Description PDF, reporting manager & department expectations',
      'Confirm security & compliance responsibilities for the role',
      'Capture new hire acknowledgement of role & responsibilities',
    ],
    automation: [
      'Automatically logs HR-02 evidence (Roles & responsibilities communicated)',
      'Syncs reporting line to live Organization Chart',
    ],
    ifStalls: 'Reminder sent to HR and reporting manager before Day 1.',
  },
  {
    stop: 7,
    id: 'onboarding_tasks',
    owner: 'Employee',
    title: 'Onboarding tasks',
    desc: 'Employee agreement, policy acks, handbook and security trainings.',
    tag: 'HR-01 · HR-04 · HR-05 · HR-06',
    controls: ['HR-01', 'HR-04', 'HR-05', 'HR-06'],
    sla: 'Within 14 days',
    actionItems: [
      'Sign Employee Agreement + Confidentiality Agreement (HR-01)',
      'Acknowledge InfoSec, Acceptable Use & BYOD policies (HR-04)',
      'Acknowledge Employee Handbook (HR-05)',
      'Complete Security & Privacy Awareness Training (HR-06)',
    ],
    automation: [
      'Marks hire 7/7 Successful hire and activates employee on shared Employee Register',
      'Automatically proves HR-01, HR-02, HR-03, HR-04, HR-05 & HR-06 on HR Compliance Dashboard',
    ],
    ifStalls: 'Automated reminders sent to employee and manager until all 4 items are signed.',
  },
]

/* MODULE 3 · OFFBOARDING TUNNEL (7 Steps · Slide 6) */
export const OFFBOARDING_TUNNEL_STEPS = [
  { stop: 1, id: 'termination_request', owner: 'HR', title: 'Termination Request', desc: 'HR logs the employee, reason, exit type and last working day.', tag: 'Form submitted', controls: [] },
  { stop: 2, id: 'approval_handover', owner: 'Manager', title: 'Approval & handover', desc: 'Manager confirms the last day and the knowledge-handover plan.', tag: 'Approved', controls: [] },
  { stop: 3, id: 'asset_return', owner: 'Employee', title: 'Asset return', desc: 'Laptop, ID card, access cards and other company assets handed back.', tag: 'Asset checklist', controls: [] },
  { stop: 4, id: 'access_revoked', owner: 'IT', title: 'Access revoked', desc: 'Email, systems and tools disabled on the last day; IT confirms each.', tag: 'By last day', controls: ['HR-08'] },
  { stop: 5, id: 'exit_interview', owner: 'HR', title: 'Exit interview', desc: 'Feedback captured; confidentiality obligations reminded and signed.', tag: 'Signed', controls: ['HR-01'] },
  { stop: 6, id: 'final_settlement', owner: 'Finance', title: 'Final settlement', desc: 'Dues, leave and deductions settled; relieving letter issued.', tag: 'Relieving letter', controls: [] },
  { stop: 7, id: 'record_closed', owner: 'System', title: 'Record closed', desc: 'Register set to inactive and the exit evidence stored.', tag: 'HR-08', controls: ['HR-08'] },
]

/* MODULE 4 · PERFORMANCE REVIEW TUNNEL (7 Steps · Slide 7) */
export const PERFORMANCE_REVIEW_TUNNEL_STEPS = [
  { stop: 1, id: 'cycle_launched', owner: 'HR', title: 'Cycle launched', desc: 'HR opens the annual cycle, sets dates and selects employees in scope.', tag: 'Annual', controls: ['HR-07'] },
  { stop: 2, id: 'goals_confirmed', owner: 'Manager', title: 'Goals confirmed', desc: 'Goals and KPIs for the period agreed with each employee.', tag: 'Goals set', controls: [] },
  { stop: 3, id: 'self_assessment', owner: 'Employee', title: 'Self-assessment', desc: 'Employee rates their own performance against goals, with comments.', tag: 'Submitted', controls: [] },
  { stop: 4, id: 'manager_evaluation', owner: 'Manager', title: 'Manager evaluation', desc: 'Manager rates, comments and proposes an overall rating.', tag: 'Rated', controls: [] },
  { stop: 5, id: 'calibration', owner: 'HR', title: 'Calibration', desc: 'HR and leadership align ratings across teams for fairness.', tag: 'Calibrated', controls: [] },
  { stop: 6, id: 'review_signoff', owner: 'Employee', title: 'Review & sign-off', desc: 'Outcome discussed in a 1:1; the employee acknowledges it.', tag: 'Signed', controls: ['HR-07'] },
  { stop: 7, id: 'actions_logged', owner: 'HR', title: 'Actions logged', desc: 'Development plan, promotion or increment saved to the register.', tag: 'On register', controls: [] },
]

/* MODULE 5 · ORGANIZATION CHART TUNNEL (7 Steps · Slide 8) */
export const ORG_CHART_TUNNEL_STEPS = [
  { stop: 1, id: 'pull_register', owner: 'System', title: 'Pull from register', desc: 'Departments, titles and managers read from the employee register.', tag: 'Register data', controls: [] },
  { stop: 2, id: 'hierarchy_built', owner: 'System', title: 'Hierarchy built', desc: 'Reporting lines drawn automatically; missing managers flagged.', tag: 'Gaps flagged', controls: [] },
  { stop: 3, id: 'hr_review', owner: 'HR', title: 'HR review', desc: 'HR fixes gaps and adds vacant or planned positions.', tag: 'Corrected', controls: [] },
  { stop: 4, id: 'dept_signoff', owner: 'Manager', title: 'Department sign-off', desc: 'Each department head confirms their team’s structure.', tag: 'Confirmed', controls: [] },
  { stop: 5, id: 'published', owner: 'HR', title: 'Published', desc: 'Chart shared with all staff, searchable by name or team.', tag: 'Roles visible', controls: ['HR-02'] },
  { stop: 6, id: 'auto_updated', owner: 'System', title: 'Auto-updated', desc: 'Hires, moves and exits update the chart from the register.', tag: 'Live sync', controls: [] },
  { stop: 7, id: 'quarterly_snapshot', owner: 'HR', title: 'Quarterly snapshot', desc: 'A dated copy is saved each quarter for audits and planning.', tag: 'Archived', controls: [] },
]

/* MODULE 6 · HR POLICY TUNNEL (7 Steps · Slide 9) */
export const HR_POLICY_TUNNEL_STEPS = [
  { stop: 1, id: 'policy_drafted', owner: 'HR', title: 'Policy drafted', desc: 'InfoSec, Acceptable Use, BYOD or Handbook drafted or updated.', tag: 'Drafted', controls: ['HR-04', 'HR-05'] },
  { stop: 2, id: 'review_approval', owner: 'Management', title: 'Review & approval', desc: 'Policy owner and management review and approve the version.', tag: 'Approved', controls: [] },
  { stop: 3, id: 'published', owner: 'HR', title: 'Published', desc: 'Approved version released with a version number and effective date.', tag: 'Versioned', controls: [] },
  { stop: 4, id: 'assigned', owner: 'System', title: 'Assigned', desc: 'Sent to new hires at onboarding and to all staff at annual renewal.', tag: 'New hires + annual', controls: [] },
  { stop: 5, id: 'acknowledged', owner: 'Employee', title: 'Acknowledged', desc: 'Employee reads and e-signs; the timestamp is stored.', tag: 'E-signed', controls: ['HR-04', 'HR-05'] },
  { stop: 6, id: 'reminders', owner: 'System', title: 'Reminders', desc: 'Automatic reminders, then escalation for pending sign-offs.', tag: 'Escalation', controls: [] },
  { stop: 7, id: 'annual_review', owner: 'HR', title: 'Annual review', desc: 'Each policy reviewed yearly; a new version restarts the tunnel.', tag: 'Yearly', controls: [] },
]

/* MODULE 7 · HR COMPLIANCE DASHBOARD TUNNEL (7 Steps · Slide 10) */
export const HR_COMPLIANCE_TUNNEL_STEPS = [
  { stop: 1, id: 'controls_defined', owner: 'HR', title: 'Controls defined', desc: 'HR-01 to HR-08 set up with an owner, frequency and evidence needed.', tag: '8 controls', controls: [] },
  { stop: 2, id: 'evidence_collected', owner: 'System', title: 'Evidence collected', desc: 'Every tunnel checkpoint logs its proof automatically.', tag: 'From all modules', controls: [] },
  { stop: 3, id: 'status_computed', owner: 'System', title: 'Status computed', desc: 'Per employee and per control: complete, pending or overdue.', tag: 'Live status', controls: [] },
  { stop: 4, id: 'gaps_flagged', owner: 'System', title: 'Gaps flagged', desc: 'Overdue items, such as BGV past 30 days, highlighted with an owner.', tag: 'Overdue', controls: ['HR-03'] },
  { stop: 5, id: 'alerts_sent', owner: 'System', title: 'Alerts sent', desc: 'Reminders go to employees, managers and HR for open items.', tag: 'Email alerts', controls: [] },
  { stop: 6, id: 'hr_followup', owner: 'HR', title: 'HR follow-up', desc: 'HR closes gaps or records an exception with its justification.', tag: 'Exceptions logged', controls: [] },
  { stop: 7, id: 'audit_export', owner: 'HR', title: 'Audit export', desc: 'An evidence pack per control is exported for auditors.', tag: 'Evidence pack', controls: [] },
]

/* MODULE 8 · PAYROLL TUNNEL (7 Steps · Slide 11 · Last Priority) */
export const PAYROLL_TUNNEL_STEPS = [
  { stop: 1, id: 'payroll_inputs', owner: 'System', title: 'Payroll inputs', desc: 'Joiners, exits and salary changes pulled from the register.', tag: 'From register', controls: [] },
  { stop: 2, id: 'attendance_leave', owner: 'Manager', title: 'Attendance & leave', desc: 'Attendance, leave and overtime confirmed for the month.', tag: 'Month locked', controls: [] },
  { stop: 3, id: 'payroll_run', owner: 'Finance', title: 'Payroll run', desc: 'Gross pay, deductions and taxes calculated for each employee.', tag: 'Calculated', controls: [] },
  { stop: 4, id: 'review_approval', owner: 'HR', title: 'Review & approval', desc: 'HR and Finance check variances against last month and approve.', tag: 'Approved', controls: [] },
  { stop: 5, id: 'salaries_paid', owner: 'Finance', title: 'Salaries paid', desc: 'Bank transfers made and the bank confirmation recorded.', tag: 'Paid', controls: [] },
  { stop: 6, id: 'payslips_issued', owner: 'Employee', title: 'Payslips issued', desc: 'Payslips published for each employee to view and download.', tag: 'Self-service', controls: [] },
  { stop: 7, id: 'statutory_filings', owner: 'Finance', title: 'Statutory filings', desc: 'Tax and statutory filings completed and their receipts stored.', tag: 'Filed', controls: [] },
]

/* Backward-compatible exports used by public portals & onboarding helpers */
export const ONBOARDING_LINES = {
  screening: { id: 'screening', label: 'Screening & BGV', color: '#0064e0', light: '#eef4ff' },
  offer: { id: 'offer', label: 'Confirmation & Role', color: '#0f2e5a', light: '#e8eff8' },
  joining: { id: 'joining', label: 'Onboarding Tasks', color: '#1a7f4b', light: '#e3f6ec' },
}

export const REQUIRED_ONBOARDING_DOCS = [
  { id: 'gov_id', label: 'Government Photo ID', hint: 'Passport, Aadhaar, National ID, or Driver\'s License (PDF / PNG / JPG)', required: true },
  { id: 'education', label: 'Education Degrees & Transcripts', hint: 'Highest degree certificate and final semester marksheets (PDF / PNG / JPG)', required: true },
  { id: 'employment', label: 'Past Employment / Experience Letters', hint: 'Prior experience & relieving letters (PDF / PNG / JPG)', required: true },
  { id: 'nda_consent', label: 'Pre-Employment BGV Consent', hint: 'Signed background verification authorization (PDF or Digital Attestation)', required: true },
]

export const DEFAULT_BGV_CONFIG = {
  senderEmail: 'support@scero.in',
  senderName: 'Scero Support',
  bgvPartnerName: 'AuthBridge Global Verification',
  bgvPartnerEmail: 'bgv-desk@authbridge-verify.com',
  bgvCcEmail: 'support@scero.in',
  bgvSlaDays: 30,
  autoEmailStop2: true,
  autoEmailStop4: true,
  smtpEnabled: true,
  smtpHost: 'smtp.gmail.com',
  smtpPort: 587,
  smtpSecure: false,
  smtpUser: 'support@scero.in',
  smtpPass: '',
  smtpRelayUrl: 'http://localhost:3001',
}

export const DEFAULT_ONBOARDING_STAGES = ONBOARDING_TUNNEL_STEPS

export function getStageMeta(stopNum) {
  return ONBOARDING_TUNNEL_STEPS.find(s => s.stop === Number(stopNum)) || ONBOARDING_TUNNEL_STEPS[0]
}
