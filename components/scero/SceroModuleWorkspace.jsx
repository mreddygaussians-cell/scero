'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Toaster, toast } from 'sonner'
import {
  Users, GraduationCap, KeyRound, Building2, HardDrive, SlidersHorizontal, CalendarClock,
  Lock, Briefcase, GitMerge, Laptop, Smartphone, ShieldAlert, Activity, Workflow,
  BookMarked, ShieldCheck, ArrowLeft, X, ChevronRight, Fingerprint, Plus,
  CheckCircle2, XCircle, Clock, FileText, Network, Database, Cloud,
  AlertTriangle, Eye, LogIn, Layers, GaugeCircle, Radar, Menu,
  UserCog, Ban, ScrollText, ListChecks, Boxes, RefreshCw, Power,
  Server, Search, TrendingUp, LifeBuoy, BadgeCheck, Swords, Inbox, MessageSquare, Sparkles as AiIcon
} from 'lucide-react'
import { ResilienceOverview, BiaView, PlansView, TabletopView } from '@/components/scero/Resilience'
import { TrustAdmin } from '@/components/scero/TrustAdmin'
import { Copilot } from '@/components/scero/Copilot'
import { requestApi } from '@/lib/scero/staticApi'
import { getRoleMeta, normalizeRole } from '@/lib/scero/modules'
import { API, SceroMark } from '@/components/scero/admin/AdminShell'

export const MODULE_APPS = [
  { id: 'hr', label: 'HR Suite', icon: Users, grad: 'grad-pink', badge: 'HR & ORG', kind: 'suite', module: 'HR', tag: 'End-to-end HR Management: Hiring, 12-stop Onboarding Pipeline, People, Org Chart, Absences, Payroll & Compliance.', subapps: [] },
  { id: 'train', label: 'Employee Trainings', icon: GraduationCap, grad: 'grad-amber', badge: 'LMS & AUDIT', kind: 'suite', module: 'TRAIN', tag: 'Mandatory awareness, role-based modules & policy attestation.',
    subapps: [
      { id: 'mandatory', label: 'Mandatory Awareness', icon: GraduationCap, type: 'trainingList', tk: 'mandatory' },
      { id: 'role', label: 'Role-Based Modules', icon: Layers, type: 'trainingList', tk: 'role' },
      { id: 'attest', label: 'Policy Attestation', icon: FileText, type: 'trainingList', tk: 'policy' },
      { id: 'policydoc', label: 'Policy Docs', icon: BookMarked, type: 'policy', pmod: 'TRAIN' },
      { id: 'matrix', label: 'Training Compliance Matrix', icon: ShieldCheck, type: 'trainingMatrix' },
    ] },
  { id: 'iam', label: 'Access Management', icon: KeyRound, grad: 'grad-purple', badge: 'IAM & PIM', kind: 'suite', module: 'IAM', tag: 'Ticket-backed provisioning, UAR & FIDO2 privileged access.',
    subapps: [
      { id: 'request', label: 'Provisioning Requests', icon: KeyRound, type: 'accessRequests' },
      { id: 'uar', label: 'User Access Reviews', icon: ListChecks, type: 'uar' },
      { id: 'pim', label: 'High-Privilege (PIM/PAM)', icon: Fingerprint, type: 'pim' },
      { id: 'logs', label: 'Immutable Access Logs', icon: ScrollText, type: 'accessLogs' },
      { id: 'removal', label: 'Global Revocation Kill Switch', icon: Ban, type: 'killswitch' },
      { id: 'policy', label: 'Access Policy', icon: BookMarked, type: 'policy', pmod: 'IAM' },
      { id: 'compliance', label: 'Access Compliance', icon: ShieldCheck, type: 'compliance', pmod: 'IAM' },
    ] },
  { id: 'vrm', label: 'Vendor Management', icon: Building2, grad: 'grad-teal', badge: 'VRM / SEC', kind: 'suite', module: 'VRM', tag: '5-stage vendor intake, SOC 2 collection & destruction vault.',
    subapps: [
      { id: 'library', label: 'Vendor Library', icon: Building2, type: 'vendors' },
      { id: 'pipeline', label: 'VRM Intake Pipeline', icon: ListChecks, type: 'vendorPipeline' },
      { id: 'reviews', label: 'Annual Review Tracking', icon: RefreshCw, type: 'vendorReviews' },
      { id: 'offboarding', label: 'Offboarding & Destruction Vault', icon: Power, type: 'vendorOffboarding' },
      { id: 'policy', label: 'Vendor Policies', icon: BookMarked, type: 'policy', pmod: 'VRM' },
      { id: 'compliance', label: 'VRM Compliance', icon: ShieldCheck, type: 'compliance', pmod: 'VRM' },
    ] },
  { id: 'bcp', label: 'Backups Engine', icon: HardDrive, grad: 'grad-cyan', badge: 'DR / BCP', kind: 'suite', module: 'BCP', tag: 'WORM-immutable snapshots with RTO/RPO restore drills.',
    subapps: [
      { id: 'schedules', label: 'Snapshot Schedules', icon: Database, type: 'backupSchedules' },
      { id: 'logs', label: 'Restore Logs & RTO/RPO', icon: RefreshCw, type: 'backupLogs' },
      { id: 'policy', label: 'Backup Policy', icon: BookMarked, type: 'policy', pmod: 'BCP' },
      { id: 'compliance', label: 'Backup Compliance', icon: ShieldCheck, type: 'compliance', pmod: 'BCP' },
    ] },
  { id: 'cfg', label: 'Baseline Configs', icon: SlidersHorizontal, grad: 'grad-blue', badge: 'CIS HARDENING', kind: 'suite', module: 'CFG', tag: 'CIS device profiles, golden images & IaC sentinel rules.',
    subapps: [
      { id: 'devices', label: 'CIS Device Profiles (MDM)', icon: Laptop, type: 'baselineDevices' },
      { id: 'software', label: 'Golden Container Images', icon: Boxes, type: 'baselineSoftware' },
      { id: 'cloud', label: 'Cloud IaC Sentinel', icon: Cloud, type: 'baselineCloud' },
      { id: 'policy', label: 'Baseline Policy', icon: BookMarked, type: 'policy', pmod: 'CFG' },
      { id: 'compliance', label: 'Baseline Compliance', icon: ShieldCheck, type: 'compliance', pmod: 'CFG' },
    ] },
  { id: 'cal', label: 'Compliance Calendar', icon: CalendarClock, grad: 'grad-purple', badge: 'SCHEDULE', kind: 'module', tag: 'Recurring control scheduler with evidence milestones.',
    subapps: [{ id: 'calendar', label: 'Control Calendar', icon: CalendarClock, type: 'calendar' }] },
  { id: 'prv', label: 'Privacy Requirements', icon: Lock, grad: 'grad-emerald', badge: 'GDPR / CCPA', kind: 'suite', module: 'PRV', tag: 'DSAR intake, erasure SLAs & DPIA risk registry.',
    subapps: [
      { id: 'dsar', label: 'DSAR Intake & Erasure SLA', icon: FileText, type: 'dsar' },
      { id: 'dpia', label: 'DPIA Risk Registry', icon: AlertTriangle, type: 'dpia' },
      { id: 'policy', label: 'Privacy Policy', icon: BookMarked, type: 'policy', pmod: 'PRV' },
      { id: 'compliance', label: 'Privacy Compliance', icon: ShieldCheck, type: 'compliance', pmod: 'PRV' },
    ] },
  { id: 'cust', label: 'Customer Management', icon: Briefcase, grad: 'grad-orange', badge: 'LIFECYCLE', kind: 'suite', module: 'CUST', tag: 'Tenant isolation, KMS verification & data-purge SLAs.',
    subapps: [
      { id: 'onboarding', label: 'Tenant Onboarding & KMS', icon: ListChecks, type: 'customerOnboarding' },
      { id: 'offboarding', label: 'Offboarding & Data Purge', icon: Power, type: 'customerOffboarding' },
      { id: 'policy', label: 'Customer Policy', icon: BookMarked, type: 'policy', pmod: 'CUST' },
      { id: 'compliance', label: 'Customer Compliance', icon: ShieldCheck, type: 'compliance', pmod: 'CUST' },
    ] },
  { id: 'grc', label: 'Risk & Controls', icon: GitMerge, grad: 'grad-indigo', badge: 'GRC MATRIX', kind: 'suite', tag: 'Risk register, master controls & framework cross-walk.',
    subapps: [
      { id: 'register', label: 'Enterprise Risk Register', icon: Radar, type: 'riskMatrix' },
      { id: 'controls', label: 'Master Controls Catalog', icon: ListChecks, type: 'controls' },
      { id: 'crosswalk', label: 'Framework Cross-Walk Engine', icon: GitMerge, type: 'crosswalk' },
    ] },
  { id: 'asset', label: 'Asset Register', icon: Laptop, grad: 'grad-emerald', badge: 'HARDWARE', kind: 'module', tag: 'Fleet tracking, custodians & encryption state.',
    subapps: [{ id: 'assets', label: 'Fleet Register', icon: Laptop, type: 'assets' }] },
  { id: 'mdm', label: 'MDM Device Control', icon: Smartphone, grad: 'grad-amber', badge: 'JAMF / INTUNE', kind: 'module', tag: 'Jamf/Intune remote wipe & lock telemetry.',
    subapps: [{ id: 'mdm', label: 'Device Telemetry', icon: Smartphone, type: 'mdm' }] },
  { id: 'vuln', label: 'Vulnerability Mgmt', icon: ShieldAlert, grad: 'grad-crimson', badge: 'SECOPS', kind: 'module', tag: 'Weekly CVE scans with a 7-day remediation SLA.',
    subapps: [{ id: 'vuln', label: 'CVE Scan & SLA', icon: ShieldAlert, type: 'vuln' }] },
  { id: 'siem', label: 'SIEM & Audit Logging', icon: Activity, grad: 'grad-sky', badge: 'RETENTION', kind: 'module', tag: 'Immutable WORM event streams & retention.',
    subapps: [{ id: 'siem', label: 'Event Stream (WORM)', icon: Activity, type: 'siem' }] },
  { id: 'snow', label: 'ServiceDesk ITSM', icon: Workflow, grad: 'grad-blue', badge: 'TICKETS', kind: 'module', tag: 'Full-fledged organization ticketing with Manager Team views, Smart AI Triage, SLAs, War Rooms & Service Catalog.',
    subapps: [{ id: 'snow', label: 'ServiceDesk ITSM', icon: Workflow, type: 'servicenow' }] },
  { id: 'pol', label: 'Policies Library', icon: BookMarked, grad: 'grad-brand', badge: 'GOVERNANCE', kind: 'module', tag: 'Master governance docs with live clause telemetry.',
    subapps: [
      { id: 'all', label: 'All Enterprise Policies', icon: BookMarked, type: 'policyLibrary' },
      { id: 'crosswalk', label: 'Cross-Walk Mappings', icon: GitMerge, type: 'crosswalk' },
    ] },
  { id: 'resilience', label: 'Business Resilience', icon: LifeBuoy, grad: 'grad-crimson', badge: 'BCP / DR / BIA', kind: 'suite', tag: 'BCP & DR plans, business impact analysis and tabletop exercises.',
    subapps: [
      { id: 'overview', label: 'Resilience Overview', icon: GaugeCircle, type: 'resOverview' },
      { id: 'plans', label: 'BCP & DR Plans', icon: FileText, type: 'resPlans' },
      { id: 'bia', label: 'Business Impact Analysis', icon: Activity, type: 'resBia' },
      { id: 'tabletop', label: 'BCP & DR Tabletop Exercise', icon: Swords, type: 'resTabletop' },
    ] },
  { id: 'trust', label: 'Trust Center', icon: BadgeCheck, grad: 'grad-teal', badge: 'PUBLIC TRUST', kind: 'suite', tag: 'Public trust page, gated security reports and AI questionnaire answers.',
    subapps: [
      { id: 'manage', label: 'Trust Center', icon: BadgeCheck, type: 'trustAdmin', tab: 'overview' },
      { id: 'requests', label: 'Access Requests', icon: Inbox, type: 'trustAdmin', tab: 'requests' },
      { id: 'questions', label: 'Visitor Questions', icon: MessageSquare, type: 'trustAdmin', tab: 'questions' },
      { id: 'content', label: 'Documents & Content', icon: FileText, type: 'trustAdmin', tab: 'docs' },
      { id: 'questionnaire', label: 'AI Questionnaire', icon: AiIcon, type: 'trustAdmin', tab: 'questionnaire' },
    ] },
  { id: 'hub', label: 'Compliance Hub', icon: ShieldCheck, grad: 'grad-brand', badge: 'SOC 2 / ISO', kind: 'module', tag: 'Continuous posture & CPA evidence export.',
    subapps: [
      { id: 'hub', label: 'Continuous Compliance', icon: GaugeCircle, type: 'hub' },
      { id: 'evidence', label: 'Controls & Evidence', icon: ListChecks, type: 'controlsEvidence' },
      { id: 'library', label: 'Full Policy Library', icon: BookMarked, type: 'policyLibrary' },
      { id: 'integrations', label: 'Integration Fabric', icon: Network, type: 'integrations' },
      { id: 'audit', label: 'Auditor Attestation Log', icon: ScrollText, type: 'auditlog' },
    ] },
]

