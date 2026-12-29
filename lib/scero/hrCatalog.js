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

export const ONBOARDING_LINES = {
  screening: { id: 'screening', label: 'Screening line', color: '#0064e0', light: '#eef4ff' },
  offer: { id: 'offer', label: 'Offer line', color: '#e11d74', light: '#fdebf3' },
  access: { id: 'access', label: 'Access line', color: '#7c3aed', light: '#f3ecff' },
  joining: { id: 'joining', label: 'Joining line', color: '#1a7f4b', light: '#e3f6ec' },
}

export const OFFBOARDING_LINES = {
  initiation: { id: 'initiation', label: 'Exit & Handover', color: '#e11d74', light: '#fdebf3' },
  security: { id: 'security', label: 'IT & Assets', color: '#7c3aed', light: '#f3ecff' },
  closure: { id: 'closure', label: 'Settlement & Exit', color: '#1a7f4b', light: '#e3f6ec' },
}

/* Exact 8 HR Controls proven by the separate HR Compliance & Policy modules */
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

export const DEFAULT_ONBOARDING_STAGES = [
  {
    stop: 1, id: 'new_hire_request', line: 'screening', title: 'New hire request', owner: 'HR', sla: 'Instant', changeOfOwner: false,
    startsWhen: 'HR starts a new hire request.',
    actionItems: ['Enter name, personal email, job title & department', 'Assign reporting manager and start date', 'Attach Candidate CV (PDF) and Job Description (PDF)'],
    automation: ['Creates hire reference ID (NH-2026-XXXXXX)', 'Stores encrypted CV/JD PDFs in document vault', 'Prepares 7-day candidate document upload link'],
    controls: ['HR-02'], ifStalls: 'HR verifies candidate email and advances to Stop 2.',
  },
  {
    stop: 2, id: 'education_documents', line: 'screening', title: 'Education and documents', owner: 'Candidate', sla: '3 days', changeOfOwner: false,
    startsWhen: 'Candidate receives automated email from support@scero.in with a 7-day upload link.',
    actionItems: ['Upload Government Photo ID', 'Upload Education Degrees & Past Employment letters', 'Digitally sign BGV consent & submit document packet'],
    automation: ['Auto-emails candidate from support@scero.in with 7-day secure upload link', 'SHA-256 fingerprints uploaded files & syncs live to HR Portal', 'Notifies HR immediately upon candidate submission'],
    controls: ['HR-01'], ifStalls: 'Reminder sent at 48h; HR can re-send the upload link from the vault.',
  },
  {
    stop: 3, id: 'hr_document_review', line: 'screening', title: 'HR document review', owner: 'HR', sla: '24h', changeOfOwner: false, branchType: 'loop', branchLabel: 'No: fix and resubmit',
    startsWhen: 'Candidate submits identity, education, and prior employment documents.',
    actionItems: ['Cross-check Government ID against candidate details', 'Verify education transcripts and employment history', 'Approve packet or loop back to Stop 2 for corrections'],
    automation: ['Sends itemized correction checklist if looped back', 'Unlocks third-party BGV partner dispatch upon approval', 'Logs reviewer sign-off in onboarding history'],
    controls: ['HR-03'], ifStalls: 'Escalates to HR Lead if review exceeds 24 business hours.',
  },
  {
    stop: 4, id: 'background_check', line: 'screening', title: 'Background check', owner: 'BGV Partner', sla: '5 days', changeOfOwner: false,
    startsWhen: 'HR approves Stop 3; Scero automatically emails the third-party BGV partner team.',
    actionItems: ['Complete identity, criminal, and global watchlist checks', 'Verify highest education degree with institution', 'Confirm past employment dates and titles'],
    automation: ['Auto-emails BGV partner from support@scero.in with secure BGV Portal link', 'Attaches verified document manifest for partner review', 'Captures BGV partner report live in HR portal'],
    controls: ['HR-03'], ifStalls: 'Automated follow-up fires if BGV exceeds partner SLA.',
  },
  {
    stop: 5, id: 'bgv_decision', line: 'screening', title: 'BGV decision', owner: 'HR', sla: '24h', changeOfOwner: true, branchType: 'close', branchLabel: 'No → Request closed',
    startsWhen: 'BGV partner submits the final verification report.',
    actionItems: ['Review BGV clearance verdict & any exceptions', 'Approve Clear verdict to unlock Offer Letter', 'Close request cleanly if adverse finding is confirmed'],
    automation: ['Archives BGV verification summary to employee record', 'Unlocks Offer Letter stage on Clear verdict', 'Closes requisition cleanly if rejected'],
    controls: ['HR-03'], ifStalls: 'HR Lead notified if decision remains pending > 24h.',
  },
  {
    stop: 6, id: 'offer_letter', line: 'offer', title: 'Offer letter', owner: 'HR', sla: '24h', changeOfOwner: false,
    startsWhen: 'BGV decision is marked Clear and compensation is finalized.',
    actionItems: ['Generate employment contract & compensation schedule', 'Attach NDA, IP Assignment & Employee Agreement', 'Dispatch e-sign offer packet to candidate'],
    automation: ['Auto-fills title, reporting manager, start date & salary', 'Watermarks offer letter with hire reference ID', 'Tracks candidate delivery & open status'],
    controls: ['HR-01', 'HR-02'], ifStalls: 'HR notified if offer is not dispatched within 24h.',
  },
  {
    stop: 7, id: 'offer_acceptance', line: 'offer', title: 'Offer acceptance', owner: 'Candidate', sla: '5 days', changeOfOwner: true, branchType: 'close', branchLabel: 'No → Request closed',
    startsWhen: 'Candidate receives formal offer letter and NDA packet.',
    actionItems: ['Review compensation, role details & start date', 'Countersign Offer Letter, NDA & Confidentiality Agreement', 'Confirm Day-1 joining date and workstation preference'],
    automation: ['Stores signed offer & NDA bundle automatically', 'Notifies HR & Hiring Manager to start IT & Access setup', 'Closes request cleanly if candidate declines'],
    controls: ['HR-01'], ifStalls: 'Auto-reminder sent 48h before offer expiry.',
  },
  {
    stop: 8, id: 'employment_approval', line: 'access', title: 'Employment approval', owner: 'HR', sla: 'Instant', changeOfOwner: false,
    startsWhen: 'Countersigned offer and NDA are received from candidate.',
    actionItems: ['Confirm BGV clearance + signed offer + start date', 'Confirm cost center and payroll start cycle', 'Release Employment Approval gate to Hiring Manager'],
    automation: ['Unlocks Manager Access Approval workflow', 'Reserves company seat & payroll slot', 'Updates Employee Register status to Pre-Joining'],
    controls: ['HR-01'], ifStalls: 'IT provisioning waits until HR confirms joining.',
  },
  {
    stop: 9, id: 'manager_access_approval', line: 'access', title: 'Manager access approval', owner: 'Hiring Manager', sla: '24h', changeOfOwner: false,
    startsWhen: 'HR releases Employment Approval for the incoming hire.',
    actionItems: ['Select role-appropriate apps & repositories', 'Approve laptop/workstation specification', 'Confirm Day-1 buddy and onboarding schedule'],
    automation: ['Routes approved IT & software bundle to IT Operations', 'Validates module permissions against team group', 'Notifies IT to begin workstation preparation'],
    controls: ['HR-02'], ifStalls: 'Reminder pings manager at 18h; escalates at 24h.',
  },
  {
    stop: 10, id: 'it_access_setup', line: 'access', title: 'IT and access setup', owner: 'IT / SecOps', sla: '48h', changeOfOwner: true,
    startsWhen: 'Hiring Manager approves the hardware and system access bundle.',
    actionItems: ['Create corporate email, SSO & MFA credentials', 'Configure encrypted laptop & ship to joining location', 'Assign hardware asset tag to new hire'],
    automation: ['Logs laptop custodian in Asset Register', 'Verifies MDM encryption & baseline security setup', 'Sends Day-1 welcome credentials to personal email'],
    controls: ['HR-02'], ifStalls: 'IT Lead alerted 48h before start date.',
  },
  {
    stop: 11, id: 'joining_tasks', line: 'joining', title: 'Joining tasks', owner: 'New Hire & HR', sla: 'Day 1–14', changeOfOwner: false,
    startsWhen: 'New hire joins on Day 1 with corporate email and laptop.',
    actionItems: ['Complete Day-1 welcome & team orientation', 'Acknowledge Employee Handbook & company policies', 'Complete initial security & workplace awareness training'],
    automation: ['Enrolls employee in Awareness Academy onboarding courses', 'Tracks policy & handbook acknowledgements automatically', 'Notifies HR when Day-14 joining checklist is complete'],
    controls: ['HR-04', 'HR-05', 'HR-06'], ifStalls: 'Day-10 friendly reminder sent to employee & manager.',
  },
  {
    stop: 12, id: 'clean_hire', line: 'joining', title: 'Active employee', owner: 'HR', sla: 'Complete', changeOfOwner: true,
    startsWhen: 'All 11 prior onboarding steps and Day-14 tasks are complete.',
    actionItems: ['Confirm profile accuracy in Employee Register & Org Chart', 'Activate employee on live monthly Payroll roster', 'Finalize onboarding dossier'],
    automation: ['Promotes hire to Active Employee Register, Org Chart & Payroll', 'Feeds evidence silently to separate HR Compliance module', 'Closes onboarding pipeline cleanly'],
    controls: ['HR-01', 'HR-02', 'HR-03'], ifStalls: 'Review incomplete tasks in Stop 11 before confirming active.',
  },
]

export function getStageMeta(stopNum) {
  return DEFAULT_ONBOARDING_STAGES.find(s => s.stop === Number(stopNum)) || DEFAULT_ONBOARDING_STAGES[0]
}
