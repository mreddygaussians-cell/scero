/* Full-fledged Enterprise Employee Trainings & Awareness Academy LMS static API module. */
import { deliverEmailViaSmtp, getOrgHrSettings } from './hrStaticApi.js'

const DEMO_ORG_IDS = new Set(['ORG-ACME', 'ORG-GAUSSIANS', 'ORG-NORTHWIND'])

const uid = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `trn-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`)
const now = () => new Date().toISOString()
const today = () => new Date().toISOString().slice(0, 10)
const day = (offset = 0) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10)
const clone = (x) => JSON.parse(JSON.stringify(x))

export const ACADEMY_CATALOG = [
  { id: 'infosec', title: 'Information Security Essentials', track: 'Security & Cyber Awareness', durationMin: 18, passMark: 80, control: 'TRN-01', frameworks: ['SOC 2 CC2.2', 'ISO 27001 A.6.3', 'NIST PR.AT-1'], mandatory: true },
  { id: 'phishing', title: 'Phishing & Social Engineering', track: 'Security & Cyber Awareness', durationMin: 10, passMark: 80, control: 'TRN-01', frameworks: ['SOC 2 CC2.2', 'ISO 27001 A.6.3', 'NIST PR.AT-1'], mandatory: true },
  { id: 'passwords', title: 'Passwords, MFA & Account Safety', track: 'Security & Cyber Awareness', durationMin: 8, passMark: 80, control: 'TRN-01', frameworks: ['SOC 2 CC6.1', 'ISO 27001 A.6.3'], mandatory: true },
  { id: 'ransomware', title: 'Ransomware & Malware Defence', track: 'Security & Cyber Awareness', durationMin: 12, passMark: 80, control: 'TRN-01', frameworks: ['SOC 2 CC7.2', 'NIST PR.AT-1'], mandatory: false },
  { id: 'incident', title: 'Spotting & Reporting Security Incidents', track: 'Security & Cyber Awareness', durationMin: 10, passMark: 80, control: 'TRN-01', frameworks: ['SOC 2 CC7.3', 'ISO 27001 A.6.8'], mandatory: true },
  { id: 'remote', title: 'Safe Remote & Travel Working', track: 'Security & Cyber Awareness', durationMin: 9, passMark: 80, control: 'TRN-03', frameworks: ['SOC 2 CC6.6', 'ISO 27001 A.6.7'], mandatory: false },
  { id: 'physical', title: 'Physical & Office Security', track: 'Security & Cyber Awareness', durationMin: 8, passMark: 80, control: 'TRN-01', frameworks: ['SOC 2 CC6.4', 'ISO 27001 A.7.1'], mandatory: false },
  { id: 'execfin', title: 'Business Email Compromise & Wire Fraud', track: 'Security & Cyber Awareness', durationMin: 12, passMark: 85, control: 'TRN-02', frameworks: ['SOC 2 CC2.2', 'NIST PR.AT-2'], mandatory: false },
  { id: 'privacy', title: 'Data Privacy & Protection (GDPR / DPDP)', track: 'Privacy, AI & Compliance', durationMin: 20, passMark: 80, control: 'TRN-01', frameworks: ['GDPR Art.39', 'DPDP Act', 'ISO 27701'], mandatory: true },
  { id: 'aisec', title: 'Safe & Responsible AI at Work', track: 'Privacy, AI & Compliance', durationMin: 16, passMark: 80, control: 'TRN-01', frameworks: ['ISO 42001', 'NIST AI RMF', 'SOC 2 CC2.2'], mandatory: true },
  { id: 'iso27001', title: 'ISO 27001 & Audit Readiness', track: 'Privacy, AI & Compliance', durationMin: 15, passMark: 80, control: 'TRN-01', frameworks: ['ISO 27001 A.6.3', 'SOC 2 CC2.2'], mandatory: false },
  { id: 'pcidss', title: 'PCI-DSS & Cardholder Data Handling', track: 'Privacy, AI & Compliance', durationMin: 14, passMark: 85, control: 'TRN-02', frameworks: ['PCI-DSS Req 12.6'], mandatory: false },
  { id: 'securecode', title: 'OWASP Top 10 & Secure Engineering', track: 'Engineering & Cloud Security', durationMin: 24, passMark: 85, control: 'TRN-02', frameworks: ['SOC 2 CC8.1', 'ISO 27001 A.8.25', 'NIST PR.AT-2'], mandatory: false },
  { id: 'cloudsec', title: 'Cloud Security & Least Privilege IAM', track: 'Engineering & Cloud Security', durationMin: 22, passMark: 85, control: 'TRN-02', frameworks: ['SOC 2 CC6.1', 'ISO 27001 A.5.23', 'NIST PR.AT-2'], mandatory: false },
  { id: 'posh', title: 'Prevention of Sexual Harassment (PoSH)', track: 'Workplace Respect & Ethics', durationMin: 35, passMark: 80, control: 'TRN-03', frameworks: ['PoSH Act 2013', 'HR-06'], mandatory: true },
  { id: 'conduct', title: 'Code of Conduct & Business Ethics', track: 'Workplace Respect & Ethics', durationMin: 14, passMark: 80, control: 'TRN-03', frameworks: ['SOC 2 CC1.1', 'HR-06'], mandatory: true },
  { id: 'abac', title: 'Anti-Bribery & Anti-Corruption (ABAC)', track: 'Workplace Respect & Ethics', durationMin: 14, passMark: 80, control: 'TRN-03', frameworks: ['ISO 37001', 'FCPA / UKBA'], mandatory: false },
  { id: 'coi', title: 'Conflicts of Interest & Fair Dealing', track: 'Workplace Respect & Ethics', durationMin: 10, passMark: 80, control: 'TRN-03', frameworks: ['SOC 2 CC1.1'], mandatory: false },
  { id: 'speakup', title: 'Speak Up & Whistleblower Protection', track: 'Workplace Respect & Ethics', durationMin: 10, passMark: 80, control: 'TRN-03', frameworks: ['SOC 2 CC1.5', 'EU Whistleblowing'], mandatory: false },
  { id: 'aml', title: 'Anti-Money Laundering (AML) Basics', track: 'Workplace Respect & Ethics', durationMin: 14, passMark: 85, control: 'TRN-02', frameworks: ['FATF / AML'], mandatory: false },
  { id: 'dei', title: 'Inclusive & Respectful Workplace (DEI)', track: 'Workplace Respect & Ethics', durationMin: 12, passMark: 80, control: 'TRN-03', frameworks: ['HR-06'], mandatory: false },
  { id: 'aup', title: 'Acceptable Use & Device Policy', track: 'Workplace Respect & Ethics', durationMin: 9, passMark: 80, control: 'TRN-03', frameworks: ['SOC 2 CC2.3', 'ISO 27001 A.5.10'], mandatory: true },
  { id: 'safety', title: 'Workplace Health & Safety Essentials', track: 'Workplace Respect & Ethics', durationMin: 11, passMark: 80, control: 'TRN-03', frameworks: ['ISO 45001'], mandatory: false },
]