const fwClass = (t) => t.startsWith('SOC') ? 'fw-soc' : t.startsWith('ISO') ? 'fw-iso' : 'fw-nist'
const mono = 'font-mono text-xs text-[#0b6fd1]'
const primary = 'font-semibold text-[#1d1d1f]'
const muted = 'text-[#86868b]'

const DS = {
  accessRequests: [{ id: 'REQ-4411', user: 'David Chen', system: 'AWS Production IAM', justification: 'DB migration', approver: 'Elena Rostova', status: 'Approved' }, { id: 'REQ-4412', user: 'Aria Montgomery', system: 'Workday HR', justification: 'Onboarding duties', approver: 'Marcus Vance', status: 'Pending' }],
  uar: [{ system: 'AWS IAM', reviewer: 'Elena Rostova', accounts: 42, revoked: 3, cycle: 'Q3 2026', status: 'In Review' }, { system: 'Okta SSO', reviewer: 'Alex Morgan', accounts: 118, revoked: 5, cycle: 'Q2 2026', status: 'Compliant' }],
  pim: [{ account: 'aws-root', owner: 'Elena Rostova', method: 'FIDO2 YubiKey', session: '1h max', status: 'Active' }, { account: 'gh-org-admin', owner: 'Alex Morgan', method: 'FIDO2 YubiKey', session: '1h max', status: 'Active' }],
  accessLogs: [{ ts: '2026-06-14 07:58', actor: 'david.c@scero.com', event: 'AssumeRole prod-db', source: 'AWS CloudTrail', result: 'Allow' }, { ts: '2026-06-14 07:41', actor: 'alex.m@scero.com', event: 'MFA challenge passed', source: 'Okta', result: 'Allow' }, { ts: '2026-06-14 06:12', actor: 'unknown', event: 'Login (geo-anomaly)', source: 'Okta', result: 'Deny' }],
  dsar: [{ id: 'DSAR-2201', subject: 'j.doe@gmail.com', type: 'Erasure', received: '2026-05-20', due: '2026-06-19', status: 'In Progress' }, { id: 'DSAR-2199', subject: 'k.lee@outlook.com', type: 'Export', received: '2026-05-02', due: '2026-06-01', status: 'Resolved' }],
  dpia: [{ id: 'DPIA-07', system: 'Analytics Pipeline', risk: 'Medium', pii: 'Behavioral', owner: 'DPO', status: 'Approved' }],
  customerOnboarding: [{ tenant: 'Globex Ltd', isolation: 'Dedicated KMS', region: 'eu-west-1', verified: 'Yes', status: 'Active' }, { tenant: 'Initech Inc', isolation: 'Logical Schema', region: 'us-east-1', verified: 'Yes', status: 'Onboarding' }],
  customerOffboarding: [{ tenant: 'Umbrella Co', trigger: 'Contract End', export: 'Delivered', purge: 'Scheduled', sla: '30d', status: 'In Progress' }],
  vendorReviews: [{ vendor: 'Amazon Web Services', last: '2025-10-15', next: '2026-10-15', soc2: 'Valid', status: 'Compliant' }, { vendor: 'Datadog', last: '2025-09-12', next: '2026-09-12', soc2: 'Valid', status: 'Upcoming' }],
  vendorOffboarding: [{ vendor: 'LegacyMail Co', ended: '2026-04-01', cod: 'Received', purge: 'Verified', status: 'Active' }],
  baselineDevices: [{ profile: 'macOS CIS L1', enrolled: 4, encryption: 'FileVault AES-256', lock: '5 min', drift: 0, status: 'Compliant' }, { profile: 'Windows CIS L1', enrolled: 1, encryption: 'BitLocker', lock: '5 min', drift: 0, status: 'Compliant' }],
  baselineSoftware: [{ image: 'node20-golden', signed: 'Cosign', criticalCves: 0, registry: 'ECR', status: 'Passing' }, { image: 'python312-golden', signed: 'Cosign', criticalCves: 0, registry: 'ECR', status: 'Passing' }],
  baselineCloud: [{ rule: 'S3 public-access block', service: 'AWS S3', drift: 'None', status: 'Passing' }, { rule: 'Root MFA enforced', service: 'AWS IAM', drift: 'None', status: 'Passing' }, { rule: 'CloudTrail multi-region', service: 'AWS', drift: 'None', status: 'Passing' }],
  mdm: [{ device: 'MacBook Pro 16 M3', user: 'Alex Morgan', mdm: 'Jamf', posture: 'Compliant', lastCheckin: '2026-06-14 07:20', action: 'Remote wipe ready' }, { device: 'iPhone 15 Pro', user: 'Elena Rostova', mdm: 'Intune', posture: 'Compliant', lastCheckin: '2026-06-14 06:55', action: 'Lock ready' }],
  vuln: [{ cve: 'CVE-2026-1188', asset: 'prod-web-node', sev: 'High', found: '2026-06-10', sla: '7d', due: '2026-06-17', status: 'In Progress' }, { cve: 'CVE-2026-0921', asset: 'internal-jenkins', sev: 'Critical', found: '2026-06-12', sla: '7d', due: '2026-06-19', status: 'Open' }],
  siem: [{ ts: '2026-06-14 08:01', source: 'AWS CloudTrail', event: 'ConsoleLogin', severity: 'Info', retention: 'WORM 400d' }, { ts: '2026-06-14 07:44', source: 'CrowdStrike', event: 'Detection: suspicious binary', severity: 'High', retention: 'WORM 400d' }],
  servicenow: [{ id: 'INC0012931', short: 'Provision AWS access - D.Chen', assigned: 'SecOps', synced: 'Yes', status: 'In Progress' }, { id: 'CHG0008812', short: 'Golden image node20 rollout', assigned: 'Platform', synced: 'Yes', status: 'Scheduled' }],
}

const Header = ({ title, sub, icon: Icon, right }) => (
  <div className="flex items-start justify-between mb-6 gap-4 pb-5 border-b border-[#ececed]">
    <div className="flex items-start gap-3.5">
      {Icon && <div className="w-12 h-12 rounded-2xl bg-[#eef4ff] flex items-center justify-center shrink-0"><Icon size={22} className="text-[#0064e0]" /></div>}
      <div><h2 className="text-[1.35rem] font-bold text-[#1d1d1f] tracking-tight leading-tight">{title}</h2>{sub && <p className="text-sm text-[#6e6e73] mt-1 max-w-2xl leading-relaxed">{sub}</p>}</div>
    </div>
    {right}
  </div>
)

const Metrics = ({ items }) => (
  <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 mb-6">
    {items.map((m, i) => (
      <div key={i} className="card-plain bg-white p-4 rounded-2xl">
        <div className="flex items-center gap-2 text-[0.72rem] text-[#86868b] font-semibold uppercase tracking-wide">{m.icon && <span className="w-7 h-7 rounded-lg bg-[#f2f4f7] flex items-center justify-center"><m.icon size={14} className="text-[#0064e0]" /></span>}{m.label}</div>
        <div className={`text-[1.75rem] font-bold mt-2 tracking-tight ${m.color || 'text-[#1d1d1f]'}`}>{m.value}</div>
      </div>
    ))}
  </div>
)

function Pill({ status }) {
  const s = (status || '').toLowerCase()
  const cls = ['compliant', 'active', 'healthy', 'passing', 'passed', 'signed', 'valid', 'executed', 'resolved', 'closed', 'approved', 'complete', 'received', 'verified', 'delivered', 'allow', 'yes'].some(x => s.includes(x)) ? 'pill-green'
    : ['overdue', 'critical', 'failed', 'disconnected', 'open', 'carved', 'deny', 'high', 'needs evidence', 'action required'].some(x => s.includes(x)) ? 'pill-red'
    : ['pending', 'onboarding', 'in review', 'under review', 'scheduled', 'monitoring', 'degraded', 'upcoming', 'in progress', 'medium', 'fido2', 'mfa'].some(x => s.includes(x)) ? 'pill-amber' : 'pill-blue'
  return <span className={`status-pill ${cls}`}>{status}</span>
}

const prettyKey = (k) => k.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase()).replace(/_/g, ' ')

