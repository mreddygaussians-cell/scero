'use client'

import { useEffect, useState, useMemo, useCallback, useRef } from 'react'
import { Toaster, toast } from 'sonner'
import {
  Users, GraduationCap, KeyRound, Building2, HardDrive, SlidersHorizontal, CalendarClock,
  Lock, Briefcase, GitMerge, Laptop, Smartphone, ShieldAlert, Activity, Workflow,
  BookMarked, ShieldCheck, ArrowLeft, X, ChevronRight, Shield, Fingerprint, Plus,
  CheckCircle2, XCircle, Clock, Zap, FileText, Network, Database, Cloud,
  AlertTriangle, Eye, LogIn, Sparkles, Layers, GaugeCircle, Radar, Menu,
  UserCog, Ban, ScrollText, ListChecks, Boxes, RefreshCw, Power, ArrowRight, Star,
  Globe, Server, Play, Check, Search, SlidersHorizontal as FilterIcon, TrendingUp, ExternalLink,
  Maximize2, Minimize2, GitBranch, LifeBuoy, BadgeCheck, Swords, Inbox, MessageSquare, Sparkles as AiIcon
} from 'lucide-react'
import { ResilienceOverview, BiaView, PlansView, TabletopView } from '@/components/scero/Resilience'
import { TrustAdmin } from '@/components/scero/TrustAdmin'
import { Copilot } from '@/components/scero/Copilot'
import { requestApi } from '@/lib/scero/staticApi'

const API = process.env.NEXT_PUBLIC_API_URL || '/api'
const LOGO = '/scero-logo.png'
const IMG = {
  soc: 'https://images.unsplash.com/photo-1648611648035-805e9ae87437',
  team: 'https://images.unsplash.com/photo-1599585113438-291af1a8d1db',
  data: 'https://images.pexels.com/photos/17489163/pexels-photo-17489163.jpeg',
  person: 'https://images.unsplash.com/photo-1589386417686-0d34b5903d23',
}

/* Scroll-reveal */
function useReveal() {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current; if (!el) return
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } })
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return ref
}
function Reveal({ children, className = '', variant = 'reveal', delay = 0 }) {
  const ref = useReveal()
  return <div ref={ref} className={`${variant} ${className}`} style={delay ? { transitionDelay: `${delay}ms` } : undefined}>{children}</div>
}

/* Animated network-motion background (canvas) */
function MotionCanvas() {
  const ref = useRef(null)
  useEffect(() => {
    const canvas = ref.current; if (!canvas) return
    const ctx = canvas.getContext('2d'); if (!ctx) return
    const reduce = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2)
    const COLORS = ['rgba(11,111,209,', 'rgba(42,139,230,', 'rgba(238,107,31,']
    let W = 0, H = 0, nodes = [], raf
    const resize = () => {
      W = canvas.clientWidth; H = canvas.clientHeight
      canvas.width = Math.max(1, W * dpr); canvas.height = Math.max(1, H * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.max(24, Math.min(80, Math.floor(W / 20)))
      nodes = Array.from({ length: count }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35, c: COLORS[Math.floor(Math.random() * COLORS.length)] }))
    }
    const draw = () => {
      ctx.clearRect(0, 0, W, H)
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i]
        n.x += n.vx; n.y += n.vy
        if (n.x < 0 || n.x > W) n.vx *= -1
        if (n.y < 0 || n.y > H) n.vy *= -1
        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j], dx = n.x - m.x, dy = n.y - m.y, d = Math.hypot(dx, dy)
          if (d < 135) { ctx.strokeStyle = n.c + (0.16 * (1 - d / 135)).toFixed(3) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(m.x, m.y); ctx.stroke() }
        }
      }
      for (const n of nodes) { ctx.fillStyle = n.c + '0.6)'; ctx.beginPath(); ctx.arc(n.x, n.y, 1.8, 0, Math.PI * 2); ctx.fill() }
      raf = requestAnimationFrame(draw)
    }
    resize()
    if (reduce) { draw() } else { draw() }
    if (reduce && raf) cancelAnimationFrame(raf)
    window.addEventListener('resize', resize)
    return () => { if (raf) cancelAnimationFrame(raf); window.removeEventListener('resize', resize) }
  }, [])
  return <canvas ref={ref} className="motion-canvas" aria-hidden="true" />
}

/* Public contact form (routes to inbox@gaussians.com) */
function ContactForm() {
  const api = useApi(null)
  const [form, setForm] = useState({ name: '', email: '', company: '', phone: '', topic: 'Book a demo', message: '' })
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const submit = async () => {
    if (!form.name || !form.email || !form.message) { toast.error('Please add your name, email and message'); return }
    setBusy(true)
    try { const r = await api('/contact', { method: 'POST', body: JSON.stringify(form) }); setDone(true); toast.success('Request sent', { description: `Routed to ${r.routedTo}` }) }
    catch (e) { toast.error('Could not send', { description: e.message }) } finally { setBusy(false) }
  }
  if (done) return (
    <div className="card-a p-8 text-center">
      <div className="w-14 h-14 rounded-full bg-[#e3f6ec] mx-auto flex items-center justify-center"><Check size={26} className="text-[#1a7f4b]" /></div>
      <h3 className="mt-4 text-xl font-semibold text-[#1d1d1f]">Thanks, we&apos;ve got it.</h3>
      <p className="mt-2 text-[#6e6e73]">Your request was routed to <span className="text-[#0b6fd1]">inbox@gaussians.com</span>. Our team will reach out shortly.</p>
      <button onClick={() => { setDone(false); setForm({ name: '', email: '', company: '', phone: '', topic: 'Book a demo', message: '' }) }} className="btn-outline mt-6">Send another</button>
    </div>
  )
  return (
    <div className="card-a p-7">
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2 sm:col-span-1"><label className="field-label">Full name*</label><input className="field" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
        <div className="col-span-2 sm:col-span-1"><label className="field-label">Work email*</label><input className="field" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
        <div className="col-span-2 sm:col-span-1"><label className="field-label">Company</label><input className="field" value={form.company} onChange={e => setForm({ ...form, company: e.target.value })} /></div>
        <div className="col-span-2 sm:col-span-1"><label className="field-label">Phone</label><input className="field" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
        <div className="col-span-2"><label className="field-label">I&apos;m interested in</label><select className="field" value={form.topic} onChange={e => setForm({ ...form, topic: e.target.value })}><option>Book a demo</option><option>Pricing & plans</option><option>Security / auditor access</option><option>Partnership</option><option>Support</option></select></div>
        <div className="col-span-2"><label className="field-label">Message*</label><textarea className="field !h-28 resize-none" value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} placeholder="Tell us about your compliance goals…" /></div>
      </div>
      <button disabled={busy} onClick={submit} className="btn-blue w-full justify-center mt-4">{busy ? 'Sending…' : <>Send request <ArrowRight size={16} /></>}</button>
      <p className="text-[11px] text-[#86868b] mt-3 text-center">By submitting you agree to be contacted at the details provided. Routed to inbox@gaussians.com.</p>
    </div>
  )
}

function useApi(token) {
  return useCallback(async (path, opts = {}) => requestApi(API, path, opts, token), [token])
}

