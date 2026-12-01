'use client'

/* Browser-local static API fallback for GitHub Pages / static exports without a Node/Mongo backend. */

const STORAGE_KEY = 'scero_static_store_v1'

const TRUST_CATS = ['Governance', 'People', 'Security', 'Privacy', 'Resilience']
const CAT_INTRO = {
  Governance: 'Security is owned and reviewed at the top.',
  People: 'Everyone who works here knows how to keep your data safe.',
  Security: 'Your data is protected by controls we check, not just claim.',
  Privacy: 'Your data belongs to you, and we treat it that way.',
  Resilience: 'When something goes wrong, we are ready and we tell you.',
}
const TRUST_QUESTIONS = [
  { id: 'lead_review', cat: 'Governance', q: 'Does your leadership team review security and privacy risks at least once a year?', yes: 'Our leadership team reviews security and privacy risks at least once a year.' },
  { id: 'owner', cat: 'Governance', q: 'Is a named person accountable for security, such as a CISO or equivalent?', yes: 'A named executive is accountable for our security programme.' },
  { id: 'policies', cat: 'Governance', q: 'Do you have written security policies approved by management?', yes: 'Our security policies are written down and approved by management.' },
  { id: 'training', cat: 'People', q: 'Do all employees complete security awareness training every year?', yes: 'Every employee completes security awareness training each year.' },
  { id: 'bgcheck', cat: 'People', q: 'Do you run background checks on new hires, where the law allows?', yes: 'We run background checks on new hires where the law allows.' },
  { id: 'mfa', cat: 'Security', q: 'Is multi-factor authentication required on all employee accounts?', yes: 'Multi-factor authentication is required on every employee account.' },
  { id: 'encrypt', cat: 'Security', q: 'Is customer data encrypted both at rest and in transit?', yes: 'Customer data is encrypted at rest and in transit.' },
  { id: 'pentest', cat: 'Security', q: 'Do you have an independent penetration test at least once a year?', yes: 'An independent firm tests our systems for weaknesses at least once a year.' },
  { id: 'privacy', cat: 'Privacy', q: 'Can customers ask you to export or delete their data?', yes: 'Customers can export or delete their data whenever they ask.' },
  { id: 'nosell', cat: 'Privacy', q: 'Do you commit to never selling customer data?', yes: 'We never sell customer data.' },
  { id: 'noai', cat: 'Privacy', q: 'Do you commit to never using customer data to train AI models without permission?', yes: 'We never use customer data to train AI models without permission.' },
  { id: 'vendors', cat: 'Privacy', q: 'Do you review the security of vendors who handle customer data?', yes: 'We check the security of every vendor that handles customer data.' },
  { id: 'incident', cat: 'Resilience', q: 'Do you have a written incident response plan?', yes: 'We keep a written incident response plan and practise it.' },
  { id: 'notify', cat: 'Resilience', q: 'Will you tell affected customers about a data breach within 72 hours?', yes: 'We tell affected customers within 72 hours of confirming a breach.' },
  { id: 'backup', cat: 'Resilience', q: 'Do you back up customer data and test restoring it?', yes: 'Customer data is backed up, and we regularly test restoring it.' },
]
const TRUST_COLLECTIONS = {
  docs: ['title', 'category', 'access', 'updated', 'desc', 'body'],
  certs: ['name', 'scope', 'status', 'issued', 'renewal'],
  products: ['name', 'group', 'desc', 'topics'],
  subprocessors: ['name', 'purpose', 'location'],
  updates: ['date', 'title', 'body'],
  faqs: ['q', 'a'],
}
const IMPACT_KEYS = ['financial', 'operational', 'legal', 'reputational', 'customer']
const SCENARIOS = ['Ransomware attack', 'Cloud region outage', 'Customer data breach', 'Critical vendor failure', 'Office or site loss', 'Key staff unavailable']

