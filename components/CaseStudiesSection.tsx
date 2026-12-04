'use client';

import React, { useEffect, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { CASE_STUDIES, CaseStudyItem } from '@/lib/gorokzq-data';

export default function CaseStudiesSection() {
  const [activeCase, setActiveCase] = useState<CaseStudyItem | null>(null);

  useEffect(() => {
    document.body.style.overflow = activeCase ? 'hidden' : '';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activeCase) {
        setActiveCase(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeCase]);

  const handleSpotlightMove = (e: React.MouseEvent<HTMLElement>) => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--x', `${e.clientX - rect.left}px`);
    card.style.setProperty('--y', `${e.clientY - rect.top}px`);
  };

  return (
    <>
      <section
        id="case-studies"
        className="py-14 sm:py-20 lg:py-24 2xl:py-28 mobile-landscape:py-10 bg-white border-b border-hairline"
      >
        <div className="arch-container">
          <div className="flex flex-col md:flex-row mobile-landscape:flex-row md:items-end mobile-landscape:items-end justify-between gap-5 sm:gap-6 mb-10 sm:mb-14 mobile-landscape:mb-7">
            <div className="max-w-2xl 2xl:max-w-3xl">
              <p className="font-mono text-xs 2xl:text-sm font-semibold text-forest mb-2">
                03. Verified Outcomes
              </p>
              <h2 className="section-title-fluid font-extrabold tracking-tight text-obsidian">
                Production systems measured by hard financial results.
              </h2>
            </div>
            <p className="text-sm 2xl:text-base mobile-landscape:text-xs text-slateMuted max-w-sm 2xl:max-w-md">
              Inspect the architecture stack, milestone execution, and
              measurable business impact behind each launch.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 mobile-landscape:grid-cols-3 gap-5 sm:gap-6 lg:gap-7 2xl:gap-9 mobile-landscape:gap-4">
            {CASE_STUDIES.map((cs) => (
              <article
                key={cs.id}
                onMouseMove={handleSpotlightMove}
                className="spotlight-card bg-white rounded-2xl border border-hairline shadow-card-subtle p-6 sm:p-7 2xl:p-9 mobile-landscape:p-4 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4 sm:mb-5 mobile-landscape:mb-3">
                    <span className="font-mono text-[11px] 2xl:text-xs font-semibold text-slateMuted">
                      {cs.industry}
                    </span>
                    {/* Mini SVG Sparkline */}
                    <svg
                      width="64"
                      height="22"
                      viewBox="0 0 64 22"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d={cs.sparklinePoints}
                        stroke="#15803D"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <circle cx="62" cy="2" r="2.2" fill="#10B981" />
                    </svg>
                  </div>
                  <p className="text-2xl sm:text-[1.65rem] 2xl:text-3xl mobile-landscape:text-lg font-extrabold text-forest tracking-tight leading-snug mb-2 tabular-nums">
                    {cs.headlineMetric}
                  </p>
                  <h3 className="text-base 2xl:text-lg mobile-landscape:text-sm font-bold text-obsidian mb-2">
                    {cs.title}
                  </h3>
                  <p className="text-sm 2xl:text-base mobile-landscape:text-xs text-slateMuted leading-relaxed mb-6 mobile-landscape:mb-4">
                    {cs.summary}
                  </p>
                </div>
                <div className="pt-4 sm:pt-5 mobile-landscape:pt-3 border-t border-hairline flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs 2xl:text-sm mobile-landscape:text-[10px] text-slateMuted">
                    {cs.deliveryBadge}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveCase(cs)}
                    className="inline-flex items-center gap-1.5 text-xs 2xl:text-sm mobile-landscape:text-[11px] font-bold text-obsidian hover:text-forest transition-colors whitespace-nowrap"
                  >
                    <span>View Technical Breakdown</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Spring-Animated Case Study Modal (Adaptive for Portrait, Mobile Landscape, Tablet & Big Screen) */}
      <div
        aria-hidden={!activeCase}
        onClick={(e) => {
          if (e.target === e.currentTarget) setActiveCase(null);
        }}
        className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-obsidian/45 backdrop-blur-sm p-0 sm:p-4 mobile-landscape:p-2 transition-opacity duration-300 ${
          activeCase
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        }`}
      >
        <div
          className={`bg-white rounded-t-2xl sm:rounded-2xl border border-hairline shadow-card-elevated max-w-2xl 2xl:max-w-3xl mobile-landscape:max-w-3xl w-full max-h-[90dvh] mobile-landscape:max-h-[92dvh] overflow-y-auto relative transition-transform duration-300 ${
            activeCase
              ? 'translate-y-0 scale-100'
              : 'translate-y-6 scale-95'
          }`}
        >
          {activeCase && (
            <>
              {/* Sticky Modal Header */}
              <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-md flex items-start justify-between gap-4 px-5 py-4 sm:px-8 sm:pt-6 sm:pb-4 mobile-landscape:px-5 mobile-landscape:py-2.5 border-b border-hairline">
                <div>
                  <span className="font-mono text-[11px] 2xl:text-xs font-semibold text-forest">
                    {activeCase.industry}
                  </span>
                  <h3 className="text-lg sm:text-xl 2xl:text-2xl mobile-landscape:text-base font-extrabold text-obsidian mt-0.5">
                    {activeCase.title}
                  </h3>
                </div>
                <button
                  type="button"
                  aria-label="Close modal"
                  onClick={() => setActiveCase(null)}
                  className="w-10 h-10 mobile-landscape:w-8 mobile-landscape:h-8 flex items-center justify-center rounded-xl border border-hairline text-slateMuted hover:text-obsidian hover:bg-alabaster shrink-0 transition-colors"
                >
                  <X className="w-5 h-5 mobile-landscape:w-4 mobile-landscape:h-4" />
                </button>
              </div>

              <div className="p-5 sm:p-8 mobile-landscape:p-4 pt-4">
                <div className="p-3.5 sm:p-4 mobile-landscape:p-2.5 rounded-xl bg-forest-soft border border-forest-border mb-5 mobile-landscape:mb-3">
                  <p className="font-mono text-[10px] text-forest">
                    Verified Commercial Outcome
                  </p>
                  <p className="text-base sm:text-lg mobile-landscape:text-sm font-extrabold text-forest mt-0.5 tabular-nums">
                    {activeCase.outcome}
                  </p>
                </div>

                <div className="grid grid-cols-1 mobile-landscape:grid-cols-2 gap-5 text-sm">
                  <div className="space-y-4">
                    <div>
                      <p className="font-mono text-[11px] font-semibold text-obsidian mb-1.5">
                        Architecture &amp; Engineering Solution
                      </p>
                      <p className="text-slateMuted leading-relaxed mobile-landscape:text-xs">
                        {activeCase.architecture}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[11px] font-semibold text-obsidian mb-2">
                        Core Technology Stack
                      </p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-xs mobile-landscape:text-[11px] text-obsidian">
                        {activeCase.stack.map((tech, idx) => (
                          <React.Fragment key={tech}>
                            <span>{tech}</span>
                            {idx < activeCase.stack.length - 1 && (
                              <span
                                className="text-slate-300"
                                aria-hidden="true"
                              >
                                ·
                              </span>
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <p className="font-mono text-[11px] font-semibold text-obsidian mb-2">
                      Milestone Delivery Breakdown
                    </p>
                    <ul className="space-y-2 text-xs mobile-landscape:text-[11px] text-slateMuted font-mono">
                      {activeCase.timeline.map((step) => (
                        <li key={step} className="flex items-start gap-2">
                          <span className="text-forest font-bold">&rarr;</span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-6 pt-4 mobile-landscape:mt-4 mobile-landscape:pt-3 border-t border-hairline flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveCase(null)}
                    className="min-h-[44px] mobile-landscape:min-h-[36px] px-3 text-xs font-semibold text-slateMuted hover:text-obsidian whitespace-nowrap"
                  >
                    Close
                  </button>
                  <a
                    href="#lead-funnel"
                    onClick={() => setActiveCase(null)}
                    className="btn-magnetic min-h-[44px] mobile-landscape:min-h-[36px] inline-flex items-center gap-2 px-5 py-2.5 mobile-landscape:py-2 rounded-lg bg-obsidian text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap"
                  >
                    <span>Architect a Similar System</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