export const PHISHING_TEMPLATES = [
  { id: 'tpl-payroll', name: 'Urgent: Update Payroll Direct Deposit Before Cutoff', category: 'HR / Finance', difficulty: 'Medium', sender: 'payroll-updates@corp-benefits-portal.co', redFlags: ['Lookalike external domain', 'Artificial 2-hour cutoff urgency', 'Credential harvest form link'] },
  { id: 'tpl-mfa', name: 'Action Required: Microsoft 365 / Okta MFA Re-Sync', category: 'IT / Identity', difficulty: 'Hard', sender: 'security-alerts@okta-verify-sso.net', redFlags: ['Non-company SSO domain', 'Generic greeting', 'Threat of account lockout'] },
  { id: 'tpl-ceo', name: 'Quick Favor — Confidential Vendor Wire Needed Today', category: 'Executive BEC', difficulty: 'Hard', sender: 'ceo.executive.mail@gmail.com', redFlags: ['Free webmail address', 'Secrecy request bypassing approvals', 'Unusual wire transfer request'] },
  { id: 'tpl-doc', name: 'Shared Document: Q4 Compensation & Bonus Review.pdf', category: 'Cloud Drive', difficulty: 'Easy', sender: 'drive-share@docs-preview-link.io', redFlags: ['Unverified preview domain', 'Curiosity lure attachment', 'Mismatched reply-to header'] },
  { id: 'tpl-vpn', name: 'Mandatory VPN Certificate Renewal (Action Needed)', category: 'SecOps', difficulty: 'Medium', sender: 'netops@vpn-cert-renew.org', redFlags: ['External download executable', 'Unscheduled maintenance claim', 'No matching IT ticket'] },
]

const POLICY_ATTESTATION_DOCS = [
  { policyId: 'AUP-2026', policyTitle: 'Acceptable Use & Corporate Device Policy', version: 'v3.2', control: 'TRN-03', frameworks: ['SOC 2 CC2.3', 'ISO 27001 A.5.10'] },
  { policyId: 'ISP-2026', policyTitle: 'Information Security & Data Classification Policy', version: 'v4.0', control: 'TRN-01', frameworks: ['SOC 2 CC2.2', 'ISO 27001 A.5.1'] },
  { policyId: 'RWP-2026', policyTitle: 'Remote Work, BYOD & Travel Security Policy', version: 'v2.4', control: 'TRN-03', frameworks: ['SOC 2 CC6.6', 'ISO 27001 A.6.7'] },
  { policyId: 'COE-2026', policyTitle: 'Code of Ethics, Anti-Bribery & PoSH Charter', version: 'v2.1', control: 'TRN-03', frameworks: ['SOC 2 CC1.1', 'PoSH Act 2013'] },
]

function makeCertCode() {
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `SCERO-CERT-${new Date().getFullYear()}-${rand}`
}

function getOrgEmployees(store, orgId) {
  const byEmail = new Map()
  const add = (rec) => {
    const em = String(rec.email || '').toLowerCase().trim()
    if (!em || byEmail.has(em)) return
    byEmail.set(em, {
      id: rec.id || em,
      name: rec.name || em,
      email: em,
      department: rec.department || 'General',
      role: rec.role || rec.title || 'Team Member',
      manager: rec.manager || 'People Ops',
      hireDate: rec.hireDate || today(),
    })
  }
  ;(store.hr_employees || []).filter(e => e.org_id === orgId && e.status !== 'Offboarded').forEach(e => add({
    id: e.id, name: e.name, email: e.email, department: e.department, role: e.title || e.role, manager: e.managerName || e.manager, hireDate: e.startDate || e.hireDate,
  }))
  ;(store.employees || []).filter(e => e.org_id === orgId && e.status !== 'Offboarded').forEach(e => add({
    id: e.id, name: e.name, email: e.email,
    department: e.department || (/ciso|security/i.test(e.role) ? 'Security' : /people|hr/i.test(e.role) ? 'People Ops' : /ceo|exec/i.test(e.role) ? 'Executive' : 'Engineering'),
    role: e.role, manager: 'People Ops', hireDate: e.hireDate,
  }))
  ;(store.users || []).filter(u => u.org_id === orgId && u.status !== 'suspended' && u.role !== 'auditor' && u.role !== 'platform_admin').forEach(u => {
    const grp = (store.manager_groups || []).find(g => g.id === u.groupId)
    add({
      id: u.id, name: u.name, email: u.email,
      department: grp?.department || grp?.name || (u.role === 'org_superadmin' ? 'Executive' : 'General'),
      role: u.title || u.role, manager: 'People Ops', hireDate: u.createdAt || today(),
    })
  })
  return Array.from(byEmail.values())
}

export function ensureTrainingCollections(store) {
  if (!Array.isArray(store.training_campaigns)) store.training_campaigns = []
  if (!Array.isArray(store.training_phishing)) store.training_phishing = []
  if (!Array.isArray(store.training_certificates)) store.training_certificates = []
  if (!Array.isArray(store.training_attestations)) store.training_attestations = []
  if (!Array.isArray(store.training_reminders)) store.training_reminders = []
}