const uid = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`)
const now = () => new Date().toISOString()
const today = () => new Date().toISOString().slice(0, 10)
const day = (offset = 0) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10)
const num = (v, d = 0) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : d }
const clone = (x) => JSON.parse(JSON.stringify(x))

const EMPLOYEES_DATA = [
  { id: 'EMP-001', name: 'Sarah Connor', email: 'sarah.c@scero.com', role: 'Chief Executive Officer (CEO)', managerId: null, hireDate: '2024-01-15' },
  { id: 'EMP-002', name: 'Elena Rostova', email: 'elena.r@scero.com', role: 'Chief Information Security Officer (CISO)', managerId: 'EMP-001', hireDate: '2024-03-01' },
  { id: 'EMP-003', name: 'Marcus Vance', email: 'marcus.v@scero.com', role: 'VP of People Operations', managerId: 'EMP-001', hireDate: '2024-04-10' },
  { id: 'EMP-004', name: 'Alex Morgan', email: 'alex.m@scero.com', role: 'Lead System Architect', managerId: 'EMP-002', hireDate: '2024-06-20' },
  { id: 'EMP-005', name: 'David Chen', email: 'david.c@scero.com', role: 'Principal Cloud Engineer', managerId: 'EMP-004', hireDate: '2025-01-10' },
  { id: 'EMP-006', name: 'Aria Montgomery', email: 'aria.m@scero.com', role: 'HR Compliance Specialist', managerId: 'EMP-003', hireDate: '2025-02-15' },
]

const TRAINING_RECORDS = [
  { empId: 'EMP-001', name: 'Sarah Connor', course: 'SOC 2 Exec & Security Awareness', hireDate: '2024-01-15', assignedDate: '2026-01-15', dueDate: '2026-02-15', completionDate: '2026-01-20', status: 'Compliant' },
  { empId: 'EMP-002', name: 'Elena Rostova', course: 'Advanced CISO Threat & Vulnerability', hireDate: '2024-03-01', assignedDate: '2026-03-01', dueDate: '2026-04-01', completionDate: '2026-03-05', status: 'Compliant' },
  { empId: 'EMP-003', name: 'Marcus Vance', course: 'HR PII & Global Privacy Regulations', hireDate: '2024-04-10', assignedDate: '2026-04-10', dueDate: '2026-05-10', completionDate: '2026-04-12', status: 'Compliant' },
  { empId: 'EMP-004', name: 'Alex Morgan', course: 'OWASP Top 10 & Secure SDLC Practices', hireDate: '2024-06-20', assignedDate: '2026-06-20', dueDate: '2026-07-20', completionDate: '2026-07-15', status: 'Compliant' },
  { empId: 'EMP-005', name: 'David Chen', course: 'AWS Cloud IAM Least Privilege', hireDate: '2025-01-10', assignedDate: '2026-01-10', dueDate: '2026-02-10', completionDate: null, status: 'Overdue' },
  { empId: 'EMP-006', name: 'Aria Montgomery', course: 'SOC 2 Security Awareness Induction', hireDate: '2025-02-15', assignedDate: '2026-02-15', dueDate: '2026-03-15', completionDate: null, status: 'Pending' },
]

const CALENDAR_CONTROLS = [
  { date: '2026-09-30', code: 'CTL-IAM-UAR', title: 'Q3 Formal User Access Review (UAR)', cadence: 'Quarterly', assignee: 'Elena Rostova', status: 'Upcoming' },
  { date: '2026-10-15', code: 'CTL-VRM-ANN', title: 'AWS Annual SOC 2 Type II Intake', cadence: 'Annual', assignee: 'Marcus Vance', status: 'Scheduled' },
]

const POLICIES_DATA = [
  { id: 'POL-HR-01', module: 'HR', title: 'HR Security & Personnel Lifecycle Policy', desc: 'Governs mandatory identity screening, employment contracts, background investigations, acceptable use, and immediate access revocation.', version: 'v3.2', effectiveDate: 'January 1, 2026', owner: 'VP of People & CISO', scope: 'All Employees, Executives & Contractors', overviewText: 'This organizational policy enforces operational and administrative safeguards for candidate screening, onboarding gates, continuous entitlement recertification, and strict termination de-provisioning SLAs.', clauses: [
    { id: 'HR-01', title: '1. Pre-Employment Identity Authentication & Screening', reqText: 'All candidates seeking affiliation must provide primary source government identification and complete independent third-party background verification before accessing corporate infrastructure.', fw: ['SOC 2: CC6.1', 'ISO 27001: A.5.18', 'NIST CSF: PR.AC-1'], enabled: true },
    { id: 'HR-02', title: '2. Confidentiality & Non-Disclosure Execution', reqText: 'Formal offers of employment are legally contingent upon digital attestation and signing of standard non-disclosure agreements (NDAs) and proprietary data protection covenants.', fw: ['SOC 2: CC6.3', 'ISO 27001: A.6.1', 'NIST CSF: PR.PS-3'], enabled: true },
    { id: 'HR-03', title: '3. Background Verification (BGV) Mandate', reqText: 'Comprehensive criminal, educational, and past-employment screening must be verified by an accredited screening partner prior to Day-1 access authorization.', fw: ['SOC 2: CC1.1', 'ISO 27001: A.5.11', 'NIST CSF: PR.PS-2'], enabled: true },
    { id: 'HR-04', title: '4. Day-1 HR Authorization Sign-off Gate', reqText: 'HR operations must digitally certify all background documents and offer agreements prior to releasing IT provisioning tickets to Systems Engineering.', fw: ['SOC 2: CC6.1', 'ISO 27001: A.5.15', 'NIST CSF: PR.AC-2'], enabled: true },
    { id: 'HR-05', title: '5. Mandatory Security LMS Induction', reqText: 'New hires must complete corporate information security induction training within 14 calendar days of hire date.', fw: ['SOC 2: CC2.2', 'ISO 27001: A.6.3', 'NIST CSF: PR.AT-1'], enabled: true },
    { id: 'HR-06', title: '6. Role Change Privilege Recertification', reqText: 'Any internal promotion, transfer, or role transition triggers an immediate re-evaluation of RBAC entitlements to prevent privilege creep.', fw: ['SOC 2: CC6.3', 'ISO 27001: A.5.18', 'NIST CSF: PR.AC-6'], enabled: true },
    { id: 'HR-07', title: '7. 24-Hour Access Revocation SLA upon Exit', reqText: 'Upon separation or termination, all privileged tokens, corporate emails, and SSO profiles must be permanently de-provisioned within 24 hours of exit.', fw: ['SOC 2: CC6.5', 'ISO 27001: A.5.18', 'NIST CSF: PR.PS-4'], enabled: true },
  ] },
  { id: 'POL-TRN-01', module: 'TRAIN', title: 'Employee Security Training & Education Policy', desc: 'Mandates security awareness induction at onboarding, annual recurring certifications based on hire date, and role-specific curricula.', version: 'v2.1', effectiveDate: 'January 10, 2026', owner: 'CISO & HR Lead', scope: 'All Active Personnel & Contractors', overviewText: 'Establishes institutional training baselines to protect intellectual property, prevent social engineering breaches, and satisfy annual regulatory audit demands.', clauses: [
    { id: 'TRN-01', title: '1. Annual Security Awareness & Phishing Defense', reqText: 'All personnel must complete annual security awareness training and participate in randomized monthly phishing simulation exercises.', fw: ['SOC 2: CC2.2', 'ISO 27001: A.6.3', 'NIST CSF: PR.AT-1'], enabled: true },
    { id: 'TRN-02', title: '2. Role-Based Secure Engineering Curriculum', reqText: 'Engineers and infrastructure custodians must pass specialized OWASP Top 10, container isolation, and secure coding modules annually.', fw: ['SOC 2: CC2.2', 'ISO 27001: A.6.3', 'NIST CSF: PR.AT-2'], enabled: true },
    { id: 'TRN-03', title: '3. Annual Corporate Policy Re-Attestation', reqText: 'Employees must digitally re-attest to Acceptable Use, Remote Work Security, and Code of Ethics policies annually on their hire anniversary.', fw: ['SOC 2: CC2.3', 'ISO 27001: A.5.1', 'NIST CSF: PR.PL-4'], enabled: true },
  ] },
  { id: 'POL-IAM-01', module: 'IAM', title: 'Access Management & Least Privilege Policy', desc: 'Governs Role-Based Access Control (RBAC), passwordless MFA, quarterly user access reviews, and high-privilege credentials.', version: 'v3.0', effectiveDate: 'February 1, 2026', owner: 'Identity Architect & Head of SecOps', scope: 'All Identity Providers, AWS IAM, GitHub & SaaS Systems', overviewText: 'Mandates zero-trust access architecture, hardware security key multi-factor authentication, and quarterly access attestation.', clauses: [
    { id: 'IAM-01', title: '1. Ticket-Backed Access Approvals & Least Privilege', reqText: 'System privileges are provisioned solely based on verified business need with documented department head sign-off.', fw: ['SOC 2: CC6.1', 'ISO 27001: A.5.15', 'NIST CSF: PR.AC-4'], enabled: true },
    { id: 'IAM-02', title: '2. Quarterly User Access Reviews (UAR)', reqText: 'System owners must formally certify user rosters every 90 days and revoke obsolete privileges within 48 hours of review.', fw: ['SOC 2: CC6.3', 'ISO 27001: A.5.18', 'NIST CSF: PR.AC-6'], enabled: true },
    { id: 'IAM-03', title: '3. High-Privilege Account Management (PIM/PAM)', reqText: 'Root and administrator accounts must be bound to hardware FIDO2 YubiKeys with session lifespans locked to 1 hour maximum.', fw: ['SOC 2: CC6.2', 'ISO 27001: A.8.2', 'NIST CSF: IA-2'], enabled: true },
    { id: 'IAM-04', title: '4. Rapid Deprovisioning & Global Token Revocation', reqText: 'Terminated accounts must undergo automated global token revocation to instantly kill sessions across cloud providers and SSO gateways.', fw: ['SOC 2: CC6.5', 'ISO 27001: A.5.18', 'NIST CSF: PR.PS-4'], enabled: true },
  ] },
  { id: 'POL-VRM-01', module: 'VRM', title: 'Third-Party Vendor Risk Management Policy', desc: 'Establishes mandatory due diligence, SOC 2 Type II audit collection, Data Protection Agreements (DPA), and external connection controls.', version: 'v2.8', effectiveDate: 'March 15, 2026', owner: 'Vendor Risk Officer & Legal Counsel', scope: 'All SaaS Providers, Subprocessors & Cloud Vendors', overviewText: 'Enforces systematic assessment, formal SOC 2 verification, timed access, and formal exit de-provisioning for all vendors.', clauses: [
    { id: 'VRM-01', title: '1. Annual Vendor SOC 2 / ISO Report Intake', reqText: 'Critical third-party vendors must furnish clean, unqualified SOC 2 Type II or ISO 27001 audit opinions annually.', fw: ['SOC 2: CC9.2', 'ISO 27001: A.5.19', 'NIST CSF: ID.SC-2'], enabled: true },
    { id: 'VRM-02', title: '2. Data Protection Agreements (DPA) Execution', reqText: 'No vendor may process production data without an executed DPA including Standard Contractual Clauses and strict breach notifications.', fw: ['SOC 2: CC6.3', 'ISO 27001: A.5.21', 'NIST CSF: PR.IP-1'], enabled: true },
    { id: 'VRM-03', title: '3. Timed Vendor Federated Access & MFA', reqText: 'External supplier access must route through corporate SSO with mandatory MFA, expiring automatically after 8 hours.', fw: ['SOC 2: CC6.1', 'ISO 27001: A.5.21', 'NIST CSF: PR.AC-3'], enabled: true },
    { id: 'VRM-04', title: '4. Vendor Offboarding & Certificate of Destruction', reqText: 'Upon contract expiration, vendors must purge corporate data and provide a formal digital Certificate of Destruction within 30 days.', fw: ['SOC 2: CC6.5', 'ISO 27001: A.5.22', 'NIST CSF: PR.PS-4'], enabled: true },
  ] },
  { id: 'POL-BCP-01', module: 'BCP', title: 'Data Backup & Business Continuity Policy', desc: 'Enforces automated immutable backups, encryption at rest, tested disaster recovery restoration, and high availability.', version: 'v2.5', effectiveDate: 'January 15, 2026', owner: 'Head of Infrastructure & SRE', scope: 'Production Databases, File Stores & Core Repositories', overviewText: 'Mandates continuous data snapshot protection, write-once retention locks, and regular recovery drills.', clauses: [
    { id: 'BCP-01', title: '1. Automated Immutable Backup Schedules', reqText: 'Production databases must maintain automated hourly snapshots locked in WORM immutable storage for a minimum 30-day retention window.', fw: ['SOC 2: A1.2', 'ISO 27001: A.8.13', 'NIST CSF: PR.IP-4'], enabled: true },
    { id: 'BCP-02', title: '2. Periodic Disaster Recovery Restoration Testing', reqText: 'Infrastructure teams must execute automated restoration drills biannually to prove Recovery Time Objective (RTO < 4 hrs).', fw: ['SOC 2: A1.3', 'ISO 27001: A.8.14', 'NIST CSF: RC.RP-1'], enabled: true },
  ] },
  { id: 'POL-CFG-01', module: 'CFG', title: 'Baseline Configuration & Hardening Policy', desc: 'Standardizes CIS benchmark hardening for laptops, container images, and cloud infrastructure.', version: 'v2.2', effectiveDate: 'March 1, 2026', owner: 'Security Architecture Team', scope: 'All Workstations, Container Images & Cloud Workloads', overviewText: 'Defines minimum hardening baselines across endpoints, container registries, and cloud infrastructure.', clauses: [
    { id: 'CFG-01', title: '1. CIS Device Baseline Hardening via MDM', reqText: 'All endpoint laptops must be enrolled in MDM enforcing full-disk AES-256 encryption, 5-minute screen locks, and automated patch delivery.', fw: ['SOC 2: CC6.6', 'ISO 27001: A.8.9', 'NIST CSF: PR.IP-1'], enabled: true },
    { id: 'CFG-02', title: '2. Container Golden Image Hardening & Signing', reqText: 'Containers deployed to production must originate from cryptographically signed golden images with zero critical CVEs.', fw: ['SOC 2: CC7.1', 'ISO 27001: A.8.8', 'NIST CSF: PR.DS-6'], enabled: true },
  ] },
  { id: 'POL-PRV-01', module: 'PRV', title: 'Data Privacy & Regulatory Protection Policy', desc: 'Governs compliance with GDPR, CCPA, and global privacy frameworks including DSAR fulfillment.', version: 'v2.0', effectiveDate: 'January 1, 2026', owner: 'Data Protection Officer (DPO)', scope: 'All Customer PII & Analytics Data', overviewText: 'Guarantees data subject rights, transparent consent management, and data minimization across operations.', clauses: [
    { id: 'PRV-01', title: '1. Privacy by Design & DPIA Reviews', reqText: 'Engineering teams must execute a Data Protection Impact Assessment for any architectural changes processing sensitive personal data.', fw: ['SOC 2: P1.1', 'ISO 27001: A.5.34', 'NIST CSF: ID.RA-1'], enabled: true },
    { id: 'PRV-02', title: '2. Data Subject Access Request (DSAR) SLA', reqText: 'Requests for data export or deletion under GDPR/CCPA must be authenticated and fulfilled within statutory 30-day limits.', fw: ['SOC 2: P4.2', 'ISO 27001: A.5.34', 'NIST CSF: PR.IP-7'], enabled: true },
  ] },
  { id: 'POL-CST-01', module: 'CUST', title: 'Customer Security & Data Segregation Policy', desc: 'Governs multi-tenant data segregation, tenant onboarding security verification, and verified offboarding data purges.', version: 'v1.8', effectiveDate: 'February 15, 2026', owner: 'Customer Success & Security Ops', scope: 'All B2B Enterprise Tenants', overviewText: 'Assures customer confidential data is logically and cryptographically isolated throughout the customer lifecycle.', clauses: [
    { id: 'CST-01', title: '1. Multi-Tenant Data Segregation Verification', reqText: 'Enterprise customer schemas must maintain logical database isolation or dedicated KMS envelope encryption keys.', fw: ['SOC 2: CC6.6', 'ISO 27001: A.8.24', 'NIST CSF: PR.DS-5'], enabled: true },
    { id: 'CST-02', title: '2. Customer Offboarding & Data Destruction SLA', reqText: 'Upon contract termination, customer datasets must be exported to customer ownership and purged from production backups within 30 days.', fw: ['SOC 2: CC6.5', 'ISO 27001: A.8.10', 'NIST CSF: PR.DS-3'], enabled: true },
  ] },
]

const VENDORS_DATA = [
  { id: 'VND-001', name: 'Amazon Web Services', category: 'Cloud Infrastructure', tier: 'Critical', soc2: 'Valid', dpa: 'Executed', stage: 5, nextReview: '2026-10-15', status: 'Active' },
  { id: 'VND-002', name: 'Okta Inc.', category: 'Identity Provider', tier: 'Critical', soc2: 'Valid', dpa: 'Executed', stage: 5, nextReview: '2026-07-01', status: 'Active' },
  { id: 'VND-003', name: 'Datadog', category: 'Observability', tier: 'High', soc2: 'Valid', dpa: 'Executed', stage: 4, nextReview: '2026-09-12', status: 'In Review' },
  { id: 'VND-004', name: 'Figma', category: 'Design SaaS', tier: 'Medium', soc2: 'Pending', dpa: 'Executed', stage: 2, nextReview: '2026-08-20', status: 'Onboarding' },
  { id: 'VND-005', name: 'Snowflake', category: 'Data Warehouse', tier: 'Critical', soc2: 'Valid', dpa: 'Executed', stage: 5, nextReview: '2026-11-30', status: 'Active' },
]

const ASSETS_DATA = [
  { id: 'AST-001', name: 'MacBook Pro 16 M3', type: 'Laptop', custodian: 'Alex Morgan', encryption: 'FileVault AES-256', mdm: 'Jamf', status: 'Compliant' },
  { id: 'AST-002', name: 'MacBook Air M2', type: 'Laptop', custodian: 'David Chen', encryption: 'FileVault AES-256', mdm: 'Jamf', status: 'Compliant' },
  { id: 'AST-003', name: 'Dell Latitude 7440', type: 'Laptop', custodian: 'Aria Montgomery', encryption: 'BitLocker', mdm: 'Intune', status: 'Compliant' },
  { id: 'AST-004', name: 'iPhone 15 Pro', type: 'Mobile', custodian: 'Elena Rostova', encryption: 'Native AES', mdm: 'Intune', status: 'Compliant' },
  { id: 'AST-005', name: 'AWS prod-db-cluster', type: 'Cloud Workload', custodian: 'David Chen', encryption: 'KMS Envelope', mdm: 'IaC Sentinel', status: 'Compliant' },
]

const RISKS_DATA = [
  { id: 'RSK-001', title: 'Privilege creep from role transitions', likelihood: 'Medium', impact: 'High', score: 12, treatment: 'Mitigate', owner: 'Elena Rostova', controls: ['IAM-02', 'HR-06'], status: 'Open' },
  { id: 'RSK-002', title: 'Vendor SOC 2 report lapse', likelihood: 'Low', impact: 'High', score: 8, treatment: 'Transfer', owner: 'Marcus Vance', controls: ['VRM-01'], status: 'Monitoring' },
  { id: 'RSK-003', title: 'Ransomware / data loss event', likelihood: 'Low', impact: 'Critical', score: 10, treatment: 'Mitigate', owner: 'Infra Team', controls: ['BCP-01', 'BCP-02'], status: 'Open' },
  { id: 'RSK-004', title: 'Unpatched endpoint CVE exploitation', likelihood: 'Medium', impact: 'Medium', score: 9, treatment: 'Mitigate', owner: 'SecOps', controls: ['CFG-01'], status: 'Open' },
]

const BACKUPS_DATA = [
  { id: 'BK-001', resource: 'prod-postgres-cluster', cadence: 'Hourly', retention: '30 days', worm: true, lastSnapshot: '2026-06-14 08:00', lastRestoreDrill: '2026-04-01', rto: '3h 12m', rpo: '1h', status: 'Healthy' },
  { id: 'BK-002', resource: 'object-storage-primary', cadence: 'Daily', retention: '90 days', worm: true, lastSnapshot: '2026-06-14 02:00', lastRestoreDrill: '2026-03-15', rto: '2h 05m', rpo: '24h', status: 'Healthy' },
  { id: 'BK-003', resource: 'core-git-repositories', cadence: 'Daily', retention: '365 days', worm: true, lastSnapshot: '2026-06-14 03:00', lastRestoreDrill: '2026-02-20', rto: '1h 40m', rpo: '24h', status: 'Healthy' },
]

const INTEGRATIONS_DATA = [
  { id: 'INT-AWS', name: 'AWS CloudTrail & Config', category: 'Cloud', vendor: 'Amazon Web Services', capabilities: ['ingestion', 'telemetry', 'health'], status: 'connected', health: 'healthy', lastSync: '2026-06-14 07:58' },
  { id: 'INT-OKTA', name: 'Okta', category: 'Identity', vendor: 'Okta Inc.', capabilities: ['auth', 'ingestion', 'health'], status: 'connected', health: 'healthy', lastSync: '2026-06-14 07:55' },
  { id: 'INT-GWS', name: 'Google Workspace', category: 'Identity', vendor: 'Google', capabilities: ['ingestion', 'health'], status: 'connected', health: 'degraded', lastSync: '2026-06-14 06:30' },
  { id: 'INT-ENTRA', name: 'Microsoft Entra ID', category: 'Identity', vendor: 'Microsoft', capabilities: ['auth', 'ingestion'], status: 'disconnected', health: 'unknown', lastSync: null },
  { id: 'INT-GH', name: 'GitHub', category: 'SCM', vendor: 'GitHub', capabilities: ['ingestion', 'health'], status: 'connected', health: 'healthy', lastSync: '2026-06-14 07:40' },
  { id: 'INT-JAMF', name: 'Jamf Pro (MDM)', category: 'Endpoint', vendor: 'Jamf', capabilities: ['posture', 'wipe', 'health'], status: 'connected', health: 'healthy', lastSync: '2026-06-14 07:20' },
  { id: 'INT-CS', name: 'CrowdStrike Falcon', category: 'EDR', vendor: 'CrowdStrike', capabilities: ['telemetry', 'health'], status: 'connected', health: 'healthy', lastSync: '2026-06-14 07:10' },
  { id: 'INT-SCEROEM', name: 'Scero EM Agent', category: 'Endpoint', vendor: 'Scero', capabilities: ['posture', 'native-daemon', 'health'], status: 'connected', health: 'healthy', lastSync: '2026-06-14 08:01' },
]

const FRAMEWORKS_DATA = [
  { id: 'SOC2', name: 'SOC 2 Type II', version: '2017 TSC', controls: 61 },
  { id: 'ISO27001', name: 'ISO/IEC 27001:2022', version: '2022', controls: 93 },
  { id: 'NISTCSF', name: 'NIST CSF 2.0', version: '2.0', controls: 106 },
]

function seedBia(orgId) {
  const rows = [
    { process: 'Customer platform (SaaS production)', department: 'Engineering', owner: 'David Chen', description: 'Hosted application that every customer logs into.', dependencies: ['AWS prod-db-cluster', 'Okta', 'Cloudflare'], vendors: ['Amazon Web Services'], impacts: { financial: 5, operational: 5, legal: 4, reputational: 5, customer: 5 }, mtpd: 8, rto: 4, rpo: 1, minStaff: 4, peak: 'Month end, Black Friday' },
    { process: 'Payments and billing', department: 'Finance', owner: 'Marcus Vance', description: 'Invoicing, card collection and revenue recognition.', dependencies: ['Stripe', 'NetSuite'], vendors: ['Stripe'], impacts: { financial: 5, operational: 3, legal: 4, reputational: 3, customer: 4 }, mtpd: 24, rto: 8, rpo: 4, minStaff: 2, peak: 'First 5 days of each month' },
    { process: 'Customer support desk', department: 'Customer Success', owner: 'Aria Montgomery', description: 'Ticketing, chat and phone support for customers.', dependencies: ['Zendesk', 'Google Workspace'], vendors: ['Zendesk'], impacts: { financial: 3, operational: 4, legal: 2, reputational: 4, customer: 4 }, mtpd: 24, rto: 12, rpo: 24, minStaff: 3, peak: 'Weekdays 9am to 6pm' },
    { process: 'Payroll', department: 'People', owner: 'Marcus Vance', description: 'Monthly salary processing and statutory filings.', dependencies: ['Workday'], vendors: ['Workday'], impacts: { financial: 3, operational: 2, legal: 4, reputational: 3, customer: 1 }, mtpd: 120, rto: 72, rpo: 24, minStaff: 1, peak: 'Last week of month' },
    { process: 'Source code and CI/CD', department: 'Engineering', owner: 'Alex Morgan', description: 'Repositories, build pipelines and release tooling.', dependencies: ['GitHub', 'core-git-repositories'], vendors: ['GitHub'], impacts: { financial: 2, operational: 4, legal: 1, reputational: 2, customer: 3 }, mtpd: 72, rto: 24, rpo: 24, minStaff: 2, peak: 'Release days' },
    { process: 'Internal email and collaboration', department: 'IT', owner: 'Elena Rostova', description: 'Email, calendar, documents and chat for all staff.', dependencies: ['Google Workspace', 'Slack'], vendors: ['Google'], impacts: { financial: 2, operational: 3, legal: 1, reputational: 1, customer: 2 }, mtpd: 48, rto: 24, rpo: 24, minStaff: 1, peak: 'None' },
  ]
  return rows.map((r, i) => ({ id: `BIA-00${i + 1}`, org_id: orgId, status: i < 4 ? 'Approved' : 'In Review', lastReviewed: day(-40 - i * 7), createdAt: now(), ...r }))
}

function seedPlans(orgId) {
  return [
    {
      id: 'PLN-BCP-01', org_id: orgId, type: 'BCP', title: 'Business Continuity Plan', scope: 'All business units, offices and remote staff', owner: 'Sarah Connor', version: 'v2.0', status: 'Approved', rto: 4, rpo: 1, lastTested: day(-75), nextReview: day(290), linkedProcesses: ['BIA-001', 'BIA-002', 'BIA-003'], createdAt: now(), updatedAt: now(),
      sections: [
        { heading: '1. Purpose and scope', body: 'This plan describes how Acme keeps critical business services running, or restores them quickly, after a disruptive event. It covers every office, remote employee and critical supplier.' },
        { heading: '2. Activation criteria', body: 'The plan is activated by the Crisis Lead when a disruption threatens a Tier 1 process for more than 1 hour, or any process beyond its RTO.' },
        { heading: '3. Crisis management team', body: 'Crisis Lead: CEO. Deputy: CISO. Communications: VP People. Technology recovery: Lead System Architect. Each role has a named backup.' },
        { heading: '4. Communication plan', body: 'Staff are alerted through SMS and Slack within 15 minutes. Customers receive a status page update within 30 minutes and email within 2 hours for Tier 1 impact.' },
        { heading: '5. Recovery strategies', body: 'Tier 1 processes fail over to the secondary AWS region. Support moves to remote work with softphones. Billing can run manually for up to 5 days.' },
        { heading: '6. Testing and maintenance', body: 'A tabletop exercise runs every 6 months and the plan is reviewed every 12 months or after any major change.' },
      ],
    },
    {
      id: 'PLN-DR-01', org_id: orgId, type: 'DR', title: 'IT Disaster Recovery Plan', scope: 'Production cloud, databases, identity and source code', owner: 'Alex Morgan', version: 'v1.4', status: 'In Review', rto: 4, rpo: 1, lastTested: day(-120), nextReview: day(30), linkedProcesses: ['BIA-001', 'BIA-005'], createdAt: now(), updatedAt: now(),
      sections: [
        { heading: '1. Recovery objectives', body: 'Production platform RTO 4 hours, RPO 1 hour. Source code RTO 24 hours, RPO 24 hours.' },
        { heading: '2. Backup architecture', body: 'Hourly snapshots of prod-postgres-cluster are stored in WORM-locked vaults for 30 days, replicated to a second region.' },
        { heading: '3. Failover runbook', body: 'Declare disaster, freeze deploys, promote the replica database in the secondary region, switch DNS through Cloudflare, verify health checks, then reopen traffic.' },
        { heading: '4. Identity recovery', body: 'Break-glass admin accounts are bound to FIDO2 keys held by the CISO and Lead Architect in separate locations.' },
        { heading: '5. Validation', body: 'After failover the on-call engineer runs the smoke test suite and confirms data integrity against the last snapshot checksum.' },
      ],
    },
  ]
}

function seedExercises(orgId) {
  const injects = [
    { title: 'Initial alert', time: 'T+0', description: 'At 02:10 the on-call engineer gets an EDR alert: files on three file servers are being renamed with a .lock extension.', expectedActions: ['Triage and confirm the alert', 'Isolate affected hosts', 'Page the incident commander'] },
    { title: 'Spread to production', time: 'T+45m', description: 'Monitoring shows the primary database is unreachable and a ransom note appears on a jump host.', expectedActions: ['Activate the DR plan', 'Preserve forensic evidence', 'Decide on failover to the secondary region'] },
    { title: 'Customer pressure', time: 'T+2h', description: 'A top-5 customer emails the CEO asking if their data is safe. A journalist tweets about an outage.', expectedActions: ['Use pre-approved status page wording', 'Brief the CEO with facts only', 'Log all external communications'] },
    { title: 'Regulatory clock', time: 'T+6h', description: 'Legal confirms customer personal data may have been accessed.', expectedActions: ['Start the 72 hour breach notification assessment', 'Engage outside counsel and insurer', 'Prepare the regulator notification'] },
  ]
  return [
    {
      id: 'TTX-001', org_id: orgId, title: 'H1 Ransomware tabletop', scenarioType: 'Ransomware attack', planId: 'PLN-DR-01', facilitator: 'Elena Rostova', participants: ['Sarah Connor', 'Alex Morgan', 'David Chen', 'Marcus Vance'], scheduledFor: day(-60), status: 'Completed', objectives: ['Validate the DR failover decision path', 'Test executive and customer communications', 'Confirm breach notification timelines'],
      injects: injects.map((x, i) => ({ id: `INJ-1-${i}`, ...x, response: ['Isolated hosts in 12 minutes through CrowdStrike and paged the IC.', 'DR plan activated, failover started at T+70m. Evidence imaging was delayed.', 'CEO used approved wording, but the status page was updated late.', 'Counsel engaged. Notification draft ready at T+20h.'][i], rating: [3, 2, 1, 3][i], notes: '' })),
      currentInject: 4, score: 75, startedAt: day(-60), completedAt: day(-60),
      findings: [{ id: 'FND-1', text: 'Status page update took 50 minutes, target is 30', owner: 'Marcus Vance', dueDate: day(10), status: 'Open' }, { id: 'FND-2', text: 'Forensic imaging runbook missing for cloud hosts', owner: 'David Chen', dueDate: day(-5), status: 'Closed' }],
      aar: 'The team contained the simulated ransomware quickly and followed the DR failover path. Customer communications and forensic evidence handling were the weakest areas. Two corrective actions were raised.', createdAt: now(),
    },
    {
      id: 'TTX-002', org_id: orgId, title: 'H2 Cloud region outage drill', scenarioType: 'Cloud region outage', planId: 'PLN-BCP-01', facilitator: 'Sarah Connor', participants: ['Elena Rostova', 'Alex Morgan', 'Aria Montgomery'], scheduledFor: day(21), status: 'Planned', objectives: ['Practise regional failover', 'Test support desk continuity'],
      injects: [
        { id: 'INJ-2-0', title: 'Region degraded', time: 'T+0', description: 'AWS reports elevated error rates in the primary region. Latency for customers triples.', expectedActions: ['Confirm impact on Tier 1 services', 'Open an incident bridge'], response: '', rating: null, notes: '' },
        { id: 'INJ-2-1', title: 'Full outage', time: 'T+30m', description: 'The primary region is fully unavailable and AWS gives no recovery estimate.', expectedActions: ['Decide on failover', 'Notify customers through status page'], response: '', rating: null, notes: '' },
        { id: 'INJ-2-2', title: 'Support overload', time: 'T+1h', description: 'Support tickets spike 20x and the support tool is slow.', expectedActions: ['Switch to the backup support process', 'Publish a known-issue macro'], response: '', rating: null, notes: '' },
      ],
      currentInject: 0, score: null, findings: [], aar: '', createdAt: now(),
    },
  ]
}

function seedTrustCenter(orgId, org) {
  const yes = {}
  TRUST_QUESTIONS.forEach(q => { yes[q.id] = true })
  const name = org?.name || 'Acme Corporation'
  return {
    id: uid(), org_id: orgId, slug: org?.slug || 'acme', status: 'live', liveAt: today(), createdAt: now(),
    brand: { name, tagline: 'Security you can check, not just take our word for.', intro: 'Everything we do to protect your data, in one place: the commitments our leadership has made, the standards we are audited against, how each product handles your information, and the reports behind it all.', contactEmail: 'security@acme.example', accent: '#0064e0' },
    leader: { name: 'Sarah Connor', title: 'Chief Executive Officer', statement: 'Protecting our customers\u2019 data is a leadership responsibility at Acme, not just an IT task. We review our security programme every year, fund it properly, and hold ourselves to every commitment on this page.' },
    answers: yes,
    certs: [
      { id: 'c1', name: 'SOC 2 Type II', scope: 'Security, availability and confidentiality controls', status: 'Certified', issued: '2026-03-14', renewal: '2027-03-13' },
      { id: 'c2', name: 'ISO/IEC 27001', scope: 'Information security management system', status: 'Certified', issued: '2025-11-02', renewal: '2028-11-01' },
      { id: 'c3', name: 'ISO/IEC 27701', scope: 'Privacy information management', status: 'Certified', issued: '2025-11-02', renewal: '2028-11-01' },
      { id: 'c4', name: 'India DPDP Act', scope: 'India data protection programme', status: 'Certified', issued: '2026-06-30', renewal: '2027-06-29' },
      { id: 'c5', name: 'HIPAA', scope: 'Safeguards for health information', status: 'In progress', issued: '', renewal: '2027-02-01' },
    ],
    products: [
      { id: 'pr1', group: 'Platform', name: 'Acme Cloud', desc: 'The hosted platform behind every Acme product, run in isolated tenants across three regions.', topics: [{ label: 'Security', body: 'Tenant data is encrypted with AES-256 using per-tenant keys held in a managed HSM. All traffic uses TLS 1.2 or higher.' }, { label: 'Data location', body: 'Choose India (Mumbai), EU (Frankfurt) or US (Virginia) when you sign up. Data, backups and logs stay in that region.' }, { label: 'Compliance', body: 'In scope for SOC 2 Type II, ISO/IEC 27001 and ISO/IEC 27701.' }] },
      { id: 'pr2', group: 'Platform', name: 'Acme API', desc: 'Programmatic access to your workspace with scoped keys and full audit logging.', topics: [{ label: 'Security', body: 'Keys are scoped per workspace and permission, can be rotated at any time, and every call is written to your audit log.' }, { label: 'Privacy', body: 'API request bodies are never used for analytics or shared outside your tenant.' }] },
      { id: 'pr3', group: 'Applications', name: 'Acme Dashboards', desc: 'Live dashboards and scheduled reports for operations teams.', topics: [{ label: 'Security', body: 'SSO via SAML or OIDC, SCIM provisioning, and admin-enforced session limits.' }, { label: 'AI use', body: 'Optional AI summaries run on models that do not train on your data. Admins can turn the feature off for the whole organisation.' }] },
    ],
    docs: [
      { id: 'd1', title: 'Information Security Policy', category: 'Policy', access: 'public', updated: '2026-08-12', desc: 'The top-level policy that governs our security programme.', body: 'This policy sets out how we protect the confidentiality, integrity and availability of customer data. It is reviewed every year by leadership and approved by the CEO.\n\n\u2022 Access to production follows least privilege and is reviewed quarterly.\n\u2022 All laptops are encrypted and centrally managed.\n\u2022 Security incidents affecting customers are reported within 72 hours.' },
      { id: 'd2', title: 'Privacy Notice', category: 'Legal', access: 'public', updated: '2026-07-01', desc: 'What personal data we collect and why.', body: 'We collect only the data needed to provide the service: account details, workspace content you create, and usage logs kept for 90 days. We never sell personal data.' },
      { id: 'd3', title: 'Data Processing Agreement', category: 'Legal', access: 'public', updated: '2026-07-01', desc: 'Standard DPA, including international transfer clauses.', body: 'Our DPA covers processing instructions, subprocessors, security measures, breach notification within 72 hours, audit rights and deletion at the end of the contract.' },
      { id: 'd4', title: 'SOC 2 Type II Report', category: 'Audit report', access: 'restricted', updated: '2026-03-14', desc: 'Independent auditor report covering security, availability and confidentiality.', body: 'Report period: 1 March 2025 to 28 February 2026. Opinion: unqualified. Exceptions noted: none. Trust Services Criteria in scope: Security, Availability, Confidentiality.' },
      { id: 'd5', title: 'Penetration Test Summary', category: 'Audit report', access: 'restricted', updated: '2026-05-20', desc: 'Executive summary of our latest independent penetration test.', body: 'Tested by an independent CREST-accredited firm in May 2026. 0 critical, 0 high, 2 medium and 5 low findings. All medium findings were fixed and re-tested within 30 days.' },
      { id: 'd6', title: 'Business Continuity Overview', category: 'Whitepaper', access: 'restricted', updated: '2026-06-02', desc: 'Our backup design, recovery targets and test results.', body: 'Tier 1 services: RTO 4 hours, RPO 1 hour. Hourly immutable snapshots with cross-region replication. The last tabletop exercise scored 75% with two corrective actions tracked to closure.' },
      { id: 'd7', title: 'ISO/IEC 27001 Certificate', category: 'Certificate', access: 'restricted', updated: '2025-11-02', desc: 'Issued by our accredited certification body.', body: 'Certificate number IS 784512. Scope: design, development and operation of the cloud platform. Valid until 1 November 2028.' },
    ],
    subprocessors: [
      { id: 's1', name: 'Amazon Web Services', purpose: 'Cloud hosting and storage', location: 'India, Germany, United States' },
      { id: 's2', name: 'Cloudflare', purpose: 'Content delivery and DDoS protection', location: 'Global' },
      { id: 's3', name: 'Twilio SendGrid', purpose: 'Transactional email', location: 'United States' },
    ],
    updates: [
      { id: 'u1', date: '2026-09-10', title: 'Our Trust Center is live', body: 'Customers can now see our commitments, certifications and documents in one place, and request restricted reports online.' },
      { id: 'u2', date: '2026-06-30', title: 'Ready for the India DPDP Act', body: 'We completed our gap assessment and updated our DPA and Privacy Notice for India\u2019s Digital Personal Data Protection Act.' },
      { id: 'u3', date: '2026-03-14', title: 'SOC 2 Type II renewed', body: 'Our latest SOC 2 Type II report is available to customers under NDA, with no exceptions noted.' },
    ],
    faqs: [
      { id: 'f1', q: 'Do you use our data to train AI models?', a: 'No. Customer data is never used to train AI models without your permission.' },
      { id: 'f2', q: 'How do I get your SOC 2 report?', a: 'Select the report on the Documents page and send an access request. Once approved, it appears in your customer portal.' },
      { id: 'f3', q: 'How will we hear about a security incident?', a: 'We email affected customers\u2019 security contacts within 72 hours of confirming an incident, with updates until it is closed.' },
    ],
  }
}

function seedOrgBaselineInto(store, orgId) {
  store.employees.push(...clone(EMPLOYEES_DATA).map(e => ({ ...e, org_id: orgId })))
  store.trainings.push(...clone(TRAINING_RECORDS).map(t => ({ ...t, id: uid(), org_id: orgId })))
  store.calendar_controls.push(...clone(CALENDAR_CONTROLS).map(c => ({ ...c, org_id: orgId })))
  store.policies.push(...clone(POLICIES_DATA).map(p => ({ ...p, org_id: orgId })))
  store.vendors.push(...clone(VENDORS_DATA).map(v => ({ ...v, org_id: orgId })))
  store.assets.push(...clone(ASSETS_DATA).map(a => ({ ...a, org_id: orgId })))
  store.risks.push(...clone(RISKS_DATA).map(r => ({ ...r, org_id: orgId })))
  store.backups.push(...clone(BACKUPS_DATA).map(b => ({ ...b, org_id: orgId })))
  store.integrations.push(...clone(INTEGRATIONS_DATA).map(i => ({ ...i, org_id: orgId })))
  store.frameworks.push(...clone(FRAMEWORKS_DATA).map(f => ({ ...f, org_id: orgId })))
  store.audit_logs.unshift({ id: uid(), org_id: orgId, actor: 'system', action: 'SEED', target: 'organization', detail: 'Tenant provisioning and control baseline established', ts: now() })
  store.bia_processes.push(...seedBia(orgId))
  store.bcp_plans.push(...seedPlans(orgId))
  store.tabletop_exercises.push(...seedExercises(orgId))
}

function createInitialStore() {
  const orgId = 'ORG-ACME'
  const store = {
    organizations: [{ id: orgId, name: 'Acme Corporation', slug: 'acme', plan: 'Enterprise', created_at: now() }],
    users: [
      { id: 'USR-OWNER', org_id: 'PLATFORM', email: 'owner@scero.com', password: 'scero', name: 'Scero Platform Admin', role: 'superadmin', mfaEnabled: true, apps: null },
      { id: 'USR-ADMIN', org_id: orgId, email: 'admin@scero.com', password: 'scero', name: 'Sarah Connor', role: 'admin', mfaEnabled: true, apps: null },
      { id: 'USR-AUDITOR', org_id: orgId, email: 'auditor@scero.com', password: 'scero', name: 'External Auditor (CPA)', role: 'auditor', mfaEnabled: true, apps: null },
    ],
    employees: [],
    trainings: [],
    calendar_controls: [],
    policies: [],
    vendors: [],
    assets: [],
    risks: [],
    backups: [],
    integrations: [],
    frameworks: [],
    audit_logs: [],
    evidence_requests: [],
    contact_requests: [],
    bia_processes: [],
    bcp_plans: [],
    tabletop_exercises: [],
    trust_centers: [],
    trust_requests: [],
    trust_questions: [],
    ai_messages: [],
  }
  seedOrgBaselineInto(store, orgId)
  const tc = seedTrustCenter(orgId, store.organizations[0])
  store.trust_centers.push(tc)
  store.trust_requests.push({ id: uid(), org_id: orgId, name: 'Jordan Lee', email: 'jordan@contoso.example', company: 'Contoso Retail', reason: 'Vendor security review for renewal', docIds: ['d4', 'd5'], status: 'pending', createdAt: now() })
  store.trust_questions.push({ id: uid(), org_id: orgId, name: 'Priya S', email: 'priya@fabrikam.example', question: 'Do you support customer-managed encryption keys?', answer: '', source: 'visitor', createdAt: now() })
  return store
}

let memStore = null
function getStore() {
  if (typeof window === 'undefined') return createInitialStore()
  if (!memStore) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) memStore = JSON.parse(raw)
    } catch { }
    if (!memStore || !Array.isArray(memStore.users)) memStore = createInitialStore()
    ensureDefaultUsers(memStore)
    saveStore(memStore)
  }
  return memStore
}
function ensureDefaultUsers(store) {
  const defaults = [
    { id: 'USR-OWNER', org_id: 'PLATFORM', email: 'owner@scero.com', password: 'scero', name: 'Scero Platform Admin', role: 'superadmin', mfaEnabled: true, apps: null },
    { id: 'USR-ADMIN', org_id: 'ORG-ACME', email: 'admin@scero.com', password: 'scero', name: 'Sarah Connor', role: 'admin', mfaEnabled: true, apps: null },
    { id: 'USR-AUDITOR', org_id: 'ORG-ACME', email: 'auditor@scero.com', password: 'scero', name: 'External Auditor (CPA)', role: 'auditor', mfaEnabled: true, apps: null },
  ]
  for (const d of defaults) {
    if (!store.users.some(u => u.email === d.email)) store.users.push(d)
  }
}
function saveStore(store) {
  memStore = store
  if (typeof window !== 'undefined') {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store)) } catch { }
  }
}

function makeToken(user) {
  const payload = { sub: user.id, email: user.email, role: user.role, org_id: user.org_id, name: user.name, iat: Date.now() }
  const b64 = typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(JSON.stringify(payload)))) : JSON.stringify(payload)
  return `static.${b64}.scero`
}
function readToken(token) {
  if (!token) return null
  if (token.startsWith('static.')) {
    try {
      const b64 = token.split('.')[1]
      return JSON.parse(decodeURIComponent(escape(atob(b64))))
    } catch { return null }
  }
  try {
    const [, body] = token.split('.')
    if (!body) return null
    return JSON.parse(decodeURIComponent(escape(atob(body.replace(/-/g, '+').replace(/_/g, '/')))))
  } catch { return null }
}

function writeAudit(store, orgId, actor, action, target, detail) {
  const entry = { id: uid(), org_id: orgId, actor, action, target, detail, ts: now() }
  store.audit_logs.unshift(entry)
  return entry
}
function computePolicyCompliance(p) {
  const total = p.clauses.length
  const enabled = p.clauses.filter(c => c.enabled).length
  return { total, enabled, disabled: total - enabled, rate: total ? Math.round((enabled / total) * 100) : 100 }
}
const EVIDENCE_SOURCE = { HR: 'Workday HRIS', TRAIN: 'Scero LMS', IAM: 'Okta + AWS CloudTrail', VRM: 'Vendor Trust Portal', BCP: 'AWS Backup Vault', CFG: 'Jamf + AWS Config', PRV: 'DSAR Portal', CUST: 'AWS KMS Console' }
function genEvidence(clause, module) {
  const src = EVIDENCE_SOURCE[module] || 'Scero EM Agent'
  const items = [
    { name: `${clause.id}, Configuration & policy export`, type: 'Config Export', source: src, collectedAt: '2026-06-01', ref: `EVD-${clause.id}-A`, status: clause.enabled ? 'Collected' : 'Not Applicable', automated: true },
    { name: `${clause.id}, Continuous telemetry attestation`, type: 'Telemetry Snapshot', source: src, collectedAt: '2026-06-12', ref: `EVD-${clause.id}-B`, status: clause.enabled ? 'Collected' : 'Pending', automated: true },
    { name: `${clause.id}, Control owner sign-off`, type: 'Signed Attestation', source: 'Scero Attestation', collectedAt: '2026-06-13', ref: `EVD-${clause.id}-C`, status: clause.enabled ? 'Collected' : 'Waived', automated: false },
  ]
  return clause.enabled ? items : items.slice(0, 1)
}

function biaTier(p) {
  const maxImpact = Math.max(...IMPACT_KEYS.map(k => Number(p.impacts?.[k] || 0)))
  const rto = Number(p.rto || 0)
  if (maxImpact >= 5 || (rto > 0 && rto <= 4)) return 'Tier 1 Critical'
  if (maxImpact >= 4 || (rto > 0 && rto <= 24)) return 'Tier 2 High'
  if (maxImpact >= 3 || (rto > 0 && rto <= 72)) return 'Tier 3 Medium'
  return 'Tier 4 Low'
}
function enrichBia(p) {
  const vals = IMPACT_KEYS.map(k => Number(p.impacts?.[k] || 0))
  const impactScore = Math.round((vals.reduce((a, b) => a + b, 0) / IMPACT_KEYS.length) * 20)
  const warnings = []
  if (Number(p.rto) > Number(p.mtpd)) warnings.push('RTO is longer than the maximum tolerable downtime')
  if (Number(p.rpo) > Number(p.rto) * 2 && Number(p.rto) > 0) warnings.push('RPO looks loose compared with the RTO')
  return { ...p, tier: biaTier(p), impactScore, warnings }
}
function cleanBia(b) {
  const impacts = {}
  IMPACT_KEYS.forEach(k => { impacts[k] = Math.min(5, Math.max(1, Math.round(num(b.impacts?.[k], 1)))) })
  return {
    process: String(b.process || '').slice(0, 200),
    department: String(b.department || '').slice(0, 100),
    owner: String(b.owner || '').slice(0, 100),
    description: String(b.description || '').slice(0, 1000),
    dependencies: (Array.isArray(b.dependencies) ? b.dependencies : String(b.dependencies || '').split(',')).map(s => String(s).trim()).filter(Boolean).slice(0, 30),
    vendors: (Array.isArray(b.vendors) ? b.vendors : String(b.vendors || '').split(',')).map(s => String(s).trim()).filter(Boolean).slice(0, 30),
    impacts,
    mtpd: num(b.mtpd, 24),
    rto: num(b.rto, 8),
    rpo: num(b.rpo, 4),
    minStaff: num(b.minStaff, 1),
    peak: String(b.peak || '').slice(0, 200),
    status: ['Draft', 'In Review', 'Approved'].includes(b.status) ? b.status : 'Draft',
  }
}
function fallbackSections(type, scope) {
  const base = type === 'DR'
    ? ['Recovery objectives', 'Systems in scope', 'Backup architecture', 'Failover runbook', 'Roles and contacts', 'Validation and return to normal']
    : ['Purpose and scope', 'Activation criteria', 'Crisis management team', 'Communication plan', 'Recovery strategies', 'Testing and maintenance']
  return base.map((h, i) => ({ heading: `${i + 1}. ${h}`, body: `Operational procedure for ${h.toLowerCase()} across ${scope || 'the organisation'}. Review ownership, escalation channels, and recovery SLAs regularly.` }))
}
function scoreOf(ex) {
  const rated = (ex.injects || []).filter(i => typeof i.rating === 'number')
  if (!rated.length) return null
  return Math.round(rated.reduce((a, i) => a + i.rating, 0) / (rated.length * 3) * 100)
}
function commitmentsByCat(t) {
  const out = {}
  for (const q of TRUST_QUESTIONS) if (t.answers?.[q.id] === true) (out[q.cat] = out[q.cat] || []).push(q.yes)
  return out
}
function publicTrustView(tc) {
  return {
    ...clone(tc),
    org_id: undefined,
    docs: (tc.docs || []).map(d => (d.access === 'public' ? d : { ...d, body: undefined })),
    commitments: commitmentsByCat(tc),
    categories: TRUST_CATS,
    catIntro: CAT_INTRO,
  }
}
function ensureTrust(store, orgId) {
  let tc = store.trust_centers.find(t => t.org_id === orgId)
  if (!tc) {
    const org = store.organizations.find(o => o.id === orgId)
    tc = seedTrustCenter(orgId, org)
    if (orgId !== 'ORG-ACME') {
      tc.status = 'draft'
      tc.brand.name = org?.name || 'Our company'
      tc.brand.contactEmail = ''
    }
    store.trust_centers.push(tc)
  }
  return tc
}

function answerFromTrust(tc, question) {
  const q = question.toLowerCase()
  const name = tc.brand?.name || 'Our company'
  if (q.includes('encrypt') || q.includes('kms')) return 'Yes. Customer data is encrypted at rest (AES-256) and in transit (TLS 1.2 or higher), with per-tenant keys held in a managed HSM.'
  if (q.includes('certif') || q.includes('soc') || q.includes('iso') || q.includes('hipaa') || q.includes('dpdp')) {
    const certs = (tc.certs || []).map(c => `${c.name} (${c.status})`).join(', ')
    return `${name} holds the following certifications: ${certs}. Audit reports can be requested on the Documents page.`
  }
  if (q.includes('ai') || q.includes('train')) return 'No. Customer data is never used to train AI models without explicit permission.'
  if (q.includes('where') || q.includes('region') || q.includes('locat') || q.includes('store')) {
    return 'Customers can choose India (Mumbai), EU (Frankfurt), or US (Virginia). Data, backups, and logs stay in the selected region.'
  }
  if (q.includes('subprocessor') || q.includes('vendor')) {
    return `Current subprocessors include ${(tc.subprocessors || []).map(s => `${s.name} (${s.purpose})`).join(', ')}.`
  }
  return `Based on the ${name} Trust Center, ${tc.brand?.intro || 'security controls are audited continuously.'} For specific evidence or restricted reports, submit a request on the Documents page${tc.brand?.contactEmail ? ` or contact ${tc.brand.contactEmail}` : ''}.`
}

function answerFromOrg(store, orgId, message) {
  const q = message.toLowerCase()
  const policies = store.policies.filter(p => p.org_id === orgId)
  const total = policies.reduce((a, p) => a + p.clauses.length, 0)
  const enabled = policies.reduce((a, p) => a + p.clauses.filter(c => c.enabled).length, 0)
  const pct = total ? Math.round((enabled / total) * 100) : 100
  const risks = store.risks.filter(r => r.org_id === orgId)
  const trainings = store.trainings.filter(t => t.org_id === orgId)
  const vendors = store.vendors.filter(v => v.org_id === orgId)
  const bia = store.bia_processes.filter(b => b.org_id === orgId).map(enrichBia)

  if (q.includes('compliance') || q.includes('posture') || q.includes('carve') || q.includes('control')) {
    return `Your organisation currently has **${pct}% compliance** (${enabled} of ${total} policy controls active across ${policies.length} policies).`
  }
  if (q.includes('risk')) {
    return `Open/monitored risks (${risks.length}):\n` + risks.map(r => `- **${r.id}**: ${r.title} (${r.likelihood}/${r.impact}, score ${r.score}, ${r.status})`).join('\n')
  }
  if (q.includes('train') || q.includes('overdue')) {
    const bad = trainings.filter(t => t.status !== 'Compliant')
    return bad.length
      ? `Non-compliant training items:\n` + bad.map(t => `- **${t.name}** — ${t.course} (${t.status})`).join('\n')
      : 'All employees are currently compliant with assigned training.'
  }
  if (q.includes('vendor')) {
    return `Active vendors (${vendors.length}): ` + vendors.map(v => `${v.name} (${v.tier}, SOC 2: ${v.soc2})`).join('; ')
  }
  if (q.includes('bia') || q.includes('resilience') || q.includes('rto')) {
    return `Critical business processes (${bia.length}):\n` + bia.map(b => `- **${b.process}** (${b.tier}, RTO ${b.rto}h / RPO ${b.rpo}h)`).join('\n')
  }
  return `Live Scero snapshot: **${pct}% compliance** (${enabled}/${total} controls active), **${risks.length} risks**, **${vendors.length} vendors**, and **${bia.length} BIA processes**. Ask about compliance posture, risks, training, vendors, or resilience.`
}

export async function staticApiCall(rawPath, opts = {}, token = null) {
  const [pathname, queryStr = ''] = String(rawPath || '/').split('?')
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`
  const path = cleanPath.split('/').filter(Boolean)
  const route = `/${path.join('/')}`
  const method = String(opts.method || 'GET').toUpperCase()
  const body = opts.body ? (typeof opts.body === 'string' ? JSON.parse(opts.body) : opts.body) : {}
  const searchParams = new URLSearchParams(queryStr)

  const store = getStore()
  const ok = (data) => clone(data)
  const fail = (msg) => { throw new Error(msg) }

  if (route === '/' || route === '/root') return ok({ message: 'Scero Compliance OS API (static mode)', status: 'online' })

  // ---- AUTH ----
  if (route === '/auth/login' && method === 'POST') {
    const email = String(body.email || '').toLowerCase().trim()
    const password = String(body.password || '')
    const mfaToken = String(body.mfaToken || '')
    const tenantSlug = String(body.tenantSlug || '').toLowerCase().trim()
    const user = store.users.find(u => u.email === email)
    if (!user || user.password !== password) fail('Invalid credentials')
    if (user.mfaEnabled && mfaToken.replace(/\s/g, '').length < 6) fail('MFA token required (6 digits)')
    let org = store.organizations.find(o => o.id === user.org_id)
    if (user.role === 'superadmin') {
      org = org || { id: 'PLATFORM', name: 'Scero Platform', slug: 'platform', plan: 'Platform' }
    } else if (tenantSlug && org && org.slug !== tenantSlug) {
      fail('Tenant mismatch for user')
    }
    const tok = makeToken(user)
    writeAudit(store, user.org_id, user.email, 'LOGIN', 'session', `${user.role} authenticated via MFA${tenantSlug ? ' (tenant ' + tenantSlug + ')' : ''}`)
    saveStore(store)
    return ok({ token: tok, user: { id: user.id, email: user.email, name: user.name, role: user.role, org_id: user.org_id, apps: user.apps || null }, org })
  }

  if (route === '/auth/register' && method === 'POST') {
    const name = String(body.name || '').trim()
    const email = String(body.email || '').toLowerCase().trim()
    const password = String(body.password || '')
    const role = body.role === 'auditor' ? 'auditor' : 'admin'
    const tenantSlug = String(body.tenantSlug || 'acme').toLowerCase().replace(/[^a-z0-9-]/g, '') || 'acme'
    const orgName = String(body.orgName || '').trim()
    if (!name || !email || !password) fail('Name, email and password are required')
    if (store.users.some(u => u.email === email)) fail('An account with this email already exists')
    let org = store.organizations.find(o => o.slug === tenantSlug)
    if (!org) {
      const newOrgId = 'ORG-' + tenantSlug.toUpperCase()
      org = { id: newOrgId, name: orgName || tenantSlug.toUpperCase(), slug: tenantSlug, plan: 'Enterprise', created_at: now() }
      store.organizations.push(org)
      seedOrgBaselineInto(store, newOrgId)
      ensureTrust(store, newOrgId)
    }
    const user = {
      id: uid(),
      org_id: org.id,
      email,
      password,
      name,
      role,
      mfaEnabled: true,
      apps: role === 'auditor' ? ['hub', 'grc', 'pol'] : null,
    }
    store.users.push(user)
    const tok = makeToken(user)
    writeAudit(store, org.id, user.email, 'USER_REGISTER', user.email, `${role} account registered for ${org.name}`)
    saveStore(store)
    return ok({ token: tok, user: { id: user.id, email: user.email, name: user.name, role: user.role, org_id: user.org_id, apps: user.apps }, org })
  }

  if (route === '/auth/sso' && method === 'GET') {
    return ok({
      providers: [
        { id: 'okta-saml', name: 'Okta SAML 2.0', type: 'SAML', status: 'available' },
        { id: 'entra-oidc', name: 'Microsoft Entra ID (OIDC)', type: 'OIDC', status: 'available' },
        { id: 'google-oidc', name: 'Google Workspace SSO', type: 'OIDC', status: 'available' },
      ],
    })
  }

  // ---- CONTACT ----
  if (route === '/contact' && method === 'POST') {
    if (!body.name || !body.email || !body.message) fail('Name, email and message are required')
    const doc = { id: uid(), name: body.name, email: body.email, company: body.company || '', phone: body.phone || '', topic: body.topic || 'General', message: body.message, routedTo: 'inbox@gaussians.com', status: 'New', createdAt: now() }
    store.contact_requests.unshift(doc)
    saveStore(store)
    return ok({ ok: true, id: doc.id, routedTo: doc.routedTo, message: 'Request received, our team will reach out shortly.' })
  }

  // ---- PUBLIC TRUST CENTER ----
  if (path[0] === 'public' && path[1] === 'trust') {
    const rawSlug = String(path[2] || '').toLowerCase()
    const action = path[3]
    if (!rawSlug) {
      return ok(store.trust_centers.filter(t => t.status === 'live').map(t => ({ slug: t.slug, name: t.brand?.name, tagline: t.brand?.tagline })))
    }
    const slug = rawSlug === 'scero' && !store.trust_centers.some(t => t.slug === 'scero') ? 'acme' : rawSlug
    const tc = store.trust_centers.find(t => t.slug === slug)
    if (!tc || tc.status !== 'live') fail('Trust Center not found or not published')

    if (!action && method === 'GET') return ok(publicTrustView(tc))
    if (action === 'request-access' && method === 'POST') {
      if (!body.name || !body.email || !body.company) fail('Name, valid work email and company are required')
      const r = { id: uid(), org_id: tc.org_id, name: body.name, email: String(body.email).toLowerCase(), company: body.company, reason: body.reason || '', ndaAccepted: !!body.ndaAccepted, docIds: body.docIds || [], status: 'pending', createdAt: now() }
      store.trust_requests.unshift(r)
      saveStore(store)
      return ok({ ok: true, id: r.id, status: 'pending', message: 'Request sent. The security team will review it and share a portal link.' })
    }
    if (action === 'portal' && path[4] && method === 'GET') {
      const r = store.trust_requests.find(x => x.org_id === tc.org_id && x.accessToken === path[4] && x.status === 'approved')
      if (!r) fail('This access link is invalid or has been revoked')
      const docs = (tc.docs || []).filter(d => d.access === 'public' || (r.grantedDocIds || r.docIds).includes(d.id))
      return ok({ name: r.name, company: r.company, email: r.email, expiresAt: r.expiresAt, docs })
    }
    if (action === 'questions' && method === 'POST') {
      if (!body.question || !body.email) fail('A question and a valid email are required')
      const q = { id: uid(), org_id: tc.org_id, name: body.name || '', email: body.email, question: body.question, answer: '', source: 'visitor', createdAt: now() }
      store.trust_questions.unshift(q)
      saveStore(store)
      return ok({ ok: true, id: q.id })
    }
    if (action === 'ask' && method === 'POST') {
      const question = String(body.question || '').trim()
      if (!question) fail('Question is required')
      return ok({ sessionId: body.sessionId || uid(), answer: answerFromTrust(tc, question) })
    }
    fail('Trust Center route not found')
  }

  // ---- AUTHENTICATED ROUTES ----
  const auth = readToken(token)
  if (!auth) fail('Unauthorized')
  const isAuditor = auth.role === 'auditor'
  const isSuperadmin = auth.role === 'superadmin'
  const orgId = auth.org_id === 'PLATFORM' ? 'ORG-ACME' : (auth.org_id || 'ORG-ACME')

  if (route === '/auth/me' && method === 'GET') return ok({ user: auth })

  // ---- ADMIN ----
  if (route === '/admin/customers' && method === 'GET') {
    if (!isSuperadmin) fail('Superadmin only')
    return ok(store.organizations.map(o => ({ ...o, users: store.users.filter(u => u.org_id === o.id).length })))
  }
  if (route === '/admin/customers' && method === 'POST') {
    if (!isSuperadmin) fail('Superadmin only')
    if (!body.name || !body.slug) fail('Name and slug required')
    const slug = String(body.slug).toLowerCase().replace(/[^a-z0-9-]/g, '')
    if (store.organizations.some(o => o.slug === slug)) fail('Slug already exists')
    const newOrgId = 'ORG-' + slug.toUpperCase()
    const org = { id: newOrgId, name: body.name, slug, plan: body.plan || 'Enterprise', created_at: now() }
    store.organizations.unshift(org)
    if (body.seedBaseline !== false) seedOrgBaselineInto(store, newOrgId)
    ensureTrust(store, newOrgId)
    writeAudit(store, newOrgId, auth.email, 'CUSTOMER_CREATE', slug, `Customer tenant "${body.name}" provisioned by Scero Admin`)
    saveStore(store)
    return ok(org)
  }
  if (route === '/admin/users' && method === 'GET') {
    if (!isSuperadmin) fail('Superadmin only')
    const q = searchParams.get('org')
    const rows = store.users.filter(u => (q ? u.org_id === q : u.role !== 'superadmin')).map(u => ({ id: u.id, org_id: u.org_id, email: u.email, name: u.name, role: u.role, apps: u.apps || null }))
    return ok(rows)
  }
  if (route === '/admin/users' && method === 'POST') {
    if (!isSuperadmin) fail('Superadmin only')
    if (!body.email || !body.name || !body.org_id || !body.role) fail('org_id, name, email and role required')
    const org = store.organizations.find(o => o.id === body.org_id)
    if (!org) fail('Customer not found')
    const email = String(body.email).toLowerCase().trim()
    if (store.users.some(u => u.email === email)) fail('Email already exists')
    const user = { id: uid(), org_id: body.org_id, email, password: body.password || 'scero', name: body.name, role: body.role, mfaEnabled: true, apps: Array.isArray(body.apps) ? body.apps : null }
    store.users.push(user)
    writeAudit(store, body.org_id, auth.email, 'USER_CREATE', user.email, `${body.role} account created for ${org.name}`)
    saveStore(store)
    return ok({ id: user.id, org_id: user.org_id, email: user.email, name: user.name, role: user.role, apps: user.apps })
  }

  // ---- AI / COPILOT ----
  if (path[0] === 'ai') {
    if (path[1] === 'status' && method === 'GET') return ok({ provider: 'static', model: 'scero-local', configured: true })
    if (path[1] === 'sessions' && !path[2] && method === 'GET') {
      const grouped = {}
      store.ai_messages.filter(m => m.org_id === orgId && m.user === auth.email).forEach(m => {
        if (!grouped[m.sessionId]) grouped[m.sessionId] = { sessionId: m.sessionId, title: m.text.slice(0, 70), updatedAt: m.createdAt, messages: 0 }
        grouped[m.sessionId].updatedAt = m.createdAt
        grouped[m.sessionId].messages += 1
      })
      return ok(Object.values(grouped).reverse())
    }
    if (path[1] === 'sessions' && path[2] && method === 'GET') {
      return ok(store.ai_messages.filter(m => m.org_id === orgId && m.user === auth.email && m.sessionId === path[2]))
    }
    if (path[1] === 'chat' && method === 'POST') {
      const message = String(body.message || '').trim()
      if (!message) fail('Message is required')
      const sessionId = String(body.sessionId || uid())
      const reply = answerFromOrg(store, orgId, message)
      store.ai_messages.push(
        { id: uid(), org_id: orgId, user: auth.email, sessionId, role: 'user', text: message, createdAt: now() },
        { id: uid(), org_id: orgId, user: auth.email, sessionId, role: 'assistant', text: reply, createdAt: now() }
      )
      saveStore(store)
      return ok({ sessionId, reply, model: 'scero-local' })
    }
    if (path[1] === 'draft' && method === 'POST') {
      return ok({ text: '1. Summary\nReviewed and updated to align with ISO 22301 recovery targets, escalation roles, and continuous evidence requirements.\n\n2. Action Steps\nConfirm crisis lead ownership, validate backup checkpoints, and log completion in the audit trail.', kind: body.kind || 'document', model: 'scero-local' })
    }
  }

  // ---- TRUST ADMIN ----
  if (path[0] === 'trust') {
    const tc = ensureTrust(store, orgId)
    const [, a, b, c] = path
    if (!a && method === 'GET') {
      return ok({
        center: tc,
        requests: store.trust_requests.filter(r => r.org_id === orgId),
        questions: store.trust_questions.filter(q => q.org_id === orgId),
        catalog: TRUST_QUESTIONS,
        categories: TRUST_CATS,
      })
    }
    if (isAuditor && method !== 'GET') fail('Read-only role')
    if (!a && method === 'PUT') {
      if (body.brand) tc.brand = { ...tc.brand, ...body.brand }
      if (body.leader) tc.leader = { ...tc.leader, ...body.leader }
      if (body.answers && typeof body.answers === 'object') tc.answers = { ...body.answers }
      if (body.status && ['draft', 'live'].includes(body.status)) tc.status = body.status
      if (body.slug) tc.slug = String(body.slug).toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40) || tc.slug
      writeAudit(store, orgId, auth.email, 'TRUST_UPDATE', 'trust-center', 'Trust Center updated')
      saveStore(store)
      return ok(tc)
    }
    if (a === 'items' && TRUST_COLLECTIONS[b]) {
      const list = tc[b] || []
      if (method === 'POST' && !c) {
        const item = { id: uid().slice(0, 8), ...body }
        if (b === 'docs') { item.access = item.access === 'public' ? 'public' : 'restricted'; item.updated = item.updated || today() }
        tc[b] = [...list, item]
      } else if (method === 'PUT' && c) {
        tc[b] = list.map(x => (x.id === c ? { ...x, ...body } : x))
      } else if (method === 'DELETE' && c) {
        tc[b] = list.filter(x => x.id !== c)
      }
      saveStore(store)
      return ok(tc)
    }
    if (a === 'requests' && b && c === 'decide' && method === 'POST') {
      const r = store.trust_requests.find(x => x.org_id === orgId && x.id === b)
      if (!r) fail('Request not found')
      const approve = body.decision === 'approve'
      r.status = approve ? 'approved' : 'denied'
      r.decidedAt = now()
      r.decidedBy = auth.email
      r.accessToken = approve ? uid().replace(/-/g, '') : null
      if (approve) { r.grantedDocIds = r.docIds; r.expiresAt = new Date(Date.now() + 30 * 86400000).toISOString() }
      saveStore(store)
      return ok({ ...r, slug: tc.slug })
    }
    if (a === 'requests' && b && c === 'revoke' && method === 'POST') {
      const r = store.trust_requests.find(x => x.org_id === orgId && x.id === b)
      if (!r) fail('Request not found')
      r.status = 'revoked'
      r.accessToken = null
      saveStore(store)
      return ok(r)
    }
    if (a === 'questions' && b && c === 'answer' && method === 'POST') {
      const q = store.trust_questions.find(x => x.org_id === orgId && x.id === b)
      if (!q) fail('Question not found')
      q.answer = String(body.answer || '')
      q.answeredAt = now()
      q.answeredBy = auth.email
      if (body.publishAsFaq) tc.faqs.push({ id: uid().slice(0, 8), q: q.question, a: q.answer })
      saveStore(store)
      return ok({ ok: true })
    }
    if (a === 'ai-answer' && method === 'POST') {
      return ok({ answer: answerFromTrust(tc, String(body.question || '')) })
    }
  }

  // ---- RESILIENCE ----
  if (path[0] === 'resilience') {
    const [, res, id, sub, subId] = path
    if (res === 'summary' && method === 'GET') {
      const bia = store.bia_processes.filter(b => b.org_id === orgId).map(enrichBia)
      const plans = store.bcp_plans.filter(p => p.org_id === orgId)
      const ex = store.tabletop_exercises.filter(e => e.org_id === orgId)
      const openFindings = ex.reduce((a, e) => a + (e.findings || []).filter(f => f.status !== 'Closed').length, 0)
      const scored = ex.filter(e => typeof e.score === 'number')
      return ok({ processes: bia.length, tier1: bia.filter(b => b.tier.startsWith('Tier 1')).length, warnings: bia.filter(b => b.warnings.length).length, plans: plans.length, approvedPlans: plans.filter(p => p.status === 'Approved').length, exercises: ex.length, completed: ex.filter(e => e.status === 'Completed').length, openFindings, avgScore: scored.length ? Math.round(scored.reduce((a, e) => a + e.score, 0) / scored.length) : null })
    }
    if (res === 'bia') {
      const list = store.bia_processes.filter(b => b.org_id === orgId)
      if (!id && method === 'GET') return ok(list.map(enrichBia))
      if (isAuditor) fail('Read-only role')
      if (!id && method === 'POST') {
        if (!body.process) fail('Process name is required')
        const doc = { id: `BIA-${String(list.length + 1).padStart(3, '0')}-${uid().slice(0, 4)}`, org_id: orgId, ...cleanBia(body), lastReviewed: day(), createdAt: now() }
        store.bia_processes.push(doc)
        saveStore(store)
        return ok(enrichBia(doc))
      }
      if (id && method === 'PUT') {
        const idx = store.bia_processes.findIndex(b => b.org_id === orgId && b.id === id)
        if (idx < 0) fail('Process not found')
        const ex = store.bia_processes[idx]
        const upd = { ...ex, ...cleanBia({ ...ex, ...body, impacts: { ...ex.impacts, ...(body.impacts || {}) } }), lastReviewed: day() }
        store.bia_processes[idx] = upd
        saveStore(store)
        return ok(enrichBia(upd))
      }
      if (id && method === 'DELETE') {
        store.bia_processes = store.bia_processes.filter(b => !(b.org_id === orgId && b.id === id))
        saveStore(store)
        return ok({ ok: true })
      }
    }
    if (res === 'plans') {
      const list = store.bcp_plans.filter(p => p.org_id === orgId)
      if (!id && method === 'GET') return ok(list)
      if (id && !sub && method === 'GET') return ok(list.find(p => p.id === id) || fail('Plan not found'))
      if (isAuditor) fail('Read-only role')
      if (id === 'ai-draft' && method === 'POST') {
        const type = body.type === 'DR' ? 'DR' : 'BCP'
        const bia = store.bia_processes.filter(b => b.org_id === orgId).map(enrichBia)
        const rto = bia.length ? Math.min(...bia.map(b => b.rto)) : 4
        const rpo = bia.length ? Math.min(...bia.map(b => b.rpo)) : 1
        const doc = { id: `PLN-${type}-${uid().slice(0, 6).toUpperCase()}`, org_id: orgId, type, title: body.title || (type === 'DR' ? 'IT Disaster Recovery Plan' : 'Business Continuity Plan'), scope: body.scope || 'Whole organisation', owner: body.owner || auth.name, version: 'v0.1', status: 'Draft', rto, rpo, lastTested: null, nextReview: day(365), linkedProcesses: bia.map(b => b.id), sections: fallbackSections(type, body.scope), aiGenerated: false, createdAt: now(), updatedAt: now() }
        store.bcp_plans.push(doc)
        saveStore(store)
        return ok({ ...doc, usedAi: false })
      }
      if (!id && method === 'POST') {
        const type = body.type === 'DR' ? 'DR' : 'BCP'
        const doc = { id: `PLN-${type}-${uid().slice(0, 6).toUpperCase()}`, org_id: orgId, type, title: body.title || `${type} Plan`, scope: body.scope || '', owner: body.owner || auth.name, version: 'v0.1', status: 'Draft', rto: num(body.rto, 4), rpo: num(body.rpo, 1), lastTested: null, nextReview: day(365), linkedProcesses: [], sections: fallbackSections(type, body.scope), createdAt: now(), updatedAt: now() }
        store.bcp_plans.push(doc)
        saveStore(store)
        return ok(doc)
      }
      const p = store.bcp_plans.find(x => x.org_id === orgId && x.id === id)
      if (!p) fail('Plan not found')
      if (sub === 'approve' && method === 'POST') {
        const [maj] = String(p.version || 'v0').replace('v', '').split('.')
        p.status = 'Approved'
        p.version = `v${Number(maj || 0) + 1}.0`
        p.approvedBy = auth.name
        p.approvedAt = now()
        p.updatedAt = now()
        saveStore(store)
        return ok(p)
      }
      if (!sub && method === 'PUT') {
        Object.assign(p, body, { updatedAt: now() })
        saveStore(store)
        return ok(p)
      }
      if (method === 'DELETE') {
        store.bcp_plans = store.bcp_plans.filter(x => !(x.org_id === orgId && x.id === id))
        saveStore(store)
        return ok({ ok: true })
      }
    }
    if (res === 'exercises') {
      const list = store.tabletop_exercises.filter(e => e.org_id === orgId)
      if (!id && method === 'GET') return ok(list)
      if (id && !sub && method === 'GET') return ok(list.find(e => e.id === id) || fail('Exercise not found'))
      if (isAuditor) fail('Read-only role')
      if (!id && method === 'POST') {
        const scenarioType = body.scenarioType || SCENARIOS[0]
        const doc = {
          id: `TTX-${uid().slice(0, 6).toUpperCase()}`, org_id: orgId, title: body.title || `${scenarioType} tabletop`, scenarioType, planId: body.planId || null, facilitator: body.facilitator || auth.name,
          participants: Array.isArray(body.participants) ? body.participants : String(body.participants || '').split(',').map(s => s.trim()).filter(Boolean),
          scheduledFor: body.scheduledFor || day(14), status: 'Planned', difficulty: body.difficulty || 'Intermediate',
          objectives: ['Validate plan activation', 'Test communications', 'Confirm recovery within RTO'],
          injects: [
            { id: uid(), time: 'T+0', title: 'Event detected', description: `First signs of a ${scenarioType.toLowerCase()} are reported to the on-call team.`, expectedActions: ['Confirm and triage the event', 'Open an incident bridge'], response: '', rating: null, notes: '' },
            { id: uid(), time: 'T+1h', title: 'Impact grows', description: 'Critical services are affected and customers start noticing.', expectedActions: ['Activate the continuity plan', 'Notify leadership'], response: '', rating: null, notes: '' },
            { id: uid(), time: 'T+4h', title: 'Recovery decision', description: 'The RTO for Tier 1 processes is close to being breached.', expectedActions: ['Execute recovery strategy', 'Update customers'], response: '', rating: null, notes: '' },
          ],
          currentInject: 0, score: null, findings: [], aar: '', aiGenerated: false, createdAt: now(),
        }
        store.tabletop_exercises.unshift(doc)
        saveStore(store)
        return ok({ ...doc, usedAi: false })
      }
      const ex = store.tabletop_exercises.find(e => e.org_id === orgId && e.id === id)
      if (!ex) fail('Exercise not found')
      if (sub === 'start' && method === 'POST') { ex.status = 'In Progress'; ex.startedAt = now(); ex.currentInject = 0; saveStore(store); return ok(ex) }
      if (sub === 'injects' && subId && method === 'PUT') {
        ex.injects = ex.injects.map(i => (i.id === subId ? { ...i, ...body } : i))
        const idx = ex.injects.findIndex(i => i.id === subId)
        if (body.advance && idx >= 0) ex.currentInject = Math.min(ex.injects.length, idx + 1)
        ex.score = scoreOf(ex)
        saveStore(store)
        return ok(ex)
      }
      if (sub === 'complete' && method === 'POST') {
        ex.score = scoreOf(ex) ?? 0
        ex.status = 'Completed'
        ex.completedAt = now()
        ex.aar = `Exercise scored ${ex.score}%. Reviewed ${ex.injects.length} injects for ${ex.scenarioType}.`
        ex.currentInject = ex.injects.length
        saveStore(store)
        return ok({ ...ex, usedAi: false })
      }
      if (sub === 'findings' && method === 'POST') {
        ex.findings.push({ id: uid(), text: String(body.text || ''), owner: body.owner || ex.facilitator, dueDate: body.dueDate || day(30), status: 'Open' })
        saveStore(store)
        return ok(ex)
      }
      if (sub === 'findings' && subId && method === 'PUT') {
        ex.findings = ex.findings.map(f => (f.id === subId ? { ...f, status: body.status === 'Closed' ? 'Closed' : 'Open' } : f))
        saveStore(store)
        return ok(ex)
      }
      if (!sub && method === 'DELETE') {
        store.tabletop_exercises = store.tabletop_exercises.filter(e => !(e.org_id === orgId && e.id === id))
        saveStore(store)
        return ok({ ok: true })
      }
    }
  }

  // ---- CORE GRC ----
  if (route === '/employees' && method === 'GET') return ok(store.employees.filter(x => x.org_id === orgId))
  if (route === '/employees' && method === 'POST') {
    if (isAuditor) fail('Read-only role')
    const cur = store.employees.filter(x => x.org_id === orgId)
    const emp = { id: `EMP-0${String(cur.length + 1).padStart(2, '0')}`, name: body.name, email: body.email, role: body.role || 'Software Engineer', managerId: body.managerId || 'EMP-004', hireDate: today(), org_id: orgId }
    store.employees.push(emp)
    writeAudit(store, orgId, auth.email, 'HR_ONBOARD', emp.id, `Onboarding pipeline initiated for ${emp.name}`)
    saveStore(store)
    return ok(emp)
  }
  if (route === '/trainings' && method === 'GET') return ok(store.trainings.filter(x => x.org_id === orgId))
  if (route === '/calendar' && method === 'GET') return ok(store.calendar_controls.filter(x => x.org_id === orgId))
  if (route === '/calendar' && method === 'POST') {
    if (isAuditor) fail('Read-only role')
    const ctrl = { date: body.date, code: body.code, title: body.title, cadence: body.cadence || 'Annual', assignee: body.assignee || 'Unassigned', status: 'Scheduled', org_id: orgId }
    store.calendar_controls.push(ctrl)
    writeAudit(store, orgId, auth.email, 'CALENDAR_ADD', body.code, `Scheduled control ${body.title}`)
    saveStore(store)
    return ok(ctrl)
  }
  if (route === '/vendors' && method === 'GET') return ok(store.vendors.filter(x => x.org_id === orgId))
  if (route === '/assets' && method === 'GET') return ok(store.assets.filter(x => x.org_id === orgId))
  if (route === '/risks' && method === 'GET') return ok(store.risks.filter(x => x.org_id === orgId))
  if (route === '/backups' && method === 'GET') return ok(store.backups.filter(x => x.org_id === orgId))
  if (route === '/frameworks' && method === 'GET') return ok(store.frameworks.filter(x => x.org_id === orgId))
  if (route === '/integrations' && method === 'GET') return ok(store.integrations.filter(x => x.org_id === orgId))
  if (route === '/audit-logs' && method === 'GET') return ok(store.audit_logs.filter(x => x.org_id === orgId).slice(0, 200))

  if (route === '/policies' && method === 'GET') {
    return ok(store.policies.filter(x => x.org_id === orgId).map(p => ({ ...p, compliance: computePolicyCompliance(p) })))
  }
  if (path[0] === 'policies' && path[2] === 'clauses' && path[4] === 'toggle' && method === 'POST') {
    if (isAuditor) fail('Read-only: External Auditor cannot modify controls')
    const p = store.policies.find(x => x.org_id === orgId && x.id === path[1])
    if (!p) fail('Policy not found')
    const c = p.clauses.find(x => x.id === path[3])
    if (!c) fail('Clause not found')
    c.enabled = typeof body.enabled === 'boolean' ? body.enabled : !c.enabled
    const audit = writeAudit(store, orgId, auth.email, c.enabled ? 'CLAUSE_ENABLE' : 'CLAUSE_DISABLE', `${p.id}/${c.id}`, `${c.enabled ? 'Activated' : 'Carved out'} clause "${c.title}"`)
    saveStore(store)
    return ok({ policy: { ...p, compliance: computePolicyCompliance(p) }, audit })
  }
  if (route === '/controls' && method === 'GET') {
    const policies = store.policies.filter(x => x.org_id === orgId)
    const reqs = store.evidence_requests.filter(x => x.org_id === orgId)
    const controls = []
    policies.forEach(p => p.clauses.forEach(c => {
      controls.push({ id: c.id, policyId: p.id, policyTitle: p.title, module: p.module, title: c.title, reqText: c.reqText, frameworks: c.fw, enabled: c.enabled, status: c.enabled ? 'Passing' : 'Carved-Out', evidence: genEvidence(c, p.module), flags: reqs.filter(r => r.controlId === c.id) })
    }))
    return ok(controls)
  }
  if (path[0] === 'controls' && path[2] === 'flag' && method === 'POST') {
    const policies = store.policies.filter(x => x.org_id === orgId)
    let found = null, polTitle = ''
    policies.forEach(p => p.clauses.forEach(c => { if (c.id === path[1]) { found = c; polTitle = p.title } }))
    if (!found) fail('Control not found')
    const req = { id: uid(), org_id: orgId, controlId: path[1], controlTitle: found.title, policyTitle: polTitle, requestedBy: auth.email, requestedByName: auth.name, role: auth.role, comment: body.comment || '', kind: body.kind || 'Evidence Request', status: 'Open', createdAt: now() }
    store.evidence_requests.unshift(req)
    writeAudit(store, orgId, auth.email, 'EVIDENCE_REQUEST', path[1], `${auth.name} flagged control & requested evidence`)
    saveStore(store)
    return ok(req)
  }
  if (route === '/crosswalk' && method === 'GET') {
    const map = {}
    store.policies.filter(x => x.org_id === orgId).forEach(p => p.clauses.forEach(c => c.fw.forEach(tag => {
      const [fw, code] = tag.split(': ')
      if (!map[fw]) map[fw] = []
      map[fw].push({ code, control: c.id, clause: c.title, enabled: c.enabled })
    })))
    return ok(map)
  }
  if (route === '/compliance/summary' && method === 'GET') {
    const policies = store.policies.filter(x => x.org_id === orgId)
    let total = 0, enabled = 0
    const byModule = {}
    policies.forEach(p => {
      const s = computePolicyCompliance(p)
      total += s.total; enabled += s.enabled
      byModule[p.module] = { module: p.module, title: p.title, ...s }
    })
    const trainings = store.trainings.filter(x => x.org_id === orgId)
    const tc = trainings.filter(t => t.status === 'Compliant').length
    return ok({
      overall: total ? Math.round((enabled / total) * 100) : 100,
      totalControls: total,
      passingControls: enabled,
      carvedOut: total - enabled,
      byModule: Object.values(byModule),
      training: { total: trainings.length, compliant: tc, rate: trainings.length ? Math.round((tc / trainings.length) * 100) : 100 },
    })
  }
  if (path[0] === 'integrations' && path[2] === 'test' && method === 'POST') {
    if (isAuditor) fail('Read-only role')
    const integ = store.integrations.find(x => x.org_id === orgId && x.id === path[1])
    if (!integ) fail('Integration not found')
    const ts = now().replace('T', ' ').slice(0, 16)
    integ.health = integ.status === 'disconnected' ? 'unknown' : 'healthy'
    integ.lastSync = ts
    writeAudit(store, orgId, auth.email, 'INTEGRATION_TEST', integ.id, `Connection health check executed against ${integ.name}`)
    saveStore(store)
    return ok({ id: integ.id, health: integ.health, latencyMs: 68, lastSync: ts, message: `${integ.name} connectivity verified` })
  }

  fail(`Route ${route} not found`)
}

let staticFallbackActive = false

/** Calls the configured backend API and falls back to browser-local state on static hosts (e.g. GitHub Pages). */
export async function requestApi(baseUrl, path, opts = {}, token = null) {
  if (!staticFallbackActive) {
    try {
      const res = await fetch(`${baseUrl}${path}`, {
        ...opts,
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(opts.headers || {}) },
      })
      const ct = res.headers.get('content-type') || ''
      const isJson = ct.includes('application/json')
      if (isJson) {
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error || 'Request failed')
        return data
      }
      if (res.status === 404 || res.status === 405 || res.status === 501 || !isJson) {
        staticFallbackActive = true
      } else {
        throw new Error('Request failed')
      }
    } catch (e) {
      if (!staticFallbackActive && e?.name !== 'TypeError') throw e
      staticFallbackActive = true
    }
  }
  return staticApiCall(path, opts, token)
}
