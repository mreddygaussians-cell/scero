'use client'

/* Browser-local static API fallback for GitHub Pages / static exports without a Node/Mongo backend. */
import {
  ALL_MODULE_IDS,
  PLAN_TIERS,
  calculateSubscriptionBilling,
  computeEffectiveApps,
  getModuleMeta,
  normalizeRole,
} from './modules.js'
import { hashPassword, verifyPassword } from './hash.js'
import { ensureHrCollections, handleHrStatic, handlePublicOnboardingStatic, seedHrCleanBaselineForOrg, seedHrForOrg } from './hrStaticApi.js'
import { ensureVrmCollections, handleVrmStatic, handlePublicVrmStatic, seedVrmForOrg } from './vrmStaticApi.js'
import { ensureIntegrationsCollections, handleIntegrationsStatic, seedIntegrationsForOrg } from './integrationsStaticApi.js'
import { ensureItsmCollections, handleItsmStatic, seedItsmCleanBaselineForOrg, seedItsmForOrg } from './itsmStaticApi.js'
import { ensureTrainingCollections, handleTrainingRoute, seedTrainingForOrg } from './trainingStaticApi.js'

const STORAGE_KEY = 'scero_static_store_v3'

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
  { empId: 'EMP-001', name: 'Sarah Connor', email: 'admin@scero.com', course: 'SOC 2 Exec & Security Awareness', hireDate: '2024-01-15', assignedDate: '2026-01-15', dueDate: '2026-02-15', completionDate: '2026-01-20', status: 'Compliant' },
  { empId: 'EMP-002', name: 'Elena Rostova', email: 'elena.r@scero.com', course: 'Advanced CISO Threat & Vulnerability', hireDate: '2024-03-01', assignedDate: '2026-03-01', dueDate: '2026-04-01', completionDate: '2026-03-05', status: 'Compliant' },
  { empId: 'EMP-003', name: 'Marcus Vance', email: 'manager@scero.com', course: 'HR PII & Global Privacy Regulations', hireDate: '2024-04-10', assignedDate: '2026-04-10', dueDate: '2026-05-10', completionDate: '2026-04-12', status: 'Compliant' },
  { empId: 'EMP-004', name: 'Alex Morgan', email: 'alex.m@scero.com', course: 'OWASP Top 10 & Secure SDLC Practices', hireDate: '2024-06-20', assignedDate: '2026-06-20', dueDate: '2026-07-20', completionDate: '2026-07-15', status: 'Compliant' },
  { empId: 'EMP-005', name: 'David Chen', email: 'david@gaussians.com', course: 'AWS Cloud IAM Least Privilege', hireDate: '2025-01-10', assignedDate: '2026-01-10', dueDate: '2026-02-10', completionDate: null, status: 'Overdue' },
  { empId: 'EMP-006', name: 'Aria Montgomery', email: 'aria@gaussians.com', course: 'SOC 2 Security Awareness Induction', hireDate: '2025-02-15', assignedDate: '2026-02-15', dueDate: '2026-03-15', completionDate: null, status: 'Pending' },
]

const CALENDAR_CONTROLS = [
  { date: '2026-09-30', code: 'CTL-IAM-UAR', title: 'Q3 Formal User Access Review (UAR)', cadence: 'Quarterly', assignee: 'Elena Rostova', status: 'Upcoming' },
  { date: '2026-10-15', code: 'CTL-VRM-ANN', title: 'AWS Annual SOC 2 Type II Intake', cadence: 'Annual', assignee: 'Marcus Vance', status: 'Scheduled' },
]