export function seedTrainingForOrg(store, orgId) {
  ensureTrainingCollections(store)
  const emps = getOrgEmployees(store, orgId)

  // Enrich existing store.trainings rows with department, courseId, control, remindersSent
  store.trainings.filter(t => t.org_id === orgId).forEach((t, idx) => {
    const emp = emps.find(e => e.id === t.empId || e.email?.toLowerCase() === t.email?.toLowerCase())
    if (!t.department) t.department = emp?.department || (idx % 2 === 0 ? 'Security' : 'Engineering')
    if (!t.courseId) {
      const match = ACADEMY_CATALOG.find(c => t.course?.toLowerCase().includes(c.id))
      t.courseId = match?.id || (idx === 0 ? 'infosec' : idx === 1 ? 'incident' : idx === 2 ? 'privacy' : idx === 3 ? 'securecode' : idx === 4 ? 'cloudsec' : 'infosec')
    }
    if (!t.control) t.control = ACADEMY_CATALOG.find(c => c.id === t.courseId)?.control || 'TRN-01'
    if (t.score == null && t.status === 'Compliant') t.score = 92 - (idx % 3) * 4
    if (t.remindersSent == null) t.remindersSent = t.status === 'Overdue' ? 2 : t.status === 'Pending' ? 1 : 0
    if (!t.campaignId) t.campaignId = idx < 4 ? 'CMP-2026-01' : 'CMP-2026-02'
  })

  if (!store.training_campaigns.some(c => c.org_id === orgId)) {
    store.training_campaigns.push(
      {
        id: 'CMP-2026-01',
        org_id: orgId,
        name: 'Annual Security & Privacy Awareness 2026',
        description: 'Mandatory SOC 2 CC2.2 & ISO 27001 A.6.3 annual training covering Information Security, Phishing Defence, and Data Privacy.',
        audienceType: 'all',
        audienceValue: 'All Active Employees',
        courseIds: ['infosec', 'phishing', 'privacy'],
        recurrence: 'Annual',
        dueDate: day(21),
        passMark: 80,
        autoReminders: true,
        escalateManager: true,
        status: 'Active',
        createdBy: 'Elena Rostova (CISO)',
        createdAt: day(-45),
      },
      {
        id: 'CMP-2026-02',
        org_id: orgId,
        name: 'Role-Based Secure Engineering & Cloud IAM',
        description: 'Annual OWASP Top 10 and AWS/Cloud least-privilege curriculum required for all Engineering & Infrastructure staff (TRN-02).',
        audienceType: 'department',
        audienceValue: 'Engineering',
        courseIds: ['securecode', 'cloudsec'],
        recurrence: 'Annual',
        dueDate: day(14),
        passMark: 85,
        autoReminders: true,
        escalateManager: true,
        status: 'Active',
        createdBy: 'Alex Morgan',
        createdAt: day(-30),
      },
      {
        id: 'CMP-2026-03',
        org_id: orgId,
        name: 'Workplace Respect, PoSH & Responsible AI',
        description: 'Mandatory workplace compliance covering PoSH Act, Code of Conduct, and safe enterprise AI usage (HR-06 & TRN-03).',
        audienceType: 'all',
        audienceValue: 'All Active Employees',
        courseIds: ['posh', 'aisec', 'conduct'],
        recurrence: 'Annual',
        dueDate: day(35),
        passMark: 80,
        autoReminders: true,
        escalateManager: false,
        status: 'Active',
        createdBy: 'Marcus Vance (VP People)',
        createdAt: day(-15),
      }
    )
  }

  if (!store.training_phishing.some(p => p.org_id === orgId)) {
    const sampleTargets = (emps.length ? emps : [
      { id: 'EMP-001', name: 'Sarah Connor', email: 'sarah.c@scero.com', department: 'Executive' },
      { id: 'EMP-002', name: 'Elena Rostova', email: 'elena.r@scero.com', department: 'Security' },
      { id: 'EMP-003', name: 'Marcus Vance', email: 'marcus.v@scero.com', department: 'People Ops' },
      { id: 'EMP-004', name: 'Alex Morgan', email: 'alex.m@scero.com', department: 'Engineering' },
      { id: 'EMP-005', name: 'David Chen', email: 'david.c@scero.com', department: 'Engineering' },
      { id: 'EMP-006', name: 'Aria Montgomery', email: 'aria.m@scero.com', department: 'People Ops' },
    ]).slice(0, 8)

    store.training_phishing.push(
      {
        id: 'PHISH-2026-Q4',
        org_id: orgId,
        name: 'Q4 Okta / M365 MFA Re-Sync Simulation',
        templateId: 'tpl-mfa',
        templateName: PHISHING_TEMPLATES[1].name,
        difficulty: 'Hard',
        sender: PHISHING_TEMPLATES[1].sender,
        launchDate: day(-18),
        status: 'Completed',
        autoRemedial: true,
        targets: sampleTargets.map((e, i) => ({
          empId: e.id,
          name: e.name,
          email: e.email,
          department: e.department,
          status: i === 4 ? 'Clicked' : i === 0 || i === 1 || i === 3 ? 'Reported' : 'Opened',
          clickedAt: i === 4 ? day(-17) : null,
          reportedAt: (i === 0 || i === 1 || i === 3) ? day(-18) : null,
          remedialAssigned: i === 4,
        })),
      },
      {
        id: 'PHISH-2026-DEC',
        org_id: orgId,
        name: 'Year-End Payroll Direct Deposit Lure',
        templateId: 'tpl-payroll',
        templateName: PHISHING_TEMPLATES[0].name,
        difficulty: 'Medium',
        sender: PHISHING_TEMPLATES[0].sender,
        launchDate: day(-4),
        status: 'Active',
        autoRemedial: true,
        targets: sampleTargets.map((e, i) => ({
          empId: e.id,
          name: e.name,
          email: e.email,
          department: e.department,
          status: i === 5 ? 'Clicked' : i <= 2 ? 'Reported' : 'Sent',
          clickedAt: i === 5 ? day(-3) : null,
          reportedAt: i <= 2 ? day(-4) : null,
          remedialAssigned: false,
        })),
      }
    )
  }

  if (!store.training_certificates.some(c => c.org_id === orgId)) {
    const compliantRows = store.trainings.filter(t => t.org_id === orgId && t.status === 'Compliant')
    compliantRows.forEach((r, idx) => {
      const cat = ACADEMY_CATALOG.find(c => c.id === r.courseId) || ACADEMY_CATALOG[0]
      store.training_certificates.push({
        id: `SCERO-CERT-2026-${String(1041 + idx)}`,
        org_id: orgId,
        empId: r.empId,
        name: r.name,
        email: r.email,
        department: r.department || 'General',
        courseId: cat.id,
        courseTitle: r.course || cat.title,
        track: cat.track,
        score: r.score || 92,
        passMark: cat.passMark,
        issuedOn: r.completionDate || day(-30),
        expiresOn: day(335),
        frameworks: cat.frameworks,
        verificationCode: `VER-${String(88421 + idx * 137)}`,
      })
    })
  }

  if (!store.training_attestations.some(a => a.org_id === orgId)) {
    const targetEmps = emps.slice(0, 6)
    targetEmps.forEach((emp, eIdx) => {
      POLICY_ATTESTATION_DOCS.slice(0, 2).forEach((doc, dIdx) => {
        const attested = !(eIdx >= 4 && dIdx === 1)
        store.training_attestations.push({
          id: uid(),
          org_id: orgId,
          policyId: doc.policyId,
          policyTitle: doc.policyTitle,
          version: doc.version,
          control: doc.control,
          frameworks: doc.frameworks,
          empId: emp.id,
          name: emp.name,
          email: emp.email,
          department: emp.department,
          dueDate: day(15),
          status: attested ? 'Attested' : eIdx === 4 ? 'Overdue' : 'Pending',
          attestedAt: attested ? day(-20 - eIdx) : null,
          signatureHash: attested ? `sha256:${Math.abs((emp.id.charCodeAt(4) || 7) * 99173 + dIdx * 31337).toString(16)}a9f4c` : null,
        })
      })
    })
  }

  if (!store.training_reminders.some(r => r.org_id === orgId)) {
    store.training_reminders.push({
      id: uid(),
      org_id: orgId,
      empId: 'EMP-005',
      name: 'David Chen',
      email: 'david@gaussians.com',
      course: 'AWS Cloud IAM Least Privilege',
      channel: 'SMTP Email',
      sentBy: 'Scero Auto-Escalation',
      sentAt: day(-2),
      deliveryStatus: 'Dispatched (Manager CC)',
      escalatedToManager: true,
    })
  }
}

