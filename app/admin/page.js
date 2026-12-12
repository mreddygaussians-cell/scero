'use client'

import { ShieldCheck, Building2, FolderKanban, User, ArrowRight, ArrowLeft, Layers, CheckCircle2 } from 'lucide-react'
import { SceroMark } from '@/components/scero/admin/AdminShell'

const PORTALS = [
  {
    href: '/admin/hq/',
    eyebrow: 'Product Side · Control Plane',
    title: 'Scero HQ Admin',
    badge: 'Platform Owner',
    grad: 'grad-brand',
    icon: ShieldCheck,
    cred: 'owner@scero.com / scero',
    desc: 'Single platform credential to provision multiple client organizations (e.g., Gaussians, Acme, Northwind), allot Organization Super Admins, toggle purchased modules ON/OFF per client, manage SaaS billing & invoices, approve upgrade requests, and convert inbound leads.',
    features: ['Multi-client tenant provisioning', 'Per-org 19-module licensing switches', 'SaaS billing, MRR & invoices ledger', 'Super Admin allotment & suspension'],
  },
  {
    href: '/admin/org/',
    eyebrow: 'Client Side · Level 1',
    title: 'Organization Super Admin',
    badge: 'Org Super Admin',
    grad: 'grad-blue',
    icon: Building2,
    cred: 'superadmin@gaussians.com · tenant: gaussians',
    desc: 'Full control over a single client organization. Create Manager Groups (HR, Engineering, Legal), allocate org-purchased modules per group, approve Manager module requests, escalate unpurchased modules to Scero HQ, assign tasks/data requests, and audit org compliance.',
    features: ['Manager Groups & module scoping', 'Approve/escalate Manager requests', 'Org users, seats & billing overview', 'Task & compliance evidence dispatch'],
  },
  {
    href: '/admin/manager/',
    eyebrow: 'Client Side · Level 2',
    title: 'Team Manager Portal',
    badge: 'Manager',
    grad: 'grad-amber',
    icon: FolderKanban,
    cred: 'hr.manager@gaussians.com · tenant: gaussians',
    desc: 'Scoped to the manager’s department group (e.g., HR & People Ops). Add or remove team users, grant user access strictly within the group’s modules, approve User access requests, raise module requests to Super Admin, and assign/verify team tasks & data requests.',
    features: ['Add/remove team users & sync HR', 'Per-user module access matrix', 'Raise module requests to Super Admin', 'Verify team evidence & track trainings'],
  },
  {
    href: '/admin/user/',
    eyebrow: 'Client Side · Level 3',
    title: 'User Workspace Portal',
    badge: 'Team Member',
    grad: 'grad-emerald',
    icon: User,
    cred: 'aria@gaussians.com · tenant: gaussians',
    desc: 'Focused operational workspace for employees. Launch only the Scero OS modules granted by their Manager, complete assigned tasks, submit required compliance data & evidence, finish LMS trainings, attest policies, and request additional module access.',
    features: ['Authorized Scero OS app launchpad', 'Submit tasks & compliance data packs', 'Complete trainings & attest policies', 'Request module access from Manager'],
  },
]

export default function AdminPortalsHub() {
  return (
    <div className="scero-root min-h-screen relative overflow-hidden">
      <div className="absolute inset-0 bg-grid bg-grid-fade" />
      <div className="hero-aura" />

      <header className="nav-blur sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2.5">
            <SceroMark size={28} />
            <span className="text-[1.4rem] font-bold tracking-tight text-[#1d1d1f]">scero <span className="brand-word">Portals</span></span>
          </a>
          <a href="/" className="btn-outline !py-1.5 !px-3.5 !text-xs">
            <ArrowLeft size={14} /> Back to Scero OS
          </a>
        </div>
      </header>

      <main className="relative z-10 max-w-6xl mx-auto px-5 md:px-8 py-14">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="chip inline-flex items-center gap-1.5"><Layers size={11} /> 4-Tier Multi-Tenant Access Architecture</span>
          <h1 className="display mt-4 text-[2.2rem] md:text-[3.4rem] font-bold text-[#1d1d1f]">
            One Platform.<br /><span className="brand-word">Four Synchronized Portals.</span>
          </h1>
          <p className="mt-4 text-base text-[#6e6e73] leading-relaxed">
            Every module toggle in Scero HQ propagates live to Organization Super Admins, Manager Groups, Team Users, and the Scero OS Launchpad. All demo accounts use password <span className="font-mono text-[#1d1d1f] font-semibold">scero</span> and any 6-digit MFA token.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {PORTALS.map(p => (
            <a key={p.href} href={p.href} className="card-a p-7 flex flex-col justify-between group">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className={`w-12 h-12 rounded-2xl ${p.grad} flex items-center justify-center shadow-md`}>
                    <p.icon size={22} className="text-white" />
                  </div>
                  <span className="chip">{p.badge}</span>
                </div>
                <div className="eyebrow text-[#0064e0] mt-5 !text-[0.7rem]">{p.eyebrow}</div>
                <h2 className="text-xl font-bold text-[#1d1d1f] mt-1 group-hover:text-[#0064e0] transition">{p.title}</h2>
                <p className="text-sm text-[#6e6e73] mt-2 leading-relaxed">{p.desc}</p>
                <ul className="mt-4 space-y-1.5">
                  {p.features.map(f => (
                    <li key={f} className="text-xs text-[#424245] flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-[#1a7f4b] shrink-0" /> {f}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-6 pt-4 border-t border-[#f0f0f2] flex items-center justify-between gap-3">
                <span className="text-[11px] font-mono text-[#86868b] truncate">{p.cred}</span>
                <span className="text-xs font-semibold text-[#0064e0] flex items-center gap-1 shrink-0">
                  Open Portal <ArrowRight size={13} />
                </span>
              </div>
            </a>
          ))}
        </div>
      </main>
    </div>
  )
}
