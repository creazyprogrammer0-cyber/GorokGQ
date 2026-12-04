'use client';

import React, { useState } from 'react';
import { Check, X } from 'lucide-react';

const AGENCY_FLAWS = [
  {
    title: 'Opaque Hourly Billing & Scope Creep',
    desc: 'Incentivized to extend timelines; budgets routinely overrun by 40–70% without tied commercial outcomes.',
  },
  {
    title: 'Bait-and-Switch Junior Handoffs',
    desc: 'Senior partners pitch the deal, then hand execution to unvetted junior developers learning on your budget.',
  },
  {
    title: 'Accumulating Technical Debt',
    desc: 'Fragile codebases lacking automated tests or documentation that stall future product velocity.',
  },
  {
    title: 'Black-Box Account Management',
    desc: 'Delayed launches discovered weeks too late through layers of non-technical project coordinators.',
  },
];

const GOROKZQ_STRENGTHS = [
  {
    title: 'Senior Principal Architects Only',
    desc: 'Work directly with staff-level engineers (8+ yrs avg.) who design resilient systems from commit one.',
  },
  {
    title: 'Fixed-Milestone Roadmaps & Predictable Spend',
    desc: 'Every phase is scoped to measurable ROI targets with locked pricing and zero surprise invoices.',
  },
  {
    title: 'Performance-Benchmarked Architecture',
    desc: 'CI/CD pipelines, automated test coverage, and sub-100ms API latency targets built into the baseline.',
  },
  {
    title: 'Transparent Weekly Production Builds',
    desc: 'Live staging deployments every Friday, shared Slack channel, and real-time GitHub visibility.',
  },
];

export default function DifferentiationMatrix() {
  const [diffMode, setDiffMode] = useState<'all' | 'gorok'>('all');

  const handleSpotlightMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--x', `${e.clientX - rect.left}px`);
    card.style.setProperty('--y', `${e.clientY - rect.top}px`);
  };

  return (
    <section
      id="why-gorokzq"
      className="py-14 sm:py-20 lg:py-24 2xl:py-28 mobile-landscape:py-10 bg-white border-b border-hairline"
    >
      <div className="arch-container">
        <div className="flex flex-col md:flex-row mobile-landscape:flex-row md:items-end mobile-landscape:items-end justify-between gap-5 sm:gap-6 mb-10 sm:mb-14 mobile-landscape:mb-7">
          <div className="max-w-2xl 2xl:max-w-3xl">
            <p className="font-mono text-xs 2xl:text-sm font-semibold text-forest mb-2">
              01. Structural Difference
            </p>
            <h2 className="section-title-fluid font-extrabold tracking-tight text-obsidian">
              Why traditional agencies drain budgets—and how we engineered the
              fix.
            </h2>
          </div>

          {/* Interactive Comparison Filter Toggle */}
          <div className="inline-flex rounded-xl border border-hairline bg-alabaster p-1 self-start shrink-0">
            <button
              type="button"
              onClick={() => setDiffMode('all')}
              className={`px-3.5 py-2 rounded-lg text-xs 2xl:text-sm font-semibold transition-all whitespace-nowrap ${
                diffMode === 'all'
                  ? 'bg-white text-obsidian shadow-sm'
                  : 'text-slateMuted hover:text-obsidian'
              }`}
            >
              Side-by-Side
            </button>
            <button
              type="button"
              onClick={() => setDiffMode('gorok')}
              className={`px-3.5 py-2 rounded-lg text-xs 2xl:text-sm font-semibold transition-all whitespace-nowrap ${
                diffMode === 'gorok'
                  ? 'bg-white text-obsidian shadow-sm'
                  : 'text-slateMuted hover:text-obsidian'
              }`}
            >
              Highlight GorokZQ
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 mobile-landscape:grid-cols-2 gap-5 sm:gap-6 lg:gap-8 2xl:gap-10">
          {/* Conventional Dev Agencies */}
          <div
            onMouseMove={handleSpotlightMove}
            className={`spotlight-card rounded-2xl border border-hairline bg-alabaster/70 p-6 sm:p-8 2xl:p-10 mobile-landscape:p-5 transition-all duration-300 ${
              diffMode === 'gorok' ? 'opacity-45 scale-[0.98]' : ''
            }`}
          >
            <div className="flex items-center justify-between pb-4 sm:pb-5 mb-5 sm:mb-6 mobile-landscape:pb-3 mobile-landscape:mb-4 border-b border-hairline">
              <div>
                <span className="font-mono text-[11px] 2xl:text-xs text-slateMuted">
                  Legacy Model
                </span>
                <h3 className="text-lg sm:text-xl 2xl:text-2xl mobile-landscape:text-base font-bold text-slate-700 mt-0.5">
                  Conventional Dev Agencies
                </h3>
              </div>
              <span className="font-mono text-[11px] 2xl:text-xs font-semibold text-slate-600">
                High Friction
              </span>
            </div>

            <ul className="space-y-4 mobile-landscape:space-y-3">
              {AGENCY_FLAWS.map((item) => (
                <li key={item.title} className="flex items-start gap-3.5">
                  <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center shrink-0 mt-0.5">
                    <X className="w-3 h-3 stroke-[2.5]" />
                  </span>
                  <div>
                    <p className="text-sm 2xl:text-base font-semibold text-obsidian">
                      {item.title}
                    </p>
                    <p className="text-xs 2xl:text-sm text-slateMuted mt-0.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* The GorokZQ Engineering Model */}
          <div
            onMouseMove={handleSpotlightMove}
            className={`spotlight-card rounded-2xl border-2 border-obsidian bg-white p-6 sm:p-8 2xl:p-10 mobile-landscape:p-5 shadow-card-elevated transition-all duration-300 ${
              diffMode === 'gorok' ? 'ring-2 ring-forest/30' : ''
            }`}
          >
            <div className="flex items-center justify-between pb-4 sm:pb-5 mb-5 sm:mb-6 mobile-landscape:pb-3 mobile-landscape:mb-4 border-b border-hairline">
              <div>
                <span className="font-mono text-[11px] 2xl:text-xs text-forest font-semibold">
                  Outcome-Aligned
                </span>
                <h3 className="text-lg sm:text-xl 2xl:text-2xl mobile-landscape:text-base font-extrabold text-obsidian mt-0.5">
                  The GorokZQ Engineering Model
                </h3>
              </div>
              <span className="font-mono text-[11px] 2xl:text-xs font-semibold text-forest">
                ROI Driven
              </span>
            </div>

            <ul className="space-y-4 mobile-landscape:space-y-3">
              {GOROKZQ_STRENGTHS.map((item) => (
                <li key={item.title} className="flex items-start gap-3.5">
                  <span className="w-5 h-5 rounded-full bg-forest-soft text-forest border border-forest-border flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                  <div>
                    <p className="text-sm 2xl:text-base font-bold text-obsidian">
                      {item.title}
                    </p>
                    <p className="text-xs 2xl:text-sm text-slateMuted mt-0.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