/* Sync newly assigned courses into Awareness Academy local DB so "My Trainings" reflects them immediately */
function syncCoursesToAcademyLocalDb(orgId, orgName, courseIds, dueDate, targetUsers = []) {
  if (typeof window === 'undefined') return
  try {
    const KEY = 'aa.scero.db.v1'
    const raw = window.localStorage.getItem(KEY)
    const db = raw ? JSON.parse(raw) : { courses: {}, orgs: {}, members: {}, progress: {}, requests: {} }
    db.orgs = db.orgs || {}
    db.members = db.members || {}

    const org = db.orgs[orgId] || { id: orgId, name: orgName || orgId, courses: [], created: Date.now() }
    const existingIds = new Set((org.courses || []).map(c => c.id))
    courseIds.forEach(cid => {
      if (!existingIds.has(cid)) {
        org.courses.push({ id: cid, due: dueDate || day(30) })
      } else {
        const entry = org.courses.find(c => c.id === cid)
        if (entry && dueDate) entry.due = dueDate
      }
    })
    db.orgs[orgId] = org

    // Update members in that org
    Object.values(db.members).forEach(m => {
      if (m.org === orgId) {
        const mSet = new Set((m.courses || []).map(c => c.id))
        courseIds.forEach(cid => {
          if (!mSet.has(cid)) m.courses.push({ id: cid, due: dueDate || day(30) })
        })
      }
    })
    // Also ensure specifically targeted users have the courses
    targetUsers.forEach(u => {
      const uidKey = u.id || u.email
      if (!uidKey) return
      const m = db.members[uidKey] || { uid: uidKey, org: orgId, orgName: org.name, courses: [], role: 'user', added: Date.now() }
      const mSet = new Set((m.courses || []).map(c => c.id))
      courseIds.forEach(cid => {
        if (!mSet.has(cid)) m.courses.push({ id: cid, due: dueDate || day(30) })
      })
      db.members[uidKey] = m
    })

    window.localStorage.setItem(KEY, JSON.stringify(db))
  } catch { }
}

