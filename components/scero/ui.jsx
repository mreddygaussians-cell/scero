'use client'
import { X } from 'lucide-react'

export const Header = ({ title, sub, icon: Icon, right }) => (
  <div className="flex items-start justify-between mb-6 gap-4 pb-5 border-b border-[#ececed] flex-wrap">
    <div className="flex items-start gap-3.5">
      {Icon && <div className="w-12 h-12 rounded-2xl bg-[#eef4ff] flex items-center justify-center shrink-0"><Icon size={22} className="text-[#0064e0]" /></div>}
      <div><h2 className="text-[1.35rem] font-bold text-[#1d1d1f] tracking-tight leading-tight">{title}</h2>{sub && <p className="text-sm text-[#6e6e73] mt-1 max-w-2xl leading-relaxed">{sub}</p>}</div>
    </div>
    {right}
  </div>
)

export const Metrics = ({ items }) => (
  <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 mb-6">
    {items.map((m, i) => (
      <div key={i} className="card-plain bg-white p-4 rounded-2xl" data-testid={`metric-${i}`}>
        <div className="flex items-center gap-2 text-[0.72rem] text-[#86868b] font-semibold uppercase tracking-wide">{m.icon && <span className="w-7 h-7 rounded-lg bg-[#f2f4f7] flex items-center justify-center"><m.icon size={14} className="text-[#0064e0]" /></span>}{m.label}</div>
        <div className={`text-[1.75rem] font-bold mt-2 tracking-tight ${m.color || 'text-[#1d1d1f]'}`}>{m.value}</div>
      </div>
    ))}
  </div>
)

export function Pill({ status }) {
  const s = String(status || '').toLowerCase()
  const cls = ['approved', 'completed', 'certified', 'closed', 'live', 'public', 'answered', 'tier 4', 'low', 'active', 'paid', 'compliant', 'passing', 'qualified', 'healthy'].some(x => s.includes(x)) ? 'pill-green'
    : ['tier 1', 'critical', 'denied', 'revoked', 'overdue', 'suspended', 'rejected', 'past_due', 'past due', 'urgent', 'void'].some(x => s.includes(x)) ? 'pill-red'
    : ['in review', 'in progress', 'pending', 'planned', 'draft', 'tier 2', 'high', 'restricted', 'trial', 'open', 'revision', 'escalated', 'submitted', 'medium'].some(x => s.includes(x)) ? 'pill-amber' : 'pill-blue'
  return <span className={`status-pill ${cls}`}>{status}</span>
}

export function Modal({ title, onClose, children, wide, footer }) {
  return (
    <div className="fixed inset-0 z-[80] flex items-start md:items-center justify-center p-3 md:p-6 bg-[#0b1220]/50" onClick={onClose}>
      <div className={`bg-white rounded-2xl w-full ${wide ? 'max-w-4xl' : 'max-w-xl'} max-h-[92vh] flex flex-col shadow-2xl`} onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e5ea]">
          <div className="font-semibold text-[#1d1d1f]">{title}</div>
          <button onClick={onClose} className="text-[#86868b] hover:text-[#1d1d1f]" data-testid="modal-close"><X size={18} /></button>
        </div>
        <div className="p-5 overflow-y-auto scero-scroll">{children}</div>
        {footer && <div className="px-5 py-4 border-t border-[#e5e5ea] flex justify-end gap-2 flex-wrap">{footer}</div>}
      </div>
    </div>
  )
}

export const Field = ({ label, children, className = '' }) => (
  <div className={className}><label className="field-label">{label}</label>{children}</div>
)

export const Empty = ({ text }) => <div className="card-flat p-8 text-center text-sm text-[#6e6e73]">{text}</div>

export const Tabs = ({ tabs, value, onChange }) => (
  <div className="flex gap-1 flex-wrap mb-5 border-b border-[#ececed]">
    {tabs.map(([k, l, badge]) => (
      <button key={k} data-testid={`tab-${k}`} onClick={() => onChange(k)} className={`px-3.5 py-2 text-sm -mb-px border-b-2 transition flex items-center gap-1.5 ${value === k ? 'border-[#0064e0] text-[#0064e0] font-semibold' : 'border-transparent text-[#515154] hover:text-[#1d1d1f]'}`}>
        {l}{badge ? <span className="text-[10px] min-w-[18px] h-[18px] px-1 rounded-full bg-[#c0392b] text-white flex items-center justify-center">{badge}</span> : null}
      </button>
    ))}
  </div>
)