/* ------------------------------------------------------------------ APPS */
const APPS = [
  { id: 'hr', label: 'HR Suite', icon: Users, grad: 'grad-pink', badge: 'HR & ORG', kind: 'suite', module: 'HR', tag: 'Automated HR governance from screening to 24-hour offboarding.',
    subapps: [
      { id: 'registry', label: 'Employee Registry', icon: Users, type: 'employees' },
      { id: 'orgtree', label: 'Org Hierarchy Tree', icon: Network, type: 'orgtree' },
      { id: 'onboarding', label: 'Onboarding Pipeline', icon: ListChecks, type: 'onboarding' },
      { id: 'rolechange', label: 'Role Change Requests', icon: UserCog, type: 'rolechange' },
      { id: 'disciplinary', label: 'Disciplinary Ledger', icon: ScrollText, type: 'disciplinary' },
      { id: 'offboarding', label: 'Offboarding Pipeline', icon: Power, type: 'offboarding' },
      { id: 'policy', label: 'HR Policies', icon: BookMarked, type: 'policy', pmod: 'HR' },
      { id: 'compliance', label: 'HR Compliance', icon: ShieldCheck, type: 'compliance', pmod: 'HR' },
    ] },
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
  { id: 'snow', label: 'ServiceNow ITSM', icon: Workflow, grad: 'grad-blue', badge: 'TICKETS', kind: 'module', tag: 'Bi-directional ticket integration.',
    subapps: [{ id: 'snow', label: 'Ticket Bridge', icon: Workflow, type: 'servicenow' }] },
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

/* Brand logo lockup */
const SceroMark = ({ size = 30, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={`scero-mark ${className}`}>
    <path d="M24 3 L41 9.6 V22.5 C41 32.8 33.6 40.3 24 44 C14.4 40.3 7 32.8 7 22.5 V9.6 Z" fill="#0064e0" />
    <path d="M15 24 l6.2 6.2 L34 17" stroke="#ffffff" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </svg>
)
const Logo = ({ size = 30, dark }) => (
  <div className="flex items-center gap-2.5">
    <SceroMark size={size} />
    <span className="text-[1.55rem] font-bold tracking-tight text-[#1d1d1f]">scero</span>
  </div>
)

/* ================================================================== MARKETING */
/* ============================ MULTI-PAGE MARKETING SITE ============================ */
const NAV_LINKS = [['platform', 'Platform'], ['modules', 'Modules'], ['frameworks', 'Frameworks'], ['services', 'Services'], ['pricing', 'Pricing'], ['company', 'Company']]
const FRAMEWORK_GROUPS = [
  { g: 'Security & Trust', color: 'fw-soc', items: ['SOC 1', 'SOC 2', 'SOC 3', 'ISO 27001', 'CSA STAR', 'PCI DSS', 'HITRUST', 'Cyber Essentials', 'CMMC'] },
  { g: 'Cyber & AI Governance', color: 'fw-nist', items: ['NIST CSF', 'NIST AI RMF', 'ISO 42001'] },
  { g: 'Privacy', color: 'fw-iso', items: ['HIPAA', 'GDPR', 'CCPA'] },
]
const SERVICE_PILLARS = [
  { icon: ShieldCheck, t: 'Risk & Governance', d: 'Manage technology and third-party risks with confidence through effective governance, oversight and risk management practices.', items: ['IT Risk Assessments', 'Third Party Risk Management', 'Vendor Due Diligence', 'Technology Governance: IT, Cloud, AI, Cyber, Data, Third Party', 'Technology Risk Management', 'Risk Framework Design', 'Control Validation'] },
  { icon: FileText, t: 'Audit & Assurance', d: 'Prepare for audits, validate controls and demonstrate assurance through independent reviews and structured assessment programs.', items: ['SOX', 'ITGC Testing', 'ITAC Testing', 'Internal Audit', 'Technology Assurance', 'Audit Readiness', 'Audit Support'] },
  { icon: Users, t: 'Managed Services', d: 'Extend your team with experienced professionals who help operate and manage compliance, risk and assurance activities at scale.', items: ['Compliance Operations', 'Audit Coordination', 'Evidence Collection', 'Customer Security Questionnaires', 'Continuous Compliance Monitoring'] },
  { icon: GitBranch, t: 'Program Implementation & Transformation', d: 'Turn strategy into execution by building and embedding governance, security and compliance capabilities that deliver lasting value.', items: ['Security Program Development', 'Framework Implementation', 'Policy & Procedure Development', 'Control Design & Implementation', 'Training & Awareness Programs', 'Compliance Transformation', 'Remediation Management', 'Continuous Improvement Initiatives'] },
]
const LOGOS = ['NORTHWIND', 'Quantiva', 'BYTEFORGE', 'Meridian', 'HELIXPAY', 'Vertex', 'CLOUDNINE', 'Aurora']
const TESTIMONIALS = [
  { q: 'We collapsed six tools and a wall of spreadsheets into Scero. SOC 2 evidence is now continuous and our auditor logs in read-only to pull it themselves.', n: 'Elena Rostova', r: 'CISO', co: 'Northwind', c: '#0064e0' },
  { q: 'Onboarding, access reviews and vendor intake all run as pipelines now. Compliance stopped being a quarterly fire drill and became part of how we operate.', n: 'Marcus Vance', r: 'Head of GRC', co: 'Quantiva', c: '#0f766e' },
  { q: 'The cross-walk engine is the killer feature. One control change updates SOC 2, ISO and NIST at once. Our ISO 27001 surveillance audit was painless.', n: 'Priya Nair', r: 'VP Security', co: 'ByteForge', c: '#6d28d9' },
  { q: 'Integrations pull evidence automatically, so our controls stay green without anyone chasing screenshots. We cut evidence prep by over 80%.', n: 'David Chen', r: 'Security Lead', co: 'Meridian', c: '#c2410c' },
  { q: 'Multi-tenant provisioning let us stand up a dedicated auditor portal per client in minutes. Role-based access to each app is exactly what we needed.', n: 'Sofia Alvarez', r: 'Compliance Director', co: 'HelixPay', c: '#0891b2' },
  { q: 'Immutable audit logs plus a live posture dashboard means we walk into every audit already prepared. Scero is our single source of truth.', n: 'Tom Becker', r: 'CTO', co: 'CloudNine', c: '#be185d' },
]
const MODULE_GROUPS = [
  { g: 'People & Access', ids: ['hr', 'train', 'iam'] },
  { g: 'Third-Party & Data', ids: ['vrm', 'prv', 'cust'] },
  { g: 'Infrastructure & Resilience', ids: ['bcp', 'cfg', 'asset', 'mdm'] },
  { g: 'Detection & Operations', ids: ['vuln', 'siem', 'snow', 'cal'] },
  { g: 'Governance', ids: ['grc', 'pol', 'hub'] },
  { g: 'Resilience & Trust', ids: ['resilience', 'trust'] },
]
const MODULE_DESC = {
  hr: 'Employee registry, auto org-tree, 7-stage onboarding, RBAC recertification and offboarding ledgers.',
  train: 'Mandatory awareness, role-based modules, policy attestation and an annual re-invitation engine.',
  iam: 'Ticket-backed provisioning, quarterly access reviews, FIDO2 privileged accounts and a global kill switch.',
  vrm: 'Five-stage vendor intake, SOC 2 collection, DPA execution and a certificate-of-destruction vault.',
  prv: 'DSAR intake with erasure SLAs and a DPIA risk registry for privacy-by-design.',
  cust: 'Tenant isolation, dedicated KMS verification and customer data-purge SLAs.',
  bcp: 'Automated snapshot schedules, WORM immutability and RTO/RPO restore drills.',
  cfg: 'CIS device profiles, golden container images and IaC sentinel rules.',
  asset: 'Hardware fleet tracking with custodian assignment and encryption state.',
  mdm: 'Jamf / Intune remote wipe and lock telemetry across the fleet.',
  vuln: 'Automated weekly CVE scans with a 7-day remediation SLA tracker.',
  siem: 'WORM log retention and immutable event streams for forensics.',
  snow: 'Bi-directional ServiceNow ticket integration for change and incidents.',
  cal: 'Recurring control scheduler with evidence-collection milestones.',
  grc: 'Enterprise risk register, master controls catalog and the framework cross-walk engine.',
  pol: 'Master governance documents with live clause toggles and audit carve-outs.',
  hub: 'Continuous posture, auditor attestation console and CPA evidence export.',
  resilience: 'BCP & DR plans drafted with AI, business impact analysis with criticality tiers, and guided tabletop exercises with scoring.',
  trust: 'A branded public Trust Center with gated security reports, access approvals and AI answers for customer questionnaires.',
}

function MarketingNav({ mp, setMp, onLaunch }) {
  const [open, setOpen] = useState(false)
  const go = (p) => { setMp(p); setOpen(false) }
  return (
    <header className="nav-blur sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between">
        <button onClick={() => go('home')} className="flex items-center"><Logo size={28} /></button>
        <nav className="hidden md:flex items-center gap-8 text-[0.85rem] font-medium">
          {NAV_LINKS.map(([id, label]) => (
            <button key={id} onClick={() => go(id)} className={`transition ${mp === id ? 'text-[#0064e0]' : 'text-[#1d1d1f]/75 hover:text-[#1d1d1f]'}`}>{label}</button>
          ))}
        </nav>
        <div className="flex items-center gap-2.5">
          <button onClick={onLaunch} className="hidden sm:inline text-[0.85rem] font-medium text-[#0064e0] hover:underline">Log in</button>
          <button onClick={onLaunch} className="btn-blue !py-2 !px-4 !text-[0.85rem]">Launch App <ChevronRight size={15} /></button>
          <button onClick={() => setOpen(o => !o)} className="md:hidden win-btn"><Menu size={18} /></button>
        </div>
      </div>
      {open && <div className="md:hidden border-t border-[#e5e5ea] bg-white px-5 py-3 flex flex-col gap-1">{[['home', 'Home'], ...NAV_LINKS, ['contact', 'Contact']].map(([id, label]) => <button key={id} onClick={() => go(id)} className="text-left py-2 text-sm text-[#1d1d1f]">{label}</button>)}</div>}
    </header>
  )
}
function MarketingFooter({ setMp, onLaunch }) {
  return (
    <footer className="border-t border-[#e5e5ea]">
      <div className="max-w-7xl mx-auto px-5 md:px-8 py-14 grid grid-cols-2 md:grid-cols-5 gap-8 text-sm">
        <div className="col-span-2"><Logo size={26} /><p className="mt-4 text-[#6e6e73] max-w-xs leading-relaxed">The Unified Compliance & Operations OS. Operationalize compliance across SOC 2, ISO 27001 and NIST CSF.</p>
          <div className="mt-5 space-y-2 text-[#6e6e73]">
            <a href="mailto:inbox@gaussians.com" className="flex items-center gap-2 hover:text-[#0064e0]"><FileText size={15} className="text-[#0064e0]" /> inbox@gaussians.com</a>
            <a href="tel:+917397432999" className="flex items-center gap-2 hover:text-[#0064e0]"><Fingerprint size={15} className="text-[#0064e0]" /> +91 73974 32999</a>
          </div>
        </div>
        {[['Product', [['platform', 'Platform'], ['modules', 'Modules'], ['pricing', 'Pricing']]], ['Compliance', [['frameworks', 'Frameworks'], ['company', 'Company'], ['contact', 'Contact']]]].map(([h, items]) => (
          <div key={h}><div className="font-semibold text-[#1d1d1f]">{h}</div><ul className="mt-3 space-y-2 text-[#6e6e73]">{items.map(([id, x]) => <li key={id}><button onClick={() => setMp(id)} className="hover:text-[#1d1d1f]">{x}</button></li>)}</ul></div>
        ))}
        <div>
          <div className="font-semibold text-[#1d1d1f]">Get started</div>
          <ul className="mt-3 space-y-2 text-[#6e6e73]">
            <li><button onClick={onLaunch} className="hover:text-[#1d1d1f]">Launch the app</button></li>
            <li><button onClick={() => setMp('contact')} className="hover:text-[#1d1d1f]">Book a demo</button></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-[#e5e5ea] py-5 text-center text-[0.8rem] text-[#86868b]">© 2026 Scero · Multi-tenant Compliance & Operations OS · inbox@gaussians.com · +91 73974 32999</div>
    </footer>
  )
}

/* Animated integration motion graphic (apps -> scero -> pipeline) */
function IntegrationFlow() {
  const providers = [{ label: 'AWS', y: 40 }, { label: 'Okta', y: 116 }, { label: 'Jamf', y: 192 }, { label: 'GitHub', y: 268 }]
  const inPath = (y) => `M132 ${y + 18} C 250 ${y + 18}, 330 165, 402 165`
  const outs = ['M498 165 C 580 165, 600 70, 688 70', 'M498 165 C 580 165, 600 165, 688 165', 'M498 165 C 580 165, 600 260, 688 260']
  const stages = [['Ingest', 70], ['Evaluate', 165], ['Evidence', 260]]
  return (
    <div className="w-full overflow-hidden">
      <svg viewBox="0 0 820 330" className="w-full h-auto" style={{ maxHeight: 400 }}>
        {providers.map((p, i) => <path key={'ip' + i} d={inPath(p.y)} className="flow-line" />)}
        {outs.map((d, i) => <path key={'op' + i} d={d} className="flow-line" />)}
        {providers.map((p, i) => (<g key={p.label}>
          <rect x="30" y={p.y} width="102" height="36" rx="10" fill="#eef4ff" stroke="#0064e0" strokeWidth="1.5" />
          <circle cx="48" cy={p.y + 18} r="5" fill="#0064e0" />
          <text x="66" y={p.y + 23} fontSize="13" fill="#0b2a52" fontWeight="700">{p.label}</text>
        </g>))}
        {providers.map((p, i) => (<circle key={'pk' + i} r="6" fill="#0064e0"><animateMotion dur="2.4s" repeatCount="indefinite" begin={`${i * 0.45}s`} path={inPath(p.y)} /></circle>))}
        <circle cx="450" cy="165" r="52" fill="#0064e0" />
        <circle cx="450" cy="165" r="52" fill="none" stroke="#0b2a52" strokeWidth="2" strokeOpacity="0.25" />
        <text x="450" y="172" textAnchor="middle" fontSize="19" fill="#fff" fontWeight="800">scero</text>
        {stages.map(([t, y], i) => (<g key={t}>
          <rect x="688" y={y - 18} width="110" height="36" rx="10" fill="#e3f6ec" stroke="#10b981" strokeWidth="1.5" />
          <text x="743" y={y + 5} textAnchor="middle" fontSize="12.5" fill="#065f46" fontWeight="700">{t}</text>
        </g>))}
        {outs.map((d, i) => (<circle key={'ok' + i} r="6" fill="#10b981"><animateMotion dur="2.1s" repeatCount="indefinite" begin={`${i * 0.5}s`} path={d} /></circle>))}
      </svg>
      <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
        {['AWS', 'Okta', 'Google', 'Entra ID', 'GitHub', 'Jamf', 'CrowdStrike', 'Scero EM'].map(t => <span key={t} className="chip !text-xs">{t}</span>)}
      </div>
    </div>
  )
}
function PipelineFlow({ title, stages, accent = '#0064e0' }) {
  return (
    <div className="card-a p-6">
      <div className="text-sm font-semibold text-[#1d1d1f] mb-5 flex items-center gap-2"><GitBranch size={16} className="text-[#0064e0]" /> {title}</div>
      <div className="relative flex items-start justify-between">
        <div className="absolute left-4 right-4 top-4 h-1 bg-[#eef0f3] rounded overflow-hidden"><div className="pl-fill h-full rounded" style={{ background: accent }} /></div>
        {stages.map((s, i) => (
          <div key={i} className="relative z-10 flex flex-col items-center gap-2" style={{ flex: 1 }}>
            <div className="pl-dot w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold" style={{ animationDelay: `${i * (5 / stages.length)}s` }}>{i + 1}</div>
            <span className="text-[0.64rem] text-[#6e6e73] text-center leading-tight max-w-[92px]">{s}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function PlatformPage({ onLaunch, setMp }) {
  return (
    <>
      <section className="relative overflow-hidden bg-grid bg-grid-fade">
        <div className="max-w-7xl mx-auto px-5 md:px-8 pt-20 pb-10 text-center">
          <p className="eyebrow text-[#0064e0]">The platform</p>
          <h1 className="display mt-4 text-[2.6rem] md:text-[4rem] font-bold text-[#1d1d1f]">One control plane.<br /><span className="brand-word">Every integration wired in.</span></h1>
          <p className="mt-5 text-lg text-[#6e6e73] max-w-2xl mx-auto leading-relaxed">Scero connects your cloud, identity and endpoint fabric, normalizes the telemetry, and runs it through automated control pipelines that produce audit-ready evidence continuously.</p>
        </div>
        <div className="max-w-6xl mx-auto px-5 md:px-8 pb-16"><div className="card-a p-6 md:p-10"><IntegrationFlow /></div></div>
      </section>
      <section className="section-gray py-20"><div className="max-w-7xl mx-auto px-5 md:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12 reveal"><p className="eyebrow text-[#0064e0]">Workflows in motion</p><h2 className="mt-3 text-3xl md:text-4xl font-semibold text-[#1d1d1f]">Compliance runs as living pipelines.</h2><p className="mt-4 text-[#6e6e73]">Each governance process is a guided pipeline with owners, SLAs and automatic evidence capture at every stage.</p></div>
        <div className="grid md:grid-cols-2 gap-6">
          <div className="reveal"><PipelineFlow title="HR Onboarding pipeline" stages={['Offer', 'Screening', 'Identity', 'Provisioning', 'Training', 'Attestation', 'Active']} /></div>
          <div className="reveal"><PipelineFlow title="Vendor (VRM) intake pipeline" stages={['Request', 'Security review', 'DPA', 'Approval', 'Monitored']} accent="#0f766e" /></div>
          <div className="reveal"><PipelineFlow title="Access review (UAR) pipeline" stages={['Trigger', 'Owner review', 'Revoke', 'Evidence']} accent="#6d28d9" /></div>
          <div className="reveal"><PipelineFlow title="Vulnerability remediation pipeline" stages={['Scan', 'Triage', 'Assign', 'Fix', 'Verify']} accent="#c2410c" /></div>
        </div>
      </div></section>
      <section className="relative overflow-hidden">
        <div className="absolute inset-0"><img src={IMG.data} alt="Data center" className="w-full h-full object-cover" /><div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, rgba(6,17,38,0.94), rgba(6,17,38,0.6))' }} /></div>
        <div className="relative max-w-7xl mx-auto px-5 md:px-8 py-24 text-white">
          <div className="max-w-2xl reveal"><p className="eyebrow" style={{ color: '#7db4ff' }}>Integration fabric</p><h2 className="mt-3 text-3xl md:text-5xl font-bold">Connectors for your whole stack.</h2><p className="mt-4 text-lg text-white/80">AWS CloudTrail & Config, Okta, Google Workspace, Microsoft Entra ID, GitHub, Jamf and CrowdStrike, or the native Scero EM endpoint agent. Rate-limited ingestion, normalized telemetry, health checks.</p>
          <div className="mt-6 flex flex-wrap gap-2">{['AWS', 'Okta', 'Google', 'Entra ID', 'GitHub', 'Jamf', 'CrowdStrike', 'Scero EM'].map(t => <span key={t} className="px-3 py-1.5 rounded-full text-sm bg-white/10 border border-white/20">{t}</span>)}</div>
          <button onClick={onLaunch} className="btn-blue mt-8">Launch the OS <ArrowRight size={16} /></button></div>
        </div>
      </section>
    </>
  )
}
function ModulesPage({ setMp, onLaunch }) {
  return (
    <section className="max-w-7xl mx-auto px-5 md:px-8 py-16">
      <div className="text-center max-w-2xl mx-auto mb-12 reveal"><p className="eyebrow text-[#0064e0]">One suite, nineteen apps</p><h1 className="display mt-3 text-[2.4rem] md:text-[3.4rem] font-bold text-[#1d1d1f]">Every governance domain, one OS.</h1><p className="mt-4 text-lg text-[#6e6e73]">Purpose-built apps that share one data model, one policy engine and one evidence layer.</p></div>
      {MODULE_GROUPS.map(grp => (
        <div key={grp.g} className="mb-10 reveal">
          <div className="text-sm font-semibold text-[#86868b] uppercase tracking-wide mb-4">{grp.g}</div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {grp.ids.map(id => { const a = APPS.find(x => x.id === id); if (!a) return null; return (
              <div key={id} className="card-plain bg-white p-5 flex items-start gap-4 hover:shadow-md transition-shadow">
                <div className={`w-12 h-12 rounded-2xl ${a.grad} flex items-center justify-center shrink-0 shadow-sm`}><a.icon size={22} className="text-white" /></div>
                <div><div className="font-semibold text-[#1d1d1f]">{a.label}</div><p className="text-[0.85rem] text-[#6e6e73] mt-1 leading-relaxed">{MODULE_DESC[id]}</p></div>
              </div>
            ) })}
          </div>
        </div>
      ))}
      <div className="text-center mt-6"><button onClick={onLaunch} className="btn-blue">Explore in the live OS <ArrowRight size={16} /></button></div>
    </section>
  )
}
function FrameworksPage({ onLaunch, setMp }) {
  return (
    <section className="max-w-7xl mx-auto px-5 md:px-8 py-16">
      <div className="text-center max-w-3xl mx-auto mb-12 reveal"><p className="eyebrow text-[#0064e0]">Supported frameworks</p><h1 className="display mt-3 text-[2.4rem] md:text-[3.4rem] font-bold text-[#1d1d1f]">Every framework. One cross-walk.</h1><p className="mt-4 text-lg text-[#6e6e73]">SOC · ISO · NIST · HITRUST · HIPAA · PCI DSS · GDPR · CCPA · CSA STAR · ISO 42001 and more. Write a control once and Scero maps it across all of them, then keeps the evidence current.</p></div>
      <div className="grid md:grid-cols-3 gap-6 mb-14">{FRAMEWORK_GROUPS.map(grp => (
        <div key={grp.g} className="reveal card-a p-7"><div className="text-sm font-semibold text-[#86868b] uppercase tracking-wide mb-4">{grp.g}</div>
          <div className="flex flex-wrap gap-2">{grp.items.map(f => <span key={f} className={`fw-badge ${grp.color} !text-sm !px-3 !py-1.5`}>{f}</span>)}</div>
        </div>
      ))}</div>
      <div className="card-a p-6 md:p-8 reveal-scale mb-6"><div className="text-sm font-semibold text-[#1d1d1f] mb-4">Example cross-walk · Clause IAM-02 · Quarterly User Access Reviews</div>
        <div className="grid sm:grid-cols-3 gap-3">{[['SOC 2', 'CC6.3', 'fw-soc'], ['ISO 27001', 'A.5.18', 'fw-iso'], ['NIST CSF', 'PR.AC-6', 'fw-nist']].map(([f, c, cl]) => (
          <div key={f} className="flex items-center justify-between bg-white rounded-xl px-4 py-3 border border-[#e5e5ea]"><span className={`fw-badge ${cl}`}>{f}: {c}</span><CheckCircle2 size={17} className="text-[#1a7f4b]" /></div>
        ))}</div>
      </div>
      <div className="text-center"><button onClick={() => setMp('services')} className="btn-dark mr-3">Our full service scope <ArrowRight size={16} /></button><button onClick={onLaunch} className="btn-blue">See the engine live <ArrowRight size={16} /></button></div>
    </section>
  )
}
function ServicesPage({ onLaunch, setMp }) {
  return (
    <>
      <section className="relative overflow-hidden bg-grid bg-grid-fade">
        <div className="max-w-7xl mx-auto px-5 md:px-8 pt-20 pb-14 text-center">
          <p className="eyebrow text-[#0064e0]">End-to-end compliance</p>
          <h1 className="display mt-4 text-[2.6rem] md:text-[4rem] font-bold text-[#1d1d1f]">We handhold you at<br /><span className="brand-word">every step of compliance.</span></h1>
          <p className="mt-5 text-lg text-[#6e6e73] max-w-3xl mx-auto leading-relaxed">From readiness and gap assessments to framework implementation, control design, evidence collection, audit support and continuous monitoring, Scero supports you from the very start to the end of your compliance journey, and keeps you compliance-ready after.</p>
          <div className="mt-7 flex justify-center gap-3 flex-wrap"><button onClick={() => setMp('contact')} className="btn-blue">Talk to our experts <ArrowRight size={16} /></button><button onClick={() => setMp('frameworks')} className="btn-dark">View frameworks</button></div>
        </div>
      </section>
      <section className="max-w-7xl mx-auto px-5 md:px-8 py-16">
        <div className="grid md:grid-cols-2 gap-6">
          {SERVICE_PILLARS.map((p) => (
            <div key={p.t} className="reveal card-a p-7">
              <div className="flex items-center gap-3"><div className="w-12 h-12 rounded-2xl bg-[#eef4ff] flex items-center justify-center shrink-0"><p.icon size={22} className="text-[#0064e0]" /></div><h3 className="text-xl font-semibold text-[#1d1d1f]">{p.t}</h3></div>
              <p className="mt-3 text-[15px] text-[#6e6e73] leading-relaxed">{p.d}</p>
              <div className="mt-4 grid grid-cols-1 gap-2">{p.items.map(it => <div key={it} className="flex gap-2.5 text-[0.9rem] text-[#424245]"><CheckCircle2 size={16} className="text-[#1a7f4b] shrink-0 mt-0.5" /> {it}</div>)}</div>
            </div>
          ))}
        </div>
      </section>
      <section className="max-w-7xl mx-auto px-5 md:px-8 pb-16">
        <div className="reveal card-a p-7"><div className="text-sm font-semibold text-[#86868b] uppercase tracking-wide mb-4">Compliance advisory & assessments</div>
          <div className="flex flex-wrap gap-2">{['Cloud Security Assessments', 'Compliance Readiness & Gap Assessments', 'Policy & Control Frameworks (incl. AI policies)', 'Compliance Managed Services', 'Remediation Management', 'Continuous Improvement'].map(x => <span key={x} className="chip !text-sm">{x}</span>)}</div>
        </div>
      </section>
    </>
  )
}
function PricingPage({ onLaunch, setMp }) {
  const tiers = [
    { n: 'Growth', p: 'For scaling teams', feats: ['Up to 100 employees', 'SOC 2 or ISO 27001', '5 integrations', 'Email support'], cta: 'Start free' },
    { n: 'Enterprise', p: 'Most popular', feats: ['Unlimited employees', 'All 3 frameworks + cross-walk', 'All 19 modules & pipelines', 'All integrations + Scero EM', 'Read-only auditor console'], cta: 'Book a demo', hot: true },
    { n: 'Scale', p: 'For multi-entity groups', feats: ['Multi-tenant customer portals', 'Dedicated KMS per tenant', 'SSO/SAML + SCIM', 'Priority 24x7 support'], cta: 'Talk to sales' },
  ]
  return (
    <section className="max-w-7xl mx-auto px-5 md:px-8 py-16">
      <div className="text-center max-w-2xl mx-auto mb-12 reveal"><p className="eyebrow text-[#0064e0]">Pricing</p><h1 className="display mt-3 text-[2.4rem] md:text-[3.4rem] font-bold text-[#1d1d1f]">Simple, scales with you.</h1><p className="mt-4 text-lg text-[#6e6e73]">Every plan includes continuous evidence, the policy engine and immutable audit logs.</p></div>
      <div className="grid md:grid-cols-3 gap-6 items-start">{tiers.map(t => (
        <div key={t.n} className={`reveal card-a p-7 ${t.hot ? 'ring-2 ring-[#0064e0] relative' : ''}`}>
          {t.hot && <span className="absolute -top-3 left-1/2 -translate-x-1/2 chip !bg-[#0064e0] !text-white !border-0">Most popular</span>}
          <div className="text-lg font-bold text-[#1d1d1f]">{t.n}</div><div className="text-sm text-[#86868b]">{t.p}</div>
          <ul className="mt-5 space-y-2.5">{t.feats.map(f => <li key={f} className="flex gap-2.5 text-[0.9rem] text-[#424245]"><Check size={17} className="text-[#1a7f4b] shrink-0 mt-0.5" /> {f}</li>)}</ul>
          <button onClick={t.n === 'Growth' ? onLaunch : () => setMp('contact')} className={`w-full justify-center mt-6 ${t.hot ? 'btn-blue' : 'btn-dark'}`}>{t.cta}</button>
        </div>
      ))}</div>
    </section>
  )
}
function CompanyPage({ setMp }) {
  return (
    <>
      <section className="max-w-7xl mx-auto px-5 md:px-8 py-16 grid md:grid-cols-2 gap-12 items-center">
        <div className="reveal"><p className="eyebrow text-[#0064e0]">Our mission</p><h1 className="display mt-3 text-[2.4rem] md:text-[3.4rem] font-bold text-[#1d1d1f]">Make compliance an operating advantage.</h1><p className="mt-5 text-lg text-[#6e6e73] leading-relaxed">Scero was built on one belief: compliance shouldn&apos;t be a once-a-year fire drill. By operationalizing controls into everyday workflows and pipelines, we help enterprises stay perpetually audit-ready, and turn governance into a growth enabler.</p>
          <div className="mt-6 flex gap-3"><button onClick={() => setMp('contact')} className="btn-blue">Get in touch <ArrowRight size={16} /></button></div>
        </div>
        <div className="reveal-scale"><img src={IMG.team} alt="Team" className="rounded-3xl w-full h-[360px] object-cover shadow-lg" /></div>
      </section>
      <section className="section-gray py-16"><div className="max-w-7xl mx-auto px-5 md:px-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
        {[['200+', 'Automated controls'], ['3', 'Frameworks cross-walked'], ['19', 'Unified modules'], ['24/7', 'Continuous evidence']].map(([n, l]) => (
          <div key={l} className="reveal"><div className="text-4xl font-bold brand-word">{n}</div><div className="text-[#6e6e73] mt-1 text-sm">{l}</div></div>
        ))}
      </div></section>
    </>
  )
}
function ContactPage() {
  return (
    <section className="max-w-6xl mx-auto px-5 md:px-8 py-16 grid md:grid-cols-2 gap-10 items-start">
      <div className="reveal"><p className="eyebrow text-[#0064e0]">Talk to us</p><h1 className="display mt-3 text-[2.4rem] md:text-[3.2rem] font-bold text-[#1d1d1f]">Book a demo.</h1><p className="mt-4 text-[#6e6e73] leading-relaxed">Tell us about your compliance goals and our team will reach out. Every request routes straight to our inbox.</p>
        <div className="mt-6 space-y-3">
          <a href="mailto:inbox@gaussians.com" className="flex items-center gap-3 text-[#1d1d1f] hover:text-[#0064e0]"><span className="w-10 h-10 rounded-xl grad-brand flex items-center justify-center shadow"><FileText size={18} className="text-white" /></span> inbox@gaussians.com</a>
          <a href="tel:+917397432999" className="flex items-center gap-3 text-[#1d1d1f] hover:text-[#0064e0]"><span className="w-10 h-10 rounded-xl grad-brand flex items-center justify-center shadow"><Fingerprint size={18} className="text-white" /></span> +91 73974 32999</a>
        </div>
      </div>
      <div className="reveal-scale"><ContactForm /></div>
    </section>
  )
}

function Marketing({ onLaunch }) {
  const [mp, setMp] = useState('home')
  useEffect(() => {
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'auto' })
    const io = new IntersectionObserver((es) => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: 0.1, rootMargin: '0px 0px -6% 0px' })
    const t = setTimeout(() => document.querySelectorAll('.reveal:not(.in), .reveal-scale:not(.in)').forEach(el => io.observe(el)), 40)
    const fallback = setTimeout(() => document.querySelectorAll('.reveal:not(.in), .reveal-scale:not(.in)').forEach(el => el.classList.add('in')), 1500)
    return () => { clearTimeout(t); clearTimeout(fallback); io.disconnect() }
  }, [mp])
  return (
    <div className="scero-root">
      <MarketingNav mp={mp} setMp={setMp} onLaunch={onLaunch} />
      {mp === 'home' && <HomePage onLaunch={onLaunch} setMp={setMp} />}
      {mp === 'platform' && <PlatformPage onLaunch={onLaunch} setMp={setMp} />}
      {mp === 'modules' && <ModulesPage onLaunch={onLaunch} setMp={setMp} />}
      {mp === 'frameworks' && <FrameworksPage onLaunch={onLaunch} setMp={setMp} />}
      {mp === 'services' && <ServicesPage onLaunch={onLaunch} setMp={setMp} />}
      {mp === 'pricing' && <PricingPage onLaunch={onLaunch} setMp={setMp} />}
      {mp === 'company' && <CompanyPage setMp={setMp} />}
      {mp === 'contact' && <ContactPage />}
      <MarketingFooter setMp={setMp} onLaunch={onLaunch} />
    </div>
  )
}


function HomePage({ onLaunch, setMp }) {
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: 0.12, rootMargin: '0px 0px -8% 0px' })
    document.querySelectorAll('.reveal, .reveal-scale').forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [])
  const domains = [
    { icon: Users, t: 'Automated HR Governance', d: 'Identity screening, gated onboarding, RBAC recertification and 24-hour revocation SLAs, every step captured as evidence.', g: 'grad-pink', pts: ['7-stage onboarding pipeline', 'Auto org hierarchy tree', 'Disciplinary & offboarding ledgers'] },
    { icon: KeyRound, t: 'Identity & Access (IAM)', d: 'Ticket-backed least-privilege provisioning, quarterly access reviews and FIDO2-bound privileged accounts with a global kill switch.', g: 'grad-purple', pts: ['User Access Reviews (UAR)', 'PIM/PAM with hardware keys', 'Immutable access logs'] },
    { icon: Building2, t: 'Third-Party Risk (VRM)', d: 'A five-stage vendor intake pipeline with SOC 2 collection, DPA execution and a certificate-of-destruction vault at offboarding.', g: 'grad-teal', pts: ['5-stage intake pipeline', 'Annual review tracking', 'Destruction vault'] },
    { icon: Zap, t: 'Continuous Evidence', d: 'Pluggable connectors ingest live posture from your cloud, identity and endpoint fabric, or the native Scero EM agent.', g: 'grad-amber', pts: ['AWS, Okta, Entra, GitHub', 'Jamf & CrowdStrike', 'Native Scero EM agent'] },
  ]
  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-grid bg-grid-fade" />
        <MotionCanvas />
        <div className="aurora" />
        <div className="orb-soft orb-blue" style={{ width: 460, height: 460, top: -80, left: -100 }} />
        <div className="orb-soft orb-orange" style={{ width: 400, height: 400, top: 20, right: -80 }} />
        <div className="hero-aura" />
        <div className="relative z-10 max-w-5xl mx-auto px-5 text-center pt-20 md:pt-28 pb-10">
          <div className="animate-fade-up">
            <span className="chip">Enterprise Compliance & Operations OS</span>
            <h1 className="display mt-6 text-[3rem] md:text-[5.2rem] font-bold text-[#1d1d1f]">
              Operationalize<br /><span className="brand-word">compliance.</span>
            </h1>
            <p className="mt-6 text-lg md:text-xl text-[#6e6e73] max-w-2xl mx-auto leading-relaxed">
              Scero turns policies into running workflows. Built-in pipelines, integrations and automated controls wire compliance into your day-to-day operations, so your business stays audit-ready across SOC 2, ISO 27001 and NIST CSF, every single day.
            </p>
            <div className="mt-8 flex items-center justify-center gap-3 flex-wrap">
              <button onClick={onLaunch} className="btn-blue">Launch the OS <ArrowRight size={16} /></button>
              <button onClick={onLaunch} className="btn-outline"><Play size={15} /> See a live walkthrough</button>
            </div>
            <div className="mt-6 text-[0.8rem] text-[#86868b] flex items-center justify-center gap-5 flex-wrap">
              <span className="flex items-center gap-1.5"><Check size={14} className="text-[#1a7f4b]" /> 19 operational modules</span>
              <span className="flex items-center gap-1.5"><Check size={14} className="text-[#1a7f4b]" /> Multi-tenant · RBAC · MFA</span>
              <span className="flex items-center gap-1.5"><Check size={14} className="text-[#1a7f4b]" /> Read-only auditor console</span>
            </div>
          </div>
        </div>
        {/* Product mock */}
        <div className="relative z-10 max-w-6xl mx-auto px-5 pb-16 animate-fade-up">
          <HeroMock />
        </div>
      </section>

      {/* TRUST / STATS */}
      <section className="section-gray py-16">
        <div className="max-w-6xl mx-auto px-5">
          <p className="text-center eyebrow text-[#86868b]">One control, mapped across every framework</p>
          <div className="mt-5 flex items-center justify-center gap-2 flex-wrap">
            {['SOC 1/2/3', 'ISO 27001', 'ISO 42001', 'NIST CSF', 'NIST AI RMF', 'HITRUST', 'PCI DSS', 'HIPAA', 'GDPR', 'CCPA', 'CSA STAR', 'CMMC'].map((f, i) => (
              <span key={f} className={`fw-badge ${['fw-soc', 'fw-iso', 'fw-nist'][i % 3]} !text-[0.8rem] !px-3 !py-1.5`}>{f}</span>
            ))}
          </div>
          <p className="text-center eyebrow text-[#86868b] mt-14">Trusted by security & compliance teams</p>
          <div className="mt-6 relative overflow-hidden" style={{ WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)', maskImage: 'linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)' }}>
            <div className="marquee-track items-center">
              {[...LOGOS, ...LOGOS].map((n, i) => <span key={i} className="text-xl md:text-2xl font-bold text-[#1d1d1f]/35 whitespace-nowrap tracking-tight">{n}</span>)}
            </div>
          </div>
          <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-6">
            {[['19', 'Unified modules'], ['3', 'Frameworks cross-walked'], ['96%', 'Continuous posture'], ['24h', 'Revocation SLA']].map(([n, l]) => (
              <div key={l} className="text-center">
                <div className="text-4xl md:text-5xl font-semibold text-[#1d1d1f] tracking-tight">{n}</div>
                <div className="mt-1 text-sm text-[#6e6e73]">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* OPERATIONALIZE */}
      <section className="section-gray py-20">
        <div className="max-w-7xl mx-auto px-5 md:px-8">
          <div className="reveal text-center max-w-2xl mx-auto mb-14">
            <p className="eyebrow text-[#0071e3]">Operationalize compliance</p>
            <h2 className="mt-3 text-3xl md:text-5xl font-semibold tracking-tight text-[#1d1d1f]">Compliance that runs your operations.</h2>
            <p className="mt-4 text-lg text-[#6e6e73]">Most tools track compliance. Scero operationalizes it, converting every policy into live workflows, pipelines and automated controls wired into how your business actually runs.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { icon: Network, t: 'Integrations & telemetry', d: 'Connect AWS, Okta, Google Workspace, Entra ID, GitHub, Jamf and CrowdStrike. Scero ingests posture and evidence continuously, no screenshots, no manual pulls.', tags: ['AWS', 'Okta', 'Jamf', 'GitHub'] },
              { icon: GitBranch, t: 'Workflows & pipelines', d: 'Seven-stage onboarding, five-stage vendor intake, access reviews and offboarding run as guided pipelines with owners, SLAs and automatic evidence capture at every step.', tags: ['Onboarding', 'VRM intake', 'UAR', 'Offboarding'] },
              { icon: GaugeCircle, t: 'Always audit-ready', d: 'Controls re-evaluate the moment a policy changes. Cross-walked to SOC 2, ISO 27001 and NIST CSF, your posture and evidence package stay current for auditors year-round.', tags: ['SOC 2', 'ISO 27001', 'NIST CSF'] },
            ].map((c) => (
              <div key={c.t} className="reveal card-a p-7">
                <div className="w-12 h-12 rounded-2xl bg-[#eef4ff] flex items-center justify-center"><c.icon size={22} className="text-[#0064e0]" /></div>
                <h3 className="mt-4 text-lg font-semibold text-[#1d1d1f]">{c.t}</h3>
                <p className="mt-2 text-[15px] text-[#6e6e73] leading-relaxed">{c.d}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">{c.tags.map(t => <span key={t} className="chip !text-[0.7rem]">{t}</span>)}</div>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* SHOWCASE (full-bleed image band) */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={IMG.soc} alt="Security operations center" className="w-full h-full object-cover" />
          <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, rgba(6,17,38,0.95) 0%, rgba(6,17,38,0.80) 45%, rgba(6,17,38,0.55) 100%)' }} />
        </div>
        <div className="relative max-w-7xl mx-auto px-5 md:px-8 py-24 md:py-32 text-white">
          <div className="max-w-2xl reveal">
            <p className="eyebrow" style={{ color: '#7db4ff' }}>Continuous evidence</p>
            <h2 className="mt-3 text-3xl md:text-5xl font-bold tracking-tight leading-tight">Your compliance command center.</h2>
            <p className="mt-4 text-lg text-white/80 leading-relaxed">Real-time posture from every integration, immutable audit logs, and a tenant-scoped read-only auditor console. Walk into any audit already prepared, with evidence collected the moment it is generated.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button onClick={onLaunch} className="btn-blue">Launch the OS <ArrowRight size={16} /></button>
              <a href="#contact" className="btn-outline !bg-transparent !border-white/50 !text-white hover:!bg-white/10">Talk to sales</a>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-10 gap-y-3 text-sm text-white/70">
              <span className="flex items-center gap-2"><Check size={16} style={{ color: '#5eead4' }} /> 200+ automated controls</span>
              <span className="flex items-center gap-2"><Check size={16} style={{ color: '#5eead4' }} /> 8 native integrations</span>
              <span className="flex items-center gap-2"><Check size={16} style={{ color: '#5eead4' }} /> SOC 2 · ISO 27001 · NIST CSF</span>
            </div>
          </div>
        </div>
      </section>

      {/* PLATFORM (detailed alternating) */}
      <section id="platform" className="max-w-7xl mx-auto px-5 md:px-8 py-20">
        <div className="reveal text-center max-w-2xl mx-auto mb-16">
          <p className="eyebrow text-[#0071e3]">The platform</p>
          <h2 className="mt-3 text-3xl md:text-5xl font-semibold tracking-tight text-[#1d1d1f]">Every governance domain, unified.</h2>
          <p className="mt-4 text-lg text-[#6e6e73]">No more spreadsheets, no more silos. A single control plane where policy changes propagate to controls and evidence instantly.</p>
        </div>
        <div className="space-y-6">
          {domains.map((d, i) => (
            <div key={i} className={`reveal-scale card-a p-8 md:p-12 grid md:grid-cols-2 gap-10 items-center ${i % 2 ? 'md:[direction:rtl]' : ''}`}>
              <div className="[direction:ltr]">
                <div className={`w-14 h-14 rounded-2xl ${d.g} flex items-center justify-center shadow-lg`}><d.icon size={26} className="text-white" /></div>
                <h3 className="mt-5 text-2xl md:text-3xl font-semibold text-[#1d1d1f] tracking-tight">{d.t}</h3>
                <p className="mt-3 text-[#6e6e73] leading-relaxed">{d.d}</p>
                <ul className="mt-5 space-y-2.5">
                  {d.pts.map(p => <li key={p} className="flex items-center gap-2.5 text-[#1d1d1f]"><CheckCircle2 size={18} className="text-[#1a7f4b] shrink-0" /> {p}</li>)}
                </ul>
              </div>
              <div className="[direction:ltr]"><DomainMock kind={i} /></div>
            </div>
          ))}
        </div>
      </section>

      {/* MODULES suite (Zoho-style) */}
      <section id="modules" className="section-gray py-20">
        <div className="max-w-7xl mx-auto px-5 md:px-8">
          <div className="reveal text-center max-w-2xl mx-auto mb-14">
            <p className="eyebrow text-[#0071e3]">One suite, nineteen apps</p>
            <h2 className="mt-3 text-3xl md:text-5xl font-semibold tracking-tight text-[#1d1d1f]">A complete operations OS.</h2>
            <p className="mt-4 text-lg text-[#6e6e73]">Launch any module from one modern workspace. Each app is production-grade, with pipelines, ledgers, and its own compliance dashboard.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {APPS.map(a => (
              <div key={a.id} className="reveal card-plain p-5 flex items-start gap-4 hover:shadow-md transition-shadow bg-white">
                <div className={`w-11 h-11 rounded-xl ${a.grad} flex items-center justify-center shrink-0 shadow`}><a.icon size={20} className="text-white" /></div>
                <div>
                  <div className="font-semibold text-[#1d1d1f] flex items-center gap-2">{a.label}</div>
                  <div className="text-[0.82rem] text-[#6e6e73] mt-1 leading-snug">{a.tag}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FRAMEWORKS cross-walk */}
      <section id="frameworks" className="max-w-7xl mx-auto px-5 md:px-8 py-20">
        <div className="reveal-scale card-a p-8 md:p-12 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <p className="eyebrow text-[#0071e3]">Cross-walk engine</p>
            <h2 className="mt-3 text-3xl md:text-4xl font-semibold tracking-tight text-[#1d1d1f]">Write it once. Prove it everywhere.</h2>
            <p className="mt-4 text-[#6e6e73] leading-relaxed">Enable a single policy clause and Scero re-maps it across every framework simultaneously, and re-evaluates your live compliance pass rate. Carve out a clause and the official document renders the audit exception automatically.</p>
            <button onClick={onLaunch} className="btn-dark mt-6">Explore the engine <ArrowRight size={16} /></button>
          </div>
          <div className="card-flat p-6">
            <div className="text-sm font-semibold text-[#1d1d1f]">Clause IAM-02 · Quarterly User Access Reviews</div>
            <p className="text-[0.8rem] text-[#6e6e73] mt-1">System owners certify user rosters every 90 days.</p>
            <div className="mt-4 space-y-2">
              {[['SOC 2', 'CC6.3', 'fw-soc'], ['ISO 27001', 'A.5.18', 'fw-iso'], ['NIST CSF', 'PR.AC-6', 'fw-nist']].map(([f, c, cl]) => (
                <div key={f} className="flex items-center justify-between bg-white rounded-xl px-4 py-3 border border-[#e5e5ea]">
                  <span className={`fw-badge ${cl}`}>{f}: {c}</span>
                  <CheckCircle2 size={17} className="text-[#1a7f4b]" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECURITY */}
      <section id="security" className="section-gray py-20">
        <div className="max-w-7xl mx-auto px-5 md:px-8">
          <div className="reveal text-center max-w-2xl mx-auto mb-12">
            <p className="eyebrow text-[#0071e3]">Enterprise architecture</p>
            <h2 className="mt-3 text-3xl md:text-5xl font-semibold tracking-tight text-[#1d1d1f]">Secure by construction.</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { i: Building2, t: 'Multi-tenant isolation', d: 'Every record is scoped to an organization with dedicated KMS envelopes.' },
              { i: Fingerprint, t: 'RBAC + MFA', d: 'Role-based access with mandatory MFA and SSO/SAML providers.' },
              { i: Eye, t: 'Read-only auditor', d: 'External auditors get a strict, tenant-scoped examination console.' },
              { i: ScrollText, t: 'Immutable WORM logs', d: 'Every control decision writes an append-only audit trail.' },
            ].map(f => (
              <div key={f.t} className="reveal card-plain bg-white p-6">
                <div className="w-11 h-11 rounded-xl grad-brand flex items-center justify-center shadow"><f.i size={20} className="text-white" /></div>
                <h3 className="mt-4 font-semibold text-[#1d1d1f]">{f.t}</h3>
                <p className="mt-1.5 text-[0.85rem] text-[#6e6e73] leading-relaxed">{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* RESULTS / VIEWS */}
      <section className="section-gray py-20">
        <div className="max-w-7xl mx-auto px-5 md:px-8">
          <div className="reveal text-center max-w-2xl mx-auto mb-14"><p className="eyebrow text-[#0064e0]">The results</p><h2 className="mt-3 text-3xl md:text-5xl font-semibold tracking-tight text-[#1d1d1f]">Operationalized compliance, by the numbers.</h2></div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[['85%', 'Less manual evidence work'], ['3x', 'Faster audit readiness'], ['200+', 'Automated controls'], ['24/7', 'Continuous monitoring']].map(([n, l]) => (
              <div key={l} className="reveal card-a p-7 text-center"><div className="text-4xl md:text-5xl font-bold brand-word tracking-tight">{n}</div><div className="mt-2 text-sm text-[#6e6e73]">{l}</div></div>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="max-w-7xl mx-auto px-5 md:px-8 py-20">
        <div className="reveal flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div><p className="eyebrow text-[#0064e0]">Loved by teams</p><h2 className="mt-3 text-3xl md:text-4xl font-semibold tracking-tight text-[#1d1d1f]">Why teams switch to Scero.</h2></div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2"><div className="flex">{[...Array(5)].map((_, i) => <Star key={i} size={16} className="text-[#ee6b1f] fill-[#ee6b1f]" />)}</div><span className="text-sm text-[#6e6e73]">4.9/5 on G2</span></div>
            <span className="chip">SOC 2 · ISO · NIST</span>
          </div>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t, i) => (
            <div key={i} className="reveal card-a p-7 flex flex-col" style={{ transitionDelay: `${(i % 3) * 80}ms` }}>
              <div className="flex gap-1 mb-4">{[...Array(5)].map((_, j) => <Star key={j} size={15} className="text-[#ee6b1f] fill-[#ee6b1f]" />)}</div>
              <blockquote className="text-[15px] text-[#1d1d1f] leading-relaxed flex-1">&ldquo;{t.q}&rdquo;</blockquote>
              <div className="mt-6 flex items-center gap-3 pt-4 border-t border-[#f0f0f2]">
                <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0" style={{ background: t.c }}>{t.n.split(' ').map(x => x[0]).join('')}</div>
                <div><div className="font-semibold text-[#1d1d1f] text-sm">{t.n}</div><div className="text-[#86868b] text-xs">{t.r}, {t.co}</div></div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* INTEGRATIONS */}
      <section className="section-gray py-20">
        <div className="max-w-7xl mx-auto px-5 md:px-8">
          <div className="reveal text-center max-w-2xl mx-auto mb-12"><p className="eyebrow text-[#0064e0]">Integration fabric</p><h2 className="mt-3 text-3xl md:text-4xl font-semibold tracking-tight text-[#1d1d1f]">Plugs into your entire stack.</h2><p className="mt-4 text-[#6e6e73]">Pre-built connectors pull posture and evidence automatically, so controls stay green without anyone lifting a finger.</p></div>
          <div className="reveal grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[['AWS', 'Cloud & CloudTrail'], ['Okta', 'Identity & SSO'], ['Google', 'Workspace'], ['Entra ID', 'Microsoft'], ['GitHub', 'Source & CI'], ['Jamf', 'Apple MDM'], ['CrowdStrike', 'EDR'], ['Scero EM', 'Native agent']].map(([n, d]) => (
              <div key={n} className="card-a p-5 flex items-center gap-3"><div className="w-10 h-10 rounded-xl grad-brand flex items-center justify-center text-white font-bold text-xs shrink-0">{n.slice(0, 2)}</div><div><div className="font-semibold text-[#1d1d1f] text-sm">{n}</div><div className="text-xs text-[#86868b]">{d}</div></div></div>
            ))}
          </div>
        </div>
      </section>


      {/* CTA */}
      <section className="max-w-7xl mx-auto px-5 md:px-8 pb-20">
        <div className="reveal-scale rounded-[28px] p-12 md:p-16 text-center text-white" style={{ background: 'linear-gradient(120deg,#0b6fd1,#2a8be6 55%,#ee6b1f 130%)' }}>
          <h2 className="text-3xl md:text-5xl font-semibold tracking-tight">Ready to launch the OS?</h2>
          <p className="mt-4 text-white/85 text-lg max-w-xl mx-auto">Sign in to the live console, internal team or external auditor, and see continuous compliance in action.</p>
          <button onClick={onLaunch} className="mt-8 bg-white text-[#0b6fd1] font-semibold rounded-full px-8 py-3.5 hover:bg-white/90 transition inline-flex items-center gap-2">
            <LogIn size={18} /> Login / Launch App
          </button>
        </div>
      </section>

      {/* CONTACT */}
      <section id="contact" className="section-gray py-20">
        <div className="max-w-6xl mx-auto px-5 md:px-8 grid md:grid-cols-2 gap-10 items-start">
          <div className="reveal">
            <p className="eyebrow text-[#0071e3]">Talk to us</p>
            <h2 className="mt-3 text-3xl md:text-4xl font-semibold tracking-tight text-[#1d1d1f]">Book a demo or ask a question.</h2>
            <p className="mt-4 text-[#6e6e73] leading-relaxed">Tell us about your compliance goals and our team will get back to you. Every request is routed straight to our inbox.</p>
            <div className="mt-6 space-y-3">
              <a href="mailto:inbox@gaussians.com" className="flex items-center gap-3 text-[#1d1d1f] hover:text-[#0071e3]"><span className="w-10 h-10 rounded-xl grad-brand flex items-center justify-center shadow"><FileText size={18} className="text-white" /></span> inbox@gaussians.com</a>
              <a href="tel:+917397432999" className="flex items-center gap-3 text-[#1d1d1f] hover:text-[#0071e3]"><span className="w-10 h-10 rounded-xl grad-brand flex items-center justify-center shadow"><Fingerprint size={18} className="text-white" /></span> +91 73974 32999</a>
            </div>
            <div className="mt-8 flex items-center gap-3 flex-wrap">
              <span className="fw-badge fw-soc !text-sm !px-3 !py-1.5">SOC 2</span>
              <span className="fw-badge fw-iso !text-sm !px-3 !py-1.5">ISO 27001</span>
              <span className="fw-badge fw-nist !text-sm !px-3 !py-1.5">NIST CSF</span>
            </div>
          </div>
          <div className="reveal-scale"><ContactForm /></div>
        </div>
      </section>
    </>
  )
}

/* Hero product mockup (pure CSS) */
function HeroMock() {
  const tiles = APPS.slice(0, 10)
  return (
    <div className="card-a overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[#e5e5ea] bg-white">
        <div className="w-6 h-6 rounded-lg grad-brand flex items-center justify-center"><ShieldCheck size={13} className="text-white" /></div>
        <div className="text-[0.82rem] text-[#1d1d1f] font-semibold">scero workspace</div>
        <div className="ml-auto flex items-center gap-2 text-[0.72rem] text-[#1a7f4b] font-medium"><span className="pulse-dot" /> 96% compliant</div>
      </div>
      <div className="p-8 bg-white">
        <div className="grid grid-cols-5 gap-x-6 gap-y-7 justify-items-center">
          {tiles.map((a, i) => (
            <div key={a.id} className="mock-tile flex flex-col items-center gap-2" style={{ animationDelay: `${(i % 5) * 0.35}s` }}>
              <div className={`w-14 h-14 rounded-2xl ${a.grad} flex items-center justify-center shadow-md`}><a.icon size={24} className="text-white" /></div>
              <span className="text-[0.68rem] text-[#6e6e73] text-center leading-tight">{a.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
function DomainMock({ kind }) {
  const rows = [
    [['Sarah Connor', 'Compliant'], ['David Chen', 'Overdue'], ['Aria M.', 'Pending']],
    [['aws-root', 'FIDO2'], ['gh-org-admin', 'FIDO2'], ['okta-sso', 'MFA']],
    [['Amazon Web Services', 'Active'], ['Okta Inc.', 'Active'], ['Figma', 'Onboarding']],
    [['AWS CloudTrail', 'healthy'], ['Okta', 'healthy'], ['Scero EM', 'healthy']],
  ][kind]
  return (
    <div className="card-flat p-5">
      <div className="space-y-2">
        {rows.map(([a, b], i) => (
          <div key={i} className="flex items-center justify-between bg-white rounded-xl px-4 py-3 border border-[#e5e5ea]">
            <span className="text-sm font-medium text-[#1d1d1f]">{a}</span>
            <Pill status={b} />
          </div>
        ))}
      </div>
    </div>
  )
}

/* ================================================================== LOGIN */
function LoginGateway({ onClose, onAuth, api }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('admin@scero.com')
  const [password, setPassword] = useState('scero')
  const [mfa, setMfa] = useState('123456')
  const [tenant, setTenant] = useState('acme')
  const [orgName, setOrgName] = useState('')
  const [role, setRole] = useState('admin')
  const [busy, setBusy] = useState(false)
  const doLogin = async (roleEmail) => {
    setBusy(true)
    try {
      const targetEmail = roleEmail || email
      const data = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email: targetEmail, password, mfaToken: mfa, tenantSlug: roleEmail === 'owner@scero.com' ? '' : tenant }) })
      onAuth(data); toast.success(`Welcome, ${data.user.name}`, { description: `${data.org.name} · ${data.user.role.toUpperCase()} session` })
    } catch (e) { toast.error('Authentication failed', { description: e.message }) } finally { setBusy(false) }
  }
  const doRegister = async () => {
    if (!name.trim() || !email.trim() || !password) { toast.error('Name, email and password are required'); return }
    setBusy(true)
    try {
      const data = await api('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password, tenantSlug: tenant, orgName, role }) })
      onAuth(data); toast.success(`Account created`, { description: `Signed in as ${data.user.email} (${data.org.name})` })
    } catch (e) { toast.error('Could not create credentials', { description: e.message }) } finally { setBusy(false) }
  }
  return (
    <div className="fixed inset-0 z-50 scero-root overflow-y-auto">
      <div className="hero-aura" />
      <button onClick={onClose} className="absolute top-5 left-5 z-30 text-[#6e6e73] hover:text-[#1d1d1f] flex items-center gap-1.5 text-sm"><ArrowLeft size={16} /> Back to site</button>
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center py-16 px-5">
        <Logo size={34} />
        <p className="text-[0.72rem] tracking-[0.14em] uppercase text-[#86868b] font-semibold mt-2 mb-7">Compliance & Operations OS</p>
        <div className="card-a p-8 w-full max-w-[420px]">
          <div className="flex items-center justify-between mb-1">
            <h1 className="text-xl font-semibold text-[#1d1d1f]">{mode === 'login' ? 'Sign in to Scero' : 'Create new credentials'}</h1>
            <button type="button" onClick={() => { setMode(m => m === 'login' ? 'register' : 'login'); if (mode === 'login') { setEmail(''); setPassword('') } else { setEmail('admin@scero.com'); setPassword('scero') } }} className="text-xs font-medium text-[#0064e0] hover:underline">
              {mode === 'login' ? 'Create account' : 'Back to sign in'}
            </button>
          </div>
          <p className="text-sm text-[#6e6e73] mb-5">{mode === 'login' ? 'Multi-tenant · MFA-protected' : 'Provision a workspace account in this browser'}</p>
          <div className="space-y-3.5">
            {mode === 'register' && (
              <>
                <div><label className="field-label">Full name</label><input className="field" placeholder="Priya Sharma" value={name} onChange={e => setName(e.target.value)} /></div>
                <div><label className="field-label">Company / Tenant name (optional)</label><input className="field" placeholder="Acme Corporation" value={orgName} onChange={e => setOrgName(e.target.value)} /></div>
              </>
            )}
            <div><label className="field-label">Tenant</label><input className="field" value={tenant} onChange={e => setTenant(e.target.value)} /></div>
            <div><label className="field-label">Corporate email</label><input className="field" placeholder="you@company.com" value={email} onChange={e => setEmail(e.target.value)} /></div>
            <div><label className="field-label">Password</label><input type="password" className="field" value={password} onChange={e => setPassword(e.target.value)} /></div>
            {mode === 'login' ? (
              <div><label className="field-label flex items-center gap-1"><Fingerprint size={12} /> MFA token (6 digits)</label><input className="field tracking-[0.3em]" maxLength={6} value={mfa} onChange={e => setMfa(e.target.value)} /></div>
            ) : (
              <div><label className="field-label">Role</label><select className="field" value={role} onChange={e => setRole(e.target.value)}><option value="admin">Customer Admin</option><option value="auditor">External Auditor (read-only)</option></select></div>
            )}
          </div>
          {mode === 'login' ? (
            <>
              <button disabled={busy} onClick={() => doLogin(null)} className="btn-blue w-full justify-center mt-5"><LogIn size={16} /> Sign in as Internal Team</button>
              <button disabled={busy} onClick={() => doLogin('auditor@scero.com')} className="btn-outline w-full justify-center mt-2.5"><Eye size={15} /> External Auditor Portal (read-only)</button>
              <button disabled={busy} onClick={() => doLogin('owner@scero.com')} className="btn-outline w-full justify-center mt-2 text-xs"><ShieldCheck size={14} /> Platform Superadmin (owner@scero.com)</button>
              <div className="mt-3 text-[11px] text-[#86868b] text-center">Default logins: <span className="font-mono">admin@scero.com</span>, <span className="font-mono">owner@scero.com</span>, <span className="font-mono">auditor@scero.com</span> · password <span className="font-mono">scero</span></div>
              <div className="flex items-center gap-3 my-4"><div className="h-px bg-[#e5e5ea] flex-1" /><span className="text-[0.7rem] text-[#86868b]">or continue with SSO</span><div className="h-px bg-[#e5e5ea] flex-1" /></div>
              <div className="grid grid-cols-3 gap-2">
                {['Okta', 'Entra', 'Google'].map(s => <button key={s} onClick={() => toast.info(`${s} SSO requires a live IdP backend`, { description: 'Use email/password above or create new credentials.' })} className="text-[0.75rem] font-medium py-2 rounded-lg border border-[#e5e5ea] hover:bg-[#f5f5f7] transition text-[#1d1d1f]">{s}</button>)}
              </div>
            </>
          ) : (
            <button disabled={busy} onClick={doRegister} className="btn-blue w-full justify-center mt-5"><Plus size={16} /> Create Credentials & Sign In</button>
          )}
        </div>
      </div>
    </div>
  )
}

/* ================================================================== UI helpers */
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
function Pill({ status }) {
  const s = (status || '').toLowerCase()
  const cls = ['compliant', 'active', 'healthy', 'passing', 'valid', 'executed', 'resolved', 'closed', 'approved', 'complete', 'received', 'verified', 'delivered', 'allow', 'yes'].some(x => s.includes(x)) ? 'pill-green'
    : ['overdue', 'critical', 'failed', 'disconnected', 'open', 'carved', 'deny', 'high'].some(x => s.includes(x)) ? 'pill-red'
    : ['pending', 'onboarding', 'in review', 'scheduled', 'monitoring', 'degraded', 'upcoming', 'in progress', 'medium', 'fido2', 'mfa'].some(x => s.includes(x)) ? 'pill-amber' : 'pill-blue'
  return <span className={`status-pill ${cls}`}>{status}</span>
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
const mono = 'font-mono text-xs text-[#0b6fd1]'
const primary = 'font-semibold text-[#1d1d1f]'
const muted = 'text-[#86868b]'

/* Static operational datasets */
const DS = {
  rolechange: [{ emp: 'David Chen', from: 'Cloud Engineer', to: 'Principal Cloud Engineer', recert: 'Pending', date: '2026-05-02' }, { emp: 'Aria Montgomery', from: 'HR Analyst', to: 'HR Compliance Specialist', recert: 'Approved', date: '2026-02-15' }],
  disciplinary: [{ emp: 'Contractor #A18', type: 'Acceptable Use Violation', severity: 'Low', outcome: 'Verbal Warning', date: '2026-03-11' }],
  offboarding: [{ emp: 'J. Prior (Contractor)', trigger: 'Contract End', revoked: 'Complete', sla: '18h', status: 'Compliant' }],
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

/* ================================================================== OS */
function OS({ auth, api, onLogout }) {
  const isAuditor = auth.user.role === 'auditor'
  const isSuperadmin = auth.user.role === 'superadmin'
  const visibleApps = Array.isArray(auth.user.apps) ? APPS.filter(a => auth.user.apps.includes(a.id)) : APPS
  const [screen, setScreen] = useState(isAuditor ? { type: 'window', appId: 'hub' } : { type: 'launchpad' })
  const [subId, setSubId] = useState(isAuditor ? 'hub' : null)
  const [store, setStore] = useState({})
  const [policyModal, setPolicyModal] = useState(null)
  const [loading, setLoading] = useState(true)
  const [maximized, setMaximized] = useState(false)
  const closeWindow = () => { setMaximized(false); if (isAuditor) { onLogout(); return } setScreen({ type: 'launchpad' }) }

  const load = useCallback(async () => {
    try {
      const [policies, employees, trainings, calendar, vendors, assets, risks, backups, integrations, audit, summary, controls, crosswalk] = await Promise.all([
        api('/policies'), api('/employees'), api('/trainings'), api('/calendar'), api('/vendors'), api('/assets'),
        api('/risks'), api('/backups'), api('/integrations'), api('/audit-logs'), api('/compliance/summary'), api('/controls'), api('/crosswalk'),
      ])
      setStore({ policies, employees, trainings, calendar, vendors, assets, risks, backups, integrations, audit, summary, controls, crosswalk })
    } catch (e) { toast.error('Load failed', { description: e.message }) } finally { setLoading(false) }
  }, [api])
  useEffect(() => { load() }, [load])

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
  const app = useMemo(() => APPS.find(a => a.id === screen.appId), [screen])
  const openApp = (a) => { if (a.kind === 'suite' && !isAuditor) { setScreen({ type: 'sub', appId: a.id }); return } setScreen({ type: 'window', appId: a.id }); setSubId(a.subapps[0].id) }
  const openWindow = (a, sid) => { setScreen({ type: 'window', appId: a.id }); setSubId(sid || a.subapps[0].id) }

  const renderView = (sub) => {
    const s = store
    if (!s.policies) return <div className={`${muted} text-sm p-8`}>Loading module…</div>
    switch (sub.type) {
      case 'employees': return (<><Header icon={Users} title="Employee Registry" sub="Authoritative personnel record, reporting lines drive the automated org tree." />
        <Table cols={['ID', 'Name', 'Role', 'Manager', 'Hire Date']} rows={s.employees} render={(e) => (<><td className={mono}>{e.id}</td><td><div className={primary}>{e.name}</div><div className={`text-xs ${muted}`}>{e.email}</div></td><td>{e.role}</td><td>{s.employees.find(m => m.id === e.managerId)?.name || <span className={muted}>, </span>}</td><td>{e.hireDate}</td></>)} /></>)
      case 'orgtree': return <OrgTree employees={s.employees} />
      case 'onboarding': return <Onboarding api={api} isAuditor={isAuditor} onAdded={load} />
      case 'rolechange': return (<><Header icon={UserCog} title="Role Change Requests" sub="RBAC recertification triggered on every promotion or transfer (Clause HR-06)." /><Table cols={['Employee', 'From', 'To', 'Recert', 'Date']} rows={DS.rolechange} render={(r) => (<><td className={primary}>{r.emp}</td><td className={muted}>{r.from}</td><td>{r.to}</td><td><Pill status={r.recert} /></td><td>{r.date}</td></>)} /></>)
      case 'disciplinary': return (<><Header icon={ScrollText} title="Disciplinary Ledger" sub="Immutable record of policy violations and remediation outcomes." /><Table cols={['Subject', 'Type', 'Severity', 'Outcome', 'Date']} rows={DS.disciplinary} render={(r) => (<><td>{r.emp}</td><td>{r.type}</td><td><Pill status={r.severity} /></td><td>{r.outcome}</td><td>{r.date}</td></>)} /></>)
      case 'offboarding': return (<><Header icon={Power} title="Offboarding Pipeline" sub="24-hour access revocation SLA on separation (Clause HR-07)." /><StageBar labels={['Exit Notice', 'Asset Return', 'Access Revoke', 'Data Handover', 'Final Sign-off']} current={4} /><Table cols={['Employee', 'Trigger', 'Revocation', 'SLA', 'Status']} rows={DS.offboarding} render={(r) => (<><td className={primary}>{r.emp}</td><td>{r.trigger}</td><td><Pill status={r.revoked} /></td><td>{r.sla}</td><td><Pill status={r.status} /></td></>)} /></>)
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

  /* Launchpad */
  if (isSuperadmin) return <AdminConsole api={api} auth={auth} onLogout={onLogout} />
  if (screen.type === 'launchpad') {
    return (<div className="scero-root relative overflow-hidden">
      <div className="absolute inset-0 bg-grid bg-grid-fade" />
      <div className="orb-soft orb-blue" style={{ width: 520, height: 520, top: -140, left: -140 }} />
      <div className="orb-soft orb-orange" style={{ width: 440, height: 440, bottom: -160, right: -120 }} />
      <TopBar auth={auth} onLogout={onLogout} summary={store.summary} />
      <div className="relative max-w-6xl mx-auto px-5 pt-24 pb-20">
        <div className="text-center mb-12">
          <div className="flex justify-center mb-3"><SceroMark size={46} /></div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#1d1d1f]">scero <span className="brand-word">OS</span></h1>
          <p className={`${muted} mt-1.5 text-sm`}>Compliance & Operations workspace · {auth.org.name}</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-x-6 gap-y-9 justify-items-center">
          {visibleApps.map(a => (
            <button key={a.id} onClick={() => openApp(a)} className="app-item flex flex-col items-center gap-2.5 group">
              <div className={`app-icon-tile ${a.grad}`}><a.icon size={34} className="text-white" strokeWidth={1.8} /></div>
              <span className="text-[0.82rem] font-medium text-[#1d1d1f] text-center leading-tight">{a.label}</span>
              <span className="chip">{a.badge}</span>
            </button>
          ))}
        </div>
      </div>
      <Copilot api={api} context="the Scero OS home screen" />
    </div>)
  }

  /* Sub-launchpad */
  if (screen.type === 'sub') {
    return (<div className="scero-root">
      <button onClick={() => setScreen({ type: 'launchpad' })} className="fixed top-5 left-5 z-30 btn-outline !py-2 !px-4 !text-sm"><ArrowLeft size={16} /> Home</button>
      <TopBar auth={auth} onLogout={onLogout} summary={store.summary} />
      <div className="max-w-4xl mx-auto px-5 pt-24 pb-20">
        <div className="text-center mb-10">
          <div className={`w-16 h-16 rounded-2xl ${app.grad} mx-auto flex items-center justify-center mb-4 shadow-lg`}><app.icon size={30} className="text-white" /></div>
          <h1 className="text-3xl font-semibold text-[#1d1d1f] tracking-tight">{app.label}</h1>
          <p className={`${muted} mt-1.5 text-sm`}>{app.tag}</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {app.subapps.map(su => (
            <button key={su.id} onClick={() => openWindow(app, su.id)} className="card-a p-5 text-left group">
              <div className="w-11 h-11 rounded-xl card-flat flex items-center justify-center mb-3"><su.icon size={20} className="text-[#0b6fd1]" /></div>
              <div className="font-semibold text-[#1d1d1f] text-sm">{su.label}</div>
              <div className={`text-xs ${muted} mt-1 flex items-center gap-1 group-hover:text-[#0071e3]`}>Open <ChevronRight size={12} /></div>
            </button>
          ))}
        </div>
      </div>
    </div>)
  }

  /* Window */
  const activeSub = app.subapps.find(su => su.id === subId) || app.subapps[0]
  return (
    <div className={`scero-root flex items-center justify-center min-h-screen section-gray ${maximized ? 'p-0' : 'p-0 md:p-6'}`}>
      <div className={`w-full card-a flex flex-col overflow-hidden animate-mac-fade !shadow-[0_40px_120px_-30px_rgba(15,23,42,0.4)] ${maximized ? 'max-w-full h-screen !rounded-none' : 'max-w-[1280px] h-[calc(100vh-3rem)]'}`}>
        <div className="flex items-center gap-3 px-4 py-2.5 border-b border-[#e5e5ea] shrink-0 bg-white">
          <div className={`w-8 h-8 rounded-xl ${app.grad} flex items-center justify-center shadow-sm`}><app.icon size={16} className="text-white" /></div>
          <div className="text-[0.95rem] font-semibold text-[#1d1d1f]">{app.label}</div>
          {isAuditor && <span className="status-pill pill-amber ml-1"><Eye size={11} /> AUDITOR · READ-ONLY</span>}
          <div className="ml-auto flex items-center gap-1">
            {!isAuditor && <button onClick={() => setScreen({ type: 'launchpad' })} className="win-btn !w-auto px-3 gap-1.5 text-xs font-medium"><Menu size={14} /> Home</button>}
            {isAuditor && <button onClick={onLogout} className="win-btn !w-auto px-3 gap-1.5 text-xs font-medium"><Power size={13} /> Exit</button>}
            <button onClick={() => setMaximized(m => !m)} className="win-btn" title={maximized ? 'Restore' : 'Maximize'}>{maximized ? <Minimize2 size={15} /> : <Maximize2 size={15} />}</button>
            <button onClick={closeWindow} className="win-btn win-close" title="Close app"><X size={18} /></button>
          </div>
        </div>
        <div className="flex flex-1 overflow-hidden">
          <aside className="w-60 shrink-0 border-r border-[#e5e5ea] p-3 overflow-y-auto scero-scroll bg-white">
            {app.subapps.map(su => (
              <button key={su.id} onClick={() => setSubId(su.id)} className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm mb-1 transition ${subId === su.id ? 'bg-[#e7f1fd] text-[#0b6fd1] font-medium' : 'text-[#515154] hover:bg-[#f5f5f7]'}`}>
                <su.icon size={16} /><span className="text-left leading-tight">{su.label}</span>
              </button>
            ))}
          </aside>
          <main className="flex-1 overflow-y-auto scero-scroll p-6 md:p-8 animate-mac-fade bg-white" key={subId}>
            {loading ? <div className={`${muted} text-sm`}>Loading…</div> : renderView(activeSub)}
          </main>
        </div>
      </div>
      <Copilot api={api} context={`${app.label} > ${activeSub.label}`} />
      {policyModal && <PolicyDoc policy={store.policies.find(p => p.id === policyModal)} onClose={() => setPolicyModal(null)} onToggle={toggleClause} isAuditor={isAuditor} />}
    </div>
  )
}

/* Sub-components */
function TopBar({ auth, onLogout, summary }) {
  return (
    <div className="fixed top-5 right-5 z-30 flex items-center gap-2.5">
      <div className="card-plain bg-white px-3.5 py-2 flex items-center gap-2 text-xs text-[#1a7f4b] font-medium"><span className="pulse-dot" /> {summary ? `${summary.overall}% compliant` : 'live'}</div>
      <div className="card-plain bg-white px-3 py-1.5 flex items-center gap-2 text-xs">
        <div className="w-6 h-6 rounded-full grad-brand flex items-center justify-center text-[10px] font-bold text-white">{auth.user.name.split(' ').map(n => n[0]).join('').slice(0, 2)}</div>
        <div className="leading-tight"><div className="text-[#1d1d1f] font-medium">{auth.user.name}</div><div className={`${muted} uppercase text-[9px]`}>{auth.user.role}</div></div>
        <button onClick={onLogout} className="ml-1 text-[#86868b] hover:text-[#c0392b]"><Power size={14} /></button>
      </div>
    </div>
  )
}
function OrgTree({ employees }) {
  const roots = employees.filter(e => !e.managerId)
  const Node = ({ emp, depth }) => {
    const reports = employees.filter(e => e.managerId === emp.id)
    return (<div>
      <div className="card-plain bg-white p-3 mb-2 inline-flex items-center gap-3" style={{ marginLeft: depth * 28 }}>
        <div className="w-8 h-8 rounded-full grad-indigo flex items-center justify-center text-[10px] font-bold text-white">{emp.name.split(' ').map(n => n[0]).join('')}</div>
        <div><div className="text-sm font-semibold text-[#1d1d1f]">{emp.name}</div><div className={`text-xs ${muted}`}>{emp.role}</div></div>
      </div>
      {reports.map(r => <Node key={r.id} emp={r} depth={depth + 1} />)}
    </div>)
  }
  return (<><Header icon={Network} title="Org Hierarchy Tree" sub="Auto-derived from reporting lines (manager_id) in the Employee Registry." /><div>{roots.map(r => <Node key={r.id} emp={r} depth={0} />)}</div></>)
}
function Onboarding({ api, isAuditor, onAdded }) {
  const stages = ['Offer & NDA', 'Background Verification', 'HR Sign-off Gate', 'IT Provisioning', 'Asset Assignment', 'Security LMS Induction', 'Day-1 Activation']
  const [form, setForm] = useState({ name: '', email: '' }); const [busy, setBusy] = useState(false)
  const add = async () => {
    if (!form.name || !form.email) { toast.error('Name and email required'); return }
    setBusy(true)
    try { await api('/employees', { method: 'POST', body: JSON.stringify(form) }); toast.success('Onboarding initiated', { description: `${form.name} entered the 7-stage pipeline` }); setForm({ name: '', email: '' }); onAdded() } catch (e) { toast.error('Failed', { description: e.message }) } finally { setBusy(false) }
  }
  return (<><Header icon={ListChecks} title="Onboarding Pipeline" sub="7-stage gated onboarding, HR sign-off must precede IT provisioning (Clause HR-04)." />
    <StageBar labels={stages} current={7} />
    {!isAuditor && (<div className="card-flat p-5 max-w-lg">
      <div className="text-sm font-semibold text-[#1d1d1f] mb-3 flex items-center gap-2"><Plus size={15} /> Start a new onboarding</div>
      <div className="grid grid-cols-2 gap-3"><div><label className="field-label">Full Name</label><input className="field" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div><div><label className="field-label">Email</label><input className="field" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div></div>
      <button disabled={busy} onClick={add} className="btn-blue mt-4 !py-2.5 text-sm"><Plus size={15} /> Trigger Pipeline</button>
    </div>)}
  </>)
}
function TrainingList({ trainings, kind }) {
  const titles = { mandatory: 'Mandatory Awareness', role: 'Role-Based Modules', policy: 'Policy Attestation' }
  return (<><Header icon={GraduationCap} title={titles[kind]} sub="Assigned curricula with hire-date-anchored annual re-invitation." /><Table cols={['Employee', 'Course', 'Assigned', 'Due', 'Completed', 'Status']} rows={trainings} render={(t) => (<><td className={primary}>{t.name}</td><td>{t.course}</td><td>{t.assignedDate}</td><td>{t.dueDate}</td><td>{t.completionDate || <span className={muted}>, </span>}</td><td><Pill status={t.status} /></td></>)} /></>)
}
function TrainingMatrix({ trainings }) {
  const c = trainings.filter(t => t.status === 'Compliant').length
  return (<><Header icon={ShieldCheck} title="Training Compliance Matrix" sub="Automated annual re-invitation runs anchored on each employee's hire date." />
    <Metrics items={[{ label: 'Total Assignments', value: trainings.length, icon: GraduationCap }, { label: 'Compliant', value: c, color: 'text-[#1a7f4b]', icon: CheckCircle2 }, { label: 'Overdue', value: trainings.filter(t => t.status === 'Overdue').length, color: 'text-[#c0392b]', icon: Clock }, { label: 'Completion Rate', value: `${Math.round(c / trainings.length * 100)}%`, color: 'text-[#0b6fd1]', icon: GaugeCircle }]} />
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
function ControlsCatalog({ controls }) {
  return (<><Header icon={ListChecks} title="Master Internal Controls Catalog" sub="Every control derived from live policy clauses, carve-outs propagate instantly." /><Table cols={['Control', 'Module', 'Requirement', 'Frameworks', 'Status']} rows={controls} render={(c) => (<><td className={mono}>{c.id}</td><td>{c.module}</td><td className="max-w-md text-[#515154]">{c.title}</td><td className="flex gap-1 flex-wrap max-w-xs">{c.frameworks.map(f => <span key={f} className={`fw-badge ${fwClass(f)}`}>{f}</span>)}</td><td><Pill status={c.status} /></td></>)} /></>)
}
function ControlsEvidence({ controls, api, isAuditor, onFlagged }) {
  const [sel, setSel] = useState(null)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const totalFlags = controls.reduce((n, c) => n + (c.flags?.length || 0), 0)
  const withEv = controls.filter(c => (c.evidence?.length || 0) > 0).length
  const passing = controls.filter(c => c.enabled).length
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
    <Header icon={ListChecks} title="Controls & Evidence" sub={isAuditor ? 'Examine each control, review its linked evidence, and flag any control to request additional evidence.' : 'Master internal controls with linked evidence artifacts and auditor evidence requests.'} />
    <Metrics items={[
      { label: 'Total Controls', value: controls.length, icon: ListChecks },
      { label: 'Passing', value: passing, color: 'text-[#1a7f4b]', icon: CheckCircle2 },
      { label: 'With Evidence', value: withEv, color: 'text-[#0b6fd1]', icon: FileText },
      { label: 'Open Evidence Requests', value: totalFlags, color: totalFlags ? 'text-[#b76e00]' : 'text-[#1d1d1f]', icon: AlertTriangle },
    ]} />
    <div className="card-plain bg-white overflow-hidden">
      <div className="overflow-x-auto scero-scroll">
        <table className="tbl"><thead><tr><th>Control</th><th>Module</th><th>Requirement</th><th>Frameworks</th><th>Evidence</th><th>Status</th><th></th></tr></thead>
          <tbody>{controls.map(c => (
            <tr key={c.id} className="clickable" onClick={() => setSel(c)}>
              <td className={mono}>{c.id}</td>
              <td>{c.module}</td>
              <td className="max-w-md text-[#515154]">{c.title}</td>
              <td><span className="flex gap-1 flex-wrap max-w-[220px]">{c.frameworks.map(f => <span key={f} className={`fw-badge ${fwClass(f)}`}>{f}</span>)}</span></td>
              <td><span className="inline-flex items-center gap-1.5 text-xs"><FileText size={13} className="text-[#0b6fd1]" />{c.evidence?.length || 0}{c.flags?.length ? <span className="status-pill pill-amber ml-1">{c.flags.length} flag{c.flags.length > 1 ? 's' : ''}</span> : null}</span></td>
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
          <div className={`w-9 h-9 rounded-xl ${sel.enabled ? 'grad-emerald' : 'grad-crimson'} flex items-center justify-center shrink-0`}><ListChecks size={16} className="text-white" /></div>
          <div className="min-w-0"><div className="text-[10px] uppercase tracking-wide text-[#86868b] font-semibold">Control {sel.id}</div><div className="font-semibold text-[#1d1d1f] truncate">{sel.title}</div></div>
          <button onClick={() => { setSel(null); setComment('') }} className="ml-auto text-[#86868b] hover:text-[#1d1d1f]"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-5">
          <div><div className="text-[10px] uppercase tracking-wide text-[#86868b] font-semibold mb-1">Requirement</div><p className="text-sm text-[#515154] leading-relaxed">{sel.reqText}</p></div>
          <div className="flex items-center gap-2 flex-wrap">{sel.frameworks.map(f => <span key={f} className={`fw-badge ${fwClass(f)}`}>{f}</span>)}<Pill status={sel.status} /></div>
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
            <textarea className="field !h-24 resize-none" placeholder="Describe the additional evidence required (e.g. Q2 2026 access review export, signed attestation…)" value={comment} onChange={e => setComment(e.target.value)} />
            <button disabled={busy} onClick={submit} className="btn-blue w-full justify-center mt-3 !py-2.5 text-sm"><AlertTriangle size={15} /> Submit Evidence Request</button>
            <div className="text-[11px] text-[#86868b] mt-2">Written to the immutable audit log and surfaced to the control owner.</div>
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
  return (<><Header icon={GaugeCircle} title="Unified Compliance Hub" sub="Continuous compliance posture across all frameworks and modules." right={<button onClick={onExport} className="btn-blue !py-2.5 !px-4 text-sm"><FileText size={15} /> Export CPA Evidence</button>} />
    <div className="card-plain bg-white p-6 mb-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 place-items-center">
        <Gauge value={summary.overall} label="Overall posture" color="#1a7f4b" />
        <Gauge value={Math.round(summary.passingControls / (summary.passingControls + summary.carvedOut) * 100)} label="Controls passing" color="#0b6fd1" />
        <Gauge value={summary.training.rate} label="Training compliance" color="#6d28d9" />
        <Gauge value={100 - Math.min(100, summary.carvedOut * 8)} label="Audit readiness" color="#ee6b1f" />
      </div>
    </div>
    <Metrics items={[{ label: 'Overall Compliance', value: `${summary.overall}%`, color: 'text-[#1a7f4b]', icon: GaugeCircle }, { label: 'Controls Passing', value: summary.passingControls, color: 'text-[#0b6fd1]', icon: CheckCircle2 }, { label: 'Carved-Out', value: summary.carvedOut, color: summary.carvedOut > 0 ? 'text-[#b76e00]' : 'text-[#1d1d1f]', icon: AlertTriangle }, { label: 'Training Compliance', value: `${summary.training.rate}%`, color: 'text-[#6d28d9]', icon: GraduationCap }]} />
    <div className="card-plain bg-white p-5"><div className="text-sm font-semibold text-[#1d1d1f] mb-4">Compliance by Module</div><div className="space-y-3.5">{summary.byModule.map(m => (<div key={m.module}><div className="flex items-center justify-between text-xs mb-1"><span className="text-[#515154]">{m.title}</span><span className={m.rate === 100 ? 'text-[#1a7f4b]' : 'text-[#b76e00]'}>{m.rate}% · {m.enabled}/{m.total}</span></div><div className="h-2 rounded-full bg-[#f0f0f2] overflow-hidden"><div className={`h-full ${m.rate === 100 ? 'bg-[#1a7f4b]' : 'bg-[#e0902a]'}`} style={{ width: `${m.rate}%` }} /></div></div>))}</div></div>
    {isAuditor && <div className="card-flat p-4 mt-5 flex items-center gap-3 text-sm text-[#b76e00]"><Eye size={16} /> External Auditor Examination Console, evidence, policies & attestation logs are read-only.</div>}
  </>)
}
function PolicyLibrary({ policies, onOpen, single }) {
  return (<><Header icon={BookMarked} title={single ? 'Policies' : 'Enterprise Policy Library'} sub="Master governance documents with live clause telemetry and framework cross-walk." />
    <div className="grid md:grid-cols-2 gap-4">{policies.map(p => (<button key={p.id} onClick={() => onOpen(p.id)} className="card-a p-5 text-left group"><div className="flex items-start justify-between"><div><div className={`text-xs ${muted} font-mono`}>{p.id} · {p.version}</div><div className="font-semibold text-[#1d1d1f] mt-1 group-hover:text-[#0071e3]">{p.title}</div></div><span className={`status-pill ${p.compliance.rate === 100 ? 'pill-green' : 'pill-amber'}`}>{p.compliance.rate}%</span></div><p className={`text-sm ${muted} mt-2 line-clamp-2`}>{p.desc}</p><div className={`flex items-center justify-between mt-3 text-xs ${muted}`}><span>{p.clauses.length} clauses · {p.compliance.disabled} carved-out</span><span className="text-[#0071e3] flex items-center gap-1">Open document <ChevronRight size={12} /></span></div></button>))}</div></>)
}
function ComplianceView({ module, policies }) {
  const pols = policies.filter(p => p.module === module); const clauses = pols.flatMap(p => p.clauses); const passing = clauses.filter(c => c.enabled).length
  return (<><Header icon={ShieldCheck} title="Module Compliance" sub="Real-time control pass rate derived from active policy clauses." />
    <Metrics items={[{ label: 'Controls', value: clauses.length, icon: ListChecks }, { label: 'Passing', value: passing, color: 'text-[#1a7f4b]', icon: CheckCircle2 }, { label: 'Carved-Out', value: clauses.length - passing, color: (clauses.length - passing) ? 'text-[#b76e00]' : 'text-[#1d1d1f]', icon: AlertTriangle }, { label: 'Pass Rate', value: `${clauses.length ? Math.round(passing / clauses.length * 100) : 100}%`, color: 'text-[#0b6fd1]', icon: GaugeCircle }]} />
    <Table cols={['Control', 'Requirement', 'Frameworks', 'Status']} rows={clauses} render={(c) => (<><td className={mono}>{c.id}</td><td className="max-w-md text-[#515154]">{c.title}</td><td className="flex gap-1 flex-wrap max-w-xs">{c.fw.map(f => <span key={f} className={`fw-badge ${fwClass(f)}`}>{f}</span>)}</td><td><Pill status={c.enabled ? 'Passing' : 'Carved-Out'} /></td></>)} /></>)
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

/* ================================================================== SCERO ADMIN */
function AdminConsole({ api, auth, onLogout }) {
  const [customers, setCustomers] = useState([])
  const [users, setUsers] = useState([])
  const [sel, setSel] = useState(null)
  const [cust, setCust] = useState({ name: '', slug: '' })
  const [u, setU] = useState({ name: '', email: '', password: 'scero', role: 'admin', apps: APPS.map(a => a.id) })
  const [busy, setBusy] = useState(false)
  const load = useCallback(async () => {
    try { const [c, us] = await Promise.all([api('/admin/customers'), api('/admin/users')]); setCustomers(c); setUsers(us); if (!sel && c.length) setSel(c[0].id) } catch (e) { toast.error('Load failed', { description: e.message }) }
  }, [api, sel])
  useEffect(() => { load() }, [])
  const createCustomer = async () => {
    if (!cust.name || !cust.slug) { toast.error('Name and slug required'); return }
    setBusy(true)
    try { const r = await api('/admin/customers', { method: 'POST', body: JSON.stringify(cust) }); toast.success('Customer created', { description: `${r.name} provisioned with baseline controls` }); setCust({ name: '', slug: '' }); setSel(r.id); await load() }
    catch (e) { toast.error('Failed', { description: e.message }) } finally { setBusy(false) }
  }
  const createUser = async () => {
    if (!u.name || !u.email || !sel) { toast.error('Select a customer and add name + email'); return }
    setBusy(true)
    try { await api('/admin/users', { method: 'POST', body: JSON.stringify({ ...u, org_id: sel, apps: u.role === 'auditor' ? ['hub', 'grc', 'pol'] : u.apps }) }); toast.success('Account created', { description: `${u.role} for ${customers.find(c => c.id === sel)?.name}` }); setU({ name: '', email: '', password: 'scero', role: 'admin', apps: APPS.map(a => a.id) }); await load() }
    catch (e) { toast.error('Failed', { description: e.message }) } finally { setBusy(false) }
  }
  const toggleApp = (id) => setU(s => ({ ...s, apps: s.apps.includes(id) ? s.apps.filter(x => x !== id) : [...s.apps, id] }))
  const orgUsers = users.filter(x => x.org_id === sel)
  return (
    <div className="scero-root min-h-screen">
      <div className="border-b border-[#e5e5ea] bg-white sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-5 md:px-8 h-16 flex items-center gap-3">
          <SceroMark size={30} /><span className="font-bold text-lg text-[#1d1d1f]">scero <span className="brand-word">Admin</span></span>
          <span className="chip ml-2">Platform Control Plane</span>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="text-[#6e6e73]">{auth.user.name}</span>
            <button onClick={onLogout} className="win-btn win-close !w-auto px-3 gap-1.5 text-xs font-medium"><Power size={13} /> Sign out</button>
          </div>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-5 md:px-8 py-8">
        <h1 className="text-2xl font-bold text-[#1d1d1f]">Customer Provisioning</h1>
        <p className="text-[#6e6e73] mt-1">Create customer tenants, issue admin and external-auditor accounts, and grant role-based access to each app.</p>
        <div className="grid lg:grid-cols-3 gap-6 mt-6">
          {/* Customers */}
          <div className="lg:col-span-1 space-y-4">
            <div className="card-a p-5">
              <div className="font-semibold text-[#1d1d1f] mb-3 flex items-center gap-2"><Building2 size={16} className="text-[#0064e0]" /> New customer</div>
              <label className="field-label">Company name</label><input className="field mb-2" value={cust.name} onChange={e => setCust({ ...cust, name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20) })} />
              <label className="field-label">Tenant slug</label><input className="field" value={cust.slug} onChange={e => setCust({ ...cust, slug: e.target.value })} />
              <button disabled={busy} onClick={createCustomer} className="btn-blue w-full justify-center mt-3 !py-2.5 text-sm"><Plus size={15} /> Provision tenant</button>
            </div>
            <div className="card-a p-3">
              <div className="text-[0.72rem] uppercase tracking-wide text-[#86868b] font-semibold px-2 py-1">Customers ({customers.length})</div>
              {customers.map(c => (
                <button key={c.id} onClick={() => setSel(c.id)} className={`w-full text-left px-3 py-2.5 rounded-xl mb-1 flex items-center justify-between transition ${sel === c.id ? 'bg-[#eef4ff]' : 'hover:bg-[#f5f5f7]'}`}>
                  <span><span className="font-medium text-[#1d1d1f] text-sm">{c.name}</span><span className="block text-xs text-[#86868b]">{c.slug} · {c.plan}</span></span>
                  <span className="chip">{c.users} users</span>
                </button>
              ))}
            </div>
          </div>
          {/* Users + access */}
          <div className="lg:col-span-2 space-y-4">
            <div className="card-a p-5">
              <div className="font-semibold text-[#1d1d1f] mb-3 flex items-center gap-2"><KeyRound size={16} className="text-[#0064e0]" /> Create account for {sel ? customers.find(c => c.id === sel)?.name : '…'}</div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div><label className="field-label">Full name</label><input className="field" value={u.name} onChange={e => setU({ ...u, name: e.target.value })} /></div>
                <div><label className="field-label">Email</label><input className="field" value={u.email} onChange={e => setU({ ...u, email: e.target.value })} /></div>
                <div><label className="field-label">Temp password</label><input className="field" value={u.password} onChange={e => setU({ ...u, password: e.target.value })} /></div>
                <div><label className="field-label">Role</label><select className="field" value={u.role} onChange={e => setU({ ...u, role: e.target.value })}><option value="admin">Customer Admin</option><option value="auditor">External Auditor (read-only)</option></select></div>
              </div>
              {u.role === 'admin' && (<div className="mt-4">
                <div className="field-label flex items-center justify-between">App & module access <button onClick={() => setU(s => ({ ...s, apps: s.apps.length === APPS.length ? [] : APPS.map(a => a.id) }))} className="text-[#0064e0] normal-case font-medium">{u.apps.length === APPS.length ? 'Clear all' : 'Select all'}</button></div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-1">
                  {APPS.map(a => (
                    <label key={a.id} className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer transition ${u.apps.includes(a.id) ? 'border-[#0064e0] bg-[#eef4ff]' : 'border-[#e5e5ea] hover:bg-[#f5f5f7]'}`}>
                      <input type="checkbox" checked={u.apps.includes(a.id)} onChange={() => toggleApp(a.id)} className="accent-[#0064e0]" />
                      <span className={`w-6 h-6 rounded-md ${a.grad} flex items-center justify-center shrink-0`}><a.icon size={12} className="text-white" /></span>
                      <span className="text-[#1d1d1f] leading-tight">{a.label}</span>
                    </label>
                  ))}
                </div>
              </div>)}
              {u.role === 'auditor' && <div className="mt-3 text-xs text-[#b76e00] flex items-center gap-2"><Eye size={13} /> Auditors receive read-only access to the Compliance Hub, Controls & Evidence, and Policies.</div>}
              <button disabled={busy || !sel} onClick={createUser} className="btn-blue w-full justify-center mt-4 !py-2.5 text-sm"><Plus size={15} /> Create account & grant access</button>
            </div>
            <div className="card-a p-5">
              <div className="font-semibold text-[#1d1d1f] mb-3">Accounts for {sel ? customers.find(c => c.id === sel)?.name : '…'} ({orgUsers.length})</div>
              {orgUsers.length === 0 && <div className="text-sm text-[#86868b]">No accounts yet.</div>}
              {orgUsers.map(x => (
                <div key={x.id} className="flex items-center justify-between py-2.5 border-b border-[#f0f0f2] last:border-0">
                  <div><div className="text-sm font-medium text-[#1d1d1f]">{x.name} <span className="text-[#86868b] font-normal">· {x.email}</span></div><div className="text-xs text-[#86868b] mt-0.5">Access: {Array.isArray(x.apps) ? `${x.apps.length} apps` : 'All apps'}</div></div>
                  <span className={`status-pill ${x.role === 'auditor' ? 'pill-amber' : 'pill-blue'}`}>{x.role}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}


/* ================================================================== ROOT */
function App() {
  const [auth, setAuth] = useState(null)
  const [showLogin, setShowLogin] = useState(false)
  const [token, setToken] = useState(null)
  const api = useApi(token)
  const publicApi = useApi(null)
  useEffect(() => { const saved = typeof window !== 'undefined' ? localStorage.getItem('scero_auth') : null; if (saved) { try { const a = JSON.parse(saved); setAuth(a); setToken(a.token) } catch { } } }, [])
  const onAuth = (data) => { setAuth(data); setToken(data.token); setShowLogin(false); try { localStorage.setItem('scero_auth', JSON.stringify(data)) } catch { } }
  const onLogout = () => { setAuth(null); setToken(null); try { localStorage.removeItem('scero_auth') } catch { } }
  return (
    <div>
      <Toaster theme="light" position="top-right" richColors />
      {auth ? <OS auth={auth} api={api} onLogout={onLogout} /> : <Marketing onLaunch={() => setShowLogin(true)} />}
      {showLogin && !auth && <LoginGateway onClose={() => setShowLogin(false)} onAuth={onAuth} api={publicApi} />}
    </div>
  )
}
export default App
