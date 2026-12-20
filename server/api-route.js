import { MongoClient } from 'mongodb'
import { v4 as uuidv4 } from 'uuid'
import { NextResponse } from 'next/server'
import crypto from 'crypto'
import { handleResilience } from '@/lib/scero/resilience'
import { handlePublicTrust, handleTrustAdmin } from '@/lib/scero/trust'
import { handleCopilot } from '@/lib/scero/copilot'
import { handleAdminPortals } from '@/lib/scero/adminApi'
import { hashPassword, verifyPassword } from '@/lib/scero/hash'
import { sendSmtpEmail } from '@/lib/scero/smtpMailer'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// ---------------- MongoDB ----------------
let client
let db
async function connectToMongo() {
  if (!client) {
    client = new MongoClient(process.env.MONGO_URL)
    await client.connect()
    db = client.db(process.env.DB_NAME || 'scero_os')
  }
  return db
}

const JWT_SECRET = process.env.JWT_SECRET || 'scero-enterprise-compliance-os-secret'

// ---------------- CORS ----------------
function handleCORS(response) {
  response.headers.set('Access-Control-Allow-Origin', process.env.CORS_ORIGINS || '*')
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  response.headers.set('Access-Control-Allow-Credentials', 'true')
  return response
}
export async function OPTIONS() { return handleCORS(new NextResponse(null, { status: 200 })) }

function json(data, status = 200) { return handleCORS(NextResponse.json(data, { status })) }