const POLICIES_DATA = [
  { id: 'POL-HR-01', module: 'HR', title: 'HR Security & Personnel Lifecycle Policy', desc: 'Governs all 8 Scero HR controls (HR-01 to HR-08) across onboarding, BGV, policy acknowledgements, handbook, training, performance evaluations, and clean offboarding.', version: 'v4.0', effectiveDate: 'December 1, 2026', owner: 'VP of People & CISO', scope: 'All Employees, Executives & Contractors', overviewText: 'Enforces guided workflow tunnels across every personnel lifecycle event so HR-01 through HR-08 generate audit-ready evidence automatically as work happens.', clauses: [
    { id: 'HR-01', title: 'Employee Agreement + Confidentiality Agreement', reqText: 'Every employee must execute their formal Employee Agreement and Confidentiality / Non-Disclosure Agreement at onboarding and re-affirm confidentiality obligations during exit.', fw: ['SOC 2: CC1.1', 'ISO 27001: A.6.2', 'NIST CSF: PR.PS-3'], enabled: true },
    { id: 'HR-02', title: 'Roles & responsibilities communicated', reqText: 'At onboarding, HR shares the approved Job Description, reporting line, and information security responsibilities with the new hire and publishes roles on the live Org Chart.', fw: ['SOC 2: CC1.3', 'ISO 27001: A.5.2', 'NIST CSF: GV.RR-2'], enabled: true },
    { id: 'HR-03', title: 'Background verification', reqText: 'Independent third-party background verification (identity, education, employment, criminal) must be completed prior to hire, or within 30 days of start date.', fw: ['SOC 2: CC1.4', 'ISO 27001: A.6.1', 'NIST CSF: PR.PS-2'], enabled: true },
    { id: 'HR-04', title: 'Policy acknowledgement', reqText: 'All new hires at onboarding and all active staff at annual renewal must read and digitally e-sign InfoSec, Acceptable Use, and BYOD policies with stored timestamps.', fw: ['SOC 2: CC2.3', 'ISO 27001: A.5.1', 'NIST CSF: GV.PO-1'], enabled: true },
    { id: 'HR-05', title: 'Employee Handbook acknowledgement', reqText: 'Every employee must acknowledge and e-sign the current version of the Employee Handbook during onboarding and upon annual updates.', fw: ['SOC 2: CC1.1', 'ISO 27001: A.6.2', 'NIST CSF: GV.OC-3'], enabled: true },
    { id: 'HR-06', title: 'Security & privacy awareness training', reqText: 'All employees must complete mandatory information security and data privacy awareness training during onboarding and renew annually.', fw: ['SOC 2: CC2.2', 'ISO 27001: A.6.3', 'NIST CSF: PR.AT-1'], enabled: true },
    { id: 'HR-07', title: 'Annual performance evaluations', reqText: 'All in-scope employees must complete an annual performance evaluation cycle (goals, self-assessment, manager rating, calibration, and signed 1:1 acknowledgement).', fw: ['SOC 2: CC1.4', 'ISO 27001: A.6.4', 'NIST CSF: GV.OV-3'], enabled: true },
    { id: 'HR-08', title: 'Offboarding completion', reqText: 'Upon termination or exit, all company assets must be returned, email/system/tool access revoked by the last working day, final settlement completed, and record closed as Inactive.', fw: ['SOC 2: CC6.5', 'ISO 27001: A.5.18', 'NIST CSF: PR.PS-4'], enabled: true },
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

function seedPlans(orgId, orgName = 'Acme') {
  return [
    {
      id: 'PLN-BCP-01', org_id: orgId, type: 'BCP', title: 'Business Continuity Plan', scope: 'All business units, offices and remote staff', owner: 'Sarah Connor', version: 'v2.0', status: 'Approved', rto: 4, rpo: 1, lastTested: day(-75), nextReview: day(290), linkedProcesses: ['BIA-001', 'BIA-002', 'BIA-003'], createdAt: now(), updatedAt: now(),
      sections: [
        { heading: '1. Purpose and scope', body: `This plan describes how ${orgName} keeps critical business services running, or restores them quickly, after a disruptive event. It covers every office, remote employee and critical supplier.` },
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
    brand: { name, tagline: 'Security you can check, not just take our word for.', intro: 'Everything we do to protect your data, in one place: the commitments our leadership has made, the standards we are audited against, how each product handles your information, and the reports behind it all.', contactEmail: `security@${org?.slug || 'acme'}.example`, accent: '#0064e0' },
    leader: { name: 'Sarah Connor', title: 'Chief Executive Officer', statement: `Protecting our customers\u2019 data is a leadership responsibility at ${name}, not just an IT task. We review our security programme every year, fund it properly, and hold ourselves to every commitment on this page.` },
    answers: yes,
    certs: [
      { id: 'c1', name: 'SOC 2 Type II', scope: 'Security, availability and confidentiality controls', status: 'Certified', issued: '2026-03-14', renewal: '2027-03-13' },
      { id: 'c2', name: 'ISO/IEC 27001', scope: 'Information security management system', status: 'Certified', issued: '2025-11-02', renewal: '2028-11-01' },
      { id: 'c3', name: 'ISO/IEC 27701', scope: 'Privacy information management', status: 'Certified', issued: '2025-11-02', renewal: '2028-11-01' },
      { id: 'c4', name: 'India DPDP Act', scope: 'India data protection programme', status: 'Certified', issued: '2026-06-30', renewal: '2027-06-29' },
      { id: 'c5', name: 'HIPAA', scope: 'Safeguards for health information', status: 'In progress', issued: '', renewal: '2027-02-01' },
    ],
    products: [
      { id: 'pr1', group: 'Platform', name: `${name} Cloud`, desc: 'The hosted platform behind every product, run in isolated tenants across three regions.', topics: [{ label: 'Security', body: 'Tenant data is encrypted with AES-256 using per-tenant keys held in a managed HSM. All traffic uses TLS 1.2 or higher.' }, { label: 'Data location', body: 'Choose India (Mumbai), EU (Frankfurt) or US (Virginia) when you sign up. Data, backups and logs stay in that region.' }, { label: 'Compliance', body: 'In scope for SOC 2 Type II, ISO/IEC 27001 and ISO/IEC 27701.' }] },
      { id: 'pr2', group: 'Platform', name: `${name} API`, desc: 'Programmatic access to your workspace with scoped keys and full audit logging.', topics: [{ label: 'Security', body: 'Keys are scoped per workspace and permission, can be rotated at any time, and every call is written to your audit log.' }, { label: 'Privacy', body: 'API request bodies are never used for analytics or shared outside your tenant.' }] },
    ],
    docs: [
      { id: 'd1', title: 'Information Security Policy', category: 'Policy', access: 'public', updated: '2026-08-12', desc: 'The top-level policy that governs our security programme.', body: 'This policy sets out how we protect the confidentiality, integrity and availability of customer data. It is reviewed every year by leadership and approved by the CEO.' },
      { id: 'd2', title: 'Privacy Notice', category: 'Legal', access: 'public', updated: '2026-07-01', desc: 'What personal data we collect and why.', body: 'We collect only the data needed to provide the service: account details, workspace content you create, and usage logs kept for 90 days. We never sell personal data.' },
      { id: 'd3', title: 'Data Processing Agreement', category: 'Legal', access: 'public', updated: '2026-07-01', desc: 'Standard DPA, including international transfer clauses.', body: 'Our DPA covers processing instructions, subprocessors, security measures, breach notification within 72 hours, audit rights and deletion at the end of the contract.' },
      { id: 'd4', title: 'SOC 2 Type II Report', category: 'Audit report', access: 'restricted', updated: '2026-03-14', desc: 'Independent auditor report covering security, availability and confidentiality.', body: 'Report period: 1 March 2025 to 28 February 2026. Opinion: unqualified. Exceptions noted: none.' },
      { id: 'd5', title: 'Penetration Test Summary', category: 'Audit report', access: 'restricted', updated: '2026-05-20', desc: 'Executive summary of our latest independent penetration test.', body: 'Tested by an independent CREST-accredited firm in May 2026. 0 critical, 0 high, 2 medium and 5 low findings.' },
      { id: 'd6', title: 'Business Continuity Overview', category: 'Whitepaper', access: 'restricted', updated: '2026-06-02', desc: 'Our backup design, recovery targets and test results.', body: 'Tier 1 services: RTO 4 hours, RPO 1 hour. Hourly immutable snapshots with cross-region replication.' },
      { id: 'd7', title: 'ISO/IEC 27001 Certificate', category: 'Certificate', access: 'restricted', updated: '2025-11-02', desc: 'Issued by our accredited certification body.', body: 'Certificate number IS 784512. Valid until 1 November 2028.' },
    ],
    subprocessors: [
      { id: 's1', name: 'Amazon Web Services', purpose: 'Cloud hosting and storage', location: 'India, Germany, United States' },
      { id: 's2', name: 'Cloudflare', purpose: 'Content delivery and DDoS protection', location: 'Global' },
      { id: 's3', name: 'Twilio SendGrid', purpose: 'Transactional email', location: 'United States' },
    ],
    updates: [
      { id: 'u1', date: '2026-09-10', title: 'Our Trust Center is live', body: 'Customers can now see our commitments, certifications and documents in one place.' },
      { id: 'u2', date: '2026-06-30', title: 'Ready for the India DPDP Act', body: 'We completed our gap assessment and updated our DPA and Privacy Notice.' },
    ],
    faqs: [
      { id: 'f1', q: 'Do you use our data to train AI models?', a: 'No. Customer data is never used to train AI models without your permission.' },
      { id: 'f2', q: 'How do I get your SOC 2 report?', a: 'Select the report on the Documents page and send an access request.' },
    ],
  }
}

function ensureClauseReviewFields(clause) {
  if (!clause.reviewStatus || !['Pending Review', 'In Review', 'Passed', 'Needs Evidence'].includes(clause.reviewStatus)) {
    clause.reviewStatus = 'Pending Review'
  }
  if (!clause.reviewCadence) clause.reviewCadence = 'Semi-Annual (6 months)'
  if (clause.lastReviewedAt === undefined) clause.lastReviewedAt = null
  if (!clause.nextReviewDue) clause.nextReviewDue = day(180)
  if (clause.reviewedBy === undefined) clause.reviewedBy = null
  if (clause.reviewNotes === undefined) clause.reviewNotes = ''
  return clause
}

function seedOrgBaselineInto(store, orgId, orgName = 'Organization', opts = {}) {
  const seedDemo = opts.seedDemo !== false
  const superAdmin = opts.superAdmin || null

  store.policies.push(...clone(POLICIES_DATA).map(p => ({
    ...p,
    org_id: orgId,
    clauses: (p.clauses || []).map(c => ensureClauseReviewFields({ ...c })),
  })))
  store.frameworks.push(...clone(FRAMEWORKS_DATA).map(f => ({ ...f, org_id: orgId })))
  store.audit_logs.unshift({ id: uid(), org_id: orgId, actor: 'system', action: 'SEED', target: 'organization', detail: `Tenant provisioning (${seedDemo ? 'Demo Sandbox' : 'Clean Production'}) established for ${orgName}`, ts: now() })

  if (seedDemo) {
    store.employees.push(...clone(EMPLOYEES_DATA).map(e => ({ ...e, org_id: orgId })))
    store.trainings.push(...clone(TRAINING_RECORDS).map(t => ({ ...t, id: uid(), org_id: orgId })))
    store.calendar_controls.push(...clone(CALENDAR_CONTROLS).map(c => ({ ...c, org_id: orgId })))
    store.vendors.push(...clone(VENDORS_DATA).map(v => ({ ...v, org_id: orgId })))
    store.assets.push(...clone(ASSETS_DATA).map(a => ({ ...a, org_id: orgId })))
    store.risks.push(...clone(RISKS_DATA).map(r => ({ ...r, org_id: orgId })))
    store.backups.push(...clone(BACKUPS_DATA).map(b => ({ ...b, org_id: orgId })))
    store.integrations.push(...clone(INTEGRATIONS_DATA).map(i => ({ ...i, org_id: orgId })))
    store.bia_processes.push(...seedBia(orgId))
    store.bcp_plans.push(...seedPlans(orgId, orgName))
    store.tabletop_exercises.push(...seedExercises(orgId))
    ensureHrCollections(store)
    seedHrForOrg(store, orgId)
    ensureVrmCollections(store)
    seedVrmForOrg(store, orgId)
    ensureIntegrationsCollections(store)
    seedIntegrationsForOrg(store, orgId)
    ensureItsmCollections(store)
    seedItsmForOrg(store, orgId)
    ensureTrainingCollections(store)
    seedTrainingForOrg(store, orgId)
  } else {
    // Clean Production Client Tenant: zero fake demo employees/tickets/trainings/payroll!
    if (superAdmin) {
      store.employees.push({
        id: 'EMP-001',
        org_id: orgId,
        name: superAdmin.name,
        email: superAdmin.email,
        role: superAdmin.title || 'Organization Super Admin',
        department: 'Executive',
        managerId: null,
        hireDate: today(),
        location: opts.region || 'HQ',
        employmentType: 'Full-Time',
        status: 'Active',
        phone: '',
        bgvStatus: 'Verified',
        ndaSigned: true,
        baseSalary: 0,
        allowance: 0,
        bonus: 0,
        taxRate: 20,
        bankVerified: true,
        leaveBalance: { annual: 20, sick: 10, wfh: 24 },
      })
    }
    ensureHrCollections(store)
    seedHrCleanBaselineForOrg(store, orgId)
    ensureVrmCollections(store)
    ensureIntegrationsCollections(store)
    seedItsmCleanBaselineForOrg(store, orgId)
    ensureTrainingCollections(store)
  }
}

function makeOrgBilling(plan, enabledModules, cycle, seatLimit, paymentStatus, billingEmail, renewalDate, paymentMethod = 'Corporate ACH / Wire') {
  const calc = calculateSubscriptionBilling(plan, enabledModules, cycle, seatLimit)
  return {
    cycle,
    seatLimit,
    paymentStatus,
    paymentMethod,
    billingEmail,
    renewalDate,
    ...calc,
  }
}

function createInitialStore() {
  const gauMods = ['hr', 'train', 'iam', 'vrm', 'cal', 'grc', 'pol', 'hub', 'resilience', 'trust', 'asset', 'integrations', 'snow']
  const acmeMods = [...ALL_MODULE_IDS]
  const nwMods = ['hr', 'train', 'cal', 'pol', 'hub', 'trust', 'integrations', 'snow']

  const organizations = [
    {
      id: 'ORG-GAUSSIANS',
      name: 'Gaussians Technologies',
      slug: 'gaussians',
      industry: 'AI & Enterprise SaaS',
      region: 'India (Mumbai)',
      plan: 'Custom',
      status: 'active',
      enabledModules: gauMods,
      frameworks: ['SOC 2 Type II', 'ISO 27001:2022', 'India DPDP'],
      billing: makeOrgBilling('Custom', gauMods, 'annual', 60, 'Paid', 'billing@gaussians.com', day(240), 'Stripe Corporate Card •••• 4242'),
      created_at: day(-140),
    },
    {
      id: 'ORG-ACME',
      name: 'Acme Corporation',
      slug: 'acme',
      industry: 'Cloud Infrastructure',
      region: 'US (Virginia)',
      plan: 'Scale',
      status: 'active',
      enabledModules: acmeMods,
      frameworks: ['SOC 2 Type II', 'ISO 27001:2022', 'NIST CSF 2.0'],
      billing: makeOrgBilling('Scale', acmeMods, 'annual', 250, 'Paid', 'ap@acme.example', day(185), 'ACH Wire Transfer'),
      created_at: day(-260),
    },
    {
      id: 'ORG-NORTHWIND',
      name: 'Northwind FinTech',
      slug: 'northwind',
      industry: 'Financial Services',
      region: 'EU (Frankfurt)',
      plan: 'Growth',
      status: 'trial',
      enabledModules: nwMods,
      frameworks: ['SOC 2 Type II', 'GDPR'],
      billing: makeOrgBilling('Growth', nwMods, 'monthly', 25, 'Pending', 'finance@northwind.io', day(18), 'Invoice Net-30'),
      created_at: day(-12),
    },
  ]

  const manager_groups = [
    {
      id: 'GRP-GAU-HR',
      org_id: 'ORG-GAUSSIANS',
      name: 'HR Team',
      department: 'People Ops',
      status: 'active',
      description: 'Manages HR Suite access, employee trainings, policy attestations, and team onboarding tasks.',
      managerIds: ['USR-GAU-MGR-HR'],
      allowedModules: ['hr', 'train', 'pol', 'cal', 'snow'],
      createdAt: day(-120),
    },
    {
      id: 'GRP-GAU-ENG',
      org_id: 'ORG-GAUSSIANS',
      name: 'Cloud & Security Engineering',
      department: 'Engineering',
      description: 'Operates IAM access reviews, asset register, GRC controls, Business Resilience, and Compliance Hub.',
      managerIds: ['USR-GAU-MGR-ENG'],
      allowedModules: ['iam', 'asset', 'grc', 'resilience', 'hub', 'snow'],
      createdAt: day(-115),
    },
    {
      id: 'GRP-GAU-VRM',
      org_id: 'ORG-GAUSSIANS',
      name: 'Vendor & Trust Operations',
      department: 'Legal & Procurement',
      description: 'Runs third-party vendor assessments, DPA reviews, and public Trust Center approvals.',
      managerIds: [],
      allowedModules: ['vrm', 'trust', 'pol'],
      createdAt: day(-90),
    },
    {
      id: 'GRP-ACM-HR',
      org_id: 'ORG-ACME',
      name: 'HR & Training Governance',
      department: 'Human Resources',
      description: 'Employee lifecycle, LMS awareness induction, and compliance calendar.',
      managerIds: ['USR-ACM-MGR'],
      allowedModules: ['hr', 'train', 'pol', 'cal', 'snow'],
      createdAt: day(-200),
    },
    {
      id: 'GRP-ACM-SEC',
      org_id: 'ORG-ACME',
      name: 'Security & Cloud Compliance',
      department: 'SecOps',
      description: 'Full security operations, IAM, VRM, Vulnerability, SIEM, Resilience, and Trust Center.',
      managerIds: [],
      allowedModules: ['iam', 'vrm', 'grc', 'vuln', 'siem', 'resilience', 'trust', 'hub'],
      createdAt: day(-200),
    },
    {
      id: 'GRP-NW-OPS',
      org_id: 'ORG-NORTHWIND',
      name: 'Core Compliance Team',
      department: 'Compliance',
      description: 'Initial SOC 2 readiness squad.',
      managerIds: [],
      allowedModules: ['hr', 'train', 'pol', 'hub'],
      createdAt: day(-10),
    },
  ]

  const users = [
    // Product-side Scero HQ Admin (rotated salted SHA-256 password hashes)
    { id: 'USR-OWNER', org_id: 'PLATFORM', email: 'owner@scero.com', passwordHash: '006334d0b9a8a4b4410a519f661a8d1eeeec27569aa8aff7911a90f63bf0e595', name: 'Scero HQ Admin', title: 'Platform Operations Owner', role: 'platform_admin', status: 'active', mfaEnabled: true, groupId: null, managerId: null, apps: null, attestedPolicies: [], createdAt: day(-300) },

    // Gaussians Technologies (3-tier client roles)
    { id: 'USR-GAU-SA', org_id: 'ORG-GAUSSIANS', email: 'superadmin@gaussians.com', passwordHash: '2b526d3078d8bc98efae2857e8b28abf7c8c08fa4e3748722973c929bc122115', name: 'Ananya Rao', title: 'Chief Compliance Officer', role: 'org_superadmin', status: 'active', mfaEnabled: true, groupId: null, managerId: null, apps: null, attestedPolicies: ['POL-HR-01'], createdAt: day(-140) },
    { id: 'USR-GAU-MGR-HR', org_id: 'ORG-GAUSSIANS', email: 'hr.manager@gaussians.com', passwordHash: '5e2d7bf22afc2b728cfd58830b434b2c72623d64f96001411208691eda05f33a', name: 'Priya Nair', title: 'Head of People Operations', role: 'manager', status: 'active', mfaEnabled: true, groupId: 'GRP-GAU-HR', managerId: 'USR-GAU-SA', apps: ['hr', 'train', 'pol', 'cal', 'snow'], attestedPolicies: ['POL-HR-01'], createdAt: day(-120) },
    { id: 'USR-GAU-MGR-ENG', org_id: 'ORG-GAUSSIANS', email: 'eng.manager@gaussians.com', passwordHash: '904d3e77222e703693cc370b82362f81561f573b891106c6ca1099875b19c1d0', name: 'Rohan Kulkarni', title: 'VP Cloud & Security', role: 'manager', status: 'active', mfaEnabled: true, groupId: 'GRP-GAU-ENG', managerId: 'USR-GAU-SA', apps: ['iam', 'asset', 'grc', 'resilience', 'hub', 'snow'], attestedPolicies: ['POL-IAM-01'], createdAt: day(-115) },
    { id: 'USR-GAU-USR-1', org_id: 'ORG-GAUSSIANS', email: 'aria@gaussians.com', passwordHash: '228bcc67ca91c7a1e8c2fa1db7f5f8e038111c9805441244922636ebd3781aa3', name: 'Aria Montgomery', title: 'HR Compliance Specialist', role: 'user', status: 'active', mfaEnabled: true, groupId: 'GRP-GAU-HR', managerId: 'USR-GAU-MGR-HR', apps: ['hr', 'train', 'snow'], attestedPolicies: [], createdAt: day(-90) },
    { id: 'USR-GAU-USR-2', org_id: 'ORG-GAUSSIANS', email: 'meera@gaussians.com', passwordHash: '138cd75c9f0a99321115dd0bc8f39d634a41a90a979f699942c392a63c996a3d', name: 'Meera Krishnan', title: 'People Onboarding Coordinator', role: 'user', status: 'active', mfaEnabled: true, groupId: 'GRP-GAU-HR', managerId: 'USR-GAU-MGR-HR', apps: ['hr', 'train', 'cal', 'snow'], attestedPolicies: ['POL-HR-01'], createdAt: day(-70) },
    { id: 'USR-GAU-USR-3', org_id: 'ORG-GAUSSIANS', email: 'david@gaussians.com', passwordHash: '1efaedf542d04f32a478c9922d4a198c9850b99b608d80a45e6ae97c37d51e40', name: 'David Chen', title: 'Principal Cloud Engineer', role: 'user', status: 'active', mfaEnabled: true, groupId: 'GRP-GAU-ENG', managerId: 'USR-GAU-MGR-ENG', apps: ['iam', 'asset', 'resilience', 'snow'], attestedPolicies: [], createdAt: day(-85) },

    // Acme Corporation (3-tier roles + external auditor)
    { id: 'USR-ADMIN', org_id: 'ORG-ACME', email: 'admin@scero.com', passwordHash: '001cadb111c95dfb597cdf3d60a48f02fdd5c92258b1ac8c7f4b15008c9d04d4', name: 'Sarah Connor', title: 'Chief Executive Officer', role: 'org_superadmin', status: 'active', mfaEnabled: true, groupId: null, managerId: null, apps: null, attestedPolicies: ['POL-HR-01', 'POL-IAM-01'], createdAt: day(-260) },
    { id: 'USR-ACM-MGR', org_id: 'ORG-ACME', email: 'manager@scero.com', passwordHash: 'b76bf31174881b2c6d59f7c6efa50c37048d60dc02bf09d07e47dbdd10387ed1', name: 'Marcus Vance', title: 'VP of People Operations', role: 'manager', status: 'active', mfaEnabled: true, groupId: 'GRP-ACM-HR', managerId: 'USR-ADMIN', apps: ['hr', 'train', 'pol', 'cal', 'snow'], attestedPolicies: ['POL-HR-01'], createdAt: day(-200) },
    { id: 'USR-ACM-USR', org_id: 'ORG-ACME', email: 'user@scero.com', passwordHash: 'ade05ec15a46294597ff56c438f1b6a41fa35fc7d398ca500c7daab556045952', name: 'Aria Montgomery', title: 'HR Compliance Specialist', role: 'user', status: 'active', mfaEnabled: true, groupId: 'GRP-ACM-HR', managerId: 'USR-ACM-MGR', apps: ['hr', 'train', 'snow'], attestedPolicies: [], createdAt: day(-150) },
    { id: 'USR-AUDITOR', org_id: 'ORG-ACME', email: 'auditor@scero.com', passwordHash: 'c895efa06eeec3105ec9b4e1acf5d2ac4e3ce28a426a87068d89fabbcb03cd7f', name: 'External Auditor (CPA)', title: 'Lead SOC 2 Examiner', role: 'auditor', status: 'active', mfaEnabled: true, groupId: null, managerId: null, apps: ['hub', 'grc', 'pol'], attestedPolicies: [], createdAt: day(-120) },

    // Northwind FinTech
    { id: 'USR-NW-SA', org_id: 'ORG-NORTHWIND', email: 'admin@northwind.io', passwordHash: 'a928a75b337904c71248559a11c7646e39d22ae2dda3885859bf63e2f1da0a2f', name: 'Elena Rostova', title: 'CISO & Super Admin', role: 'org_superadmin', status: 'active', mfaEnabled: true, groupId: null, managerId: null, apps: null, attestedPolicies: [], createdAt: day(-12) },
  ]

  const invoices = [
    {
      id: 'INV-2026-101',
      org_id: 'ORG-GAUSSIANS',
      orgName: 'Gaussians Technologies',
      plan: 'Custom',
      amount: organizations[0].billing.totalMrr,
      cycle: 'annual',
      period: 'Nov 2026',
      status: 'Paid',
      issuedAt: day(-32),
      dueDate: day(-17),
      paidAt: day(-25),
      paymentMethod: 'Stripe Corporate Card •••• 4242',
      items: [
        { label: 'Scero Custom Platform Base', amount: organizations[0].billing.basePrice },
        { label: `Subscribed Modules (${gauMods.length} modules)`, amount: organizations[0].billing.moduleAddonsPrice },
      ],
    },
    {
      id: 'INV-2026-102',
      org_id: 'ORG-ACME',
      orgName: 'Acme Corporation',
      plan: 'Scale',
      amount: organizations[1].billing.totalMrr,
      cycle: 'annual',
      period: 'Nov 2026',
      status: 'Paid',
      issuedAt: day(-30),
      dueDate: day(-15),
      paidAt: day(-20),
      paymentMethod: 'ACH Wire Transfer',
      items: [
        { label: 'Scero Scale Plan (All 19 Modules)', amount: organizations[1].billing.basePrice },
      ],
    },
    {
      id: 'INV-2026-103',
      org_id: 'ORG-NORTHWIND',
      orgName: 'Northwind FinTech',
      plan: 'Growth',
      amount: organizations[2].billing.totalMrr,
      cycle: 'monthly',
      period: 'Dec 2026',
      status: 'Pending',
      issuedAt: day(-5),
      dueDate: day(15),
      paidAt: null,
      paymentMethod: 'Invoice Net-30',
      items: [
        { label: 'Scero Growth Plan (5 Core Modules)', amount: organizations[2].billing.basePrice },
        { label: 'Add-on: Trust Center', amount: 220 },
      ],
    },
  ]

  const access_requests = [
    {
      id: 'ARQ-1001',
      org_id: 'ORG-GAUSSIANS',
      orgName: 'Gaussians Technologies',
      level: 'manager_to_org',
      requestType: 'module',
      requesterId: 'USR-GAU-MGR-HR',
      requesterName: 'Priya Nair',
      requesterEmail: 'hr.manager@gaussians.com',
      requesterRole: 'manager',
      groupId: 'GRP-GAU-HR',
      groupName: 'HR & People Operations',
      moduleId: 'vrm',
      moduleName: 'Vendor Management',
      justification: 'HR needs Vendor Management access to verify BGV screening partner SOC 2 reports before Q4 onboarding wave.',
      urgency: 'High',
      status: 'Pending',
      reviewerId: null,
      reviewerName: null,
      reviewNote: '',
      createdAt: day(-2),
      decidedAt: null,
    },
    {
      id: 'ARQ-1002',
      org_id: 'ORG-GAUSSIANS',
      orgName: 'Gaussians Technologies',
      level: 'user_to_manager',
      requestType: 'module',
      requesterId: 'USR-GAU-USR-1',
      requesterName: 'Aria Montgomery',
      requesterEmail: 'aria@gaussians.com',
      requesterRole: 'user',
      groupId: 'GRP-GAU-HR',
      groupName: 'HR & People Operations',
      moduleId: 'pol',
      moduleName: 'Policies Library',
      justification: 'Need Policies Library access to review HR-04 onboarding gate clauses for upcoming audit prep.',
      urgency: 'Normal',
      status: 'Pending',
      reviewerId: null,
      reviewerName: null,
      reviewNote: '',
      createdAt: day(-1),
      decidedAt: null,
    },
    {
      id: 'ARQ-1003',
      org_id: 'ORG-GAUSSIANS',
      orgName: 'Gaussians Technologies',
      level: 'org_to_hq',
      requestType: 'module',
      requesterId: 'USR-GAU-SA',
      requesterName: 'Ananya Rao',
      requesterEmail: 'superadmin@gaussians.com',
      requesterRole: 'org_superadmin',
      groupId: null,
      groupName: 'Organization Wide',
      moduleId: 'prv',
      moduleName: 'Privacy Requirements',
      justification: 'Expanding to EU customers in Q1 2027 — need GDPR DSAR Intake and DPIA Risk Registry enabled for Gaussians.',
      urgency: 'High',
      status: 'Pending',
      reviewerId: null,
      reviewerName: null,
      reviewNote: '',
      createdAt: day(-1),
      decidedAt: null,
    },
    {
      id: 'ARQ-1004',
      org_id: 'ORG-NORTHWIND',
      orgName: 'Northwind FinTech',
      level: 'org_to_hq',
      requestType: 'module',
      requesterId: 'USR-NW-SA',
      requesterName: 'Elena Rostova',
      requesterEmail: 'admin@northwind.io',
      requesterRole: 'org_superadmin',
      groupId: null,
      groupName: 'Organization Wide',
      moduleId: 'iam',
      moduleName: 'Access Management',
      justification: 'Adding quarterly User Access Reviews (UAR) before our SOC 2 Type I examination.',
      urgency: 'Normal',
      status: 'Pending',
      reviewerId: null,
      reviewerName: null,
      reviewNote: '',
      createdAt: day(-3),
      decidedAt: null,
    },
  ]

  const tasks = [
    {
      id: 'TSK-2001',
      org_id: 'ORG-GAUSSIANS',
      kind: 'data_request',
      title: 'Upload Q4 Background Verification (BGV) Attestation Pack',
      description: 'Collect and verify third-party BGV completion certificates for all 6 new hires onboarded this quarter to satisfy Clause HR-03.',
      moduleId: 'hr',
      controlId: 'HR-03',
      priority: 'High',
      dueDate: day(5),
      assigneeId: 'USR-GAU-USR-1',
      assigneeName: 'Aria Montgomery',
      assigneeEmail: 'aria@gaussians.com',
      groupId: 'GRP-GAU-HR',
      createdById: 'USR-GAU-MGR-HR',
      createdByName: 'Priya Nair',
      createdByRole: 'manager',
      requiredArtifact: 'Signed BGV summary ledger & vendor verification IDs',
      status: 'Open',
      submission: null,
      reviewComment: '',
      createdAt: day(-3),
      updatedAt: day(-3),
    },
    {
      id: 'TSK-2002',
      org_id: 'ORG-GAUSSIANS',
      kind: 'task',
      title: 'Complete SOC 2 Security Awareness Induction Course',
      description: 'Complete annual security awareness LMS module and record digital attestation before audit window freezes.',
      moduleId: 'train',
      controlId: 'HR-05',
      priority: 'Critical',
      dueDate: day(2),
      assigneeId: 'USR-GAU-USR-1',
      assigneeName: 'Aria Montgomery',
      assigneeEmail: 'aria@gaussians.com',
      groupId: 'GRP-GAU-HR',
      createdById: 'USR-GAU-MGR-HR',
      createdByName: 'Priya Nair',
      createdByRole: 'manager',
      requiredArtifact: 'LMS Completion Confirmation',
      status: 'In Progress',
      submission: null,
      reviewComment: '',
      createdAt: day(-5),
      updatedAt: day(-1),
    },
    {
      id: 'TSK-2003',
      org_id: 'ORG-GAUSSIANS',
      kind: 'data_request',
      title: 'Submit Production AWS IAM Least-Privilege Audit Export',
      description: 'Export current IAM role bindings for prod-db-cluster and confirm zero standing admin keys without FIDO2.',
      moduleId: 'iam',
      controlId: 'IAM-02',
      priority: 'High',
      dueDate: day(4),
      assigneeId: 'USR-GAU-USR-3',
      assigneeName: 'David Chen',
      assigneeEmail: 'david@gaussians.com',
      groupId: 'GRP-GAU-ENG',
      createdById: 'USR-GAU-MGR-ENG',
      createdByName: 'Rohan Kulkarni',
      createdByRole: 'manager',
      requiredArtifact: 'AWS IAM Credential Report CSV + sign-off note',
      status: 'Submitted',
      submission: {
        notes: 'Exported AWS IAM credential report across all 3 accounts. Rotated 2 stale service tokens and verified FIDO2 on root & break-glass roles.',
        evidenceRef: 'EVD-IAM-02-Q4-PROD.csv',
        attested: true,
        submittedAt: day(-1),
      },
      reviewComment: '',
      createdAt: day(-6),
      updatedAt: day(-1),
    },
    {
      id: 'TSK-2004',
      org_id: 'ORG-GAUSSIANS',
      kind: 'task',
      title: 'Certify HR Department Onboarding Gate Readiness',
      description: 'Verify all HR team members have completed Day-1 sign-off gate checklists and update Q4 hiring roster.',
      moduleId: 'hr',
      controlId: 'HR-04',
      priority: 'Medium',
      dueDate: day(9),
      assigneeId: 'USR-GAU-MGR-HR',
      assigneeName: 'Priya Nair',
      assigneeEmail: 'hr.manager@gaussians.com',
      groupId: 'GRP-GAU-HR',
      createdById: 'USR-GAU-SA',
      createdByName: 'Ananya Rao',
      createdByRole: 'org_superadmin',
      requiredArtifact: 'HR Gate Sign-off Memo',
      status: 'Open',
      submission: null,
      reviewComment: '',
      createdAt: day(-2),
      updatedAt: day(-2),
    },
    {
      id: 'TSK-2005',
      org_id: 'ORG-ACME',
      kind: 'data_request',
      title: 'Provide Q3 New Hire NDA & Policy Attestation Pack',
      description: 'Attach evidence references for signed NDAs for all hires in Q3 under Clause HR-02.',
      moduleId: 'hr',
      controlId: 'HR-02',
      priority: 'High',
      dueDate: day(6),
      assigneeId: 'USR-ACM-USR',
      assigneeName: 'Aria Montgomery',
      assigneeEmail: 'user@scero.com',
      groupId: 'GRP-ACM-HR',
      createdById: 'USR-ACM-MGR',
      createdByName: 'Marcus Vance',
      createdByRole: 'manager',
      requiredArtifact: 'DocuSign NDA Envelope Summary',
      status: 'Open',
      submission: null,
      reviewComment: '',
      createdAt: day(-2),
      updatedAt: day(-2),
    },
  ]

  const store = {
    organizations,
    manager_groups,
    users,
    invoices,
    access_requests,
    tasks,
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
    contact_requests: [
      { id: 'LEAD-01', name: 'Vikram Mehta', email: 'vikram@helixpay.io', company: 'HelixPay', phone: '+91 98201 44210', topic: 'Pricing & plans', message: 'Looking for SOC 2 + ISO 27001 automation with HR, IAM, VRM and Trust Center for 120 staff.', routedTo: 'inbox@gaussians.com', status: 'New', createdAt: day(-2) },
      { id: 'LEAD-02', name: 'Claire Dubois', email: 'claire@meridianhealth.eu', company: 'Meridian Health', phone: '+33 6 12 34 56 78', topic: 'Book a demo', message: 'Need Privacy Requirements (GDPR), Resilience BCP/DR, and auditor console.', routedTo: 'inbox@gaussians.com', status: 'Qualified', createdAt: day(-5) },
    ],
    bia_processes: [],
    bcp_plans: [],
    tabletop_exercises: [],
    trust_centers: [],
    trust_requests: [],
    trust_questions: [],
    ai_messages: [],
  }

  for (const org of organizations) {
    seedOrgBaselineInto(store, org.id, org.name)
    const tc = seedTrustCenter(org.id, org)
    store.trust_centers.push(tc)
  }

  store.trust_requests.push({ id: uid(), org_id: 'ORG-ACME', name: 'Jordan Lee', email: 'jordan@contoso.example', company: 'Contoso Retail', reason: 'Vendor security review for renewal', docIds: ['d4', 'd5'], status: 'pending', createdAt: now() })
  store.trust_questions.push({ id: uid(), org_id: 'ORG-ACME', name: 'Priya S', email: 'priya@fabrikam.example', question: 'Do you support customer-managed encryption keys?', answer: '', source: 'visitor', createdAt: now() })
  store.trust_requests.push({ id: uid(), org_id: 'ORG-GAUSSIANS', name: 'Riya Kapoor', email: 'riya@finbridge.in', company: 'FinBridge India', reason: 'Enterprise security assessment', docIds: ['d4'], status: 'pending', createdAt: now() })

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
    if (!memStore || !Array.isArray(memStore.users) || !Array.isArray(memStore.manager_groups)) {
      memStore = createInitialStore()
    }
    ensureStoreIntegrity(memStore)
    saveStore(memStore)
  }
  return memStore
}

function ensureStoreIntegrity(store) {
  if (!Array.isArray(store.manager_groups)) store.manager_groups = []
  if (!Array.isArray(store.invoices)) store.invoices = []
  if (!Array.isArray(store.access_requests)) store.access_requests = []
  if (!Array.isArray(store.tasks)) store.tasks = []
  const defaults = [
    { id: 'USR-OWNER', org_id: 'PLATFORM', email: 'owner@scero.com', passwordHash: '006334d0b9a8a4b4410a519f661a8d1eeeec27569aa8aff7911a90f63bf0e595', name: 'Scero HQ Admin', title: 'Platform Operations Owner', role: 'platform_admin', status: 'active', mfaEnabled: true, groupId: null, managerId: null, apps: null, attestedPolicies: [] },
    { id: 'USR-ADMIN', org_id: 'ORG-ACME', email: 'admin@scero.com', passwordHash: '001cadb111c95dfb597cdf3d60a48f02fdd5c92258b1ac8c7f4b15008c9d04d4', name: 'Sarah Connor', title: 'Chief Executive Officer', role: 'org_superadmin', status: 'active', mfaEnabled: true, groupId: null, managerId: null, apps: null, attestedPolicies: [] },
    { id: 'USR-AUDITOR', org_id: 'ORG-ACME', email: 'auditor@scero.com', passwordHash: 'c895efa06eeec3105ec9b4e1acf5d2ac4e3ce28a426a87068d89fabbcb03cd7f', name: 'External Auditor (CPA)', title: 'Lead SOC 2 Examiner', role: 'auditor', status: 'active', mfaEnabled: true, groupId: null, managerId: null, apps: ['hub', 'grc', 'pol'], attestedPolicies: [] },
  ]
  for (const d of defaults) {
    if (!store.users.some(u => u.email === d.email)) store.users.push(d)
  }
  for (const org of store.organizations) {
    if (!Array.isArray(org.enabledModules)) org.enabledModules = [...ALL_MODULE_IDS]
    if (!org.status) org.status = 'active'
    if (!org.billing) org.billing = makeOrgBilling(org.plan || 'Enterprise', org.enabledModules, 'monthly', 100, 'Paid', `billing@${org.slug}.example`, day(180))
  }
  const gauHrGrp = store.manager_groups.find(g => g.id === 'GRP-GAU-HR')
  if (gauHrGrp) {
    gauHrGrp.status = 'active'
    if (gauHrGrp.name === 'HR & People Operations') gauHrGrp.name = 'HR Team'
    delete gauHrGrp.disabledReason
  }
  // Ensure seeded demo orgs/groups/users have ServiceDesk ITSM ('snow') enabled for existing browser sessions
  const demoOrgsWithSnow = new Set(['ORG-GAUSSIANS', 'ORG-ACME', 'ORG-NORTHWIND'])
  for (const org of store.organizations || []) {
    if (demoOrgsWithSnow.has(org.id) && Array.isArray(org.enabledModules) && !org.enabledModules.includes('snow')) {
      org.enabledModules.push('snow')
    }
  }
  const demoGrpsWithSnow = new Set(['GRP-GAU-HR', 'GRP-GAU-ENG', 'GRP-ACM-HR'])
  for (const g of store.manager_groups || []) {
    if (demoGrpsWithSnow.has(g.id) && Array.isArray(g.allowedModules) && !g.allowedModules.includes('snow')) {
      g.allowedModules.push('snow')
    }
  }
  const demoUsersWithSnow = new Set(['USR-GAU-MGR-HR', 'USR-GAU-MGR-ENG', 'USR-GAU-USR-1', 'USR-GAU-USR-2', 'USR-GAU-USR-3', 'USR-ACM-MGR', 'USR-ACM-USR'])
  for (const u of store.users || []) {
    if (demoUsersWithSnow.has(u.id) && Array.isArray(u.apps) && !u.apps.includes('snow')) {
      u.apps.push('snow')
    }
  }
  const canonicalHrPolicy = POLICIES_DATA.find(p => p.id === 'POL-HR-01')
  for (const p of store.policies || []) {
    if (p.id === 'POL-HR-01' && canonicalHrPolicy && (!Array.isArray(p.clauses) || p.clauses.length < 8 || !p.clauses.some(c => c.id === 'HR-08'))) {
      const prevById = new Map((p.clauses || []).map(c => [c.id, c]))
      p.version = canonicalHrPolicy.version
      p.desc = canonicalHrPolicy.desc
      p.overviewText = canonicalHrPolicy.overviewText
      p.clauses = clone(canonicalHrPolicy.clauses).map(c => {
        const old = prevById.get(c.id)
        return ensureClauseReviewFields({
          ...c,
          ...(old?.reviewStatus ? { reviewStatus: old.reviewStatus, lastReviewedAt: old.lastReviewedAt, reviewedBy: old.reviewedBy, reviewNotes: old.reviewNotes } : {}),
        })
      })
    } else if (Array.isArray(p.clauses)) {
      p.clauses.forEach(c => ensureClauseReviewFields(c))
    }
  }
  ensureHrCollections(store)
  ensureVrmCollections(store)
  ensureIntegrationsCollections(store)
  ensureItsmCollections(store)
  ensureTrainingCollections(store)
}

function saveStore(store) {
  memStore = store
  if (typeof window !== 'undefined') {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store)) } catch { }
  }
}

function makeToken(user) {
  const payload = { sub: user.id, email: user.email, role: normalizeRole(user.role), org_id: user.org_id, name: user.name, groupId: user.groupId || null, iat: Date.now() }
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

function safeUser(u, org, groups) {
  const effectiveApps = computeEffectiveApps(u, org, groups)
  const grp = groups.find(g => g.id === u.groupId) || null
  return {
    id: u.id,
    org_id: u.org_id,
    email: u.email,
    name: u.name,
    title: u.title || '',
    role: normalizeRole(u.role),
    status: u.status || 'active',
    mfaEnabled: u.mfaEnabled !== false,
    groupId: u.groupId || null,
    groupName: grp?.name || null,
    managerId: u.managerId || null,
    apps: Array.isArray(u.apps) ? u.apps : null,
    effectiveApps,
    attestedPolicies: u.attestedPolicies || [],
    lastLogin: u.lastLogin || null,
    createdAt: u.createdAt || null,
  }
}

function writeAudit(store, orgId, actor, action, target, detail) {
  const entry = { id: uid(), org_id: orgId, actor, action, target, detail, ts: now() }
  store.audit_logs.unshift(entry)
  return entry
}

function computePolicyCompliance(p) {
  const clauses = Array.isArray(p.clauses) ? p.clauses : []
  const total = clauses.length
  const enabled = clauses.filter(c => c.enabled).length
  const passed = clauses.filter(c => c.enabled && c.reviewStatus === 'Passed').length
  const inReview = clauses.filter(c => c.enabled && c.reviewStatus === 'In Review').length
  const needsEvidence = clauses.filter(c => c.enabled && c.reviewStatus === 'Needs Evidence').length
  const pendingReview = clauses.filter(c => c.enabled && (!c.reviewStatus || c.reviewStatus === 'Pending Review')).length
  const disabled = total - enabled
  return {
    total,
    enabled,
    passed,
    inReview,
    needsEvidence,
    pendingReview,
    disabled,
    reviewCadence: 'Semi-Annual (6 months)',
    rate: total ? Math.round((passed / total) * 100) : 0,
  }
}

function computeOrgComplianceSummary(store, orgId) {
  const policies = store.policies.filter(p => p.org_id === orgId)
  let total = 0, enabled = 0, passed = 0, inReview = 0, needsEvidence = 0, pendingReview = 0
  const byModule = {}
  policies.forEach(p => {
    const s = computePolicyCompliance(p)
    total += s.total
    enabled += s.enabled
    passed += s.passed
    inReview += s.inReview
    needsEvidence += s.needsEvidence
    pendingReview += s.pendingReview
    byModule[p.module] = { module: p.module, title: p.title, ...s }
  })
  const trainings = store.trainings.filter(t => t.org_id === orgId)
  const tc = trainings.filter(t => t.status === 'Compliant').length
  return {
    overall: total ? Math.round((passed / total) * 100) : 0,
    totalControls: total,
    activeScope: enabled,
    passingControls: passed,
    pendingReview,
    inReview,
    needsEvidence,
    carvedOut: total - enabled,
    reviewCadence: 'Semi-Annual (6 months)',
    byModule: Object.values(byModule),
    training: { total: trainings.length, compliant: tc, rate: trainings.length ? Math.round((tc / trainings.length) * 100) : 100 },
  }
}

const EVIDENCE_SOURCE = { HR: 'Scero HR Suite', TRAIN: 'Scero LMS', IAM: 'Okta + AWS CloudTrail', VRM: 'Vendor Trust Portal', BCP: 'AWS Backup Vault', CFG: 'Jamf + AWS Config', PRV: 'DSAR Portal', CUST: 'AWS KMS Console' }
function genEvidence(clause, module) {
  const src = EVIDENCE_SOURCE[module] || 'Scero EM Agent'
  const rs = !clause.enabled ? 'Not Applicable' : (clause.reviewStatus || 'Pending Review')
  const evStatus = !clause.enabled
    ? 'Not Applicable'
    : rs === 'Passed'
      ? 'Verified'
      : rs === 'Needs Evidence'
        ? 'Action Required'
        : rs === 'In Review'
          ? 'Under Review'
          : 'Pending 6-Mo Review'
  const items = [
    { name: `${clause.id}, Configuration & policy export`, type: 'Config Export', source: src, collectedAt: clause.lastReviewedAt || 'Awaiting review', ref: `EVD-${clause.id}-A`, status: evStatus, automated: true },
    { name: `${clause.id}, Semi-annual telemetry snapshot`, type: 'Telemetry Snapshot', source: src, collectedAt: clause.lastReviewedAt || 'Scheduled (6-mo cycle)', ref: `EVD-${clause.id}-B`, status: evStatus, automated: true },
    { name: `${clause.id}, Control owner 6-month sign-off`, type: 'Signed Attestation', source: 'Scero Attestation', collectedAt: clause.lastReviewedAt || 'Not yet signed', ref: `EVD-${clause.id}-C`, status: rs === 'Passed' ? 'Signed' : (!clause.enabled ? 'Waived' : 'Pending Sign-off'), automated: false },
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
  const comp = computeOrgComplianceSummary(store, orgId)
  const total = comp.totalControls
  const passed = comp.passingControls
  const pct = comp.overall
  const risks = store.risks.filter(r => r.org_id === orgId)
  const trainings = store.trainings.filter(t => t.org_id === orgId)
  const vendors = store.vendors.filter(v => v.org_id === orgId)
  const bia = store.bia_processes.filter(b => b.org_id === orgId).map(enrichBia)
  const openTasks = store.tasks.filter(t => t.org_id === orgId && t.status !== 'Completed')

  if (q.includes('compliance') || q.includes('posture') || q.includes('carve') || q.includes('control')) {
    return `Your organisation currently has **${pct}% certified compliance** (${passed} of ${total} controls passed · ${comp.pendingReview} pending 6-month review across ${policies.length} policies).`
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
  if (q.includes('task') || q.includes('request')) {
    return `There are **${openTasks.length}** open tasks / data requests across your organization.`
  }
  return `Live Scero snapshot: **${pct}% certified compliance** (${passed}/${total} controls passed, ${comp.pendingReview} pending 6-month review), **${risks.length} risks**, **${vendors.length} vendors**, **${openTasks.length} open tasks**, and **${bia.length} BIA processes**. Ask about compliance posture, risks, training, vendors, tasks, or resilience.`
}

function getManagedGroups(store, user) {
  return store.manager_groups.filter(g => g.org_id === user.org_id && (g.id === user.groupId || (g.managerIds || []).includes(user.id)))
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
    const user = store.users.find(u => u.email === email)
    if (!user || !verifyPassword(user, password)) fail('Invalid credentials')
    if (user.status === 'suspended') fail('Your account has been suspended by an administrator')

    const role = normalizeRole(user.role)
    let org = store.organizations.find(o => o.id === user.org_id)
    if (role === 'platform_admin') {
      org = { id: 'PLATFORM', name: 'Scero HQ Platform', slug: 'platform', plan: 'Platform', status: 'active', enabledModules: [...ALL_MODULE_IDS] }
    } else {
      if (!org) fail('Organization not found')
      if (org.status === 'suspended') fail(`${org.name} workspace is currently suspended. Contact Scero HQ support.`)
    }

    user.lastLogin = now()
    const tok = makeToken(user)
    writeAudit(store, user.org_id, user.email, 'LOGIN', 'session', `${role} signed in`)
    saveStore(store)
    const su = safeUser(user, org, store.manager_groups)
    const group = store.manager_groups.find(g => g.id === user.groupId) || null
    return ok({ token: tok, user: su, org, group, effectiveApps: su.effectiveApps })
  }

  if (route === '/auth/register' && method === 'POST') {
    const name = String(body.name || '').trim()
    const email = String(body.email || '').toLowerCase().trim()
    const password = String(body.password || '')
    const role = body.role === 'auditor' ? 'auditor' : 'org_superadmin'
    const tenantSlug = String(body.tenantSlug || 'acme').toLowerCase().replace(/[^a-z0-9-]/g, '') || 'acme'
    const orgName = String(body.orgName || '').trim()
    if (!name || !email || !password) fail('Name, email and password are required')
    if (store.users.some(u => u.email === email)) fail('An account with this email already exists')
    let org = store.organizations.find(o => o.slug === tenantSlug)
    if (!org) {
      const newOrgId = 'ORG-' + tenantSlug.toUpperCase()
      const mods = [...PLAN_TIERS.Enterprise.includedModules]
      org = {
        id: newOrgId,
        name: orgName || tenantSlug.toUpperCase(),
        slug: tenantSlug,
        industry: 'Technology',
        region: 'US (Virginia)',
        plan: 'Enterprise',
        status: 'trial',
        enabledModules: mods,
        frameworks: ['SOC 2 Type II', 'ISO 27001:2022'],
        billing: makeOrgBilling('Enterprise', mods, 'monthly', 150, 'Pending', email, day(30)),
        created_at: today(),
      }
      store.organizations.unshift(org)
      seedOrgBaselineInto(store, newOrgId, org.name)
      ensureTrust(store, newOrgId)
    }
    const user = {
      id: uid(),
      org_id: org.id,
      email,
      passwordHash: hashPassword(email, password),
      name,
      title: role === 'auditor' ? 'External Auditor' : 'Organization Super Admin',
      role,
      status: 'active',
      mfaEnabled: true,
      groupId: null,
      managerId: null,
      apps: role === 'auditor' ? ['hub', 'grc', 'pol'] : null,
      attestedPolicies: [],
      createdAt: today(),
    }
    store.users.push(user)
    const tok = makeToken(user)
    writeAudit(store, org.id, user.email, 'USER_REGISTER', user.email, `${role} account registered for ${org.name}`)
    saveStore(store)
    const su = safeUser(user, org, store.manager_groups)
    return ok({ token: tok, user: su, org, group: null, effectiveApps: su.effectiveApps })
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

  // ---- PUBLIC ONBOARDING & VRM EXTERNAL PORTALS ----
  if (path[0] === 'public' && path[1] === 'onboarding') {
    const query = Object.fromEntries(searchParams.entries())
    const pubRes = handlePublicOnboardingStatic({ store, path, method, body, query, writeAudit, saveStore, ok, fail })
    if (pubRes !== null) return pubRes
    fail('Onboarding portal route not found')
  }
  if (path[0] === 'public' && path[1] === 'vrm') {
    const query = Object.fromEntries(searchParams.entries())
    const pubVrm = handlePublicVrmStatic({ store, path, method, body, query, writeAudit, saveStore, ok, fail })
    if (pubVrm !== null) return pubVrm
    fail('Vendor assessment portal route not found')
  }

  // ---- AUTHENTICATED ROUTES ----
  const auth = readToken(token)
  if (!auth) fail('Unauthorized')
  const currentUser = store.users.find(u => u.id === auth.sub || u.email === auth.email)
  if (!currentUser) fail('User session invalid')
  if (currentUser.status === 'suspended') fail('Account suspended')

  const role = normalizeRole(currentUser.role)
  const isPlatformAdmin = role === 'platform_admin'
  const isOrgSuperAdmin = role === 'org_superadmin'
  const isManager = role === 'manager'
  const isUser = role === 'user'
  const isAuditor = role === 'auditor'

  const orgId = isPlatformAdmin ? (searchParams.get('org') || 'ORG-GAUSSIANS') : currentUser.org_id
  const currentOrg = isPlatformAdmin
    ? { id: 'PLATFORM', name: 'Scero HQ Platform', slug: 'platform', plan: 'Platform', status: 'active', enabledModules: [...ALL_MODULE_IDS] }
    : store.organizations.find(o => o.id === currentUser.org_id)

  if (!isPlatformAdmin && currentOrg?.status === 'suspended') fail('Organization workspace suspended')

  if (route === '/auth/me' && method === 'GET') {
    const su = safeUser(currentUser, currentOrg, store.manager_groups)
    const group = store.manager_groups.find(g => g.id === currentUser.groupId) || null
    return ok({ user: su, org: currentOrg, group, effectiveApps: su.effectiveApps })
  }

  // =========================================================================
  // 1. SCERO HQ — PRODUCT-SIDE CONTROL PLANE (/hq/* + legacy /admin/*)
  // =========================================================================
  if (path[0] === 'hq') {
    if (!isPlatformAdmin) fail('Scero HQ Platform Admin access required')
    const [, section, id, sub] = path

    if (section === 'overview' && method === 'GET') {
      const orgs = store.organizations.map(o => {
        const orgUsers = store.users.filter(u => u.org_id === o.id)
        const orgGroups = store.manager_groups.filter(g => g.org_id === o.id)
        const comp = computeOrgComplianceSummary(store, o.id)
        return {
          ...o,
          seatsUsed: orgUsers.length,
          superAdmins: orgUsers.filter(u => normalizeRole(u.role) === 'org_superadmin').length,
          managers: orgUsers.filter(u => normalizeRole(u.role) === 'manager').length,
          members: orgUsers.filter(u => normalizeRole(u.role) === 'user').length,
          groupsCount: orgGroups.length,
          complianceRate: comp.overall,
        }
      })
      const totalMrr = orgs.filter(o => o.status !== 'suspended').reduce((s, o) => s + (o.billing?.totalMrr || 0), 0)
      const activeOrgs = orgs.filter(o => o.status === 'active').length
      const totalSeatsUsed = orgs.reduce((s, o) => s + o.seatsUsed, 0)
      const pendingUpgrades = store.access_requests.filter(r => r.level === 'org_to_hq' && r.status === 'Pending')
      const moduleAdoption = ALL_MODULE_IDS.map(mid => ({
        id: mid,
        label: getModuleMeta(mid).label,
        count: orgs.filter(o => (o.enabledModules || []).includes(mid)).length,
      }))
      const allClientUsers = store.users.filter(u => normalizeRole(u.role) !== 'platform_admin').map(u => {
        const o = store.organizations.find(x => x.id === u.org_id)
        return { ...safeUser(u, o, store.manager_groups), orgName: o?.name || u.org_id }
      })
      return ok({
        metrics: {
          totalOrgs: orgs.length,
          activeOrgs,
          trialOrgs: orgs.filter(o => o.status === 'trial').length,
          suspendedOrgs: orgs.filter(o => o.status === 'suspended').length,
          totalMrr,
          arr: totalMrr * 12,
          totalSeatsUsed,
          pendingUpgrades: pendingUpgrades.length,
          unpaidInvoices: store.invoices.filter(i => i.status === 'Pending' || i.status === 'Overdue').length,
          newLeads: store.contact_requests.filter(l => l.status === 'New').length,
        },
        organizations: orgs,
        users: allClientUsers,
        invoices: store.invoices,
        requests: store.access_requests.filter(r => r.level === 'org_to_hq'),
        leads: store.contact_requests,
        moduleAdoption,
        auditLogs: store.audit_logs.slice(0, 100),
      })
    }

    if (section === 'orgs') {
      if (!id && method === 'GET') {
        return ok(store.organizations.map(o => ({ ...o, seatsUsed: store.users.filter(u => u.org_id === o.id).length })))
      }
      if (!id && method === 'POST') {
        if (!body.name || !body.slug) fail('Organization name and slug are required')
        const slug = String(body.slug).toLowerCase().replace(/[^a-z0-9-]/g, '')
        if (!slug) fail('Valid tenant slug is required')
        if (store.organizations.some(o => o.slug === slug)) fail('Tenant slug already exists')

        const plan = PLAN_TIERS[body.plan] ? body.plan : 'Custom'
        const enabledModules = Array.isArray(body.enabledModules) && body.enabledModules.length
          ? body.enabledModules.filter(m => ALL_MODULE_IDS.includes(m))
          : [...PLAN_TIERS[plan].includedModules]
        const cycle = body.cycle === 'annual' ? 'annual' : 'monthly'
        const seatLimit = Math.max(5, Number(body.seatLimit || PLAN_TIERS[plan].defaultSeats))
        const newOrgId = 'ORG-' + slug.toUpperCase()
        const billingEmail = String(body.billingEmail || body.superAdminEmail || `billing@${slug}.com`).toLowerCase().trim()

        const seedDemo = body.seedDemo === true
        const org = {
          id: newOrgId,
          name: String(body.name).trim(),
          slug,
          industry: String(body.industry || 'Enterprise Technology').trim(),
          region: String(body.region || 'India (Mumbai)'),
          plan,
          seedDemo,
          status: ['active', 'trial', 'past_due', 'suspended'].includes(body.status) ? body.status : 'active',
          enabledModules,
          frameworks: Array.isArray(body.frameworks) && body.frameworks.length ? body.frameworks : ['SOC 2 Type II', 'ISO 27001:2022'],
          billing: makeOrgBilling(plan, enabledModules, cycle, seatLimit, body.paymentStatus || (body.status === 'trial' ? 'Pending' : 'Paid'), billingEmail, day(cycle === 'annual' ? 365 : 30), body.paymentMethod || 'Corporate Invoice'),
          created_at: today(),
        }

        // Allot initial Super Admin if provided (validate before mutating store)
        let superAdmin = null
        if (body.superAdminEmail && body.superAdminName) {
          const saEmail = String(body.superAdminEmail).toLowerCase().trim()
          if (!String(body.superAdminPassword || '').trim()) fail('Temporary password is required for the initial Super Admin')
          if (store.users.some(u => u.email === saEmail)) fail('Super Admin email already exists in Scero')
          superAdmin = {
            id: uid(),
            org_id: newOrgId,
            email: saEmail,
            passwordHash: hashPassword(saEmail, String(body.superAdminPassword)),
            name: String(body.superAdminName).trim(),
            title: 'Organization Super Admin',
            role: 'org_superadmin',
            status: 'active',
            mfaEnabled: true,
            groupId: null,
            managerId: null,
            apps: null,
            attestedPolicies: [],
            createdAt: today(),
          }
        }

        store.organizations.unshift(org)
        if (superAdmin) store.users.push(superAdmin)
        seedOrgBaselineInto(store, newOrgId, org.name, { seedDemo, superAdmin, region: org.region })
        ensureTrust(store, newOrgId)

        // Default HR & Operations group (includes snow when enabled)
        const defaultHrMods = ['hr', 'train', 'snow', 'pol', 'cal'].filter(m => enabledModules.includes(m))
        store.manager_groups.push({
          id: `GRP-${slug.toUpperCase().slice(0, 4)}-HR`,
          org_id: newOrgId,
          name: 'HR & People Operations',
          department: 'People Ops',
          description: 'Default group for HR onboarding, training & operations.',
          managerIds: [],
          allowedModules: defaultHrMods.length ? defaultHrMods : enabledModules.slice(0, 3),
          createdAt: today(),
        })

        // Initial invoice
        const inv = {
          id: `INV-2026-${String(store.invoices.length + 101)}`,
          org_id: newOrgId,
          orgName: org.name,
          plan: org.plan,
          amount: org.billing.totalMrr,
          cycle,
          period: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
          status: org.billing.paymentStatus === 'Paid' ? 'Paid' : 'Pending',
          issuedAt: today(),
          dueDate: day(15),
          paidAt: org.billing.paymentStatus === 'Paid' ? today() : null,
          paymentMethod: org.billing.paymentMethod,
          items: [
            { label: `Scero ${org.plan} Base Plan`, amount: org.billing.basePrice },
            ...(org.billing.moduleAddonsPrice ? [{ label: `Enabled Modules (${enabledModules.length})`, amount: org.billing.moduleAddonsPrice }] : []),
          ],
        }
        store.invoices.unshift(inv)

        writeAudit(store, newOrgId, currentUser.email, 'ORG_PROVISION', slug, `Provisioned "${org.name}" (${org.plan}, ${enabledModules.length} modules)${superAdmin ? ` with Super Admin ${superAdmin.email}` : ''}`)
        saveStore(store)
        return ok({ org, superAdmin: superAdmin ? safeUser(superAdmin, org, store.manager_groups) : null, invoice: inv })
      }

      const org = store.organizations.find(o => o.id === id)
      if (!org) fail('Organization not found')

      if (sub === 'modules' && method === 'PUT') {
        const nextMods = Array.isArray(body.enabledModules)
          ? Array.from(new Set(body.enabledModules.filter(m => ALL_MODULE_IDS.includes(m))))
          : org.enabledModules
        const added = nextMods.filter(m => !org.enabledModules.includes(m))
        const removed = org.enabledModules.filter(m => !nextMods.includes(m))
        org.enabledModules = nextMods
        org.billing = makeOrgBilling(
          org.plan,
          nextMods,
          org.billing?.cycle || 'monthly',
          org.billing?.seatLimit || 50,
          org.billing?.paymentStatus || 'Paid',
          org.billing?.billingEmail || '',
          org.billing?.renewalDate || day(180),
          org.billing?.paymentMethod || 'Corporate Invoice'
        )
        // Cascade prune disabled modules from org's manager groups & user grants so state stays consistent
        if (removed.length) {
          store.manager_groups.filter(g => g.org_id === org.id).forEach(g => {
            g.allowedModules = (g.allowedModules || []).filter(m => nextMods.includes(m))
          })
          store.users.filter(u => u.org_id === org.id && Array.isArray(u.apps)).forEach(u => {
            u.apps = u.apps.filter(m => nextMods.includes(m))
          })
        }
        writeAudit(
          store,
          org.id,
          currentUser.email,
          'ORG_MODULES_UPDATE',
          org.slug,
          `Updated purchased modules (${nextMods.length}/19)${added.length ? ` · +${added.join(',')}` : ''}${removed.length ? ` · -${removed.join(',')}` : ''}`
        )
        saveStore(store)
        return ok(org)
      }

      if (sub === 'users' && method === 'POST') {
        const email = String(body.email || '').toLowerCase().trim()
        if (!body.name || !email) fail('Name and email are required')
        if (!String(body.password || '').trim()) fail('A temporary password is required')
        if (store.users.some(u => u.email === email)) fail('Email already exists')
        const assignedRole = ['org_superadmin', 'manager', 'user', 'auditor'].includes(body.role) ? body.role : 'org_superadmin'
        const user = {
          id: uid(),
          org_id: org.id,
          email,
          passwordHash: hashPassword(email, String(body.password)),
          name: String(body.name).trim(),
          title: String(body.title || (assignedRole === 'org_superadmin' ? 'Organization Super Admin' : assignedRole === 'manager' ? 'Team Manager' : 'Member')).trim(),
          role: assignedRole,
          status: 'active',
          mfaEnabled: true,
          groupId: body.groupId || null,
          managerId: null,
          apps: assignedRole === 'auditor' ? ['hub', 'grc', 'pol'] : (Array.isArray(body.apps) ? body.apps.filter(m => org.enabledModules.includes(m)) : null),
          attestedPolicies: [],
          createdAt: today(),
        }
        store.users.push(user)
        writeAudit(store, org.id, currentUser.email, 'HQ_ALLOT_ACCOUNT', user.email, `Scero HQ allotted ${assignedRole} account for ${org.name}`)
        saveStore(store)
        return ok(safeUser(user, org, store.manager_groups))
      }

      if (!sub && method === 'PUT') {
        if (body.name) org.name = String(body.name).trim()
        if (body.industry) org.industry = String(body.industry).trim()
        if (body.region) org.region = String(body.region)
        if (body.plan && PLAN_TIERS[body.plan]) org.plan = body.plan
        if (body.status && ['active', 'trial', 'past_due', 'suspended'].includes(body.status)) org.status = body.status
        if (Array.isArray(body.frameworks)) org.frameworks = body.frameworks
        const cycle = body.cycle || org.billing?.cycle || 'monthly'
        const seatLimit = body.seatLimit ? Math.max(5, Number(body.seatLimit)) : (org.billing?.seatLimit || 50)
        const paymentStatus = body.paymentStatus || org.billing?.paymentStatus || 'Paid'
        const billingEmail = body.billingEmail ?? org.billing?.billingEmail ?? ''
        const renewalDate = body.renewalDate || org.billing?.renewalDate || day(180)
        const paymentMethod = body.paymentMethod || org.billing?.paymentMethod || 'Corporate Invoice'
        org.billing = makeOrgBilling(org.plan, org.enabledModules, cycle, seatLimit, paymentStatus, billingEmail, renewalDate, paymentMethod)
        writeAudit(store, org.id, currentUser.email, 'ORG_UPDATE', org.slug, `Updated tenant settings (plan: ${org.plan}, status: ${org.status}, seats: ${seatLimit})`)
        saveStore(store)
        return ok(org)
      }
    }

    if (section === 'users' && id) {
      const u = store.users.find(x => x.id === id)
      if (!u) fail('User not found')
      if (method === 'PUT') {
        if (body.status && ['active', 'suspended'].includes(body.status)) u.status = body.status
        if (body.role && ['org_superadmin', 'manager', 'user', 'auditor'].includes(body.role)) u.role = body.role
        if (body.password) u.passwordHash = hashPassword(u.email, String(body.password))
        if (body.name) u.name = String(body.name)
        writeAudit(store, u.org_id, currentUser.email, 'HQ_USER_UPDATE', u.email, `Updated account status=${u.status}, role=${u.role}`)
        saveStore(store)
        const o = store.organizations.find(x => x.id === u.org_id)
        return ok(safeUser(u, o, store.manager_groups))
      }
      if (method === 'DELETE') {
        store.users = store.users.filter(x => x.id !== id)
        writeAudit(store, u.org_id, currentUser.email, 'HQ_USER_DELETE', u.email, `Removed account ${u.email}`)
        saveStore(store)
        return ok({ ok: true })
      }
    }

    if (section === 'invoices') {
      if (!id && method === 'POST') {
        const org = store.organizations.find(o => o.id === body.org_id)
        if (!org) fail('Organization not found')
        const amount = Number(body.amount || org.billing?.totalMrr || 0)
        const inv = {
          id: `INV-2026-${String(store.invoices.length + 101)}`,
          org_id: org.id,
          orgName: org.name,
          plan: org.plan,
          amount,
          cycle: org.billing?.cycle || 'monthly',
          period: body.period || new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
          status: body.status || 'Pending',
          issuedAt: today(),
          dueDate: body.dueDate || day(15),
          paidAt: body.status === 'Paid' ? today() : null,
          paymentMethod: org.billing?.paymentMethod || 'Corporate Invoice',
          items: Array.isArray(body.items) && body.items.length ? body.items : [{ label: body.description || `Scero ${org.plan} Subscription`, amount }],
        }
        store.invoices.unshift(inv)
        writeAudit(store, org.id, currentUser.email, 'INVOICE_CREATE', inv.id, `Issued invoice ${inv.id} ($${amount}) to ${org.name}`)
        saveStore(store)
        return ok(inv)
      }
      if (id && method === 'PUT') {
        const inv = store.invoices.find(x => x.id === id)
        if (!inv) fail('Invoice not found')
        if (body.status && ['Paid', 'Pending', 'Overdue', 'Void'].includes(body.status)) {
          inv.status = body.status
          if (body.status === 'Paid') inv.paidAt = today()
          const org = store.organizations.find(o => o.id === inv.org_id)
          if (org && org.billing) {
            org.billing.paymentStatus = body.status === 'Paid' ? 'Paid' : body.status === 'Overdue' ? 'Overdue' : 'Pending'
          }
        }
        writeAudit(store, inv.org_id, currentUser.email, 'INVOICE_UPDATE', inv.id, `Invoice ${inv.id} marked ${inv.status}`)
        saveStore(store)
        return ok(inv)
      }
    }

    if (section === 'leads' && id && method === 'PUT') {
      const lead = store.contact_requests.find(l => l.id === id)
      if (!lead) fail('Lead not found')
      if (body.status) lead.status = body.status
      saveStore(store)
      return ok(lead)
    }

    if (section === 'requests' && id && sub === 'decide' && method === 'POST') {
      const req = store.access_requests.find(r => r.id === id && r.level === 'org_to_hq')
      if (!req) fail('Upgrade request not found')
      const approve = body.decision === 'approve'
      req.status = approve ? 'Approved' : 'Rejected'
      req.reviewerId = currentUser.id
      req.reviewerName = currentUser.name
      req.reviewNote = String(body.note || '')
      req.decidedAt = now()

      if (approve) {
        const org = store.organizations.find(o => o.id === req.org_id)
        if (org) {
          if (req.requestType === 'seats' && req.requestedSeats) {
            org.billing = makeOrgBilling(org.plan, org.enabledModules, org.billing.cycle, Math.max(org.billing.seatLimit, Number(req.requestedSeats)), org.billing.paymentStatus, org.billing.billingEmail, org.billing.renewalDate, org.billing.paymentMethod)
            writeAudit(store, org.id, currentUser.email, 'HQ_UPGRADE_APPROVED', org.slug, `Approved seat expansion to ${org.billing.seatLimit} seats`)
          } else if (req.moduleId && ALL_MODULE_IDS.includes(req.moduleId)) {
            if (!org.enabledModules.includes(req.moduleId)) {
              org.enabledModules.push(req.moduleId)
              org.billing = makeOrgBilling(org.plan, org.enabledModules, org.billing.cycle, org.billing.seatLimit, org.billing.paymentStatus, org.billing.billingEmail, org.billing.renewalDate, org.billing.paymentMethod)
            }
            const meta = getModuleMeta(req.moduleId)
            store.invoices.unshift({
              id: `INV-2026-${String(store.invoices.length + 101)}`,
              org_id: org.id,
              orgName: org.name,
              plan: org.plan,
              amount: meta.monthlyPrice,
              cycle: 'monthly',
              period: 'Module Add-on',
              status: 'Pending',
              issuedAt: today(),
              dueDate: day(15),
              paidAt: null,
              paymentMethod: org.billing.paymentMethod,
              items: [{ label: `Module Enablement: ${meta.label}`, amount: meta.monthlyPrice }],
            })
            writeAudit(store, org.id, currentUser.email, 'HQ_MODULE_APPROVED', req.moduleId, `Approved & enabled ${meta.label} for ${org.name}`)
          }
        }
      } else {
        writeAudit(store, req.org_id, currentUser.email, 'HQ_UPGRADE_REJECTED', req.moduleId || 'seats', `Declined upgrade request: ${req.reviewNote || 'No reason provided'}`)
      }
      saveStore(store)
      return ok(req)
    }
  }

  // Legacy /admin/* compatibility endpoints (mapped to platform_admin)
  if (route === '/admin/customers' && method === 'GET') {
    if (!isPlatformAdmin) fail('Superadmin only')
    return ok(store.organizations.map(o => ({ ...o, users: store.users.filter(u => u.org_id === o.id).length })))
  }
  if (route === '/admin/customers' && method === 'POST') {
    if (!isPlatformAdmin) fail('Superadmin only')
    return staticApiCall('/hq/orgs', { method: 'POST', body: JSON.stringify(body) }, token)
  }
  if (route === '/admin/users' && method === 'GET') {
    if (!isPlatformAdmin) fail('Superadmin only')
    const q = searchParams.get('org')
    return ok(store.users.filter(u => (q ? u.org_id === q : normalizeRole(u.role) !== 'platform_admin')).map(u => safeUser(u, store.organizations.find(o => o.id === u.org_id), store.manager_groups)))
  }
  if (route === '/admin/users' && method === 'POST') {
    if (!isPlatformAdmin) fail('Superadmin only')
    return staticApiCall(`/hq/orgs/${body.org_id}/users`, { method: 'POST', body: JSON.stringify(body) }, token)
  }

  // =========================================================================
  // 2. CLIENT ORGANIZATION SUPER ADMIN (/org/*)
  // =========================================================================
  if (path[0] === 'org') {
    if (!isOrgSuperAdmin && !isPlatformAdmin) fail('Organization Super Admin access required')
    const [, section, id] = path
    const org = store.organizations.find(o => o.id === orgId)
    if (!org) fail('Organization not found')

    if (section === 'overview' && method === 'GET') {
      const orgUsers = store.users.filter(u => u.org_id === org.id).map(u => safeUser(u, org, store.manager_groups))
      const groups = store.manager_groups.filter(g => g.org_id === org.id).map(g => ({
        ...g,
        allowedModules: (g.allowedModules || []).filter(m => org.enabledModules.includes(m)),
        memberCount: orgUsers.filter(u => u.groupId === g.id && u.role === 'user').length,
        managers: orgUsers.filter(u => u.role === 'manager' && (u.groupId === g.id || (g.managerIds || []).includes(u.id))),
      }))
      const compliance = computeOrgComplianceSummary(store, org.id)
      const requests = store.access_requests.filter(r => r.org_id === org.id)
      const tasks = store.tasks.filter(t => t.org_id === org.id)
      const invoices = store.invoices.filter(i => i.org_id === org.id)
      const auditLogs = store.audit_logs.filter(l => l.org_id === org.id).slice(0, 80)
      const controls = store.policies.filter(p => p.org_id === org.id).flatMap(p => p.clauses.map(c => ({ id: c.id, title: c.title, module: p.module })))
      return ok({ org, groups, users: orgUsers, compliance, requests, tasks, invoices, auditLogs, controls })
    }

    if (section === 'groups') {
      if (!id && method === 'POST') {
        if (!body.name) fail('Group name is required')
        const allowedModules = Array.isArray(body.allowedModules)
          ? body.allowedModules.filter(m => org.enabledModules.includes(m))
          : []
        const managerIds = Array.isArray(body.managerIds) ? body.managerIds : []
        const grp = {
          id: `GRP-${uid().slice(0, 6).toUpperCase()}`,
          org_id: org.id,
          name: String(body.name).trim(),
          department: String(body.department || body.name).trim(),
          description: String(body.description || '').trim(),
          managerIds,
          allowedModules,
          createdAt: today(),
        }
        store.manager_groups.push(grp)
        managerIds.forEach(mid => {
          const m = store.users.find(u => u.id === mid && u.org_id === org.id)
          if (m) m.groupId = grp.id
        })
        writeAudit(store, org.id, currentUser.email, 'GROUP_CREATE', grp.id, `Created manager group "${grp.name}" with ${allowedModules.length} modules`)
        saveStore(store)
        return ok(grp)
      }
      if (id && method === 'PUT') {
        const grp = store.manager_groups.find(g => g.org_id === org.id && g.id === id)
        if (!grp) fail('Manager group not found')
        if (body.name) grp.name = String(body.name).trim()
        if (body.department !== undefined) grp.department = String(body.department).trim()
        if (body.description !== undefined) grp.description = String(body.description).trim()
        if (Array.isArray(body.allowedModules)) {
          grp.allowedModules = Array.from(new Set(body.allowedModules.filter(m => org.enabledModules.includes(m))))
          // Ensure group users don't retain modules removed from the group
          store.users.filter(u => u.org_id === org.id && u.groupId === grp.id && normalizeRole(u.role) === 'user' && Array.isArray(u.apps)).forEach(u => {
            u.apps = u.apps.filter(m => grp.allowedModules.includes(m))
          })
        }
        if (Array.isArray(body.managerIds)) {
          grp.managerIds = body.managerIds
          body.managerIds.forEach(mid => {
            const m = store.users.find(u => u.id === mid && u.org_id === org.id)
            if (m && normalizeRole(m.role) === 'manager') m.groupId = grp.id
          })
        }
        writeAudit(store, org.id, currentUser.email, 'GROUP_UPDATE', grp.id, `Updated "${grp.name}" modules (${grp.allowedModules.length})`)
        saveStore(store)
        return ok(grp)
      }
      if (id && method === 'DELETE') {
        const grp = store.manager_groups.find(g => g.org_id === org.id && g.id === id)
        if (!grp) fail('Group not found')
        store.manager_groups = store.manager_groups.filter(g => !(g.org_id === org.id && g.id === id))
        store.users.filter(u => u.org_id === org.id && u.groupId === id).forEach(u => { u.groupId = null })
        writeAudit(store, org.id, currentUser.email, 'GROUP_DELETE', id, `Deleted manager group "${grp.name}"`)
        saveStore(store)
        return ok({ ok: true })
      }
    }

    if (section === 'users') {
      if (!id && method === 'POST') {
        const orgUsersCount = store.users.filter(u => u.org_id === org.id).length
        const seatLimit = org.billing?.seatLimit || 50
        if (orgUsersCount >= seatLimit) fail(`Seat limit reached (${orgUsersCount}/${seatLimit}). Request a seat expansion from Scero HQ.`)
        const email = String(body.email || '').toLowerCase().trim()
        if (!body.name || !email) fail('Name and email are required')
        if (!String(body.password || '').trim()) fail('A temporary password is required')
        if (store.users.some(u => u.email === email)) fail('Email already exists')
        const assignedRole = ['org_superadmin', 'manager', 'user', 'auditor'].includes(body.role) ? body.role : 'user'
        const grp = body.groupId ? store.manager_groups.find(g => g.org_id === org.id && g.id === body.groupId) : null
        const defaultUserApps = assignedRole === 'user'
          ? (Array.isArray(body.apps) ? body.apps.filter(m => org.enabledModules.includes(m) && (!grp || grp.allowedModules.includes(m))) : (grp ? [...grp.allowedModules] : []))
          : assignedRole === 'auditor' ? ['hub', 'grc', 'pol'] : null
        const user = {
          id: uid(),
          org_id: org.id,
          email,
          passwordHash: hashPassword(email, String(body.password)),
          name: String(body.name).trim(),
          title: String(body.title || '').trim(),
          role: assignedRole,
          status: 'active',
          mfaEnabled: true,
          groupId: grp ? grp.id : null,
          managerId: body.managerId || (grp?.managerIds?.[0] || currentUser.id),
          apps: defaultUserApps,
          attestedPolicies: [],
          createdAt: today(),
        }
        store.users.push(user)
        if (assignedRole === 'manager' && grp && !grp.managerIds.includes(user.id)) grp.managerIds.push(user.id)
        // Sync new user into HR Employee Registry so Scero HR Suite stays in sync!
        if (assignedRole !== 'auditor' && !store.employees.some(e => e.org_id === org.id && e.email === email)) {
          const empCount = store.employees.filter(e => e.org_id === org.id).length
          store.employees.push({ id: `EMP-${String(empCount + 1).padStart(3, '0')}`, org_id: org.id, name: user.name, email: user.email, role: user.title || assignedRole, managerId: 'EMP-001', hireDate: today() })
        }
        writeAudit(store, org.id, currentUser.email, 'ORG_USER_CREATE', user.email, `Added ${assignedRole} "${user.name}"${grp ? ` to ${grp.name}` : ''}`)
        saveStore(store)
        return ok(safeUser(user, org, store.manager_groups))
      }
      if (id && method === 'PUT') {
        const u = store.users.find(x => x.org_id === org.id && x.id === id)
        if (!u) fail('User not found')
        if (body.name) u.name = String(body.name).trim()
        if (body.title !== undefined) u.title = String(body.title).trim()
        if (body.status && ['active', 'suspended'].includes(body.status)) u.status = body.status
        if (body.role && ['org_superadmin', 'manager', 'user', 'auditor'].includes(body.role)) u.role = body.role
        if (body.groupId !== undefined) {
          // Remove from old group managerIds if needed
          if (u.groupId && u.groupId !== body.groupId) {
            const oldG = store.manager_groups.find(g => g.id === u.groupId)
            if (oldG) oldG.managerIds = (oldG.managerIds || []).filter(m => m !== u.id)
          }
          u.groupId = body.groupId || null
          if (normalizeRole(u.role) === 'manager' && u.groupId) {
            const newG = store.manager_groups.find(g => g.id === u.groupId && g.org_id === org.id)
            if (newG && !newG.managerIds.includes(u.id)) newG.managerIds.push(u.id)
          }
        }
        if (Array.isArray(body.apps)) {
          const grp = store.manager_groups.find(g => g.id === u.groupId)
          u.apps = body.apps.filter(m => org.enabledModules.includes(m) && (normalizeRole(u.role) !== 'user' || !grp || grp.allowedModules.includes(m)))
        }
        writeAudit(store, org.id, currentUser.email, 'ORG_USER_UPDATE', u.email, `Updated account for ${u.name}`)
        saveStore(store)
        return ok(safeUser(u, org, store.manager_groups))
      }
      if (id && method === 'DELETE') {
        const u = store.users.find(x => x.org_id === org.id && x.id === id)
        if (!u) fail('User not found')
        if (u.id === currentUser.id) fail('You cannot delete your own Super Admin account')
        store.users = store.users.filter(x => x.id !== id)
        store.manager_groups.filter(g => g.org_id === org.id).forEach(g => {
          g.managerIds = (g.managerIds || []).filter(m => m !== id)
        })
        writeAudit(store, org.id, currentUser.email, 'ORG_USER_DELETE', u.email, `Removed ${u.name} (${u.role}) from organization`)
        saveStore(store)
        return ok({ ok: true })
      }
    }
  }

  // =========================================================================
  // 3. CLIENT MANAGER PORTAL (/manager/*)
  // =========================================================================
  if (path[0] === 'manager') {
    if (!isManager && !isOrgSuperAdmin && !isPlatformAdmin) fail('Manager access required')
    const [, section, id] = path
    const org = store.organizations.find(o => o.id === orgId)
    if (!org) fail('Organization not found')
    const managedGroups = isManager ? getManagedGroups(store, currentUser) : store.manager_groups.filter(g => g.org_id === org.id)
    const managedGroupIds = managedGroups.map(g => g.id)
    const allowedGroupModules = Array.from(new Set(managedGroups.flatMap(g => (g.allowedModules || []).filter(m => org.enabledModules.includes(m)))))

    if (section === 'overview' && method === 'GET') {
      const teamUsers = store.users
        .filter(u => u.org_id === org.id && normalizeRole(u.role) === 'user' && (managedGroupIds.includes(u.groupId) || u.managerId === currentUser.id))
        .map(u => safeUser(u, org, store.manager_groups))
      const teamIds = new Set(teamUsers.map(u => u.id))
      const teamEmails = new Set(teamUsers.map(u => u.email))
      const teamNames = new Set(teamUsers.map(u => u.name.toLowerCase()))

      const outgoingRequests = store.access_requests.filter(r => r.org_id === org.id && r.level === 'manager_to_org' && (r.requesterId === currentUser.id || managedGroupIds.includes(r.groupId)))
      const incomingRequests = store.access_requests.filter(r => r.org_id === org.id && r.level === 'user_to_manager' && (managedGroupIds.includes(r.groupId) || teamIds.has(r.requesterId)))
      const teamTasks = store.tasks.filter(t => t.org_id === org.id && (managedGroupIds.includes(t.groupId) || teamIds.has(t.assigneeId) || t.assigneeId === currentUser.id || t.createdById === currentUser.id))
      const teamTrainings = store.trainings.filter(t => t.org_id === org.id && (teamEmails.has(t.email) || teamNames.has(String(t.name || '').toLowerCase())))
      const controls = store.policies.filter(p => p.org_id === org.id).flatMap(p => p.clauses.map(c => ({ id: c.id, title: c.title, module: p.module })))

      return ok({
        org: { id: org.id, name: org.name, slug: org.slug, plan: org.plan, enabledModules: org.enabledModules, seatLimit: org.billing?.seatLimit || 50, seatsUsed: store.users.filter(u => u.org_id === org.id).length },
        groups: managedGroups.map(g => ({ ...g, allowedModules: (g.allowedModules || []).filter(m => org.enabledModules.includes(m)) })),
        allowedModules: allowedGroupModules,
        teamUsers,
        incomingRequests,
        outgoingRequests,
        tasks: teamTasks,
        trainings: teamTrainings.length ? teamTrainings : store.trainings.filter(t => t.org_id === org.id).slice(0, 6),
        controls,
      })
    }

    if (section === 'users') {
      if (!id && method === 'POST') {
        const orgUsersCount = store.users.filter(u => u.org_id === org.id).length
        const seatLimit = org.billing?.seatLimit || 50
        if (orgUsersCount >= seatLimit) fail(`Organization seat limit reached (${orgUsersCount}/${seatLimit}). Ask your Super Admin to expand seats.`)
        const email = String(body.email || '').toLowerCase().trim()
        if (!body.name || !email) fail('Name and email are required')
        if (!String(body.password || '').trim()) fail('A temporary password is required')
        if (store.users.some(u => u.email === email)) fail('An account with this email already exists')
        const targetGroupId = body.groupId && managedGroupIds.includes(body.groupId) ? body.groupId : managedGroupIds[0]
        const targetGroup = store.manager_groups.find(g => g.id === targetGroupId)
        const groupMods = targetGroup ? (targetGroup.allowedModules || []).filter(m => org.enabledModules.includes(m)) : allowedGroupModules
        const grantedApps = Array.isArray(body.apps) ? body.apps.filter(m => groupMods.includes(m)) : [...groupMods]

        const user = {
          id: uid(),
          org_id: org.id,
          email,
          passwordHash: hashPassword(email, String(body.password)),
          name: String(body.name).trim(),
          title: String(body.title || 'Team Member').trim(),
          role: 'user',
          status: 'active',
          mfaEnabled: true,
          groupId: targetGroupId || null,
          managerId: currentUser.id,
          apps: grantedApps,
          attestedPolicies: [],
          createdAt: today(),
        }
        store.users.push(user)
        // Sync to HR Employee Registry & assign onboarding training
        const empCount = store.employees.filter(e => e.org_id === org.id).length
        const empId = `EMP-${String(empCount + 1).padStart(3, '0')}`
        store.employees.push({ id: empId, org_id: org.id, name: user.name, email: user.email, role: user.title, managerId: 'EMP-003', hireDate: today() })
        store.trainings.push({ id: uid(), org_id: org.id, empId, name: user.name, email: user.email, course: 'SOC 2 Security Awareness Induction', hireDate: today(), assignedDate: today(), dueDate: day(14), completionDate: null, status: 'Pending' })
        writeAudit(store, org.id, currentUser.email, 'MANAGER_ADD_USER', user.email, `Manager ${currentUser.name} added user ${user.name} with ${grantedApps.length} module(s)`)
        saveStore(store)
        return ok(safeUser(user, org, store.manager_groups))
      }

      if (id && method === 'PUT') {
        const u = store.users.find(x => x.org_id === org.id && x.id === id && normalizeRole(x.role) === 'user')
        if (!u) fail('Team user not found')
        if (isManager && !managedGroupIds.includes(u.groupId) && u.managerId !== currentUser.id) fail('You can only manage users in your team')
        const grp = store.manager_groups.find(g => g.id === u.groupId)
        const maxMods = grp ? (grp.allowedModules || []).filter(m => org.enabledModules.includes(m)) : allowedGroupModules
        if (body.name) u.name = String(body.name).trim()
        if (body.title !== undefined) u.title = String(body.title).trim()
        if (body.status && ['active', 'suspended'].includes(body.status)) u.status = body.status
        if (Array.isArray(body.apps)) {
          u.apps = Array.from(new Set(body.apps.filter(m => maxMods.includes(m))))
        }
        writeAudit(store, org.id, currentUser.email, 'MANAGER_UPDATE_USER', u.email, `Updated access for ${u.name} (${(u.apps || []).length} modules)`)
        saveStore(store)
        return ok(safeUser(u, org, store.manager_groups))
      }

      if (id && method === 'DELETE') {
        const u = store.users.find(x => x.org_id === org.id && x.id === id && normalizeRole(x.role) === 'user')
        if (!u) fail('Team user not found')
        if (isManager && !managedGroupIds.includes(u.groupId) && u.managerId !== currentUser.id) fail('You can only remove users from your own team')
        store.users = store.users.filter(x => x.id !== id)
        writeAudit(store, org.id, currentUser.email, 'MANAGER_REMOVE_USER', u.email, `Manager ${currentUser.name} removed user ${u.name}`)
        saveStore(store)
        return ok({ ok: true })
      }
    }
  }

  // =========================================================================
  // 4. CLIENT USER WORKSPACE PORTAL (/user/*)
  // =========================================================================
  if (path[0] === 'user') {
    const [, section, id, action] = path
    const org = store.organizations.find(o => o.id === orgId)
    if (!org) fail('Organization not found')

    if (section === 'overview' && method === 'GET') {
      const su = safeUser(currentUser, org, store.manager_groups)
      const group = store.manager_groups.find(g => g.id === currentUser.groupId) || null
      const manager = store.users.find(u => u.id === currentUser.managerId) || (group?.managerIds?.[0] ? store.users.find(u => u.id === group.managerIds[0]) : null)
      const myTasks = store.tasks.filter(t => t.org_id === org.id && t.assigneeId === currentUser.id)
      const myRequests = store.access_requests.filter(r => r.org_id === org.id && r.requesterId === currentUser.id)
      const myTrainings = store.trainings.filter(t => t.org_id === org.id && (t.email === currentUser.email || String(t.name || '').toLowerCase() === currentUser.name.toLowerCase()))
      const policies = store.policies.filter(p => p.org_id === org.id).map(p => ({
        id: p.id,
        module: p.module,
        title: p.title,
        version: p.version,
        effectiveDate: p.effectiveDate,
        desc: p.desc,
        attested: (currentUser.attestedPolicies || []).includes(p.id),
      }))
      const groupAvailableModules = group ? (group.allowedModules || []).filter(m => org.enabledModules.includes(m)) : org.enabledModules
      return ok({
        user: su,
        org: { id: org.id, name: org.name, slug: org.slug, plan: org.plan, enabledModules: org.enabledModules },
        group: group ? { id: group.id, name: group.name, department: group.department, allowedModules: groupAvailableModules } : null,
        manager: manager ? { id: manager.id, name: manager.name, email: manager.email, title: manager.title } : null,
        effectiveApps: su.effectiveApps,
        requestableModules: groupAvailableModules.filter(m => !su.effectiveApps.includes(m)),
        tasks: myTasks,
        accessRequests: myRequests,
        trainings: myTrainings,
        policies,
        recentActivity: store.audit_logs.filter(l => l.org_id === org.id && l.actor === currentUser.email).slice(0, 20),
      })
    }

    if (section === 'trainings' && id && action === 'complete' && method === 'POST') {
      const tr = store.trainings.find(t => t.org_id === org.id && t.id === id)
      if (!tr) fail('Training record not found')
      tr.status = 'Compliant'
      tr.completionDate = today()
      writeAudit(store, org.id, currentUser.email, 'TRAINING_COMPLETE', tr.course, `${currentUser.name} completed mandatory training "${tr.course}"`)
      saveStore(store)
      return ok(tr)
    }

    if (section === 'policies' && id && action === 'attest' && method === 'POST') {
      const pol = store.policies.find(p => p.org_id === org.id && p.id === id)
      if (!pol) fail('Policy not found')
      if (!Array.isArray(currentUser.attestedPolicies)) currentUser.attestedPolicies = []
      if (!currentUser.attestedPolicies.includes(pol.id)) currentUser.attestedPolicies.push(pol.id)
      writeAudit(store, org.id, currentUser.email, 'POLICY_ATTEST', pol.id, `${currentUser.name} digitally attested to "${pol.title}" (${pol.version})`)
      saveStore(store)
      return ok({ ok: true, policyId: pol.id, attestedAt: now() })
    }
  }

  // =========================================================================
  // 4b. REAL-TIME HR MANAGEMENT MODULE (/hr/*)
  // =========================================================================
  if (path[0] === 'hr') {
    const hrRes = handleHrStatic({ store, path, method, body, orgId, currentUser, isAuditor, writeAudit, saveStore, ok, fail })
    if (hrRes !== null) return hrRes
  }

  // =========================================================================
  // 4c. REAL-TIME VENDOR MANAGEMENT MODULE (/vrm/*)
  // =========================================================================
  if (path[0] === 'vrm') {
    const vrmRes = handleVrmStatic({ store, path, method, body, orgId, currentUser, isAuditor, writeAudit, saveStore, ok, fail })
    if (vrmRes !== null) return vrmRes
  }

  // =========================================================================
  // 4d. REAL-TIME INTEGRATIONS HUB MODULE (/integrations-hub/*)
  // =========================================================================
  if (path[0] === 'integrations-hub') {
    const intRes = handleIntegrationsStatic({ store, path, method, body, orgId, currentUser, isAuditor, writeAudit, saveStore, ok, fail })
    if (intRes !== null) return intRes
  }

  // =========================================================================
  // 4e. REAL-TIME SERVICEDESK ITSM TICKETING SUITE (/itsm/*)
  // =========================================================================
  if (path[0] === 'itsm') {
    const itsmRes = handleItsmStatic({ store, path, method, body, orgId, currentUser, isAuditor, writeAudit, saveStore, ok, fail })
    if (itsmRes !== null) return itsmRes
  }

  // =========================================================================
  // 5. SHARED ACCESS REQUESTS (/access-requests)
  // =========================================================================
  if (path[0] === 'access-requests') {
    const [, id, sub] = path
    const org = store.organizations.find(o => o.id === orgId)

    if (!id && method === 'GET') {
      if (isPlatformAdmin) return ok(store.access_requests)
      return ok(store.access_requests.filter(r => r.org_id === orgId))
    }

    if (!id && method === 'POST') {
      if (isAuditor) fail('Read-only role')
      const requestType = body.requestType === 'seats' ? 'seats' : 'module'
      const moduleId = body.moduleId || null
      if (requestType === 'module' && (!moduleId || !ALL_MODULE_IDS.includes(moduleId))) fail('Select a valid module')
      if (!String(body.justification || '').trim()) fail('Business justification is required')

      let level = 'user_to_manager'
      if (isOrgSuperAdmin) level = 'org_to_hq'
      else if (isManager) level = 'manager_to_org'
      else if (isUser) level = 'user_to_manager'

      const grp = store.manager_groups.find(g => g.id === (body.groupId || currentUser.groupId))
      const req = {
        id: `ARQ-${String(store.access_requests.length + 1001)}`,
        org_id: orgId,
        orgName: org?.name || orgId,
        level,
        requestType,
        requestedSeats: requestType === 'seats' ? Number(body.requestedSeats || 50) : null,
        requesterId: currentUser.id,
        requesterName: currentUser.name,
        requesterEmail: currentUser.email,
        requesterRole: role,
        groupId: grp?.id || null,
        groupName: grp?.name || (level === 'org_to_hq' ? 'Organization Wide' : 'Unassigned'),
        moduleId,
        moduleName: moduleId ? getModuleMeta(moduleId).label : `${body.requestedSeats} Seats Expansion`,
        justification: String(body.justification).trim(),
        urgency: ['Normal', 'High', 'Urgent'].includes(body.urgency) ? body.urgency : 'Normal',
        status: 'Pending',
        reviewerId: null,
        reviewerName: null,
        reviewNote: '',
        createdAt: today(),
        decidedAt: null,
      }
      store.access_requests.unshift(req)
      writeAudit(store, orgId, currentUser.email, 'ACCESS_REQUEST_RAISED', req.moduleId || 'seats', `${currentUser.name} (${role}) requested ${req.moduleName} (${level})`)
      saveStore(store)
      return ok(req)
    }

    if (id && sub === 'decide' && method === 'POST') {
      const req = store.access_requests.find(r => r.id === id)
      if (!req) fail('Access request not found')
      const approve = body.decision === 'approve'

      if (req.level === 'org_to_hq') {
        if (!isPlatformAdmin) fail('Only Scero HQ can decide organization upgrade requests')
        return staticApiCall(`/hq/requests/${id}/decide`, { method: 'POST', body: JSON.stringify(body) }, token)
      }

      if (req.level === 'manager_to_org') {
        if (!isOrgSuperAdmin && !isPlatformAdmin) fail('Only Organization Super Admin can decide manager module requests')
        const targetOrg = store.organizations.find(o => o.id === req.org_id)
        if (approve && req.moduleId && !targetOrg?.enabledModules.includes(req.moduleId)) {
          fail(`${req.moduleName} is not enabled in your organization's subscription. Escalate to Scero HQ first.`)
        }
        req.status = approve ? 'Approved' : 'Rejected'
        req.reviewerId = currentUser.id
        req.reviewerName = currentUser.name
        req.reviewNote = String(body.note || '')
        req.decidedAt = now()
        if (approve && req.groupId && req.moduleId) {
          const grp = store.manager_groups.find(g => g.id === req.groupId && g.org_id === req.org_id)
          if (grp && !grp.allowedModules.includes(req.moduleId)) grp.allowedModules.push(req.moduleId)
        }
        writeAudit(store, req.org_id, currentUser.email, approve ? 'MANAGER_ACCESS_APPROVED' : 'MANAGER_ACCESS_REJECTED', req.moduleId, `${currentUser.name} ${approve ? 'granted' : 'denied'} ${req.moduleName} for ${req.groupName}`)
        saveStore(store)
        return ok(req)
      }

      if (req.level === 'user_to_manager') {
        if (!isManager && !isOrgSuperAdmin && !isPlatformAdmin) fail('Only Manager or Super Admin can decide user access requests')
        const u = store.users.find(x => x.id === req.requesterId && x.org_id === req.org_id)
        const targetOrg = store.organizations.find(o => o.id === req.org_id)
        const grp = store.manager_groups.find(g => g.id === (req.groupId || u?.groupId))
        if (approve) {
          if (!targetOrg?.enabledModules.includes(req.moduleId)) fail(`${req.moduleName} is not enabled for this organization`)
          if (grp && !grp.allowedModules.includes(req.moduleId)) fail(`${req.moduleName} is not authorized for ${grp.name}. Raise a request to Super Admin first.`)
          if (u) {
            if (!Array.isArray(u.apps)) u.apps = []
            if (!u.apps.includes(req.moduleId)) u.apps.push(req.moduleId)
          }
        }
        req.status = approve ? 'Approved' : 'Rejected'
        req.reviewerId = currentUser.id
        req.reviewerName = currentUser.name
        req.reviewNote = String(body.note || '')
        req.decidedAt = now()
        writeAudit(store, req.org_id, currentUser.email, approve ? 'USER_ACCESS_APPROVED' : 'USER_ACCESS_REJECTED', req.moduleId, `${currentUser.name} ${approve ? 'granted' : 'denied'} ${req.moduleName} to ${req.requesterName}`)
        saveStore(store)
        return ok(req)
      }
    }

    if (id && sub === 'escalate' && method === 'POST') {
      if (!isOrgSuperAdmin && !isPlatformAdmin) fail('Only Super Admin can escalate to Scero HQ')
      const src = store.access_requests.find(r => r.id === id && r.org_id === orgId)
      if (!src) fail('Request not found')
      src.status = 'Escalated'
      src.reviewNote = 'Escalated to Scero HQ for subscription enablement'
      const hqReq = {
        id: `ARQ-${String(store.access_requests.length + 1001)}`,
        org_id: orgId,
        orgName: org?.name || orgId,
        level: 'org_to_hq',
        requestType: 'module',
        requesterId: currentUser.id,
        requesterName: currentUser.name,
        requesterEmail: currentUser.email,
        requesterRole: 'org_superadmin',
        groupId: src.groupId,
        groupName: src.groupName,
        moduleId: src.moduleId,
        moduleName: src.moduleName,
        justification: `Escalated from ${src.requesterName} (${src.groupName}): ${src.justification}`,
        urgency: src.urgency,
        status: 'Pending',
        reviewerId: null,
        reviewerName: null,
        reviewNote: '',
        createdAt: today(),
        decidedAt: null,
      }
      store.access_requests.unshift(hqReq)
      writeAudit(store, orgId, currentUser.email, 'ESCALATE_TO_HQ', src.moduleId, `Escalated ${src.moduleName} request to Scero HQ`)
      saveStore(store)
      return ok(hqReq)
    }
  }

  // =========================================================================
  // 6. SHARED TASKS & DATA/EVIDENCE REQUESTS (/tasks)
  // =========================================================================
  if (path[0] === 'tasks') {
    const [, id, action] = path

    if (!id && method === 'GET') {
      return ok(store.tasks.filter(t => t.org_id === orgId))
    }

    if (!id && method === 'POST') {
      if (isAuditor || isUser) fail('Only Super Admins and Managers can assign tasks')
      if (!body.title || !body.assigneeId) fail('Task title and assignee are required')
      const assignee = store.users.find(u => u.org_id === orgId && u.id === body.assigneeId)
      if (!assignee) fail('Assignee not found in organization')
      const task = {
        id: `TSK-${String(store.tasks.length + 2001)}`,
        org_id: orgId,
        kind: body.kind === 'data_request' ? 'data_request' : 'task',
        title: String(body.title).trim(),
        description: String(body.description || '').trim(),
        moduleId: body.moduleId || null,
        controlId: body.controlId || null,
        priority: ['Low', 'Medium', 'High', 'Critical'].includes(body.priority) ? body.priority : 'Medium',
        dueDate: body.dueDate || day(7),
        assigneeId: assignee.id,
        assigneeName: assignee.name,
        assigneeEmail: assignee.email,
        groupId: assignee.groupId || body.groupId || null,
        createdById: currentUser.id,
        createdByName: currentUser.name,
        createdByRole: role,
        requiredArtifact: String(body.requiredArtifact || '').trim(),
        status: 'Open',
        submission: null,
        reviewComment: '',
        createdAt: today(),
        updatedAt: today(),
      }
      store.tasks.unshift(task)
      writeAudit(store, orgId, currentUser.email, task.kind === 'data_request' ? 'DATA_REQUEST_CREATE' : 'TASK_ASSIGN', task.id, `Assigned "${task.title}" to ${assignee.name}`)
      saveStore(store)
      return ok(task)
    }

    const task = store.tasks.find(t => t.org_id === orgId && t.id === id)
    if (!task) fail('Task not found')

    if (!action && method === 'PUT') {
      if (isAuditor) fail('Read-only role')
      if (body.status && ['Open', 'In Progress', 'Submitted', 'Revision Requested', 'Completed'].includes(body.status)) task.status = body.status
      if (body.priority) task.priority = body.priority
      if (body.dueDate) task.dueDate = body.dueDate
      if (body.title) task.title = String(body.title).trim()
      task.updatedAt = today()
      writeAudit(store, orgId, currentUser.email, 'TASK_UPDATE', task.id, `Updated task "${task.title}" status to ${task.status}`)
      saveStore(store)
      return ok(task)
    }

    if (action === 'submit' && method === 'POST') {
      if (!String(body.notes || '').trim()) fail('Please provide submission notes or data details')
      task.submission = {
        notes: String(body.notes).trim(),
        evidenceRef: String(body.evidenceRef || '').trim(),
        attested: !!body.attested,
        submittedAt: today(),
      }
      task.status = 'Submitted'
      task.updatedAt = today()
      writeAudit(store, orgId, currentUser.email, task.kind === 'data_request' ? 'DATA_SUBMITTED' : 'TASK_SUBMITTED', task.id, `${currentUser.name} submitted "${task.title}"${task.submission.evidenceRef ? ` (${task.submission.evidenceRef})` : ''}`)
      saveStore(store)
      return ok(task)
    }

    if (action === 'review' && method === 'POST') {
      if (!isOrgSuperAdmin && !isManager && !isPlatformAdmin) fail('Only Managers or Super Admins can review submissions')
      const approve = body.decision === 'approve'
      task.status = approve ? 'Completed' : 'Revision Requested'
      task.reviewComment = String(body.comment || '').trim()
      task.updatedAt = today()
      writeAudit(store, orgId, currentUser.email, approve ? 'TASK_APPROVED' : 'TASK_REVISION', task.id, `${currentUser.name} marked "${task.title}" as ${task.status}`)
      saveStore(store)
      return ok(task)
    }

    if (!action && method === 'DELETE') {
      if (!isOrgSuperAdmin && !isManager && !isPlatformAdmin) fail('Permission denied')
      store.tasks = store.tasks.filter(t => !(t.org_id === orgId && t.id === id))
      writeAudit(store, orgId, currentUser.email, 'TASK_DELETE', id, `Deleted task "${task.title}"`)
      saveStore(store)
      return ok({ ok: true })
    }
  }

  // ---- AI / COPILOT ----
  if (path[0] === 'ai') {
    if (path[1] === 'status' && method === 'GET') return ok({ provider: 'static', model: 'scero-local', configured: true })
    if (path[1] === 'sessions' && !path[2] && method === 'GET') {
      const grouped = {}
      store.ai_messages.filter(m => m.org_id === orgId && m.user === currentUser.email).forEach(m => {
        if (!grouped[m.sessionId]) grouped[m.sessionId] = { sessionId: m.sessionId, title: m.text.slice(0, 70), updatedAt: m.createdAt, messages: 0 }
        grouped[m.sessionId].updatedAt = m.createdAt
        grouped[m.sessionId].messages += 1
      })
      return ok(Object.values(grouped).reverse())
    }
    if (path[1] === 'sessions' && path[2] && method === 'GET') {
      return ok(store.ai_messages.filter(m => m.org_id === orgId && m.user === currentUser.email && m.sessionId === path[2]))
    }
    if (path[1] === 'chat' && method === 'POST') {
      const message = String(body.message || '').trim()
      if (!message) fail('Message is required')
      const sessionId = String(body.sessionId || uid())
      const reply = answerFromOrg(store, orgId, message)
      store.ai_messages.push(
        { id: uid(), org_id: orgId, user: currentUser.email, sessionId, role: 'user', text: message, createdAt: now() },
        { id: uid(), org_id: orgId, user: currentUser.email, sessionId, role: 'assistant', text: reply, createdAt: now() }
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
      writeAudit(store, orgId, currentUser.email, 'TRUST_UPDATE', 'trust-center', 'Trust Center updated')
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
      r.decidedBy = currentUser.email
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
      q.answeredBy = currentUser.email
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
        const doc = { id: `PLN-${type}-${uid().slice(0, 6).toUpperCase()}`, org_id: orgId, type, title: body.title || (type === 'DR' ? 'IT Disaster Recovery Plan' : 'Business Continuity Plan'), scope: body.scope || 'Whole organisation', owner: body.owner || currentUser.name, version: 'v0.1', status: 'Draft', rto, rpo, lastTested: null, nextReview: day(365), linkedProcesses: bia.map(b => b.id), sections: fallbackSections(type, body.scope), aiGenerated: false, createdAt: now(), updatedAt: now() }
        store.bcp_plans.push(doc)
        saveStore(store)
        return ok({ ...doc, usedAi: false })
      }
      if (!id && method === 'POST') {
        const type = body.type === 'DR' ? 'DR' : 'BCP'
        const doc = { id: `PLN-${type}-${uid().slice(0, 6).toUpperCase()}`, org_id: orgId, type, title: body.title || `${type} Plan`, scope: body.scope || '', owner: body.owner || currentUser.name, version: 'v0.1', status: 'Draft', rto: num(body.rto, 4), rpo: num(body.rpo, 1), lastTested: null, nextReview: day(365), linkedProcesses: [], sections: fallbackSections(type, body.scope), createdAt: now(), updatedAt: now() }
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
        p.approvedBy = currentUser.name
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
          id: `TTX-${uid().slice(0, 6).toUpperCase()}`, org_id: orgId, title: body.title || `${scenarioType} tabletop`, scenarioType, planId: body.planId || null, facilitator: body.facilitator || currentUser.name,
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
    const emp = { id: `EMP-${String(cur.length + 1).padStart(3, '0')}`, name: body.name, email: body.email, role: body.role || 'Software Engineer', managerId: body.managerId || 'EMP-004', hireDate: today(), org_id: orgId }
    store.employees.push(emp)
    writeAudit(store, orgId, currentUser.email, 'HR_ONBOARD', emp.id, `Onboarding pipeline initiated for ${emp.name}`)
    saveStore(store)
    return ok(emp)
  }
  if (route === '/trainings' && method === 'GET') return ok(store.trainings.filter(x => x.org_id === orgId))
  if (route.startsWith('/trainings/')) {
    const trnRes = await handleTrainingRoute({ route, method, body, store, orgId, currentUser, isAuditor, writeAudit, saveStore, ok, fail })
    if (trnRes !== null) return trnRes
  }
  if (route === '/calendar' && method === 'GET') return ok(store.calendar_controls.filter(x => x.org_id === orgId))
  if (route === '/calendar' && method === 'POST') {
    if (isAuditor) fail('Read-only role')
    const ctrl = { date: body.date, code: body.code, title: body.title, cadence: body.cadence || 'Annual', assignee: body.assignee || 'Unassigned', status: 'Scheduled', org_id: orgId }
    store.calendar_controls.push(ctrl)
    writeAudit(store, orgId, currentUser.email, 'CALENDAR_ADD', body.code, `Scheduled control ${body.title}`)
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
    const audit = writeAudit(store, orgId, currentUser.email, c.enabled ? 'CLAUSE_ENABLE' : 'CLAUSE_DISABLE', `${p.id}/${c.id}`, `${c.enabled ? 'Activated' : 'Carved out'} clause "${c.title}"`)
    saveStore(store)
    return ok({ policy: { ...p, compliance: computePolicyCompliance(p) }, audit })
  }
  if (route === '/controls' && method === 'GET') {
    const policies = store.policies.filter(x => x.org_id === orgId)
    const reqs = store.evidence_requests.filter(x => x.org_id === orgId)
    const controls = []
    policies.forEach(p => p.clauses.forEach(c => {
      ensureClauseReviewFields(c)
      const effectiveStatus = !c.enabled ? 'Carved-Out' : (c.reviewStatus || 'Pending Review')
      controls.push({
        id: c.id,
        policyId: p.id,
        policyTitle: p.title,
        module: p.module,
        title: c.title,
        reqText: c.reqText,
        frameworks: c.fw,
        enabled: c.enabled,
        status: effectiveStatus,
        reviewStatus: c.reviewStatus || 'Pending Review',
        reviewCadence: c.reviewCadence || 'Semi-Annual (6 months)',
        lastReviewedAt: c.lastReviewedAt || null,
        nextReviewDue: c.nextReviewDue || day(180),
        reviewedBy: c.reviewedBy || null,
        reviewNotes: c.reviewNotes || '',
        evidence: genEvidence(c, p.module),
        flags: reqs.filter(r => r.controlId === c.id),
      })
    }))
    return ok(controls)
  }
  if (path[0] === 'controls' && path[2] === 'review' && method === 'POST') {
    if (isAuditor) fail('Read-only: External Auditor cannot certify control reviews')
    const policies = store.policies.filter(x => x.org_id === orgId)
    let found = null, parentPolicy = null
    policies.forEach(p => p.clauses.forEach(c => { if (c.id === path[1]) { found = c; parentPolicy = p } }))
    if (!found || !parentPolicy) fail('Control not found')
    ensureClauseReviewFields(found)
    const allowed = ['Pending Review', 'In Review', 'Passed', 'Needs Evidence']
    const nextStatus = allowed.includes(body.reviewStatus) ? body.reviewStatus : 'Passed'
    found.reviewStatus = nextStatus
    found.reviewCadence = String(body.reviewCadence || found.reviewCadence || 'Semi-Annual (6 months)')
    found.reviewNotes = String(body.reviewNotes ?? found.reviewNotes ?? '').trim()
    if (nextStatus === 'Pending Review') {
      found.lastReviewedAt = null
      found.reviewedBy = null
      found.nextReviewDue = body.nextReviewDue || day(180)
    } else {
      found.lastReviewedAt = today()
      found.reviewedBy = currentUser.name
      found.nextReviewDue = body.nextReviewDue || day(180)
    }
    writeAudit(store, orgId, currentUser.email, 'CONTROL_REVIEW', found.id, `Semi-annual compliance review set ${found.id} (${parentPolicy.module}) to "${nextStatus}" · next review due ${found.nextReviewDue}${found.reviewNotes ? ` · ${found.reviewNotes}` : ''}`)
    saveStore(store)
    return ok({
      control: {
        id: found.id,
        policyId: parentPolicy.id,
        policyTitle: parentPolicy.title,
        module: parentPolicy.module,
        title: found.title,
        reqText: found.reqText,
        frameworks: found.fw,
        enabled: found.enabled,
        status: !found.enabled ? 'Carved-Out' : found.reviewStatus,
        reviewStatus: found.reviewStatus,
        reviewCadence: found.reviewCadence,
        lastReviewedAt: found.lastReviewedAt,
        nextReviewDue: found.nextReviewDue,
        reviewedBy: found.reviewedBy,
        reviewNotes: found.reviewNotes,
        evidence: genEvidence(found, parentPolicy.module),
      },
      policyCompliance: computePolicyCompliance(parentPolicy),
      summary: computeOrgComplianceSummary(store, orgId),
    })
  }
  if (path[0] === 'controls' && path[2] === 'flag' && method === 'POST') {
    const policies = store.policies.filter(x => x.org_id === orgId)
    let found = null, polTitle = ''
    policies.forEach(p => p.clauses.forEach(c => { if (c.id === path[1]) { found = c; polTitle = p.title } }))
    if (!found) fail('Control not found')
    const req = { id: uid(), org_id: orgId, controlId: path[1], controlTitle: found.title, policyTitle: polTitle, requestedBy: currentUser.email, requestedByName: currentUser.name, role, comment: body.comment || '', kind: body.kind || 'Evidence Request', status: 'Open', createdAt: now() }
    store.evidence_requests.unshift(req)
    writeAudit(store, orgId, currentUser.email, 'EVIDENCE_REQUEST', path[1], `${currentUser.name} flagged control & requested evidence`)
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
    return ok(computeOrgComplianceSummary(store, orgId))
  }
  if (path[0] === 'integrations' && path[2] === 'test' && method === 'POST') {
    if (isAuditor) fail('Read-only role')
    const integ = store.integrations.find(x => x.org_id === orgId && x.id === path[1])
    if (!integ) fail('Integration not found')
    const ts = now().replace('T', ' ').slice(0, 16)
    integ.health = integ.status === 'disconnected' ? 'unknown' : 'healthy'
    integ.lastSync = ts
    writeAudit(store, orgId, currentUser.email, 'INTEGRATION_TEST', integ.id, `Connection health check executed against ${integ.name}`)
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
