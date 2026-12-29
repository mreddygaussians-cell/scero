'use client'

import { CheckCircle2, ArrowRight } from 'lucide-react'
import { TUNNEL_OWNER_STYLES } from '@/lib/scero/hrCatalog'

/**
 * Reusable 7-Step Guided Workflow Tunnel + Navy Completion Card (Slides 5–11 of Scero HR spec).
 * Displays a crisp 4×2 grid of fixed checkpoints with Owner pills, HR-01..HR-08 control badges,
 * live item counts per step, interactive selection, and the signature deep-navy 7/7 (or 8/8) outcome card.
 */
export function HrWorkflowTunnel({
  steps = [],
  activeStep = null,
  completedUpTo = 0,
  stepCounts = {},
  onSelectStep,
  completionTitle = 'COMPLETE',
  completionRatio = '7 / 7',
  completionDesc = 'All checkpoints passed, evidence logged for the controls.',
  completionBadge = 'Complete',
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-6">
      {steps.map((st, idx) => {
        const ownerStyle = TUNNEL_OWNER_STYLES[st.owner] || { bg: '#f2f4f7', color: '#515154' }
        const isSelected = activeStep === st.stop
        const isDone = st.stop <= completedUpTo
        const count = stepCounts[st.stop] || 0

        return (
          <div key={st.id || st.stop} className="relative flex items-stretch">
            <button
              type="button"
              onClick={() => onSelectStep && onSelectStep(st.stop)}
              className={`w-full text-left bg-white rounded-2xl border overflow-hidden transition-all flex flex-col justify-between p-4 pt-3.5 relative ${
                isSelected
                  ? 'border-[#0064e0] ring-2 ring-[#0064e0]/15 shadow-[0_10px_28px_-12px_rgba(0,100,224,0.28)]'
                  : 'border-[#e5e5ea] hover:border-[#0064e0]/60 shadow-[0_1px_3px_rgba(15,23,42,0.04)]'
              }`}
            >
              {/* Top color bar matching PDF slides */}
              <div
                className="absolute top-0 left-0 right-0 h-[3px]"
                style={{ background: isDone ? '#1a7f4b' : isSelected ? '#0064e0' : '#0f4c9c' }}
              />

              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-6 h-6 rounded-lg text-[11px] font-bold flex items-center justify-center ${
                        isDone
                          ? 'bg-[#e3f6ec] text-[#1a7f4b]'
                          : isSelected
                            ? 'bg-[#0064e0] text-white'
                            : 'bg-[#eef4ff] text-[#0f2e5a]'
                      }`}
                    >
                      {isDone ? <CheckCircle2 size={13} /> : st.stop}
                    </span>
                    {count > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#eef4ff] text-[#0064e0] text-[10px] font-bold">
                        {count} active
                      </span>
                    )}
                  </div>
                  <span
                    className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold shrink-0"
                    style={{ background: ownerStyle.bg, color: ownerStyle.color }}
                  >
                    {st.owner}
                  </span>
                </div>

                <div className="font-bold text-[0.86rem] text-[#0f2e5a] leading-snug">
                  {st.title}
                </div>
                <p className="text-[11.5px] text-[#515154] mt-1 leading-relaxed">
                  {st.desc}
                </p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-[#f2f2f5] flex items-center gap-1.5 flex-wrap">
                {(st.controls || []).map(c => (
                  <span
                    key={c}
                    className="px-2 py-0.5 rounded-md border border-[#0064e0]/40 bg-[#eef4ff] text-[#0064e0] text-[10px] font-bold font-mono"
                  >
                    {c}
                  </span>
                ))}
                {st.tag && (
                  <span className="px-2 py-0.5 rounded-md bg-[#f5f5f7] border border-[#e5e5ea] text-[#515154] text-[10px] font-medium">
                    {st.tag}
                  </span>
                )}
              </div>
            </button>

            {/* Subtle connector arrow between cards on desktop */}
            {idx !== 3 && (
              <div className="hidden lg:flex items-center justify-center -mr-2.5 ml-0.5 z-10 pointer-events-none text-[#86868b]">
                <ArrowRight size={13} />
              </div>
            )}
          </div>
        )
      })}

      {/* 8th Card: Signature Deep Navy Completion Card (with orange top accent strip from PDF) */}
      <div className="relative rounded-2xl bg-[#0f2e5a] text-white p-4 pt-4 overflow-hidden flex flex-col justify-between shadow-[0_12px_30px_-14px_rgba(15,46,90,0.45)]">
        <div className="absolute top-0 left-0 right-0 h-[3px] bg-[#ee6b1f]" />
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9ec5f8]">
            {completionTitle}
          </div>
          <div className="text-[1.85rem] font-extrabold tracking-tight leading-none mt-2">
            {completionRatio}
          </div>
          <p className="text-[11.5px] text-[#cfe1f7] mt-2.5 leading-relaxed">
            {completionDesc}
          </p>
        </div>
        <div className="mt-3 pt-2.5 border-t border-white/15 flex items-center gap-1.5 text-xs font-semibold text-[#7ee0a8]">
          <CheckCircle2 size={14} /> {completionBadge}
        </div>
      </div>
    </div>
  )
}