export async function handleTrainingRoute({ route, method, body, store, orgId, currentUser, isAuditor, writeAudit, saveStore, ok, fail }) {
  ensureTrainingCollections(store)
  const org = (store.organizations || []).find(o => o.id === orgId) || { id: orgId, name: 'Organization' }
  // Only auto-seed demo training data for built-in demo orgs or orgs explicitly provisioned with seedDemo: true
  if ((DEMO_ORG_IDS.has(orgId) || org.seedDemo === true) && !store.training_campaigns.some(c => c.org_id === orgId)) {
    seedTrainingForOrg(store, orgId)
    saveStore(store)
  }

  const emps = getOrgEmployees(store, orgId)

  // GET /trainings/dashboard
  if (route === '/trainings/dashboard' && method === 'GET') {
    const assignments = store.trainings.filter(t => t.org_id === orgId)
    const campaigns = store.training_campaigns.filter(c => c.org_id === orgId)
    const phishing = store.training_phishing.filter(p => p.org_id === orgId)
    const certificates = store.training_certificates.filter(c => c.org_id === orgId)
    const attestations = store.training_attestations.filter(a => a.org_id === orgId)
    const reminders = store.training_reminders.filter(r => r.org_id === orgId)
    const policy = (store.policies || []).find(p => p.org_id === orgId && p.module === 'TRAIN') || null

    const total = assignments.length
    const compliant = assignments.filter(a => a.status === 'Compliant' || a.status === 'Excused').length
    const overdue = assignments.filter(a => a.status === 'Overdue').length
    const pending = assignments.filter(a => a.status === 'Pending' || a.status === 'In Progress').length
    const completionRate = total ? Math.round((compliant / total) * 100) : 100
    const scored = assignments.filter(a => a.score != null)
    const avgScore = scored.length ? Math.round(scored.reduce((s, a) => s + Number(a.score || 0), 0) / scored.length) : 0

    // Department breakdown
    const deptMap = {}
    assignments.forEach(a => {
      const dept = a.department || 'General'
      if (!deptMap[dept]) deptMap[dept] = { department: dept, total: 0, compliant: 0, overdue: 0, pending: 0 }
      deptMap[dept].total++
      if (a.status === 'Compliant' || a.status === 'Excused') deptMap[dept].compliant++
      else if (a.status === 'Overdue') deptMap[dept].overdue++
      else deptMap[dept].pending++
    })
    const departments = Object.values(deptMap).map(d => ({ ...d, pct: d.total ? Math.round((d.compliant / d.total) * 100) : 100 }))

    // Phishing aggregate stats
    let phishSent = 0, phishClicked = 0, phishReported = 0
    phishing.forEach(p => {
      (p.targets || []).forEach(t => {
        phishSent++
        if (t.status === 'Clicked') phishClicked++
        if (t.status === 'Reported') phishReported++
      })
    })

    // Control readiness summary
    const trn01 = assignments.filter(a => (a.control || 'TRN-01') === 'TRN-01')
    const trn02 = assignments.filter(a => a.control === 'TRN-02')
    const attCompliant = attestations.filter(a => a.status === 'Attested').length
    const controls = [
      { id: 'TRN-01', title: 'Annual Security & Privacy Awareness', fw: 'SOC 2 CC2.2 · ISO A.6.3', pct: trn01.length ? Math.round(trn01.filter(x => x.status === 'Compliant' || x.status === 'Excused').length / trn01.length * 100) : 100, done: trn01.filter(x => x.status === 'Compliant' || x.status === 'Excused').length, total: trn01.length },
      { id: 'TRN-02', title: 'Role-Based Secure Engineering & Cloud', fw: 'SOC 2 CC8.1 · NIST PR.AT-2', pct: trn02.length ? Math.round(trn02.filter(x => x.status === 'Compliant' || x.status === 'Excused').length / trn02.length * 100) : 100, done: trn02.filter(x => x.status === 'Compliant' || x.status === 'Excused').length, total: trn02.length },
      { id: 'TRN-03', title: 'Annual Corporate Policy Attestation', fw: 'SOC 2 CC2.3 · ISO A.5.1', pct: attestations.length ? Math.round(attCompliant / attestations.length * 100) : 100, done: attCompliant, total: attestations.length },
      { id: 'HR-06', title: 'HR Onboarding & Annual Training Sync', fw: 'Scero HR-06 · PoSH Act', pct: completionRate, done: compliant, total },
    ]

    return ok({
      summary: {
        completionRate,
        total,
        compliant,
        overdue,
        pending,
        avgScore,
        activeCampaigns: campaigns.filter(c => c.status === 'Active').length,
        certificatesIssued: certificates.length,
        attestationRate: attestations.length ? Math.round((attCompliant / attestations.length) * 100) : 100,
        phishingClickRate: phishSent ? Math.round((phishClicked / phishSent) * 100) : 0,
        phishingReportRate: phishSent ? Math.round((phishReported / phishSent) * 100) : 0,
      },
      controls,
      departments,
      assignments,
      campaigns,
      phishing,
      certificates,
      attestations,
      reminders,
      policy,
      policyDocs: POLICY_ATTESTATION_DOCS,
      catalog: ACADEMY_CATALOG,
      phishingTemplates: PHISHING_TEMPLATES,
      employees: emps,
    })
  }

  // POST /trainings/campaigns — create & roll out campaign
  if (route === '/trainings/campaigns' && method === 'POST') {
    if (isAuditor) fail('Read-only role')
    const name = String(body.name || '').trim()
    const courseIds = Array.isArray(body.courseIds) && body.courseIds.length ? body.courseIds : ['infosec']
    if (!name) fail('Campaign name is required')
    const dueDate = body.dueDate || day(30)
    const audienceType = body.audienceType || 'all'
    const audienceValue = body.audienceValue || (audienceType === 'all' ? 'All Active Employees' : 'General')

    const campaign = {
      id: `CMP-${new Date().getFullYear()}-${String(store.training_campaigns.length + 1).padStart(2, '0')}`,
      org_id: orgId,
      name,
      description: String(body.description || 'Mandatory compliance awareness rollout').trim(),
      audienceType,
      audienceValue,
      courseIds,
      recurrence: body.recurrence || 'Annual',
      dueDate,
      passMark: Number(body.passMark || 80),
      autoReminders: body.autoReminders !== false,
      escalateManager: !!body.escalateManager,
      status: 'Active',
      createdBy: currentUser.name,
      createdAt: today(),
    }
    store.training_campaigns.unshift(campaign)

    // Determine target employees
    let targets = emps
    if (audienceType === 'department' && audienceValue) {
      targets = emps.filter(e => e.department?.toLowerCase() === audienceValue.toLowerCase())
      if (!targets.length) targets = emps
    } else if (audienceType === 'custom' && Array.isArray(body.employeeIds) && body.employeeIds.length) {
      targets = emps.filter(e => body.employeeIds.includes(e.id))
    }

    let createdCount = 0
    targets.forEach(emp => {
      courseIds.forEach(cid => {
        const cat = ACADEMY_CATALOG.find(c => c.id === cid) || { id: cid, title: cid, control: 'TRN-01' }
        const dup = store.trainings.find(t =>
          t.org_id === orgId &&
          (t.empId === emp.id || t.email?.toLowerCase() === emp.email?.toLowerCase()) &&
          (t.courseId === cid || String(t.course || '').toLowerCase() === cat.title.toLowerCase()) &&
          t.status !== 'Compliant'
        )
        if (!dup) {
          store.trainings.unshift({
            id: uid(),
            org_id: orgId,
            campaignId: campaign.id,
            empId: emp.id,
            name: emp.name,
            email: emp.email,
            department: emp.department || 'General',
            courseId: cat.id,
            course: cat.title,
            control: cat.control || 'TRN-01',
            hireDate: emp.hireDate || today(),
            assignedDate: today(),
            dueDate,
            completionDate: null,
            score: null,
            remindersSent: 0,
            status: 'Pending',
          })
          createdCount++
        }
      })
    })

    syncCoursesToAcademyLocalDb(orgId, org.name, courseIds, dueDate, targets)
    writeAudit(store, orgId, currentUser.email, 'TRAINING_CAMPAIGN_LAUNCH', campaign.id, `Launched campaign "${name}" (${courseIds.length} courses, ${createdCount} assignments)`)
    saveStore(store)
    return ok({ campaign, assignmentsCreated: createdCount })
  }

  // PATCH /trainings/campaigns/:id
  const cmpMatch = route.match(/^\/trainings\/campaigns\/([^/]+)$/)
  if (cmpMatch && method === 'PATCH') {
    if (isAuditor) fail('Read-only role')
    const cmp = store.training_campaigns.find(c => c.org_id === orgId && c.id === cmpMatch[1])
    if (!cmp) fail('Campaign not found', 404)
    if (body.status) cmp.status = body.status
    if (body.dueDate) cmp.dueDate = body.dueDate
    writeAudit(store, orgId, currentUser.email, 'TRAINING_CAMPAIGN_UPDATE', cmp.id, `Updated campaign "${cmp.name}" status to ${cmp.status}`)
    saveStore(store)
    return ok(cmp)
  }

  // POST /trainings/assign — direct course assignment
  if (route === '/trainings/assign' && method === 'POST') {
    if (isAuditor) fail('Read-only role')
    const courseIds = Array.isArray(body.courseIds) && body.courseIds.length ? body.courseIds : (body.courseId ? [body.courseId] : [])
    if (!courseIds.length) fail('Select at least one course')
    const dueDate = body.dueDate || day(30)
    const targetEmps = Array.isArray(body.employeeIds) && body.employeeIds.length
      ? emps.filter(e => body.employeeIds.includes(e.id))
      : body.department
        ? emps.filter(e => e.department?.toLowerCase() === body.department.toLowerCase())
        : emps

    let added = 0
    targetEmps.forEach(emp => {
      courseIds.forEach(cid => {
        const cat = ACADEMY_CATALOG.find(c => c.id === cid) || { id: cid, title: body.customTitle || cid, control: 'TRN-01' }
        store.trainings.unshift({
          id: uid(),
          org_id: orgId,
          campaignId: body.campaignId || 'DIRECT',
          empId: emp.id,
          name: emp.name,
          email: emp.email,
          department: emp.department || 'General',
          courseId: cat.id,
          course: cat.title,
          control: cat.control || 'TRN-01',
          hireDate: emp.hireDate || today(),
          assignedDate: today(),
          dueDate,
          completionDate: null,
          score: null,
          remindersSent: 0,
          status: 'Pending',
        })
        added++
      })
    })
    syncCoursesToAcademyLocalDb(orgId, org.name, courseIds, dueDate, targetEmps)
    writeAudit(store, orgId, currentUser.email, 'TRAINING_ASSIGN', courseIds.join(','), `Assigned ${courseIds.length} course(s) to ${targetEmps.length} employee(s)`)
    saveStore(store)
    return ok({ added })
  }

  // POST /trainings/remind — send email reminders via real SMTP relay if configured, else honest Outbox log
  if (route === '/trainings/remind' && method === 'POST') {
    if (isAuditor) fail('Read-only role')
    const targets = body.mode === 'overdue'
      ? store.trainings.filter(t => t.org_id === orgId && (t.status === 'Overdue' || t.status === 'Pending'))
      : store.trainings.filter(t => t.org_id === orgId && t.id === body.assignmentId)

    if (!targets.length) fail('No matching pending/overdue assignments found')
    const smtpCfg = getOrgHrSettings(store, orgId)
    const dispatched = []
    for (const t of targets) {
      t.remindersSent = (t.remindersSent || 0) + 1
      t.lastRemindedAt = today()
      let deliveryStatus = body.escalateManager ? 'Outbox Logged (SMTP Standby · Manager CC)' : 'Outbox Logged (SMTP Standby)'
      let messageId = null
      if (smtpCfg?.smtpEnabled && smtpCfg?.smtpHost) {
        const res = await deliverEmailViaSmtp(smtpCfg, {
          to: t.email,
          cc: body.escalateManager ? (currentUser.email || '') : '',
          subject: `[Action Required] Complete Training: ${t.course} (Due ${t.dueDate || 'ASAP'})`,
          body: `Hi ${t.name},\n\nThis is a reminder from ${org.name} to complete your assigned compliance training:\n\n• Course: ${t.course}\n• Due Date: ${t.dueDate || 'Immediate'}\n• Status: ${t.status}\n\nPlease open Scero Employee Trainings (Awareness Academy) to complete the lesson and quiz.\n\nRegards,\n${currentUser.name}\n${org.name}`,
          actionUrl: '/modules/train/',
          actionLabel: 'Open Awareness Academy',
        })
        deliveryStatus = res.ok
          ? (body.escalateManager ? 'SMTP Delivered (Manager CC)' : 'SMTP Delivered')
          : (res.deliveryMode || 'Outbox Fallback')
        messageId = res.messageId || null
      }
      const rec = {
        id: uid(),
        org_id: orgId,
        empId: t.empId,
        name: t.name,
        email: t.email,
        course: t.course,
        channel: 'SMTP Email',
        sentBy: currentUser.name,
        sentAt: now(),
        deliveryStatus,
        messageId,
        escalatedToManager: !!body.escalateManager,
      }
      store.training_reminders.unshift(rec)
      dispatched.push(rec)
    }
    writeAudit(store, orgId, currentUser.email, 'TRAINING_REMINDER', body.mode || body.assignmentId, `Dispatched ${dispatched.length} training reminder(s) (${dispatched[0]?.deliveryStatus})`)
    saveStore(store)
    return ok({ count: dispatched.length, dispatched, smtpLive: !!(smtpCfg?.smtpEnabled && smtpCfg?.smtpHost) })
  }

  // POST /trainings/complete — called from Awareness Academy on lesson/quiz completion
  if (route === '/trainings/complete' && method === 'POST') {
    if (isAuditor) fail('Read-only role')
    const cat = ACADEMY_CATALOG.find(c => c.id === body.courseId)
    const title = String(body.title || cat?.title || body.courseId || 'Security Awareness Training').trim()
    const emp = emps.find(e => e.email?.toLowerCase() === currentUser.email?.toLowerCase())
    const existing = store.trainings.find(t =>
      t.org_id === orgId &&
      t.email?.toLowerCase() === currentUser.email?.toLowerCase() &&
      (t.courseId === body.courseId || String(t.course || '').toLowerCase() === title.toLowerCase())
    )
    const status = body.passed ? 'Compliant' : 'In Progress'
    const doneOn = body.passed ? (body.doneOn || today()) : null
    const score = body.score != null ? Number(body.score) : (body.passed ? 100 : null)

    if (existing) {
      existing.status = existing.status === 'Compliant' ? 'Compliant' : status
      if (doneOn) existing.completionDate = doneOn
      if (score != null) existing.score = Math.max(Number(existing.score || 0), score)
      if (body.courseId && !existing.courseId) existing.courseId = body.courseId
    } else {
      store.trainings.unshift({
        id: uid(),
        org_id: orgId,
        campaignId: 'SELF-ENROLLED',
        empId: emp?.id || currentUser.id,
        name: currentUser.name,
        email: currentUser.email,
        department: emp?.department || 'General',
        courseId: body.courseId || null,
        course: title,
        control: cat?.control || 'TRN-01',
        hireDate: emp?.hireDate || today(),
        assignedDate: today(),
        dueDate: day(30),
        completionDate: doneOn,
        score,
        remindersSent: 0,
        status,
      })
    }

    let cert = null
    if (body.passed) {
      const existingCert = store.training_certificates.find(c =>
        c.org_id === orgId &&
        c.email?.toLowerCase() === currentUser.email?.toLowerCase() &&
        (c.courseId === body.courseId || c.courseTitle?.toLowerCase() === title.toLowerCase())
      )
      if (existingCert) {
        existingCert.score = Math.max(Number(existingCert.score || 0), Number(score || 100))
        existingCert.issuedOn = doneOn || today()
        cert = existingCert
      } else {
        cert = {
          id: makeCertCode(),
          org_id: orgId,
          empId: emp?.id || currentUser.id,
          name: currentUser.name,
          email: currentUser.email,
          department: emp?.department || 'General',
          courseId: body.courseId || 'custom',
          courseTitle: title,
          track: body.category || cat?.track || 'Security & Cyber Awareness',
          score: score ?? 100,
          passMark: cat?.passMark || 80,
          issuedOn: doneOn || today(),
          expiresOn: day(365),
          frameworks: cat?.frameworks || ['SOC 2 CC2.2', 'ISO 27001 A.6.3'],
          verificationCode: `VER-${Math.floor(10000 + Math.random() * 89999)}`,
        }
        store.training_certificates.unshift(cert)
      }
      writeAudit(store, orgId, currentUser.email, 'TRAINING_COMPLETED', body.courseId || title, `Passed Awareness Academy course "${title}" (${score ?? 100}%) · Cert ${cert.id}`)
    }
    saveStore(store)
    return ok({ synced: true, status, certificate: cert })
  }

  // POST /trainings/phishing — launch drill or auto-enroll clickers
  if (route === '/trainings/phishing' && method === 'POST') {
    if (isAuditor) fail('Read-only role')
    if (body.action === 'remediate') {
      const sim = store.training_phishing.find(p => p.org_id === orgId && p.id === body.simId)
      if (!sim) fail('Simulation not found', 404)
      const clickers = (sim.targets || []).filter(t => t.status === 'Clicked' && !t.remedialAssigned)
      if (!clickers.length) return ok({ enrolled: 0 })
      const dueDate = day(7)
      clickers.forEach(t => {
        t.remedialAssigned = true
        store.trainings.unshift({
          id: uid(),
          org_id: orgId,
          campaignId: sim.id,
          empId: t.empId,
          name: t.name,
          email: t.email,
          department: t.department || 'General',
          courseId: 'phishing',
          course: 'Phishing & Social Engineering (Remedial)',
          control: 'TRN-01',
          hireDate: today(),
          assignedDate: today(),
          dueDate,
          completionDate: null,
          score: null,
          remindersSent: 1,
          lastRemindedAt: today(),
          status: 'Pending',
        })
      })
      syncCoursesToAcademyLocalDb(orgId, org.name, ['phishing'], dueDate, clickers.map(c => ({ id: c.empId, email: c.email })))
      writeAudit(store, orgId, currentUser.email, 'PHISHING_REMEDIATION', sim.id, `Auto-enrolled ${clickers.length} phishing clicker(s) into remedial Phishing & Social Engineering training`)
      saveStore(store)
      return ok({ enrolled: clickers.length })
    }

    if (body.action === 'record_event') {
      const sim = store.training_phishing.find(p => p.org_id === orgId && p.id === body.simId)
      if (!sim) fail('Simulation not found', 404)
      const tgt = (sim.targets || []).find(t => t.empId === body.empId)
      if (!tgt) fail('Target not found', 404)
      tgt.status = body.status || 'Reported'
      if (tgt.status === 'Clicked') tgt.clickedAt = today()
      if (tgt.status === 'Reported') tgt.reportedAt = today()
      saveStore(store)
      return ok(sim)
    }

    const tpl = PHISHING_TEMPLATES.find(x => x.id === body.templateId) || PHISHING_TEMPLATES[0]
    const simName = String(body.name || `${tpl.category} Phishing Drill (${today()})`).trim()
    const targetEmps = body.department && body.department !== 'all'
      ? emps.filter(e => e.department?.toLowerCase() === body.department.toLowerCase())
      : emps

    const sim = {
      id: `PHISH-${Date.now().toString(36).toUpperCase().slice(-5)}`,
      org_id: orgId,
      name: simName,
      templateId: tpl.id,
      templateName: tpl.name,
      difficulty: tpl.difficulty,
      sender: tpl.sender,
      launchDate: today(),
      status: 'Active',
      autoRemedial: body.autoRemedial !== false,
      targets: targetEmps.map(e => ({
        empId: e.id,
        name: e.name,
        email: e.email,
        department: e.department || 'General',
        status: 'Sent',
        clickedAt: null,
        reportedAt: null,
        remedialAssigned: false,
      })),
    }
    store.training_phishing.unshift(sim)
    writeAudit(store, orgId, currentUser.email, 'PHISHING_SIM_LAUNCH', sim.id, `Launched phishing simulation "${simName}" to ${sim.targets.length} employee(s)`)
    saveStore(store)
    return ok(sim)
  }

  // POST /trainings/attest — employee digital attestation or admin policy rollout
  if (route === '/trainings/attest' && method === 'POST') {
    if (isAuditor) fail('Read-only role')
    if (body.action === 'rollout') {
      const doc = POLICY_ATTESTATION_DOCS.find(d => d.policyId === body.policyId) || POLICY_ATTESTATION_DOCS[0]
      const dueDate = body.dueDate || day(14)
      let added = 0
      emps.forEach(emp => {
        const exists = store.training_attestations.find(a => a.org_id === orgId && a.policyId === doc.policyId && a.empId === emp.id && a.version === doc.version)
        if (!exists) {
          store.training_attestations.unshift({
            id: uid(),
            org_id: orgId,
            policyId: doc.policyId,
            policyTitle: doc.policyTitle,
            version: doc.version,
            control: doc.control,
            frameworks: doc.frameworks,
            empId: emp.id,
            name: emp.name,
            email: emp.email,
            department: emp.department || 'General',
            dueDate,
            status: 'Pending',
            attestedAt: null,
            signatureHash: null,
          })
          added++
        }
      })
      writeAudit(store, orgId, currentUser.email, 'POLICY_ATTESTATION_ROLLOUT', doc.policyId, `Rolled out ${doc.policyTitle} (${doc.version}) attestation to ${added} employee(s)`)
      saveStore(store)
      return ok({ added })
    }

    const att = store.training_attestations.find(a => a.org_id === orgId && a.id === body.attestationId)
    if (att) {
      att.status = 'Attested'
      att.attestedAt = today()
      att.signatureHash = `sha256:${Date.now().toString(16)}${Math.random().toString(16).slice(2, 10)}`
      att.signerName = body.signerName || currentUser.name
      writeAudit(store, orgId, currentUser.email, 'POLICY_ATTESTED', att.policyId, `${att.name} digitally attested ${att.policyTitle} (${att.version})`)
      saveStore(store)
      return ok(att)
    }

    // Direct self-attestation for a policy doc
    const doc = POLICY_ATTESTATION_DOCS.find(d => d.policyId === body.policyId) || POLICY_ATTESTATION_DOCS[0]
    const emp = emps.find(e => e.email?.toLowerCase() === currentUser.email?.toLowerCase())
    const rec = {
      id: uid(),
      org_id: orgId,
      policyId: doc.policyId,
      policyTitle: doc.policyTitle,
      version: doc.version,
      control: doc.control,
      frameworks: doc.frameworks,
      empId: emp?.id || currentUser.id,
      name: currentUser.name,
      email: currentUser.email,
      department: emp?.department || 'General',
      dueDate: today(),
      status: 'Attested',
      attestedAt: today(),
      signatureHash: `sha256:${Date.now().toString(16)}${Math.random().toString(16).slice(2, 10)}`,
    }
    store.training_attestations.unshift(rec)
    writeAudit(store, orgId, currentUser.email, 'POLICY_ATTESTED', doc.policyId, `${currentUser.name} digitally attested ${doc.policyTitle} (${doc.version})`)
    saveStore(store)
    return ok(rec)
  }

  // PATCH /trainings/:id — update status, excuse with audit reason, extend due date
  const trnMatch = route.match(/^\/trainings\/([^/]+)$/)
  if (trnMatch && method === 'PATCH') {
    if (isAuditor) fail('Read-only role')
    const rec = store.trainings.find(t => t.org_id === orgId && t.id === trnMatch[1])
    if (!rec) fail('Training assignment not found', 404)
    if (body.status) rec.status = body.status
    if (body.dueDate) rec.dueDate = body.dueDate
    if (body.excuseReason !== undefined) rec.excuseReason = body.excuseReason
    if (body.status === 'Compliant') {
      rec.completionDate = body.completionDate || today()
      if (body.score != null) rec.score = Number(body.score)
    } else if (body.status === 'Pending') {
      rec.completionDate = null
    }
    writeAudit(store, orgId, currentUser.email, 'TRAINING_UPDATE', rec.id, `Updated ${rec.name}'s "${rec.course}" → ${rec.status}${rec.excuseReason ? ` (${rec.excuseReason})` : ''}`)
    saveStore(store)
    return ok(rec)
  }

  // DELETE /trainings/:id
  if (trnMatch && method === 'DELETE') {
    if (isAuditor) fail('Read-only role')
    const idx = store.trainings.findIndex(t => t.org_id === orgId && t.id === trnMatch[1])
    if (idx < 0) fail('Training assignment not found', 404)
    const [removed] = store.trainings.splice(idx, 1)
    writeAudit(store, orgId, currentUser.email, 'TRAINING_UNASSIGN', removed.id, `Removed assignment "${removed.course}" from ${removed.name}`)
    saveStore(store)
    return ok({ deleted: true })
  }

  return null
}