function DrillPanel({ row, onClose }) {
  const title = row.name || row.title || row.id || row.vendor || row.device || row.cve || row.subject || 'Record detail'
  const entries = Object.entries(row).filter(([k]) => !['_id', 'orgId', 'stage'].includes(k))
  return (
    <>
      <div className="drill-overlay" onClick={onClose} />
      <aside className="drill-panel scero-scroll">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-[#e5e5ea] sticky top-0 bg-white/90 backdrop-blur z-10">
          <div className="w-9 h-9 rounded-xl grad-brand flex items-center justify-center shrink-0"><FileText size={16} className="text-white" /></div>
          <div className="min-w-0"><div className="text-[10px] uppercase tracking-wide text-[#86868b] font-semibold">Record detail</div><div className="font-semibold text-[#1d1d1f] truncate">{title}</div></div>
          <button onClick={onClose} className="ml-auto text-[#86868b] hover:text-[#1d1d1f]"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-1">
          {entries.map(([k, v]) => (
            <div key={k} className="flex items-start justify-between gap-4 py-2.5 border-b border-[#f0f0f2] last:border-0">
              <span className="text-xs text-[#86868b] font-medium pt-0.5">{prettyKey(k)}</span>
              <span className="text-sm text-[#1d1d1f] text-right max-w-[62%]">
                {typeof v === 'boolean' ? (v ? <Pill status="Yes" /> : <Pill status="No" />)
                  : Array.isArray(v) ? <span className="flex gap-1 flex-wrap justify-end">{v.map((x, i) => <span key={i} className="fw-badge fw-soc">{String(x)}</span>)}</span>
                  : /^(status|tier|posture|result|health|severity|risk|soc2|dpa|recert|verified|export|purge|cod|synced)$/i.test(k) ? <Pill status={String(v)} />
                  : String(v)}
              </span>
            </div>
          ))}
        </div>
        <div className="px-5 pb-6"><div className="card-flat p-4 text-xs text-[#6e6e73] flex items-center gap-2"><ScrollText size={14} className="text-[#0b6fd1]" /> Every access to this record is written to the immutable audit log.</div></div>
      </aside>
    </>
  )
}

function Table({ cols, rows, render, drill = true }) {
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(null)
  const showSearch = rows.length >= 5
  const filtered = q ? rows.filter(r => JSON.stringify(r).toLowerCase().includes(q.toLowerCase())) : rows
  return (
    <>
      {showSearch && (
        <div className="flex items-center justify-between mb-3 gap-3 flex-wrap">
          <div className="search-wrap w-full max-w-xs"><Search size={15} /><input className="field !py-2" placeholder="Filter records…" value={q} onChange={e => setQ(e.target.value)} /></div>
          <span className="text-xs text-[#86868b]">{filtered.length} of {rows.length}</span>
        </div>
      )}
      <div className="card-plain bg-white overflow-hidden rounded-2xl">
        <div className="overflow-x-auto scero-scroll">
          <table className="tbl"><thead><tr>{cols.map(c => <th key={c}>{c}</th>)}{drill && <th></th>}</tr></thead>
            <tbody>{filtered.map((r, i) => (
              <tr key={i} className={drill ? 'clickable' : ''} onClick={drill ? () => setSel(r) : undefined}>
                {render(r, i)}
                {drill && <td className="text-right text-[#c7c7cc]"><ChevronRight size={15} /></td>}
              </tr>
            ))}</tbody>
          </table>
        </div>
      </div>
      {sel && <DrillPanel row={sel} onClose={() => setSel(null)} />}
    </>
  )
}

function Gauge({ value, size = 128, label, color = '#1a7f4b' }) {
  const r = (size - 16) / 2, c = 2 * Math.PI * r, off = c - (value / 100) * c
  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="gauge">
          <circle cx={size / 2} cy={size / 2} r={r} strokeWidth="10" fill="none" className="gauge-track" />
          <circle cx={size / 2} cy={size / 2} r={r} strokeWidth="10" fill="none" stroke={color} strokeDasharray={c} strokeDashoffset={off} className="gauge-arc" />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-2xl font-semibold text-[#1d1d1f]">{value}%</span></div>
      </div>
      {label && <span className="text-xs text-[#6e6e73] mt-2 text-center">{label}</span>}
    </div>
  )
}

const StageBar = ({ labels, current }) => (
  <div className="flex items-center gap-1 flex-wrap mb-5">
    {labels.map((l, i) => (
      <div key={i} className="flex items-center gap-1">
        <div className="flex flex-col items-center gap-1.5" style={{ minWidth: 92 }}>
          <div className={`stage-dot ${i < current ? 'stage-done' : i === current ? 'stage-current' : 'stage-todo'}`}>{i < current ? <CheckCircle2 size={15} /> : i + 1}</div>
          <span className="text-[10px] text-center text-[#6e6e73] leading-tight px-1">{l}</span>
        </div>
        {i < labels.length - 1 && <div className={`h-0.5 w-4 ${i < current ? 'bg-[#1a7f4b]' : 'bg-[#d2d2d7]'}`} />}
      </div>
    ))}
  </div>
)

function TrainingList({ trainings, kind }) {
  const titles = { mandatory: 'Mandatory Awareness', role: 'Role-Based Modules', policy: 'Policy Attestation' }
  return (<><Header icon={GraduationCap} title={titles[kind]} sub="Assigned curricula with hire-date-anchored annual re-invitation." /><Table cols={['Employee', 'Course', 'Assigned', 'Due', 'Completed', 'Status']} rows={trainings} render={(t) => (<><td className={primary}>{t.name}</td><td>{t.course}</td><td>{t.assignedDate}</td><td>{t.dueDate}</td><td>{t.completionDate || <span className={muted}>—</span>}</td><td><Pill status={t.status} /></td></>)} /></>)
}

function TrainingMatrix({ trainings }) {
  const c = trainings.filter(t => t.status === 'Compliant').length
  const pct = trainings.length ? Math.round((c / trainings.length) * 100) : 100
  return (<><Header icon={ShieldCheck} title="Training Compliance Matrix" sub="Automated annual re-invitation runs anchored on each employee's hire date." />
    <Metrics items={[{ label: 'Total Assignments', value: trainings.length, icon: GraduationCap }, { label: 'Compliant', value: c, color: 'text-[#1a7f4b]', icon: CheckCircle2 }, { label: 'Overdue', value: trainings.filter(t => t.status === 'Overdue').length, color: 'text-[#c0392b]', icon: Clock }, { label: 'Completion Rate', value: `${pct}%`, color: 'text-[#0b6fd1]', icon: GaugeCircle }]} />
    <Table cols={['Employee', 'Hire Date', 'Course', 'Due Date', 'Status']} rows={trainings} render={(t) => (<><td className={primary}>{t.name}</td><td>{t.hireDate}</td><td>{t.course}</td><td>{t.dueDate}</td><td><Pill status={t.status} /></td></>)} /></>)
}

function KillSwitch({ isAuditor }) {
  const [armed, setArmed] = useState(false)
  return (<><Header icon={Ban} title="Global Revocation Kill Switch" sub="Automated global token revocation kills sessions across all cloud & SSO gateways (Clause IAM-04)." />
    <div className="card-flat p-8 max-w-xl text-center">
      <div className={`w-20 h-20 rounded-full mx-auto flex items-center justify-center mb-4 ${armed ? 'bg-[#fdeceb] border-2 border-[#e11d48]' : 'bg-white border-2 border-[#d2d2d7]'}`}><Ban size={36} className={armed ? 'text-[#c0392b]' : 'text-[#86868b]'} /></div>
      <div className="text-[#1d1d1f] font-semibold">{armed ? 'KILL SWITCH ARMED' : 'Kill Switch Standby'}</div>
      <p className={`text-sm ${muted} mt-2`}>Instantly revoke all federated tokens for a terminated identity across AWS, Okta, GitHub & Entra.</p>
      <button disabled={isAuditor} onClick={() => { setArmed(a => !a); toast[armed ? 'success' : 'warning'](armed ? 'Kill switch disarmed' : 'Kill switch ARMED') }} className={`mt-5 px-6 py-2.5 rounded-full text-sm font-semibold ${armed ? 'bg-[#1d1d1f] text-white' : 'bg-[#e11d48] text-white'} disabled:opacity-40`}>{armed ? 'Disarm' : 'Arm Revocation'}</button>
    </div></>)
}

function VendorPipeline({ vendors }) {
  const stages = ['Intake Request', 'Security Questionnaire', 'SOC 2 / DPA Review', 'Risk Scoring', 'Approved & Onboarded']
  return (<><Header icon={ListChecks} title="5-Stage VRM Intake Pipeline" sub="Systematic due diligence from intake to approval." />
    {vendors.map(v => (<div key={v.id} className="card-plain bg-white p-4 mb-3"><div className="flex items-center justify-between mb-3"><div className="font-semibold text-[#1d1d1f]">{v.name} <span className={`text-xs ${muted} ml-2`}>{v.category}</span></div><Pill status={v.status} /></div><StageBar labels={stages} current={v.stage} /></div>))}</>)
}

function CalendarView({ calendar, api, isAuditor, onAdded }) {
  const [form, setForm] = useState({ date: '', code: '', title: '', cadence: 'Quarterly', assignee: '' })
  const add = async () => {
    if (!form.date || !form.title || !form.code) { toast.error('Date, code & title required'); return }
    try { await api('/calendar', { method: 'POST', body: JSON.stringify(form) }); toast.success('Control scheduled'); setForm({ date: '', code: '', title: '', cadence: 'Quarterly', assignee: '' }); onAdded() } catch (e) { toast.error('Failed', { description: e.message }) }
  }
  return (<><Header icon={CalendarClock} title="Compliance Calendar" sub="Recurring control scheduler with evidence-collection milestones." />
    <Table cols={['Due Date', 'Code', 'Control', 'Cadence', 'Assignee', 'Status']} rows={calendar} render={(c) => (<><td className="font-mono text-xs text-[#6d28d9]">{c.date}</td><td className="font-mono text-xs">{c.code}</td><td className={primary}>{c.title}</td><td>{c.cadence}</td><td>{c.assignee}</td><td><Pill status={c.status} /></td></>)} />
    {!isAuditor && (<div className="card-flat p-5 mt-5 max-w-3xl">
      <div className="text-sm font-semibold text-[#1d1d1f] mb-3 flex items-center gap-2"><Plus size={15} /> Custom control intake</div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3"><div><label className="field-label">Due Date</label><input type="date" className="field" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></div><div><label className="field-label">Code</label><input className="field" placeholder="CTL-XXX" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} /></div><div><label className="field-label">Cadence</label><select className="field" value={form.cadence} onChange={e => setForm({ ...form, cadence: e.target.value })}><option>Quarterly</option><option>Annual</option><option>Monthly</option><option>Biannual</option></select></div><div className="md:col-span-2"><label className="field-label">Title</label><input className="field" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div><div><label className="field-label">Assignee</label><input className="field" value={form.assignee} onChange={e => setForm({ ...form, assignee: e.target.value })} /></div></div>
      <button onClick={add} className="btn-blue mt-4 !py-2.5 text-sm"><Plus size={15} /> Schedule Control</button>
    </div>)}
  </>)
}

function RiskMatrix({ risks }) {
  const color = (s) => s >= 10 ? 'text-[#c0392b]' : s >= 8 ? 'text-[#b76e00]' : 'text-[#1a7f4b]'
  return (<><Header icon={Radar} title="Enterprise Risk Register Matrix" sub="Likelihood × impact scoring, each risk linked to mitigating internal controls." /><Table cols={['ID', 'Risk', 'Likelihood', 'Impact', 'Score', 'Treatment', 'Controls', 'Status']} rows={risks} render={(r) => (<><td className={mono}>{r.id}</td><td className={`${primary} max-w-xs`}>{r.title}</td><td>{r.likelihood}</td><td>{r.impact}</td><td className={`font-bold ${color(r.score)}`}>{r.score}</td><td>{r.treatment}</td><td className="flex gap-1 flex-wrap">{r.controls.map(c => <span key={c} className="fw-badge fw-nist">{c}</span>)}</td><td><Pill status={r.status} /></td></>)} /></>)
}

function ControlsEvidence({ controls, api, isAuditor, onFlagged }) {
  const [sel, setSel] = useState(null)
  const [comment, setComment] = useState('')
  const [reviewNotes, setReviewNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const totalFlags = controls.reduce((n, c) => n + (c.flags?.length || 0), 0)
  const passing = controls.filter(c => c.enabled && c.reviewStatus === 'Passed').length
  const pendingReview = controls.filter(c => c.enabled && (!c.reviewStatus || c.reviewStatus === 'Pending Review' || c.reviewStatus === 'In Review')).length
  const needsEv = controls.filter(c => c.enabled && c.reviewStatus === 'Needs Evidence').length

  const openControl = (c) => {
    setSel(c)
    setReviewNotes(c.reviewNotes || '')
    setComment('')
  }

  const certify = async (nextStatus) => {
    if (!sel) return
    setBusy(true)
    try {
      const r = await api(`/controls/${sel.id}/review`, {
        method: 'POST',
        body: JSON.stringify({ reviewStatus: nextStatus, reviewNotes }),
      })
      toast.success(`Control ${sel.id} marked ${nextStatus}`, { description: `Next 6-month review due ${r.control.nextReviewDue}` })
      setSel(s => ({ ...s, ...r.control }))
      onFlagged && onFlagged()
    } catch (e) { toast.error('Review update failed', { description: e.message }) } finally { setBusy(false) }
  }

  const submit = async () => {
    if (!comment.trim()) { toast.error('Add a comment describing the evidence you need'); return }
    setBusy(true)
    try {
      const r = await api(`/controls/${sel.id}/flag`, { method: 'POST', body: JSON.stringify({ comment }) })
      toast.success('Evidence requested', { description: `Control ${sel.id} flagged · audit logged` })
      setSel(s => ({ ...s, flags: [r, ...(s.flags || [])] }))
      setComment('')
      onFlagged && onFlagged()
    } catch (e) { toast.error('Failed', { description: e.message }) } finally { setBusy(false) }
  }
  return (<>
    <Header icon={ListChecks} title="Controls & Evidence (Semi-Annual Review)" sub={isAuditor ? 'Examine each control, semi-annual review certification status, and linked evidence artifacts.' : 'Master internal controls across all Scero modules. Controls start as Pending Review and are certified on a 6-month review cadence.'} />
    <Metrics items={[
      { label: 'Total Controls', value: controls.length, icon: ListChecks },
      { label: 'Certified Passed', value: passing, color: 'text-[#1a7f4b]', icon: CheckCircle2 },
      { label: 'Pending 6-Mo Review', value: pendingReview, color: pendingReview ? 'text-[#b76e00]' : 'text-[#1d1d1f]', icon: Clock },
      { label: 'Needs Evidence / Flags', value: needsEv + totalFlags, color: (needsEv + totalFlags) ? 'text-[#c0392b]' : 'text-[#1d1d1f]', icon: AlertTriangle },
    ]} />
    <div className="card-plain bg-white overflow-hidden">
      <div className="overflow-x-auto scero-scroll">
        <table className="tbl"><thead><tr><th>Control</th><th>Module</th><th>Requirement</th><th>Frameworks</th><th>Review Cycle</th><th>Next Due</th><th>Status</th><th></th></tr></thead>
          <tbody>{controls.map(c => (
            <tr key={c.id} className="clickable" onClick={() => openControl(c)}>
              <td className={mono}>{c.id}</td>
              <td>{c.module}</td>
              <td className="max-w-md text-[#515154]">{c.title}</td>
              <td><span className="flex gap-1 flex-wrap max-w-[200px]">{c.frameworks.map(f => <span key={f} className={`fw-badge ${fwClass(f)}`}>{f}</span>)}</span></td>
              <td className="text-xs text-[#6e6e73]">{c.reviewCadence || 'Semi-Annual (6 mo)'}</td>
              <td className="text-xs font-mono text-[#6e6e73]">{c.nextReviewDue || '—'}</td>
              <td><Pill status={c.status} /></td>
              <td className="text-right text-[#c7c7cc]"><ChevronRight size={15} /></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
    {sel && (<>
      <div className="drill-overlay" onClick={() => { setSel(null); setComment('') }} />
      <aside className="drill-panel scero-scroll">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-[#e5e5ea] sticky top-0 bg-white/90 backdrop-blur z-10">
          <div className={`w-9 h-9 rounded-xl ${sel.status === 'Passed' ? 'grad-emerald' : sel.enabled ? 'grad-brand' : 'grad-crimson'} flex items-center justify-center shrink-0`}><ListChecks size={16} className="text-white" /></div>
          <div className="min-w-0"><div className="text-[10px] uppercase tracking-wide text-[#86868b] font-semibold">Control {sel.id} · {sel.module}</div><div className="font-semibold text-[#1d1d1f] truncate">{sel.title}</div></div>
          <button onClick={() => { setSel(null); setComment('') }} className="ml-auto text-[#86868b] hover:text-[#1d1d1f]"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-5">
          <div><div className="text-[10px] uppercase tracking-wide text-[#86868b] font-semibold mb-1">Requirement</div><p className="text-sm text-[#515154] leading-relaxed">{sel.reqText}</p></div>
          <div className="flex items-center gap-2 flex-wrap">{sel.frameworks.map(f => <span key={f} className={`fw-badge ${fwClass(f)}`}>{f}</span>)}<Pill status={sel.status} /></div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="card-flat p-3"><div className="text-[10px] uppercase text-[#86868b] font-semibold">Review Cadence</div><div className="text-[#1d1d1f] font-medium mt-0.5">{sel.reviewCadence || 'Semi-Annual (6 months)'}</div></div>
            <div className="card-flat p-3"><div className="text-[10px] uppercase text-[#86868b] font-semibold">Next Review Due</div><div className="text-[#1d1d1f] font-mono mt-0.5">{sel.nextReviewDue || '—'}</div></div>
            <div className="card-flat p-3"><div className="text-[10px] uppercase text-[#86868b] font-semibold">Last Reviewed</div><div className="text-[#1d1d1f] font-mono mt-0.5">{sel.lastReviewedAt || 'Not reviewed yet'}</div></div>
            <div className="card-flat p-3"><div className="text-[10px] uppercase text-[#86868b] font-semibold">Reviewed By</div><div className="text-[#1d1d1f] mt-0.5">{sel.reviewedBy || 'Awaiting reviewer'}</div></div>
          </div>
          {!isAuditor && sel.enabled && (
            <div className="card-flat p-4">
              <div className="text-sm font-semibold text-[#1d1d1f] mb-1.5 flex items-center gap-2"><ShieldCheck size={15} className="text-[#0064e0]" /> Semi-Annual Compliance Review</div>
              <p className="text-xs text-[#6e6e73] mb-3">Controls remain Pending Review until evidence is verified for the current 6-month cycle.</p>
              <textarea className="field !h-20 resize-none mb-3" placeholder="Add compliance review notes or evidence verification summary…" value={reviewNotes} onChange={e => setReviewNotes(e.target.value)} />
              <div className="flex flex-wrap gap-2">
                <button disabled={busy} onClick={() => certify('Passed')} className="btn-blue !py-2 !px-3.5 text-xs"><CheckCircle2 size={13} /> Certify Passed</button>
                <button disabled={busy} onClick={() => certify('In Review')} className="btn-ghost !py-2 !px-3 text-xs">Mark In Review</button>
                <button disabled={busy} onClick={() => certify('Needs Evidence')} className="px-3 py-2 rounded-full text-xs font-semibold bg-[#fdeceb] text-[#c0392b] hover:opacity-90">Needs Evidence</button>
                {sel.reviewStatus !== 'Pending Review' && <button disabled={busy} onClick={() => certify('Pending Review')} className="btn-ghost !py-2 !px-3 text-xs">Reset Pending</button>}
              </div>
            </div>
          )}
          <div className="text-xs text-[#86868b]">Source policy: <span className="text-[#1d1d1f]">{sel.policyTitle}</span></div>
          <div>
            <div className="text-[10px] uppercase tracking-wide text-[#86868b] font-semibold mb-2">Evidence Artifacts ({sel.evidence?.length || 0})</div>
            <div className="space-y-2">{(sel.evidence || []).map(ev => (
              <div key={ev.ref} className="card-flat p-3">
                <div className="flex items-center justify-between gap-2"><div className="text-sm font-medium text-[#1d1d1f]">{ev.name}</div><Pill status={ev.status} /></div>
                <div className="text-xs text-[#86868b] mt-1 flex items-center gap-2 flex-wrap"><span className="font-mono">{ev.ref}</span> · {ev.type} · {ev.source} · {ev.collectedAt} {ev.automated && <span className="status-pill pill-blue">Automated</span>}</div>
              </div>
            ))}
            {(!sel.evidence || !sel.evidence.length) && <div className="text-sm text-[#86868b]">No evidence collected, control carved out.</div>}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wide text-[#86868b] font-semibold mb-2 flex items-center gap-1.5"><AlertTriangle size={12} /> Evidence Requests ({sel.flags?.length || 0})</div>
            <div className="space-y-2">{(sel.flags || []).map(f => (
              <div key={f.id} className="card-flat p-3 border-l-2 border-[#e0902a]">
                <div className="text-sm text-[#1d1d1f]">{f.comment}</div>
                <div className="text-[11px] text-[#86868b] mt-1 flex items-center gap-1.5">{f.requestedByName || f.requestedBy} · {(f.role || '').toUpperCase()} <Pill status={f.status} /></div>
              </div>
            ))}
            {(!sel.flags || !sel.flags.length) && <div className="text-xs text-[#86868b]">No open requests.</div>}
            </div>
          </div>
          <div className="card-flat p-4">
            <div className="text-sm font-semibold text-[#1d1d1f] mb-2 flex items-center gap-2"><AlertTriangle size={15} className="text-[#e0902a]" /> Flag control & request evidence</div>
            <textarea className="field !h-24 resize-none" placeholder="Describe the additional evidence required…" value={comment} onChange={e => setComment(e.target.value)} />
            <button disabled={busy} onClick={submit} className="btn-blue w-full justify-center mt-3 !py-2.5 text-sm"><AlertTriangle size={15} /> Submit Evidence Request</button>
          </div>
        </div>
      </aside>
    </>)}
  </>)
}

function Crosswalk({ crosswalk }) {
  return (<><Header icon={GitMerge} title="Framework Cross-Walk Mapping Engine" sub="One control, mapped many-to-many across SOC 2, ISO 27001 & NIST CSF." />
    <div className="grid md:grid-cols-3 gap-4">{Object.entries(crosswalk).map(([fw, items]) => (<div key={fw} className="card-plain bg-white p-4"><div className={`fw-badge ${fwClass(fw)} !text-sm mb-3`}>{fw}</div><div className="space-y-2">{items.map((it, i) => (<div key={i} className={`flex items-center justify-between text-xs p-2 rounded-lg ${it.enabled ? 'bg-[#f5f5f7]' : 'bg-[#fef6f6]'}`}><span className="font-mono text-[#515154]">{it.code}</span><span className={muted}>{it.control}</span>{it.enabled ? <CheckCircle2 size={13} className="text-[#1a7f4b]" /> : <XCircle size={13} className="text-[#c0392b]" />}</div>))}</div></div>))}</div></>)
}

function Integrations({ list, api, isAuditor, onDone }) {
  const test = async (id, name) => { try { const r = await api(`/integrations/${id}/test`, { method: 'POST' }); toast.success(`${name}: ${r.health}`, { description: `${r.latencyMs}ms · ${r.lastSync}` }); onDone() } catch (e) { toast.error('Failed', { description: e.message }) } }
  return (<><Header icon={Network} title="Integration Fabric (Pluggable Telemetry)" sub="Unified connector layer, cloud, identity, endpoint & the native Scero EM agent." />
    <div className="grid md:grid-cols-2 gap-4">{list.map(i => (<div key={i.id} className="card-plain bg-white p-4 flex items-center justify-between"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl grad-brand flex items-center justify-center"><Network size={18} className="text-white" /></div><div><div className="font-semibold text-[#1d1d1f] text-sm">{i.name}</div><div className={`text-xs ${muted}`}>{i.category} · {(i.capabilities || []).join(', ')}</div><div className="text-[10px] text-[#b0b0b5] mt-0.5">{i.lastSync ? `synced ${i.lastSync}` : 'never synced'}</div></div></div><div className="flex flex-col items-end gap-2"><Pill status={i.health} />{!isAuditor && <button onClick={() => test(i.id, i.name)} className="text-xs text-[#0071e3] hover:underline flex items-center gap-1"><RefreshCw size={11} /> Test</button>}</div></div>))}</div></>)
}

function AuditLog({ logs }) {
  return (<><Header icon={ScrollText} title="Immutable Audit & Attestation Log" sub="Append-only, tenant-scoped WORM trail of every control decision." />
    <div className="card-plain bg-white p-2 max-h-[70vh] overflow-y-auto scero-scroll">{logs.map(l => (<div key={l.id} className="flex items-start gap-3 p-3 border-b border-[#f0f0f2] last:border-0"><div className="w-2 h-2 rounded-full bg-[#0b6fd1] mt-1.5 shrink-0" /><div className="flex-1"><div className="text-sm text-[#1d1d1f] flex items-center gap-2"><span className="fw-badge fw-soc">{l.action}</span> <span className={`${muted} font-mono text-xs`}>{l.target}</span></div><div className={`text-xs ${muted} mt-1`}>{l.detail}</div><div className="text-[10px] text-[#b0b0b5] mt-0.5">{l.actor} · {new Date(l.ts).toLocaleString()}</div></div></div>))}</div></>)
}

function Hub({ summary, onExport, isAuditor }) {
  if (!summary) return <div className={muted}>Loading…</div>
  const totalCtl = Math.max(1, summary.totalControls || (summary.passingControls + summary.carvedOut))
  const pendingCount = summary.pendingReview ?? Math.max(0, totalCtl - summary.passingControls - summary.carvedOut)
  const scopePct = Math.round(((summary.activeScope ?? (totalCtl - summary.carvedOut)) / totalCtl) * 100)
  return (<><Header icon={GaugeCircle} title="Unified Compliance Hub" sub="Platform-wide compliance posture across all Scero modules on a semi-annual (6-month) review cycle." right={<button onClick={onExport} className="btn-blue !py-2.5 !px-4 text-sm"><FileText size={15} /> Export CPA Evidence</button>} />
    <div className="card-plain bg-white p-6 mb-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 place-items-center">
        <Gauge value={summary.overall} label="Certified compliance" color={summary.overall >= 80 ? '#1a7f4b' : summary.overall > 0 ? '#0b6fd1' : '#e0902a'} />
        <Gauge value={Math.round((summary.passingControls / totalCtl) * 100)} label="Controls passed" color="#0b6fd1" />
        <Gauge value={summary.training.rate} label="Training compliance" color="#6d28d9" />
        <Gauge value={scopePct} label="Active control scope" color="#ee6b1f" />
      </div>
    </div>
    <Metrics items={[
      { label: 'Certified Compliance', value: `${summary.overall}%`, color: summary.overall >= 80 ? 'text-[#1a7f4b]' : 'text-[#b76e00]', icon: GaugeCircle },
      { label: 'Controls Passed', value: `${summary.passingControls}/${totalCtl}`, color: 'text-[#0b6fd1]', icon: CheckCircle2 },
      { label: 'Pending 6-Mo Review', value: pendingCount, color: pendingCount > 0 ? 'text-[#b76e00]' : 'text-[#1a7f4b]', icon: Clock },
      { label: 'Carved-Out', value: summary.carvedOut, color: summary.carvedOut > 0 ? 'text-[#c0392b]' : 'text-[#1d1d1f]', icon: AlertTriangle },
    ]} />
    <div className="card-plain bg-white p-5">
      <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
        <div className="text-sm font-semibold text-[#1d1d1f]">Compliance by Module (6-Month Review Cadence)</div>
        <span className="status-pill pill-amber">Reviews occur every 6 months · open Controls &amp; Evidence to certify</span>
      </div>
      <div className="space-y-3.5">{summary.byModule.map(m => (
        <div key={m.module}>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-[#515154] font-medium">{m.title}</span>
            <span className={m.rate === 100 ? 'text-[#1a7f4b]' : 'text-[#b76e00]'}>{m.rate}% · {m.passed ?? 0}/{m.total} passed · {m.pendingReview ?? (m.total - (m.passed ?? 0) - m.disabled)} pending</span>
          </div>
          <div className="h-2 rounded-full bg-[#f0f0f2] overflow-hidden"><div className={`h-full transition-all ${m.rate === 100 ? 'bg-[#1a7f4b]' : m.rate > 0 ? 'bg-[#0064e0]' : 'bg-[#e0902a]'}`} style={{ width: `${m.rate}%` }} /></div>
        </div>
      ))}</div>
    </div>
    {isAuditor && <div className="card-flat p-4 mt-5 flex items-center gap-3 text-sm text-[#b76e00]"><Eye size={16} /> External Auditor Examination Console, evidence, policies & attestation logs are read-only.</div>}
  </>)
}

function PolicyLibrary({ policies, onOpen, single }) {
  return (<><Header icon={BookMarked} title={single ? 'Policies' : 'Enterprise Policy Library'} sub="Master governance documents with live clause scope and semi-annual review tracking." />
    <div className="grid md:grid-cols-2 gap-4">{policies.map(p => (<button key={p.id} onClick={() => onOpen(p.id)} className="card-a p-5 text-left group"><div className="flex items-start justify-between"><div><div className={`text-xs ${muted} font-mono`}>{p.id} · {p.version}</div><div className="font-semibold text-[#1d1d1f] mt-1 group-hover:text-[#0071e3]">{p.title}</div></div><span className={`status-pill ${p.compliance.rate === 100 ? 'pill-green' : 'pill-amber'}`}>{p.compliance.rate}% certified</span></div><p className={`text-sm ${muted} mt-2 line-clamp-2`}>{p.desc}</p><div className={`flex items-center justify-between mt-3 text-xs ${muted}`}><span>{p.clauses.length} clauses · {p.compliance.passed ?? 0} passed · {p.compliance.pendingReview ?? 0} pending</span><span className="text-[#0071e3] flex items-center gap-1">Open document <ChevronRight size={12} /></span></div></button>))}</div></>)
}

function ComplianceView({ module, policies }) {
  const pols = policies.filter(p => p.module === module)
  const clauses = pols.flatMap(p => p.clauses)
  const passed = clauses.filter(c => c.enabled && c.reviewStatus === 'Passed').length
  const pending = clauses.filter(c => c.enabled && (!c.reviewStatus || c.reviewStatus === 'Pending Review' || c.reviewStatus === 'In Review')).length
  const carved = clauses.filter(c => !c.enabled).length
  return (<><Header icon={ShieldCheck} title="Module Compliance" sub="Semi-annual (6-month) control certification status synced with the Unified Compliance Hub." />
    <Metrics items={[
      { label: 'Controls', value: clauses.length, icon: ListChecks },
      { label: 'Certified Passed', value: passed, color: 'text-[#1a7f4b]', icon: CheckCircle2 },
      { label: 'Pending 6-Mo Review', value: pending, color: pending ? 'text-[#b76e00]' : 'text-[#1d1d1f]', icon: Clock },
      { label: 'Certified Rate', value: `${clauses.length ? Math.round((passed / clauses.length) * 100) : 0}%`, color: 'text-[#0b6fd1]', icon: GaugeCircle },
    ]} />
    <Table cols={['Control', 'Requirement', 'Frameworks', 'Next 6-Mo Due', 'Status']} rows={clauses} render={(c) => (<><td className={mono}>{c.id}</td><td className="max-w-md text-[#515154]">{c.title}</td><td className="flex gap-1 flex-wrap max-w-xs">{c.fw.map(f => <span key={f} className={`fw-badge ${fwClass(f)}`}>{f}</span>)}</td><td className="text-xs font-mono text-[#6e6e73]">{c.nextReviewDue || '—'}</td><td><Pill status={!c.enabled ? 'Carved-Out' : (c.reviewStatus || 'Pending Review')} /></td></>)} /></>)
}

function PolicyDoc({ policy, onClose, onToggle, isAuditor }) {
  if (!policy) return null
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(4px)' }} onClick={onClose}>
      <div className="card-a w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden !shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-5 py-3 border-b border-[#e5e5ea] shrink-0 bg-white">
          <div className="w-8 h-8 rounded-xl grad-brand flex items-center justify-center shadow-sm"><BookMarked size={15} className="text-white" /></div>
          <div className="text-sm font-semibold text-[#1d1d1f] truncate">{policy.title}</div>
          <span className={`ml-auto status-pill ${policy.compliance.rate === 100 ? 'pill-green' : 'pill-amber'}`}>{policy.compliance.rate}% active</span>
          <button onClick={onClose} className="win-btn win-close ml-1" title="Close"><X size={18} /></button>
        </div>
        <div className="overflow-y-auto scero-scroll p-6 bg-white">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5 text-xs">{[['Version', policy.version], ['Effective', policy.effectiveDate], ['Owner', policy.owner], ['Scope', policy.scope]].map(([k, v]) => (<div key={k} className="card-flat p-3"><div className="text-[#86868b] uppercase text-[10px] font-medium">{k}</div><div className="text-[#1d1d1f] mt-0.5">{v}</div></div>))}</div>
          <p className={`text-sm ${muted} mb-6 leading-relaxed`}>{policy.overviewText}</p>
          <div className="space-y-3">{policy.clauses.map(c => (<div key={c.id} className={`card-plain p-4 ${c.enabled ? 'clause-active bg-white' : 'clause-disabled'}`}><div className="flex items-start justify-between gap-4"><div className="flex-1"><div className={`font-semibold text-sm ${c.enabled ? 'text-[#1d1d1f]' : 'clause-strike'}`}>{c.title}</div><p className={`text-xs mt-1.5 leading-relaxed ${c.enabled ? 'text-[#6e6e73]' : 'clause-strike'}`}>{c.reqText}</p>{!c.enabled && <div className="mt-2 text-[11px] text-[#c0392b] flex items-center gap-1.5"><AlertTriangle size={12} /> AUDIT CARVE-OUT, clause excluded from this control set.</div>}<div className="flex gap-1.5 flex-wrap mt-2.5">{c.fw.map(f => <span key={f} className={`fw-badge ${fwClass(f)}`}>{f}</span>)}{c.enabled && <span className="fw-badge fw-nist flex items-center gap-1"><span className="pulse-dot !w-1.5 !h-1.5" /> ACTIVE</span>}</div></div><button disabled={isAuditor} onClick={() => onToggle(policy.id, c.id, !c.enabled)} className={`shrink-0 w-11 h-6 rounded-full relative transition ${c.enabled ? 'bg-[#1a7f4b]' : 'bg-[#d2d2d7]'} disabled:opacity-40`}><span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${c.enabled ? 'left-[22px]' : 'left-0.5'}`} /></button></div></div>))}</div>
          {isAuditor && <div className="mt-5 text-xs text-[#b76e00] flex items-center gap-2"><Eye size={14} /> Read-only auditor view, clause toggles are disabled.</div>}
        </div>
      </div>
    </div>
  )
}

export function SceroModulePage({ moduleId }) {
  const app = useMemo(() => MODULE_APPS.find(a => a.id === moduleId), [moduleId])
  const [auth, setAuth] = useState(null)
  const [ready, setReady] = useState(false)
  const [tenant, setTenant] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mfa, setMfa] = useState('')
  const [busy, setBusy] = useState(false)
  const [subId, setSubId] = useState(() => app?.subapps?.[0]?.id || null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [store, setStore] = useState({})
  const [loading, setLoading] = useState(true)
  const [policyModal, setPolicyModal] = useState(null)

  const token = auth?.token || null
  const api = useCallback((path, opts = {}) => requestApi(API, path, opts, token), [token])

  useEffect(() => {
    if (moduleId === 'hr' && typeof window !== 'undefined') {
      window.location.replace('/modules/hr/')
      return
    }
    if (moduleId === 'vrm' && typeof window !== 'undefined') {
      window.location.replace('/modules/vrm/')
      return
    }
    if (moduleId === 'integrations' && typeof window !== 'undefined') {
      window.location.replace('/modules/integrations/')
      return
    }
    if (moduleId === 'snow' && typeof window !== 'undefined') {
      window.location.replace('/modules/snow/')
      return
    }
    try {
      const saved = window.localStorage.getItem('scero_auth')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (parsed?.token) {
          requestApi(API, '/auth/me', {}, parsed.token)
            .then(fresh => {
              const merged = { ...parsed, ...fresh }
              setAuth(merged)
              window.localStorage.setItem('scero_auth', JSON.stringify(merged))
            })
            .catch(() => {
              setAuth(null)
              window.localStorage.removeItem('scero_auth')
            })
            .finally(() => setReady(true))
          return
        }
      }
    } catch { }
    setReady(true)
  }, [moduleId])

  const load = useCallback(async () => {
    if (!token) return
    try {
      const [policies, employees, trainings, calendar, vendors, assets, risks, backups, integrations, audit, summary, controls, crosswalk] = await Promise.all([
        api('/policies'), api('/employees'), api('/trainings'), api('/calendar'), api('/vendors'), api('/assets'),
        api('/risks'), api('/backups'), api('/integrations'), api('/audit-logs'), api('/compliance/summary'), api('/controls'), api('/crosswalk'),
      ])
      setStore({ policies, employees, trainings, calendar, vendors, assets, risks, backups, integrations, audit, summary, controls, crosswalk })
    } catch (e) { toast.error('Load failed', { description: e.message }) } finally { setLoading(false) }
  }, [api, token])

  useEffect(() => { if (auth) load() }, [auth, load])

  const doLogin = async () => {
    if (!email.trim() || !password) { toast.error('Email and password are required'); return }
    setBusy(true)
    try {
      const data = await requestApi(API, '/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password, mfaToken: mfa, tenantSlug: tenant.trim() }),
      })
      setAuth(data)
      window.localStorage.setItem('scero_auth', JSON.stringify(data))
      toast.success(`Signed in as ${data.user.name}`)
    } catch (e) { toast.error('Authentication failed', { description: e.message }) } finally { setBusy(false) }
  }

  const onLogout = () => {
    setAuth(null)
    try { window.localStorage.removeItem('scero_auth') } catch { }
  }

  if (!app) {
    return (
      <div className="scero-root min-h-screen flex items-center justify-center p-6">
        <div className="card-a p-8 max-w-md text-center">
          <h1 className="text-lg font-bold text-[#1d1d1f]">Module not found</h1>
          <p className="text-sm text-[#6e6e73] mt-2">The module "{moduleId}" does not exist in Scero OS.</p>
          <a href="/?os=1" className="btn-blue mt-5 !py-2 !px-4 !text-xs">Back to Scero OS</a>
        </div>
      </div>
    )
  }

  if (!ready) {
    return <div className="scero-root min-h-screen flex items-center justify-center text-sm text-[#86868b]">Loading {app.label}…</div>
  }

  if (!auth) {
    return (
      <div className="scero-root min-h-screen relative overflow-hidden">
        <Toaster theme="light" position="top-right" richColors />
        <div className="hero-aura" />
        <div className="absolute inset-0 bg-grid bg-grid-fade" />
        <a href="/" className="fixed top-5 left-5 z-30 text-[#6e6e73] hover:text-[#1d1d1f] flex items-center gap-1.5 text-sm font-medium">
          <ArrowLeft size={16} /> Back to Scero
        </a>
        <div className="relative z-10 min-h-screen flex flex-col items-center justify-center py-16 px-5">
          <div className="flex items-center gap-2.5 mb-2">
            <SceroMark size={34} />
            <span className="text-[1.6rem] font-bold tracking-tight text-[#1d1d1f]">scero <span className="brand-word">{app.label}</span></span>
          </div>
          <p className="text-sm text-[#6e6e73] mb-7 text-center max-w-md">{app.tag}</p>
          <div className="card-a p-7 w-full max-w-[440px]">
            <h1 className="text-lg font-semibold text-[#1d1d1f]">Sign in to {app.label}</h1>
            <p className="text-xs text-[#6e6e73] mt-0.5 mb-5">Role-scoped MFA authentication</p>
            <div className="space-y-3">
              <div><label className="field-label">Organization Slug</label><input className="field" placeholder="your-organization" value={tenant} onChange={e => setTenant(e.target.value)} /></div>
              <div><label className="field-label">Work Email</label><input className="field" type="email" placeholder="you@company.com" value={email} onChange={e => setEmail(e.target.value)} /></div>
              <div><label className="field-label">Password</label><input type="password" className="field" placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} /></div>
              <div><label className="field-label flex items-center gap-1"><Fingerprint size={12} /> MFA Token (6 digits)</label><input className="field tracking-[0.28em]" maxLength={6} placeholder="000000" value={mfa} onChange={e => setMfa(e.target.value)} /></div>
            </div>
            <button disabled={busy} onClick={doLogin} className="btn-blue w-full justify-center mt-5">
              <LogIn size={16} /> {busy ? 'Authenticating…' : `Open ${app.label}`}
            </button>
          </div>
        </div>
      </div>
    )
  }

  const role = normalizeRole(auth.user?.role)
  const isAuditor = role === 'auditor'
  const roleMeta = getRoleMeta(role)
  const effectiveApps = Array.isArray(auth.effectiveApps) ? auth.effectiveApps : (auth.user?.effectiveApps || [])
  const hasAccess = role === 'platform_admin' || effectiveApps.includes(app.id)

  if (!hasAccess) {
    return (
      <div className="scero-root min-h-screen flex items-center justify-center p-6 bg-[#f5f5f7]">
        <Toaster theme="light" position="top-right" richColors />
        <div className="card-a p-8 max-w-md text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#fdeceb] mx-auto flex items-center justify-center mb-4">
            <Lock size={22} className="text-[#c0392b]" />
          </div>
          <h1 className="text-lg font-bold text-[#1d1d1f]">{app.label} Access Required</h1>
          <p className="text-sm text-[#6e6e73] mt-2">
            Your account ({auth.user.email}) does not currently have access to {app.label}. Request access from your Manager or Super Admin.
          </p>
          <div className="mt-6 flex justify-center gap-2.5">
            <a href="/?os=1" className="btn-blue !py-2 !px-4 !text-xs">Back to Scero OS</a>
          </div>
        </div>
      </div>
    )
  }

  const refreshPolicies = async () => {
    const [policies, audit, summary, controls, crosswalk] = await Promise.all([api('/policies'), api('/audit-logs'), api('/compliance/summary'), api('/controls'), api('/crosswalk')])
    setStore(s => ({ ...s, policies, audit, summary, controls, crosswalk }))
  }
  const toggleClause = async (policyId, clauseId, enabled) => {
    if (isAuditor) { toast.error('Read-only', { description: 'Auditor cannot modify controls' }); return }
    try {
      const res = await api(`/policies/${policyId}/clauses/${clauseId}/toggle`, { method: 'POST', body: JSON.stringify({ enabled }) })
      toast[enabled ? 'success' : 'warning'](enabled ? 'Clause activated' : 'Clause carved out', { description: `Compliance now ${res.policy.compliance.rate}% · audit logged` })
      await refreshPolicies()
    } catch (e) { toast.error('Failed', { description: e.message }) }
  }
  const refreshControls = async () => {
    const [controls, audit] = await Promise.all([api('/controls'), api('/audit-logs')])
    setStore(s => ({ ...s, controls, audit }))
  }

  const activeSub = app.subapps.find(su => su.id === subId) || app.subapps[0]
  const AppIcon = app.icon

  const renderView = (sub) => {
    const s = store
    if (!s.policies) return <div className={`${muted} text-sm p-8`}>Loading module…</div>
    switch (sub.type) {
      case 'trainingList': return <TrainingList trainings={s.trainings} kind={sub.tk} />
      case 'trainingMatrix': return <TrainingMatrix trainings={s.trainings} />
      case 'accessRequests': return (<><Header icon={KeyRound} title="Ticket-Backed Provisioning" sub="Least-privilege access granted only with documented approval (Clause IAM-01)." /><Table cols={['Ticket', 'User', 'System', 'Justification', 'Approver', 'Status']} rows={DS.accessRequests} render={(r) => (<><td className={mono}>{r.id}</td><td className={primary}>{r.user}</td><td>{r.system}</td><td className={muted}>{r.justification}</td><td>{r.approver}</td><td><Pill status={r.status} /></td></>)} /></>)
      case 'uar': return (<><Header icon={ListChecks} title="User Access Reviews (UAR)" sub="System owners certify rosters every 90 days (Clause IAM-02)." /><Table cols={['System', 'Reviewer', 'Accounts', 'Revoked', 'Cycle', 'Status']} rows={DS.uar} render={(r) => (<><td className={primary}>{r.system}</td><td>{r.reviewer}</td><td>{r.accounts}</td><td className="text-[#c0392b]">{r.revoked}</td><td>{r.cycle}</td><td><Pill status={r.status} /></td></>)} /></>)
      case 'pim': return (<><Header icon={Fingerprint} title="High-Privilege Accounts (PIM/PAM)" sub="Root & admin accounts bound to FIDO2 hardware keys, 1-hour sessions (Clause IAM-03)." /><Table cols={['Account', 'Owner', 'Auth Method', 'Session', 'Status']} rows={DS.pim} render={(r) => (<><td className="font-mono text-xs text-[#6d28d9]">{r.account}</td><td className={primary}>{r.owner}</td><td className="flex items-center gap-1.5"><Fingerprint size={13} className="text-[#6d28d9]" />{r.method}</td><td>{r.session}</td><td><Pill status={r.status} /></td></>)} /></>)
      case 'accessLogs': return (<><Header icon={ScrollText} title="Immutable Access Logs" sub="WORM-retained identity events streamed from CloudTrail & Okta." /><Table cols={['Timestamp', 'Actor', 'Event', 'Source', 'Result']} rows={DS.accessLogs} render={(r) => (<><td className={`font-mono text-xs ${muted}`}>{r.ts}</td><td>{r.actor}</td><td>{r.event}</td><td>{r.source}</td><td><Pill status={r.result} /></td></>)} /></>)
      case 'killswitch': return <KillSwitch isAuditor={isAuditor} />
      case 'vendors': return (<><Header icon={Building2} title="Vendor Library" sub="Central registry of all third-party subprocessors and their risk tier." /><Metrics items={[{ label: 'Vendors', value: s.vendors.length, icon: Building2 }, { label: 'Critical Tier', value: s.vendors.filter(v => v.tier === 'Critical').length, color: 'text-[#c0392b]', icon: AlertTriangle }, { label: 'SOC 2 Valid', value: s.vendors.filter(v => v.soc2 === 'Valid').length, color: 'text-[#1a7f4b]', icon: ShieldCheck }, { label: 'Active', value: s.vendors.filter(v => v.status === 'Active').length, color: 'text-[#0b6fd1]', icon: CheckCircle2 }]} /><Table cols={['ID', 'Vendor', 'Category', 'Tier', 'SOC 2', 'DPA', 'Status']} rows={s.vendors} render={(v) => (<><td className={mono}>{v.id}</td><td className={primary}>{v.name}</td><td>{v.category}</td><td><Pill status={v.tier} /></td><td><Pill status={v.soc2} /></td><td><Pill status={v.dpa} /></td><td><Pill status={v.status} /></td></>)} /></>)
      case 'vendorPipeline': return <VendorPipeline vendors={s.vendors} />
      case 'vendorReviews': return (<><Header icon={RefreshCw} title="Annual Review Tracking" sub="SOC 2 / ISO audit opinions collected annually (Clause VRM-01)." /><Table cols={['Vendor', 'Last Review', 'Next Due', 'SOC 2', 'Status']} rows={DS.vendorReviews} render={(r) => (<><td className={primary}>{r.vendor}</td><td>{r.last}</td><td>{r.next}</td><td><Pill status={r.soc2} /></td><td><Pill status={r.status} /></td></>)} /></>)
      case 'vendorOffboarding': return (<><Header icon={Power} title="Offboarding & Certificate of Destruction Vault" sub="Vendors purge data and provide a Certificate of Destruction within 30 days (Clause VRM-04)." /><Table cols={['Vendor', 'Ended', 'Cert. of Destruction', 'Purge', 'Status']} rows={DS.vendorOffboarding} render={(r) => (<><td className={primary}>{r.vendor}</td><td>{r.ended}</td><td><Pill status={r.cod} /></td><td><Pill status={r.purge} /></td><td><Pill status={r.status} /></td></>)} /></>)
      case 'backupSchedules': return (<><Header icon={Database} title="Automated Snapshot Schedules" sub="Hourly WORM-immutable snapshots, 30-day minimum retention (Clause BCP-01)." /><Table cols={['ID', 'Resource', 'Cadence', 'Retention', 'WORM', 'Last Snapshot', 'Status']} rows={s.backups} render={(b) => (<><td className={mono}>{b.id}</td><td className={primary}>{b.resource}</td><td>{b.cadence}</td><td>{b.retention}</td><td>{b.worm ? <CheckCircle2 size={16} className="text-[#1a7f4b]" /> : <XCircle size={16} className="text-[#c0392b]" />}</td><td className={`font-mono text-xs ${muted}`}>{b.lastSnapshot}</td><td><Pill status={b.status} /></td></>)} /></>)
      case 'backupLogs': return (<><Header icon={RefreshCw} title="Restore Logs & RTO/RPO Drills" sub="Biannual restoration drills prove RTO < 4h (Clause BCP-02)." /><Table cols={['Resource', 'Last Drill', 'RTO', 'RPO', 'Status']} rows={s.backups} render={(b) => (<><td className={primary}>{b.resource}</td><td>{b.lastRestoreDrill}</td><td className="text-[#1a7f4b]">{b.rto}</td><td>{b.rpo}</td><td><Pill status={b.status} /></td></>)} /></>)
      case 'baselineDevices': return (<><Header icon={Laptop} title="CIS Device Profiles (MDM)" sub="Endpoints enrolled in MDM enforcing AES-256, 5-min lock, auto-patch (Clause CFG-01)." /><Table cols={['Profile', 'Enrolled', 'Encryption', 'Lock', 'Drift', 'Status']} rows={DS.baselineDevices} render={(r) => (<><td className={primary}>{r.profile}</td><td>{r.enrolled}</td><td>{r.encryption}</td><td>{r.lock}</td><td>{r.drift}</td><td><Pill status={r.status} /></td></>)} /></>)
      case 'baselineSoftware': return (<><Header icon={Boxes} title="Golden Container Images" sub="Signed golden images with zero critical CVEs (Clause CFG-02)." /><Table cols={['Image', 'Signing', 'Critical CVEs', 'Registry', 'Status']} rows={DS.baselineSoftware} render={(r) => (<><td className={mono}>{r.image}</td><td>{r.signed}</td><td className="text-[#1a7f4b]">{r.criticalCves}</td><td>{r.registry}</td><td><Pill status={r.status} /></td></>)} /></>)
      case 'baselineCloud': return (<><Header icon={Cloud} title="Cloud Infrastructure IaC Sentinel" sub="Policy-as-code guardrails continuously evaluate cloud posture." /><Table cols={['Rule', 'Service', 'Drift', 'Status']} rows={DS.baselineCloud} render={(r) => (<><td className={primary}>{r.rule}</td><td>{r.service}</td><td>{r.drift}</td><td><Pill status={r.status} /></td></>)} /></>)
      case 'assets': return (<><Header icon={Laptop} title="Asset Register" sub="Hardware fleet tracking with custodian assignment and encryption state." /><Metrics items={[{ label: 'Fleet Assets', value: s.assets.length, icon: Laptop }, { label: 'Encrypted', value: s.assets.filter(a => (a.encryption || '').toLowerCase() !== 'none').length, color: 'text-[#1a7f4b]', icon: Lock }, { label: 'MDM Managed', value: s.assets.filter(a => a.mdm && a.mdm !== 'None').length, color: 'text-[#0b6fd1]', icon: Smartphone }, { label: 'Compliant', value: s.assets.filter(a => a.status === 'Compliant' || a.status === 'Active').length, color: 'text-[#6d28d9]', icon: CheckCircle2 }]} /><Table cols={['ID', 'Asset', 'Type', 'Custodian', 'Encryption', 'MDM', 'Status']} rows={s.assets} render={(a) => (<><td className={mono}>{a.id}</td><td className={primary}>{a.name}</td><td>{a.type}</td><td>{a.custodian}</td><td>{a.encryption}</td><td>{a.mdm}</td><td><Pill status={a.status} /></td></>)} /></>)
      case 'mdm': return (<><Header icon={Smartphone} title="MDM Device Control" sub="Jamf / Intune remote wipe and lock telemetry." /><Metrics items={[{ label: 'Managed Devices', value: DS.mdm.length, icon: Smartphone }, { label: 'Compliant', value: DS.mdm.filter(d => d.posture === 'Compliant').length, color: 'text-[#1a7f4b]', icon: CheckCircle2 }, { label: 'Jamf', value: DS.mdm.filter(d => d.mdm === 'Jamf').length, color: 'text-[#0b6fd1]', icon: Laptop }, { label: 'Intune', value: DS.mdm.filter(d => d.mdm === 'Intune').length, color: 'text-[#6d28d9]', icon: Server }]} /><Table cols={['Device', 'User', 'MDM', 'Posture', 'Last Check-in', 'Action']} rows={DS.mdm} render={(r) => (<><td className={primary}>{r.device}</td><td>{r.user}</td><td>{r.mdm}</td><td><Pill status={r.posture} /></td><td className={`font-mono text-xs ${muted}`}>{r.lastCheckin}</td><td className={`text-xs ${muted}`}>{r.action}</td></>)} /></>)
      case 'vuln': return (<><Header icon={ShieldAlert} title="Vulnerability Management" sub="Automated weekly CVE scans with a 7-day remediation SLA tracker." /><Metrics items={[{ label: 'Open Findings', value: DS.vuln.length, icon: ShieldAlert }, { label: 'Critical', value: DS.vuln.filter(v => v.sev === 'Critical').length, color: 'text-[#c0392b]', icon: AlertTriangle }, { label: 'High', value: DS.vuln.filter(v => v.sev === 'High').length, color: 'text-[#b76e00]', icon: TrendingUp }, { label: 'Within SLA', value: '100%', color: 'text-[#1a7f4b]', icon: Clock }]} /><Table cols={['CVE', 'Asset', 'Severity', 'Found', 'SLA', 'Due', 'Status']} rows={DS.vuln} render={(r) => (<><td className="font-mono text-xs text-[#c0392b]">{r.cve}</td><td>{r.asset}</td><td><Pill status={r.sev} /></td><td>{r.found}</td><td>{r.sla}</td><td>{r.due}</td><td><Pill status={r.status} /></td></>)} /></>)
      case 'siem': return (<><Header icon={Activity} title="SIEM & Audit Logging" sub="Immutable WORM event streams with 400-day retention." /><Table cols={['Timestamp', 'Source', 'Event', 'Severity', 'Retention']} rows={DS.siem} render={(r) => (<><td className={`font-mono text-xs ${muted}`}>{r.ts}</td><td>{r.source}</td><td>{r.event}</td><td><Pill status={r.severity} /></td><td className={`text-xs ${muted}`}>{r.retention}</td></>)} /></>)
      case 'servicenow': return (<><Header icon={Workflow} title="ServiceNow ITSM" sub="Bi-directional ticket integration for provisioning and change management." /><Table cols={['Ticket', 'Summary', 'Assigned', 'Synced', 'Status']} rows={DS.servicenow} render={(r) => (<><td className={mono}>{r.id}</td><td className={primary}>{r.short}</td><td>{r.assigned}</td><td>{r.synced}</td><td><Pill status={r.status} /></td></>)} /></>)
      case 'dsar': return (<><Header icon={FileText} title="DSAR Intake & Erasure SLA" sub="GDPR/CCPA requests authenticated and fulfilled within 30 days (Clause PRV-02)." /><Table cols={['ID', 'Data Subject', 'Type', 'Received', 'Due', 'Status']} rows={DS.dsar} render={(r) => (<><td className={mono}>{r.id}</td><td>{r.subject}</td><td>{r.type}</td><td>{r.received}</td><td>{r.due}</td><td><Pill status={r.status} /></td></>)} /></>)
      case 'dpia': return (<><Header icon={AlertTriangle} title="DPIA Risk Registry" sub="Data Protection Impact Assessments for sensitive processing (Clause PRV-01)." /><Table cols={['ID', 'System', 'Risk', 'PII', 'Owner', 'Status']} rows={DS.dpia} render={(r) => (<><td className={mono}>{r.id}</td><td>{r.system}</td><td><Pill status={r.risk} /></td><td>{r.pii}</td><td>{r.owner}</td><td><Pill status={r.status} /></td></>)} /></>)
      case 'customerOnboarding': return (<><Header icon={ListChecks} title="Tenant Onboarding & KMS Verification" sub="Logical isolation or dedicated KMS envelope encryption per tenant (Clause CST-01)." /><Table cols={['Tenant', 'Isolation', 'Region', 'Verified', 'Status']} rows={DS.customerOnboarding} render={(r) => (<><td className={primary}>{r.tenant}</td><td>{r.isolation}</td><td>{r.region}</td><td><Pill status={r.verified} /></td><td><Pill status={r.status} /></td></>)} /></>)
      case 'customerOffboarding': return (<><Header icon={Power} title="Customer Offboarding & Data Purge SLA" sub="Data exported to customer and purged from backups within 30 days (Clause CST-02)." /><Table cols={['Tenant', 'Trigger', 'Export', 'Purge', 'SLA', 'Status']} rows={DS.customerOffboarding} render={(r) => (<><td className={primary}>{r.tenant}</td><td>{r.trigger}</td><td><Pill status={r.export} /></td><td><Pill status={r.purge} /></td><td>{r.sla}</td><td><Pill status={r.status} /></td></>)} /></>)
      case 'calendar': return <CalendarView calendar={s.calendar} api={api} isAuditor={isAuditor} onAdded={load} />
      case 'riskMatrix': return <RiskMatrix risks={s.risks} />
      case 'controls': return <ControlsEvidence controls={s.controls} api={api} isAuditor={isAuditor} onFlagged={refreshControls} />
      case 'controlsEvidence': return <ControlsEvidence controls={s.controls} api={api} isAuditor={isAuditor} onFlagged={refreshControls} />
      case 'crosswalk': return <Crosswalk crosswalk={s.crosswalk} />
      case 'integrations': return <Integrations list={s.integrations} api={api} isAuditor={isAuditor} onDone={load} />
      case 'auditlog': return <AuditLog logs={s.audit} />
      case 'hub': return <Hub summary={s.summary} onExport={() => toast.success('CPA Evidence Package exported', { description: 'Signed ZIP generated for external auditor' })} isAuditor={isAuditor} />
      case 'policyLibrary': return <PolicyLibrary policies={s.policies} onOpen={setPolicyModal} />
      case 'policy': return <PolicyLibrary policies={s.policies.filter(p => p.module === sub.pmod)} onOpen={setPolicyModal} single />
      case 'compliance': return <ComplianceView module={sub.pmod} policies={s.policies} />
      case 'resOverview': return <ResilienceOverview api={api} onNavigate={setSubId} />
      case 'resPlans': return <PlansView api={api} isAuditor={isAuditor} orgName={auth.org?.name} />
      case 'resBia': return <BiaView api={api} isAuditor={isAuditor} />
      case 'resTabletop': return <TabletopView api={api} isAuditor={isAuditor} auth={auth} />
      case 'trustAdmin': return <TrustAdmin key={sub.tab} api={api} isAuditor={isAuditor} initialTab={sub.tab} />
      default: return <div className={`${muted} p-8`}>Module view: {sub.type}</div>
    }
  }

  return (
    <div className="scero-root min-h-screen flex flex-col bg-[#f5f5f7]">
      <Toaster theme="light" position="top-right" richColors />

      {/* Top Navigation Bar */}
      <header className="nav-blur sticky top-0 z-40 h-16 px-4 md:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button onClick={() => setMobileOpen(true)} className="lg:hidden win-btn"><Menu size={18} /></button>
          <a href="/?os=1" className="btn-outline !py-1.5 !px-3 !text-xs hidden sm:inline-flex" title="Back to Scero OS Launchpad">
            <ArrowLeft size={13} /> Scero OS
          </a>
          <div className="h-5 w-px bg-[#e5e5ea] hidden sm:block" />
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-8 h-8 rounded-xl ${app.grad} flex items-center justify-center shadow-sm shrink-0`}>
              <AppIcon size={16} className="text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[0.98rem] font-bold text-[#1d1d1f] tracking-tight truncate">{app.label}</span>
                <span className="chip hidden md:inline">{app.badge}</span>
                {isAuditor && <span className="status-pill pill-amber"><Eye size={10} /> READ-ONLY</span>}
              </div>
              <div className="text-[11px] text-[#86868b] truncate">{auth.org?.name || 'Organization'}</div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {store.summary && (
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#e5e5ea] text-xs font-medium text-[#1a7f4b]">
              <span className="pulse-dot" /> {store.summary.overall}% compliant
            </div>
          )}
          <div className="flex items-center gap-2 bg-white border border-[#e5e5ea] rounded-full pl-1.5 pr-2.5 py-1">
            <div className="w-7 h-7 rounded-full grad-brand flex items-center justify-center text-[10px] font-bold text-white">
              {(auth.user.name || 'U').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
            </div>
            <div className="hidden sm:block leading-tight">
              <div className="text-xs font-semibold text-[#1d1d1f] max-w-[120px] truncate">{auth.user.name}</div>
              <div className="text-[9px] uppercase tracking-wide text-[#86868b]">{roleMeta.short}</div>
            </div>
            <button onClick={onLogout} title="Sign out" className="ml-1 text-[#86868b] hover:text-[#c0392b] transition"><Power size={14} /></button>
          </div>
        </div>
      </header>

      {/* Body: Left In-Page Sidebar + Main Content */}
      <div className="flex flex-1 min-h-0">
        <aside className="hidden lg:flex flex-col w-64 shrink-0 bg-white border-r border-[#e5e5ea] p-4 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto scero-scroll">
          <div className="text-[10px] uppercase tracking-[0.1em] text-[#86868b] font-bold px-2.5 mb-2">
            {app.label} Views
          </div>
          <nav className="space-y-1 flex-1">
            {app.subapps.map(su => {
              const Icon = su.icon
              const active = activeSub?.id === su.id
              return (
                <button
                  key={su.id}
                  onClick={() => setSubId(su.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[0.86rem] transition ${
                    active ? 'bg-[#e7f1fd] text-[#0064e0] font-semibold' : 'text-[#515154] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]'
                  }`}
                >
                  <Icon size={16} className={active ? 'text-[#0064e0]' : 'text-[#86868b]'} />
                  <span className="flex-1 text-left leading-tight">{su.label}</span>
                </button>
              )
            })}
          </nav>
          <div className="mt-4 pt-4 border-t border-[#ececed]">
            <a href="/?os=1" className="w-full btn-outline !py-2 !px-3 !text-xs justify-center">
              <ArrowLeft size={13} /> All Modules
            </a>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-[#0b1220]/40" onClick={() => setMobileOpen(false)} />
            <aside className="relative w-72 max-w-[85vw] bg-white h-full p-4 flex flex-col shadow-2xl z-10 overflow-y-auto">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#e5e5ea]">
                <div className="flex items-center gap-2"><SceroMark size={24} /><span className="font-bold text-[#1d1d1f]">{app.label}</span></div>
                <button onClick={() => setMobileOpen(false)} className="win-btn"><X size={18} /></button>
              </div>
              <nav className="space-y-1 flex-1">
                {app.subapps.map(su => {
                  const Icon = su.icon
                  const active = activeSub?.id === su.id
                  return (
                    <button
                      key={su.id}
                      onClick={() => { setSubId(su.id); setMobileOpen(false) }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition ${
                        active ? 'bg-[#e7f1fd] text-[#0064e0] font-semibold' : 'text-[#515154] hover:bg-[#f5f5f7]'
                      }`}
                    >
                      <Icon size={16} />
                      <span className="flex-1 text-left">{su.label}</span>
                    </button>
                  )
                })}
              </nav>
              <a href="/?os=1" className="mt-4 btn-outline !py-2 !px-3 !text-xs justify-center"><ArrowLeft size={13} /> Back to Scero OS</a>
            </aside>
          </div>
        )}

        <main className="flex-1 min-w-0 p-5 md:p-8 overflow-x-hidden">
          <div className="max-w-6xl mx-auto animate-mac-fade" key={activeSub?.id}>
            {loading ? <div className="text-sm text-[#86868b] py-12 text-center">Loading {app.label}…</div> : (activeSub ? renderView(activeSub) : null)}
          </div>
        </main>
      </div>

      <Copilot api={api} context={`${app.label} > ${activeSub?.label || ''}`} />
      {policyModal && <PolicyDoc policy={store.policies?.find(p => p.id === policyModal)} onClose={() => setPolicyModal(null)} onToggle={toggleClause} isAuditor={isAuditor} />}
    </div>
  )
}