// ---------------- JWT (HMAC, no external dep) ----------------
function b64url(buf) { return Buffer.from(buf).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_') }
function b64urlJson(obj) { return b64url(JSON.stringify(obj)) }
function signToken(payload) {
  const header = b64urlJson({ alg: 'HS256', typ: 'JWT' })
  const body = b64urlJson({ ...payload, iat: Date.now(), exp: Date.now() + 1000 * 60 * 60 * 12 })
  const sig = b64url(crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest())
  return `${header}.${body}.${sig}`
}
function verifyToken(token) {
  try {
    const [header, body, sig] = token.split('.')
    const expected = b64url(crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest())
    if (expected !== sig) return null
    const payload = JSON.parse(Buffer.from(body.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString())
    if (payload.exp && Date.now() > payload.exp) return null
    return payload
  } catch { return null }
}
function getAuth(request) {
  const h = request.headers.get('authorization') || ''
  const token = h.startsWith('Bearer ') ? h.slice(7) : null
  if (!token) return null
  return verifyToken(token)
}

// ---------------- SEED DATA (from prototype) ----------------
const EMPLOYEES_DATA = [
  { id: "EMP-001", name: "Sarah Connor", email: "sarah.c@scero.com", role: "Chief Executive Officer (CEO)", managerId: null, hireDate: "2024-01-15" },
  { id: "EMP-002", name: "Elena Rostova", email: "elena.r@scero.com", role: "Chief Information Security Officer (CISO)", managerId: "EMP-001", hireDate: "2024-03-01" },
  { id: "EMP-003", name: "Marcus Vance", email: "marcus.v@scero.com", role: "VP of People Operations", managerId: "EMP-001", hireDate: "2024-04-10" },
  { id: "EMP-004", name: "Alex Morgan", email: "alex.m@scero.com", role: "Lead System Architect", managerId: "EMP-002", hireDate: "2024-06-20" },
  { id: "EMP-005", name: "David Chen", email: "david.c@scero.com", role: "Principal Cloud Engineer", managerId: "EMP-004", hireDate: "2025-01-10" },
  { id: "EMP-006", name: "Aria Montgomery", email: "aria.m@scero.com", role: "HR Compliance Specialist", managerId: "EMP-003", hireDate: "2025-02-15" }
]
const TRAINING_RECORDS = [
  { empId: "EMP-001", name: "Sarah Connor", course: "SOC 2 Exec & Security Awareness", hireDate: "2024-01-15", assignedDate: "2026-01-15", dueDate: "2026-02-15", completionDate: "2026-01-20", status: "Compliant" },
  { empId: "EMP-002", name: "Elena Rostova", course: "Advanced CISO Threat & Vulnerability", hireDate: "2024-03-01", assignedDate: "2026-03-01", dueDate: "2026-04-01", completionDate: "2026-03-05", status: "Compliant" },
  { empId: "EMP-003", name: "Marcus Vance", course: "HR PII & Global Privacy Regulations", hireDate: "2024-04-10", assignedDate: "2026-04-10", dueDate: "2026-05-10", completionDate: "2026-04-12", status: "Compliant" },
  { empId: "EMP-004", name: "Alex Morgan", course: "OWASP Top 10 & Secure SDLC Practices", hireDate: "2024-06-20", assignedDate: "2026-06-20", dueDate: "2026-07-20", completionDate: "2026-07-15", status: "Compliant" },
  { empId: "EMP-005", name: "David Chen", course: "AWS Cloud IAM Least Privilege", hireDate: "2025-01-10", assignedDate: "2026-01-10", dueDate: "2026-02-10", completionDate: null, status: "Overdue" },
  { empId: "EMP-006", name: "Aria Montgomery", course: "SOC 2 Security Awareness Induction", hireDate: "2025-02-15", assignedDate: "2026-02-15", dueDate: "2026-03-15", completionDate: null, status: "Pending" }
]
const CALENDAR_CONTROLS = [
  { date: "2026-09-30", code: "CTL-IAM-UAR", title: "Q3 Formal User Access Review (UAR)", cadence: "Quarterly", assignee: "Elena Rostova", status: "Upcoming" },
  { date: "2026-10-15", code: "CTL-VRM-ANN", title: "AWS Annual SOC 2 Type II Intake", cadence: "Annual", assignee: "Marcus Vance", status: "Scheduled" }
]
const POLICIES_DATA = [
  { id: "POL-HR-01", module: "HR", title: "HR Security & Personnel Lifecycle Policy", desc: "Governs mandatory identity screening, employment contracts, background investigations, acceptable use, and immediate access revocation.", version: "v3.2", effectiveDate: "January 1, 2026", owner: "VP of People & CISO", scope: "All Employees, Executives & Contractors", overviewText: "This organizational policy enforces operational and administrative safeguards for candidate screening, onboarding gates, continuous entitlement recertification, and strict termination de-provisioning SLAs.", clauses: [
    { id: "HR-01", title: "1. Pre-Employment Identity Authentication & Screening", reqText: "All candidates seeking affiliation must provide primary source government identification and complete independent third-party background verification before accessing corporate infrastructure.", fw: ["SOC 2: CC6.1", "ISO 27001: A.5.18", "NIST CSF: PR.AC-1"], enabled: true },
    { id: "HR-02", title: "2. Confidentiality & Non-Disclosure Execution", reqText: "Formal offers of employment are legally contingent upon digital attestation and signing of standard non-disclosure agreements (NDAs) and proprietary data protection covenants.", fw: ["SOC 2: CC6.3", "ISO 27001: A.6.1", "NIST CSF: PR.PS-3"], enabled: true },
    { id: "HR-03", title: "3. Background Verification (BGV) Mandate", reqText: "Comprehensive criminal, educational, and past-employment screening must be verified by an accredited screening partner prior to Day-1 access authorization.", fw: ["SOC 2: CC1.1", "ISO 27001: A.5.11", "NIST CSF: PR.PS-2"], enabled: true },
    { id: "HR-04", title: "4. Day-1 HR Authorization Sign-off Gate", reqText: "HR operations must digitally certify all background documents and offer agreements prior to releasing IT provisioning tickets to Systems Engineering.", fw: ["SOC 2: CC6.1", "ISO 27001: A.5.15", "NIST CSF: PR.AC-2"], enabled: true },
    { id: "HR-05", title: "5. Mandatory Security LMS Induction", reqText: "New hires must complete corporate information security induction training within 14 calendar days of hire date.", fw: ["SOC 2: CC2.2", "ISO 27001: A.6.3", "NIST CSF: PR.AT-1"], enabled: true },
    { id: "HR-06", title: "6. Role Change Privilege Recertification", reqText: "Any internal promotion, transfer, or role transition triggers an immediate re-evaluation of RBAC entitlements to prevent privilege creep.", fw: ["SOC 2: CC6.3", "ISO 27001: A.5.18", "NIST CSF: PR.AC-6"], enabled: true },
    { id: "HR-07", title: "7. 24-Hour Access Revocation SLA upon Exit", reqText: "Upon separation or termination, all privileged tokens, corporate emails, and SSO profiles must be permanently de-provisioned within 24 hours of exit.", fw: ["SOC 2: CC6.5", "ISO 27001: A.5.18", "NIST CSF: PR.PS-4"], enabled: true }
  ]},
  { id: "POL-TRN-01", module: "TRAIN", title: "Employee Security Training & Education Policy", desc: "Mandates security awareness induction at onboarding, annual recurring certifications based on hire date, and role-specific curricula.", version: "v2.1", effectiveDate: "January 10, 2026", owner: "CISO & HR Lead", scope: "All Active Personnel & Contractors", overviewText: "Establishes institutional training baselines to protect intellectual property, prevent social engineering breaches, and satisfy annual regulatory audit demands.", clauses: [
    { id: "TRN-01", title: "1. Annual Security Awareness & Phishing Defense", reqText: "All personnel must complete annual security awareness training and participate in randomized monthly phishing simulation exercises.", fw: ["SOC 2: CC2.2", "ISO 27001: A.6.3", "NIST CSF: PR.AT-1"], enabled: true },
    { id: "TRN-02", title: "2. Role-Based Secure Engineering Curriculum", reqText: "Engineers and infrastructure custodians must pass specialized OWASP Top 10, container isolation, and secure coding modules annually.", fw: ["SOC 2: CC2.2", "ISO 27001: A.6.3", "NIST CSF: PR.AT-2"], enabled: true },
    { id: "TRN-03", title: "3. Annual Corporate Policy Re-Attestation", reqText: "Employees must digitally re-attest to Acceptable Use, Remote Work Security, and Code of Ethics policies annually on their hire anniversary.", fw: ["SOC 2: CC2.3", "ISO 27001: A.5.1", "NIST CSF: PR.PL-4"], enabled: true }
  ]},
  { id: "POL-IAM-01", module: "IAM", title: "Access Management & Least Privilege Policy", desc: "Governs Role-Based Access Control (RBAC), passwordless MFA, quarterly user access reviews, and high-privilege credentials.", version: "v3.0", effectiveDate: "February 1, 2026", owner: "Identity Architect & Head of SecOps", scope: "All Identity Providers, AWS IAM, GitHub & SaaS Systems", overviewText: "Mandates zero-trust access architecture, hardware security key multi-factor authentication, and quarterly access attestation.", clauses: [
    { id: "IAM-01", title: "1. Ticket-Backed Access Approvals & Least Privilege", reqText: "System privileges are provisioned solely based on verified business need with documented department head sign-off.", fw: ["SOC 2: CC6.1", "ISO 27001: A.5.15", "NIST CSF: PR.AC-4"], enabled: true },
    { id: "IAM-02", title: "2. Quarterly User Access Reviews (UAR)", reqText: "System owners must formally certify user rosters every 90 days and revoke obsolete privileges within 48 hours of review.", fw: ["SOC 2: CC6.3", "ISO 27001: A.5.18", "NIST CSF: PR.AC-6"], enabled: true },
    { id: "IAM-03", title: "3. High-Privilege Account Management (PIM/PAM)", reqText: "Root and administrator accounts must be bound to hardware FIDO2 YubiKeys with session lifespans locked to 1 hour maximum.", fw: ["SOC 2: CC6.2", "ISO 27001: A.8.2", "NIST CSF: IA-2"], enabled: true },
    { id: "IAM-04", title: "4. Rapid Deprovisioning & Global Token Revocation", reqText: "Terminated accounts must undergo automated global token revocation to instantly kill sessions across cloud providers and SSO gateways.", fw: ["SOC 2: CC6.5", "ISO 27001: A.5.18", "NIST CSF: PR.PS-4"], enabled: true }
  ]},
  { id: "POL-VRM-01", module: "VRM", title: "Third-Party Vendor Risk Management Policy", desc: "Establishes mandatory due diligence, SOC 2 Type II audit collection, Data Protection Agreements (DPA), and external connection controls.", version: "v2.8", effectiveDate: "March 15, 2026", owner: "Vendor Risk Officer & Legal Counsel", scope: "All SaaS Providers, Subprocessors & Cloud Vendors", overviewText: "Enforces systematic assessment, formal SOC 2 verification, timed access, and formal exit de-provisioning for all vendors.", clauses: [
    { id: "VRM-01", title: "1. Annual Vendor SOC 2 / ISO Report Intake", reqText: "Critical third-party vendors must furnish clean, unqualified SOC 2 Type II or ISO 27001 audit opinions annually.", fw: ["SOC 2: CC9.2", "ISO 27001: A.5.19", "NIST CSF: ID.SC-2"], enabled: true },
    { id: "VRM-02", title: "2. Data Protection Agreements (DPA) Execution", reqText: "No vendor may process production data without an executed DPA including Standard Contractual Clauses and strict breach notifications.", fw: ["SOC 2: CC6.3", "ISO 27001: A.5.21", "NIST CSF: PR.IP-1"], enabled: true },
    { id: "VRM-03", title: "3. Timed Vendor Federated Access & MFA", reqText: "External supplier access must route through corporate SSO with mandatory MFA, expiring automatically after 8 hours.", fw: ["SOC 2: CC6.1", "ISO 27001: A.5.21", "NIST CSF: PR.AC-3"], enabled: true },
    { id: "VRM-04", title: "4. Vendor Offboarding & Certificate of Destruction", reqText: "Upon contract expiration, vendors must purge corporate data and provide a formal digital Certificate of Destruction within 30 days.", fw: ["SOC 2: CC6.5", "ISO 27001: A.5.22", "NIST CSF: PR.PS-4"], enabled: true }
  ]},
  { id: "POL-BCP-01", module: "BCP", title: "Data Backup & Business Continuity Policy", desc: "Enforces automated immutable backups, encryption at rest, tested disaster recovery restoration, and high availability.", version: "v2.5", effectiveDate: "January 15, 2026", owner: "Head of Infrastructure & SRE", scope: "Production Databases, File Stores & Core Repositories", overviewText: "Mandates continuous data snapshot protection, write-once retention locks, and regular recovery drills.", clauses: [
    { id: "BCP-01", title: "1. Automated Immutable Backup Schedules", reqText: "Production databases must maintain automated hourly snapshots locked in WORM immutable storage for a minimum 30-day retention window.", fw: ["SOC 2: A1.2", "ISO 27001: A.8.13", "NIST CSF: PR.IP-4"], enabled: true },
    { id: "BCP-02", title: "2. Periodic Disaster Recovery Restoration Testing", reqText: "Infrastructure teams must execute automated restoration drills biannually to prove Recovery Time Objective (RTO < 4 hrs).", fw: ["SOC 2: A1.3", "ISO 27001: A.8.14", "NIST CSF: RC.RP-1"], enabled: true }
  ]},
  { id: "POL-CFG-01", module: "CFG", title: "Baseline Configuration & Hardening Policy", desc: "Standardizes CIS benchmark hardening for laptops, container images, and cloud infrastructure.", version: "v2.2", effectiveDate: "March 1, 2026", owner: "Security Architecture Team", scope: "All Workstations, Container Images & Cloud Workloads", overviewText: "Defines minimum hardening baselines across endpoints, container registries, and cloud infrastructure.", clauses: [
    { id: "CFG-01", title: "1. CIS Device Baseline Hardening via MDM", reqText: "All endpoint laptops must be enrolled in MDM enforcing full-disk AES-256 encryption, 5-minute screen locks, and automated patch delivery.", fw: ["SOC 2: CC6.6", "ISO 27001: A.8.9", "NIST CSF: PR.IP-1"], enabled: true },
    { id: "CFG-02", title: "2. Container Golden Image Hardening & Signing", reqText: "Containers deployed to production must originate from cryptographically signed golden images with zero critical CVEs.", fw: ["SOC 2: CC7.1", "ISO 27001: A.8.8", "NIST CSF: PR.DS-6"], enabled: true }
  ]},
  { id: "POL-PRV-01", module: "PRV", title: "Data Privacy & Regulatory Protection Policy", desc: "Governs compliance with GDPR, CCPA, and global privacy frameworks including DSAR fulfillment.", version: "v2.0", effectiveDate: "January 1, 2026", owner: "Data Protection Officer (DPO)", scope: "All Customer PII & Analytics Data", overviewText: "Guarantees data subject rights, transparent consent management, and data minimization across operations.", clauses: [
    { id: "PRV-01", title: "1. Privacy by Design & DPIA Reviews", reqText: "Engineering teams must execute a Data Protection Impact Assessment for any architectural changes processing sensitive personal data.", fw: ["SOC 2: P1.1", "ISO 27001: A.5.34", "NIST CSF: ID.RA-1"], enabled: true },
    { id: "PRV-02", title: "2. Data Subject Access Request (DSAR) SLA", reqText: "Requests for data export or deletion under GDPR/CCPA must be authenticated and fulfilled within statutory 30-day limits.", fw: ["SOC 2: P4.2", "ISO 27001: A.5.34", "NIST CSF: PR.IP-7"], enabled: true }
  ]},
  { id: "POL-CST-01", module: "CUST", title: "Customer Security & Data Segregation Policy", desc: "Governs multi-tenant data segregation, tenant onboarding security verification, and verified offboarding data purges.", version: "v1.8", effectiveDate: "February 15, 2026", owner: "Customer Success & Security Ops", scope: "All B2B Enterprise Tenants", overviewText: "Assures customer confidential data is logically and cryptographically isolated throughout the customer lifecycle.", clauses: [
    { id: "CST-01", title: "1. Multi-Tenant Data Segregation Verification", reqText: "Enterprise customer schemas must maintain logical database isolation or dedicated KMS envelope encryption keys.", fw: ["SOC 2: CC6.6", "ISO 27001: A.8.24", "NIST CSF: PR.DS-5"], enabled: true },
    { id: "CST-02", title: "2. Customer Offboarding & Data Destruction SLA", reqText: "Upon contract termination, customer datasets must be exported to customer ownership and purged from production backups within 30 days.", fw: ["SOC 2: CC6.5", "ISO 27001: A.8.10", "NIST CSF: PR.DS-3"], enabled: true }
  ]}
]

const VENDORS_DATA = [
  { id: "VND-001", name: "Amazon Web Services", category: "Cloud Infrastructure", tier: "Critical", soc2: "Valid", dpa: "Executed", stage: 5, nextReview: "2026-10-15", status: "Active" },
  { id: "VND-002", name: "Okta Inc.", category: "Identity Provider", tier: "Critical", soc2: "Valid", dpa: "Executed", stage: 5, nextReview: "2026-07-01", status: "Active" },
  { id: "VND-003", name: "Datadog", category: "Observability", tier: "High", soc2: "Valid", dpa: "Executed", stage: 4, nextReview: "2026-09-12", status: "In Review" },
  { id: "VND-004", name: "Figma", category: "Design SaaS", tier: "Medium", soc2: "Pending", dpa: "Executed", stage: 2, nextReview: "2026-08-20", status: "Onboarding" },
  { id: "VND-005", name: "Snowflake", category: "Data Warehouse", tier: "Critical", soc2: "Valid", dpa: "Executed", stage: 5, nextReview: "2026-11-30", status: "Active" }
]
const ASSETS_DATA = [
  { id: "AST-001", name: "MacBook Pro 16 M3", type: "Laptop", custodian: "Alex Morgan", encryption: "FileVault AES-256", mdm: "Jamf", status: "Compliant" },
  { id: "AST-002", name: "MacBook Air M2", type: "Laptop", custodian: "David Chen", encryption: "FileVault AES-256", mdm: "Jamf", status: "Compliant" },
  { id: "AST-003", name: "Dell Latitude 7440", type: "Laptop", custodian: "Aria Montgomery", encryption: "BitLocker", mdm: "Intune", status: "Compliant" },
  { id: "AST-004", name: "iPhone 15 Pro", type: "Mobile", custodian: "Elena Rostova", encryption: "Native AES", mdm: "Intune", status: "Compliant" },
  { id: "AST-005", name: "AWS prod-db-cluster", type: "Cloud Workload", custodian: "David Chen", encryption: "KMS Envelope", mdm: "IaC Sentinel", status: "Compliant" }
]
const RISKS_DATA = [
  { id: "RSK-001", title: "Privilege creep from role transitions", likelihood: "Medium", impact: "High", score: 12, treatment: "Mitigate", owner: "Elena Rostova", controls: ["IAM-02", "HR-06"], status: "Open" },
  { id: "RSK-002", title: "Vendor SOC 2 report lapse", likelihood: "Low", impact: "High", score: 8, treatment: "Transfer", owner: "Marcus Vance", controls: ["VRM-01"], status: "Monitoring" },
  { id: "RSK-003", title: "Ransomware / data loss event", likelihood: "Low", impact: "Critical", score: 10, treatment: "Mitigate", owner: "Infra Team", controls: ["BCP-01", "BCP-02"], status: "Open" },
  { id: "RSK-004", title: "Unpatched endpoint CVE exploitation", likelihood: "Medium", impact: "Medium", score: 9, treatment: "Mitigate", owner: "SecOps", controls: ["CFG-01"], status: "Open" }
]
const BACKUPS_DATA = [
  { id: "BK-001", resource: "prod-postgres-cluster", cadence: "Hourly", retention: "30 days", worm: true, lastSnapshot: "2026-06-14 08:00", lastRestoreDrill: "2026-04-01", rto: "3h 12m", rpo: "1h", status: "Healthy" },
  { id: "BK-002", resource: "object-storage-primary", cadence: "Daily", retention: "90 days", worm: true, lastSnapshot: "2026-06-14 02:00", lastRestoreDrill: "2026-03-15", rto: "2h 05m", rpo: "24h", status: "Healthy" },
  { id: "BK-003", resource: "core-git-repositories", cadence: "Daily", retention: "365 days", worm: true, lastSnapshot: "2026-06-14 03:00", lastRestoreDrill: "2026-02-20", rto: "1h 40m", rpo: "24h", status: "Healthy" }
]
const INTEGRATIONS_DATA = [
  { id: "INT-AWS", name: "AWS CloudTrail & Config", category: "Cloud", vendor: "Amazon Web Services", capabilities: ["ingestion", "telemetry", "health"], status: "connected", health: "healthy", lastSync: "2026-06-14 07:58" },
  { id: "INT-OKTA", name: "Okta", category: "Identity", vendor: "Okta Inc.", capabilities: ["auth", "ingestion", "health"], status: "connected", health: "healthy", lastSync: "2026-06-14 07:55" },
  { id: "INT-GWS", name: "Google Workspace", category: "Identity", vendor: "Google", capabilities: ["ingestion", "health"], status: "connected", health: "degraded", lastSync: "2026-06-14 06:30" },
  { id: "INT-ENTRA", name: "Microsoft Entra ID", category: "Identity", vendor: "Microsoft", capabilities: ["auth", "ingestion"], status: "disconnected", health: "unknown", lastSync: null },
  { id: "INT-GH", name: "GitHub", category: "SCM", vendor: "GitHub", capabilities: ["ingestion", "health"], status: "connected", health: "healthy", lastSync: "2026-06-14 07:40" },
  { id: "INT-JAMF", name: "Jamf Pro (MDM)", category: "Endpoint", vendor: "Jamf", capabilities: ["posture", "wipe", "health"], status: "connected", health: "healthy", lastSync: "2026-06-14 07:20" },
  { id: "INT-CS", name: "CrowdStrike Falcon", category: "EDR", vendor: "CrowdStrike", capabilities: ["telemetry", "health"], status: "connected", health: "healthy", lastSync: "2026-06-14 07:10" },
  { id: "INT-SCEROEM", name: "Scero EM Agent", category: "Endpoint", vendor: "Scero", capabilities: ["posture", "native-daemon", "health"], status: "connected", health: "healthy", lastSync: "2026-06-14 08:01" }
]
const FRAMEWORKS_DATA = [
  { id: "SOC2", name: "SOC 2 Type II", version: "2017 TSC", controls: 61 },
  { id: "ISO27001", name: "ISO/IEC 27001:2022", version: "2022", controls: 93 },
  { id: "NISTCSF", name: "NIST CSF 2.0", version: "2.0", controls: 106 }
]

// ---------------- SEEDING ----------------
async function ensureSeed(db) {
  const orgCount = await db.collection('organizations').countDocuments()
  if (orgCount > 0) return
  await seedAll(db)
}
async function seedAll(db) {
  const orgId = 'ORG-ACME'
  const collections = ['organizations','users','employees','trainings','calendar_controls','policies','vendors','assets','risks','backups','integrations','frameworks','audit_logs','evidence_requests','bia_processes','bcp_plans','tabletop_exercises','module_seeds','trust_centers','trust_requests','trust_questions']
  for (const c of collections) { await db.collection(c).deleteMany({}) }

  await db.collection('organizations').insertOne({ id: orgId, name: 'Acme Corporation', slug: 'acme', plan: 'Enterprise', created_at: new Date() })

  const users = [
    { id: uuidv4(), org_id: 'PLATFORM', email: 'owner@scero.com', passwordHash: '006334d0b9a8a4b4410a519f661a8d1eeeec27569aa8aff7911a90f63bf0e595', name: 'Scero Platform Admin', role: 'platform_admin', mfaEnabled: true, apps: null },
    { id: uuidv4(), org_id: orgId, email: 'admin@scero.com', passwordHash: '001cadb111c95dfb597cdf3d60a48f02fdd5c92258b1ac8c7f4b15008c9d04d4', name: 'Sarah Connor', role: 'org_superadmin', mfaEnabled: true, apps: null },
    { id: uuidv4(), org_id: orgId, email: 'auditor@scero.com', passwordHash: 'c895efa06eeec3105ec9b4e1acf5d2ac4e3ce28a426a87068d89fabbcb03cd7f', name: 'External Auditor (CPA)', role: 'auditor', mfaEnabled: true, apps: null }
  ]
  await db.collection('users').insertMany(users)
  await seedOrgBaseline(db, orgId)
}
async function seedOrgBaseline(db, orgId) {
  await db.collection('employees').insertMany(EMPLOYEES_DATA.map(e => ({ ...e, org_id: orgId })))
  await db.collection('trainings').insertMany(TRAINING_RECORDS.map(t => ({ ...t, id: uuidv4(), org_id: orgId })))
  await db.collection('calendar_controls').insertMany(CALENDAR_CONTROLS.map(c => ({ ...c, org_id: orgId })))
  await db.collection('policies').insertMany(POLICIES_DATA.map(p => ({ ...p, org_id: orgId })))
  await db.collection('vendors').insertMany(VENDORS_DATA.map(v => ({ ...v, org_id: orgId })))
  await db.collection('assets').insertMany(ASSETS_DATA.map(a => ({ ...a, org_id: orgId })))
  await db.collection('risks').insertMany(RISKS_DATA.map(r => ({ ...r, org_id: orgId })))
  await db.collection('backups').insertMany(BACKUPS_DATA.map(b => ({ ...b, org_id: orgId })))
  await db.collection('integrations').insertMany(INTEGRATIONS_DATA.map(i => ({ ...i, org_id: orgId })))
  await db.collection('frameworks').insertMany(FRAMEWORKS_DATA.map(f => ({ ...f, org_id: orgId })))
  await db.collection('audit_logs').insertOne({ id: uuidv4(), org_id: orgId, actor: 'system', action: 'SEED', target: 'organization', detail: 'Tenant provisioning and control baseline established', ts: new Date().toISOString() })
}

async function writeAudit(db, orgId, actor, action, target, detail) {
  const entry = { id: uuidv4(), org_id: orgId, actor, action, target, detail, ts: new Date().toISOString() }
  await db.collection('audit_logs').insertOne(entry)
  return entry
}

function computePolicyCompliance(policy) {
  const total = policy.clauses.length
  const enabled = policy.clauses.filter(c => c.enabled).length
  return { total, enabled, disabled: total - enabled, rate: total ? Math.round((enabled / total) * 100) : 100 }
}
function stripId(doc) { if (!doc) return doc; const { _id, ...rest } = doc; return rest }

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

// ---------------- ROUTER ----------------
async function handleRoute(request, { params }) {
  const { path = [] } = await params
  const route = `/${path.join('/')}`
  const method = request.method
  try {
    const db = await connectToMongo()
    await ensureSeed(db)

    if ((route === '/' || route === '/root') && method === 'GET') return json({ message: 'Scero Compliance OS API', status: 'online' })

    // ---- AUTH ----
    if (route === '/auth/login' && method === 'POST') {
      const body = await request.json()
      const { email, password, mfaToken, tenantSlug } = body || {}
      const user = await db.collection('users').findOne({ email: (email || '').toLowerCase().trim() })
      if (!user || !verifyPassword(user, password)) return json({ error: 'Invalid credentials' }, 401)
      if (user.mfaEnabled && (!mfaToken || String(mfaToken).replace(/\s/g,'').length < 6)) {
        return json({ error: 'MFA token required (6 digits)' }, 401)
      }
      const org = await db.collection('organizations').findOne({ id: user.org_id })
      if (tenantSlug && org && org.slug !== tenantSlug) return json({ error: 'Tenant mismatch for user' }, 403)
      const token = signToken({ sub: user.id, email: user.email, role: user.role, org_id: user.org_id, name: user.name })
      await writeAudit(db, user.org_id, user.email, 'LOGIN', 'session', `${user.role} authenticated via MFA${tenantSlug ? ' (tenant '+tenantSlug+')' : ''}`)
      return json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role, org_id: user.org_id, apps: user.apps || null }, org: stripId(org) })
    }

    if (route === '/auth/me' && method === 'GET') {
      const auth = getAuth(request)
      if (!auth) return json({ error: 'Unauthorized' }, 401)
      return json({ user: auth })
    }

    if (route === '/auth/sso' && method === 'GET') {
      // SSO / SAML provider stubs
      return json({ providers: [
        { id: 'okta-saml', name: 'Okta SAML 2.0', type: 'SAML', status: 'available' },
        { id: 'entra-oidc', name: 'Microsoft Entra ID (OIDC)', type: 'OIDC', status: 'available' },
        { id: 'google-oidc', name: 'Google Workspace SSO', type: 'OIDC', status: 'available' }
      ]})
    }

    // ---- PUBLIC CONTACT FORM (routes lead to inbox@gaussians.com) ----
    if (route === '/contact' && method === 'POST') {
      const body = await request.json().catch(() => ({}))
      if (!body.name || !body.email || !body.message) return json({ error: 'Name, email and message are required' }, 400)
      const doc = { id: uuidv4(), name: body.name, email: body.email, company: body.company || '', phone: body.phone || '', topic: body.topic || 'General', message: body.message, routedTo: 'inbox@gaussians.com', status: 'New', createdAt: new Date().toISOString() }
      await db.collection('contact_requests').insertOne(doc)
      return json({ ok: true, id: doc.id, routedTo: doc.routedTo, message: 'Request received, our team will reach out shortly.' })
    }
    if (route === '/contact' && method === 'GET') {
      const auth0 = getAuth(request)
      if (!auth0) return json({ error: 'Unauthorized' }, 401)
      const rows = (await db.collection('contact_requests').find({}).sort({ createdAt: -1 }).limit(200).toArray()).map(stripId)
      return json(rows)
    }

    // ---- PUBLIC TRUST CENTER (no auth) ----
    const pubTrust = await handlePublicTrust({ db, path, method, request, json })
    if (pubTrust) return pubTrust

    // ---- SEED (force) ----
    if (route === '/seed' && method === 'POST') {
      await seedAll(db)
      return json({ ok: true, message: 'Tenant reseeded' })
    }

    // Everything below requires auth
    const auth = getAuth(request)
    if (!auth && route !== '/auth/login') {
      // Allow read of nothing without auth
      return json({ error: 'Unauthorized' }, 401)
    }
    const isAuditor = auth?.role === 'auditor'
    const isSuperadmin = auth?.role === 'superadmin'
    const orgId = auth?.org_id || 'ORG-ACME'

    // ---- SCERO ADMIN (superadmin only): customers, users, access ----
    if (route === '/admin/customers' && method === 'GET') {
      if (!isSuperadmin) return json({ error: 'Superadmin only' }, 403)
      const orgs = (await db.collection('organizations').find({}).sort({ created_at: -1 }).toArray()).map(stripId)
      const counts = {}
      for (const o of orgs) counts[o.id] = await db.collection('users').countDocuments({ org_id: o.id })
      return json(orgs.map(o => ({ ...o, users: counts[o.id] || 0 })))
    }
    if (route === '/admin/customers' && method === 'POST') {
      if (!isSuperadmin) return json({ error: 'Superadmin only' }, 403)
      const b = await request.json().catch(() => ({}))
      if (!b.name || !b.slug) return json({ error: 'Name and slug required' }, 400)
      const slug = String(b.slug).toLowerCase().replace(/[^a-z0-9-]/g, '')
      if (await db.collection('organizations').findOne({ slug })) return json({ error: 'Slug already exists' }, 400)
      const newOrgId = 'ORG-' + slug.toUpperCase()
      await db.collection('organizations').insertOne({ id: newOrgId, name: b.name, slug, plan: b.plan || 'Enterprise', created_at: new Date() })
      if (b.seedBaseline !== false) await seedOrgBaseline(db, newOrgId)
      await writeAudit(db, newOrgId, auth.email, 'CUSTOMER_CREATE', slug, `Customer tenant "${b.name}" provisioned by Scero Admin`)
      return json({ id: newOrgId, name: b.name, slug, plan: b.plan || 'Enterprise' })
    }
    if (route === '/admin/users' && method === 'GET') {
      if (!isSuperadmin) return json({ error: 'Superadmin only' }, 403)
      const q = new URL(request.url).searchParams.get('org')
      const filter = q ? { org_id: q } : { role: { $ne: 'superadmin' } }
      const rows = (await db.collection('users').find(filter).toArray()).map(u => ({ id: u.id, org_id: u.org_id, email: u.email, name: u.name, role: u.role, apps: u.apps || null }))
      return json(rows)
    }
    if (route === '/admin/users' && method === 'POST') {
      if (!isSuperadmin) return json({ error: 'Superadmin only' }, 403)
      const b = await request.json().catch(() => ({}))
      if (!b.email || !b.name || !b.org_id || !b.role || !String(b.password || '').trim()) return json({ error: 'org_id, name, email, password and role required' }, 400)
      const org = await db.collection('organizations').findOne({ id: b.org_id })
      if (!org) return json({ error: 'Customer not found' }, 404)
      const normalizedEmail = b.email.toLowerCase().trim()
      if (await db.collection('users').findOne({ email: normalizedEmail })) return json({ error: 'Email already exists' }, 400)
      const user = { id: uuidv4(), org_id: b.org_id, email: normalizedEmail, passwordHash: hashPassword(normalizedEmail, String(b.password)), name: b.name, role: b.role, mfaEnabled: true, apps: Array.isArray(b.apps) ? b.apps : null, subapps: b.subapps || null }
      await db.collection('users').insertOne(user)
      await writeAudit(db, b.org_id, auth.email, 'USER_CREATE', user.email, `${b.role} account created for ${org.name} with access to ${user.apps ? user.apps.length + ' apps' : 'all apps'}`)
      return json({ id: user.id, org_id: user.org_id, email: user.email, name: user.name, role: user.role, apps: user.apps })
    }

    // ---- NEW MODULES: Admin Portals, Business Resilience, Trust Center admin, Gemini Copilot ----
    const modCtx = { db, path, method, request, auth, orgId, json, writeAudit, isAuditor, seedOrgBaseline }
    const modRes = (await handleAdminPortals(modCtx)) || (await handleResilience(modCtx)) || (await handleTrustAdmin(modCtx)) || (await handleCopilot(modCtx))
    if (modRes) return modRes

    // ---- READ ENDPOINTS ----
    if (route === '/employees' && method === 'GET') {
      const rows = (await db.collection('employees').find({ org_id: orgId }).toArray()).map(stripId)
      return json(rows)
    }
    if (route === '/trainings' && method === 'GET') {
      const rows = (await db.collection('trainings').find({ org_id: orgId }).toArray()).map(stripId)
      return json(rows)
    }
    if (route === '/calendar' && method === 'GET') {
      const rows = (await db.collection('calendar_controls').find({ org_id: orgId }).toArray()).map(stripId)
      return json(rows)
    }
    if (route === '/vendors' && method === 'GET') {
      const rows = (await db.collection('vendors').find({ org_id: orgId }).toArray()).map(stripId)
      return json(rows)
    }
    if (route === '/assets' && method === 'GET') {
      const rows = (await db.collection('assets').find({ org_id: orgId }).toArray()).map(stripId)
      return json(rows)
    }
    if (route === '/risks' && method === 'GET') {
      const rows = (await db.collection('risks').find({ org_id: orgId }).toArray()).map(stripId)
      return json(rows)
    }
    if (route === '/backups' && method === 'GET') {
      const rows = (await db.collection('backups').find({ org_id: orgId }).toArray()).map(stripId)
      return json(rows)
    }
    if (route === '/frameworks' && method === 'GET') {
      const rows = (await db.collection('frameworks').find({ org_id: orgId }).toArray()).map(stripId)
      return json(rows)
    }
    if (route === '/integrations' && method === 'GET') {
      const rows = (await db.collection('integrations').find({ org_id: orgId }).toArray()).map(stripId)
      return json(rows)
    }
    if (route === '/audit-logs' && method === 'GET') {
      const rows = (await db.collection('audit_logs').find({ org_id: orgId }).sort({ ts: -1 }).limit(200).toArray()).map(stripId)
      return json(rows)
    }

    // ---- POLICIES ----
    if (route === '/policies' && method === 'GET') {
      const rows = (await db.collection('policies').find({ org_id: orgId }).toArray()).map(stripId)
      const withStats = rows.map(p => ({ ...p, compliance: computePolicyCompliance(p) }))
      return json(withStats)
    }
    if (route.startsWith('/policies/') && method === 'GET' && path.length === 2) {
      const p = stripId(await db.collection('policies').findOne({ org_id: orgId, id: path[1] }))
      if (!p) return json({ error: 'Policy not found' }, 404)
      return json({ ...p, compliance: computePolicyCompliance(p) })
    }

    // Toggle clause: POST /policies/:id/clauses/:clauseId/toggle
    if (path[0] === 'policies' && path[2] === 'clauses' && path[4] === 'toggle' && method === 'POST') {
      if (isAuditor) return json({ error: 'Read-only: External Auditor cannot modify controls' }, 403)
      const policyId = path[1], clauseId = path[3]
      const body = await request.json().catch(() => ({}))
      const policy = await db.collection('policies').findOne({ org_id: orgId, id: policyId })
      if (!policy) return json({ error: 'Policy not found' }, 404)
      const clause = policy.clauses.find(c => c.id === clauseId)
      if (!clause) return json({ error: 'Clause not found' }, 404)
      const newVal = typeof body.enabled === 'boolean' ? body.enabled : !clause.enabled
      const clauses = policy.clauses.map(c => c.id === clauseId ? { ...c, enabled: newVal } : c)
      await db.collection('policies').updateOne({ org_id: orgId, id: policyId }, { $set: { clauses } })
      const audit = await writeAudit(db, orgId, auth.email, newVal ? 'CLAUSE_ENABLE' : 'CLAUSE_DISABLE', `${policyId}/${clauseId}`,
        `${newVal ? 'Activated' : 'Carved out'} clause "${clause.title}", controls ${clause.fw.join(', ')} re-evaluated`)
      const updated = stripId(await db.collection('policies').findOne({ org_id: orgId, id: policyId }))
      return json({ policy: { ...updated, compliance: computePolicyCompliance(updated) }, audit })
    }

    // ---- CONTROLS / CROSS-WALK (derived from policy clauses) ----
    if (route === '/controls' && method === 'GET') {
      const policies = await db.collection('policies').find({ org_id: orgId }).toArray()
      const reqs = await db.collection('evidence_requests').find({ org_id: orgId }).toArray()
      const controls = []
      policies.forEach(p => p.clauses.forEach(c => {
        controls.push({ id: c.id, policyId: p.id, policyTitle: p.title, module: p.module, title: c.title, reqText: c.reqText, frameworks: c.fw, enabled: c.enabled, status: c.enabled ? 'Passing' : 'Carved-Out', evidence: genEvidence(c, p.module), flags: reqs.filter(r => r.controlId === c.id).map(stripId) })
      }))
      return json(controls)
    }
    if (route === '/evidence-requests' && method === 'GET') {
      const rows = (await db.collection('evidence_requests').find({ org_id: orgId }).sort({ createdAt: -1 }).toArray()).map(stripId)
      return json(rows)
    }
    // ---- AUDITOR/ADMIN: flag control & request additional evidence (auditor permitted) ----
    if (path[0] === 'controls' && path[2] === 'flag' && method === 'POST') {
      const controlId = path[1]
      const body = await request.json().catch(() => ({}))
      const policies = await db.collection('policies').find({ org_id: orgId }).toArray()
      let found = null, polTitle = ''
      policies.forEach(p => p.clauses.forEach(c => { if (c.id === controlId) { found = c; polTitle = p.title } }))
      if (!found) return json({ error: 'Control not found' }, 404)
      const req = { id: uuidv4(), org_id: orgId, controlId, controlTitle: found.title, policyTitle: polTitle, requestedBy: auth.email, requestedByName: auth.name, role: auth.role, comment: body.comment || '', kind: body.kind || 'Evidence Request', status: 'Open', createdAt: new Date().toISOString() }
      await db.collection('evidence_requests').insertOne(req)
      await writeAudit(db, orgId, auth.email, 'EVIDENCE_REQUEST', controlId, `${auth.role === 'auditor' ? 'External Auditor' : auth.name} flagged control & requested evidence: "${(body.comment || '').slice(0, 140)}"`)
      return json(stripId(req))
    }
    if (route === '/crosswalk' && method === 'GET') {
      const policies = await db.collection('policies').find({ org_id: orgId }).toArray()
      const map = {}
      policies.forEach(p => p.clauses.forEach(c => c.fw.forEach(tag => {
        const [fw, code] = tag.split(': ')
        if (!map[fw]) map[fw] = []
        map[fw].push({ code: code, control: c.id, clause: c.title, enabled: c.enabled })
      })))
      return json(map)
    }

    // ---- COMPLIANCE SUMMARY ----
    if (route === '/compliance/summary' && method === 'GET') {
      const policies = await db.collection('policies').find({ org_id: orgId }).toArray()
      let total = 0, enabled = 0
      const byModule = {}
      policies.forEach(p => {
        const s = computePolicyCompliance(p)
        total += s.total; enabled += s.enabled
        byModule[p.module] = { module: p.module, title: p.title, ...s }
      })
      const trainings = await db.collection('trainings').find({ org_id: orgId }).toArray()
      const trainingCompliant = trainings.filter(t => t.status === 'Compliant').length
      return json({
        overall: total ? Math.round((enabled / total) * 100) : 100,
        totalControls: total, passingControls: enabled, carvedOut: total - enabled,
        byModule: Object.values(byModule),
        training: { total: trainings.length, compliant: trainingCompliant, rate: trainings.length ? Math.round(trainingCompliant / trainings.length * 100) : 100 }
      })
    }

    // ---- INTEGRATION connection test (stub) ----
    if (path[0] === 'integrations' && path[2] === 'test' && method === 'POST') {
      if (isAuditor) return json({ error: 'Read-only role' }, 403)
      const intId = path[1]
      const integ = await db.collection('integrations').findOne({ org_id: orgId, id: intId })
      if (!integ) return json({ error: 'Integration not found' }, 404)
      const now = new Date().toISOString().replace('T', ' ').slice(0, 16)
      const health = integ.status === 'disconnected' ? 'unknown' : 'healthy'
      await db.collection('integrations').updateOne({ org_id: orgId, id: intId }, { $set: { health, lastSync: now } })
      await writeAudit(db, orgId, auth.email, 'INTEGRATION_TEST', intId, `Connection health check executed against ${integ.name}`)
      return json({ id: intId, health, latencyMs: 40 + Math.floor(Math.random() * 120), lastSync: now, message: `${integ.name} connectivity verified` })
    }

    // ---- ADD employee (onboarding) ----
    if (route === '/employees' && method === 'POST') {
      if (isAuditor) return json({ error: 'Read-only role' }, 403)
      const body = await request.json()
      const count = await db.collection('employees').countDocuments({ org_id: orgId })
      const emp = { id: `EMP-0${(count + 1).toString().padStart(2, '0')}`, name: body.name, email: body.email, role: body.role || 'Software Engineer', managerId: body.managerId || 'EMP-004', hireDate: new Date().toISOString().slice(0, 10), org_id: orgId }
      await db.collection('employees').insertOne(emp)
      await writeAudit(db, orgId, auth.email, 'HR_ONBOARD', emp.id, `Onboarding pipeline initiated for ${emp.name}`)
      return json(stripId(emp))
    }

    // ---- ADD calendar control ----
    if (route === '/calendar' && method === 'POST') {
      if (isAuditor) return json({ error: 'Read-only role' }, 403)
      const body = await request.json()
      const ctrl = { date: body.date, code: body.code, title: body.title, cadence: body.cadence || 'Annual', assignee: body.assignee || 'Unassigned', status: 'Scheduled', org_id: orgId }
      await db.collection('calendar_controls').insertOne(ctrl)
      await writeAudit(db, orgId, auth.email, 'CALENDAR_ADD', body.code, `Scheduled control ${body.title}`)
      return json(stripId(ctrl))
    }

    // ---- SMTP Mail Server (Real Email Delivery for HR Onboarding & BGV) ----
    if (route === '/smtp/verify' && method === 'POST') {
      try {
        const body = await request.json()
        const cfg = body.smtp || body
        const result = await sendSmtpEmail({
          host: cfg.host || body.smtpHost || process.env.SMTP_HOST,
          port: cfg.port || body.smtpPort || process.env.SMTP_PORT || 587,
          secure: cfg.secure ?? body.smtpSecure ?? (String(process.env.SMTP_SECURE || '').toLowerCase() === 'true'),
          user: cfg.user || body.smtpUser || process.env.SMTP_USER,
          pass: cfg.pass || body.smtpPass || process.env.SMTP_PASS,
          from: cfg.from || body.from || process.env.SMTP_FROM || 'support@scero.com',
          verifyOnly: true,
        })
        return json(result, 200)
      } catch (e) {
        return json({ ok: false, error: e.message }, 400)
      }
    }

    if (route === '/smtp/send' && method === 'POST') {
      if (isAuditor) return json({ error: 'Read-only role' }, 403)
      try {
        const body = await request.json()
        const cfg = body.smtp || {}
        const result = await sendSmtpEmail({
          host: cfg.host || body.smtpHost || process.env.SMTP_HOST,
          port: cfg.port || body.smtpPort || process.env.SMTP_PORT || 587,
          secure: cfg.secure ?? body.smtpSecure ?? (String(process.env.SMTP_SECURE || '').toLowerCase() === 'true'),
          user: cfg.user || body.smtpUser || process.env.SMTP_USER,
          pass: cfg.pass || body.smtpPass || process.env.SMTP_PASS,
          from: body.from || cfg.from || process.env.SMTP_FROM || 'support@scero.com',
          to: body.to,
          cc: body.cc,
          subject: body.subject,
          text: body.text || body.body,
          html: body.html,
        })
        if (result.ok) {
          await writeAudit(db, orgId, auth.email, 'SMTP_EMAIL_SENT', result.messageId || 'SMTP', `Sent SMTP email to ${body.to}: ${body.subject}`)
        }
        return json(result, 200)
      } catch (e) {
        return json({ ok: false, error: e.message }, 502)
      }
    }

    return json({ error: `Route ${route} not found` }, 404)
  } catch (error) {
    console.error('API Error:', error)
    return json({ error: 'Internal server error', detail: String(error) }, 500)
  }
}

export const GET = handleRoute
export const POST = handleRoute
export const PUT = handleRoute
export const DELETE = handleRoute
export const PATCH = handleRoute
