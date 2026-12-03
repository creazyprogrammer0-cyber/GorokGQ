'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import {
  INITIATIVE_OPTIONS,
  InitiativeOption,
  RoiScopeSnapshot,
  formatCurrency,
} from '@/lib/gorokzq-data';

interface RoiCalculatorProps {
  onLockScope: (snapshot: RoiScopeSnapshot) => void;
}

export default function RoiCalculator({ onLockScope }: RoiCalculatorProps) {
  const [selectedInitiative, setSelectedInitiative] =
    useState<InitiativeOption>(INITIATIVE_OPTIONS[0]);
  const [hoursWeekly, setHoursWeekly] = useState<number>(80);
  const [hourlyRate, setHourlyRate] = useState<number>(65);
  const [urgency, setUrgency] = useState<'standard' | 'accelerated'>('standard');

  // Target computed metrics
  const annualWaste = hoursWeekly * hourlyRate * 52;
  const targetAnnualSavings = Math.round(
    annualWaste * selectedInitiative.efficiency
  );
  const isAccel = urgency === 'accelerated';
  const deliveryWeeks = isAccel
    ? Math.max(4, Math.round(selectedInitiative.baseWeeks * 0.75))
    : selectedInitiative.baseWeeks;
  const targetFixedFee = isAccel
    ? Math.round(selectedInitiative.baseCost * 1.18)
    : selectedInitiative.baseCost;
  const rawPayback =
    targetAnnualSavings > 0 ? (targetFixedFee / targetAnnualSavings) * 12 : 12;
  const targetPaybackMonths = Math.min(18, Math.max(1.2, rawPayback));

  // Gauge calculation
  const roiRatio = Math.min(
    0.98,
    Math.max(0.32, 1 - targetPaybackMonths / 16)
  );
  const circumference = 163.36;
  const gaugeDashoffset = (circumference * (1 - roiRatio)).toFixed(2);
  const gaugePercent = Math.round(roiRatio * 100);

  // Smooth rAF interpolated display state
  const [displaySavings, setDisplaySavings] = useState(targetAnnualSavings);
  const [displayFee, setDisplayFee] = useState(targetFixedFee);
  const [displayPayback, setDisplayPayback] = useState(targetPaybackMonths);

  const prevValuesRef = useRef({
    savings: targetAnnualSavings,
    fee: targetFixedFee,
    payback: targetPaybackMonths,
  });

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const startVals = { ...prevValuesRef.current };
    const endVals = {
      savings: targetAnnualSavings,
      fee: targetFixedFee,
      payback: targetPaybackMonths,
    };

    const duration = prefersReducedMotion ? 1 : 360;
    const startTime = performance.now();
    let rafId: number;

    const tick = (now: number) => {
      const t = Math.min((now - startTime) / duration, 1);
      const ease = 1 - Math.pow(1 - t, 3);

      const curSavings =
        startVals.savings + (endVals.savings - startVals.savings) * ease;
      const curFee = startVals.fee + (endVals.fee - startVals.fee) * ease;
      const curPayback =
        startVals.payback + (endVals.payback - startVals.payback) * ease;

      setDisplaySavings(curSavings);
      setDisplayFee(curFee);
      setDisplayPayback(curPayback);

      prevValuesRef.current = {
        savings: curSavings,
        fee: curFee,
        payback: curPayback,
      };

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [targetAnnualSavings, targetFixedFee, targetPaybackMonths]);

  const handleLockClick = () => {
    onLockScope({
      initiative: selectedInitiative.title,
      efficiency: selectedInitiative.efficiency,
      baseWeeks: selectedInitiative.baseWeeks,
      baseCost: selectedInitiative.baseCost,
      hoursWeekly,
      hourlyRate,
      urgency,
      annualSavings: targetAnnualSavings,
      fixedFee: targetFixedFee,
      paybackMonths: targetPaybackMonths.toFixed(1),
      deliveryWeeks,
    });
  };

  return (
    <section
      id="roi-calculator"
      className="py-16 sm:py-24 bg-dot-architectural bg-dot-vignette border-b border-hairline"
    >
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10 sm:mb-12">
          <p className="font-mono text-xs font-semibold text-forest mb-2">
            02. Interactive Estimator
          </p>
          <h2 className="section-title-fluid font-extrabold tracking-tight text-obsidian">
            Model your engineering ROI before writing a single line of code.
          </h2>
          <p className="text-sm sm:text-base text-slateMuted mt-3 leading-relaxed">
            Adjust your initiative scope and operational overhead below to see
            real-time interpolated savings, payback period, and fixed-milestone
            pricing.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Configuration Panel */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-hairline shadow-card-subtle p-6 sm:p-8">
            {/* 1. Selectable Initiative Type */}
            <div className="mb-8">
              <label className="block font-mono text-xs font-semibold text-obsidian mb-3">
                1. Select Initiative Scope
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {INITIATIVE_OPTIONS.map((opt) => {
                  const isSelected = selectedInitiative.id === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedInitiative(opt)}
                      className={`text-left p-4 rounded-xl transition-all duration-200 focus:outline-none ${
                        isSelected
                          ? 'border-2 border-obsidian bg-alabaster/70'
                          : 'border border-hairline bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-bold text-obsidian">
                          {opt.title}
                        </span>
                        <span
                          className={`w-4 h-4 rounded-full flex items-center justify-center transition-colors ${
                            isSelected
                              ? 'bg-forest text-white'
                              : 'bg-slate-200 text-transparent'
                          }`}
                        >
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      </div>
                      <p className="text-xs text-slateMuted">
                        {opt.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Range Slider: Wasted Hours Weekly */}
            <div className="mb-7">
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="hoursSlider"
                  className="font-mono text-xs font-semibold text-obsidian"
                >
                  2. Team / Ops Hours Lost Weekly
                </label>
                <span className="font-mono text-sm font-bold text-forest tabular-nums">
                  {hoursWeekly} hrs/wk
                </span>
              </div>
              <input
                id="hoursSlider"
                type="range"
                min={10}
                max={250}
                step={5}
                value={hoursWeekly}
                onChange={(e) => setHoursWeekly(parseInt(e.target.value, 10))}
                className="arch-slider"
              />
              <div className="flex justify-between font-mono text-[10px] text-slateMuted mt-1.5 tabular-nums">
                <span>10 hrs</span>
                <span>125 hrs</span>
                <span>250 hrs</span>
              </div>
            </div>

            {/* 3. Range Slider: Blended Hourly Cost */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="rateSlider"
                  className="font-mono text-xs font-semibold text-obsidian"
                >
                  3. Avg. Blended Hourly Cost
                </label>
                <span className="font-mono text-sm font-bold text-obsidian tabular-nums">
                  ${hourlyRate}/hr
                </span>
              </div>
              <input
                id="rateSlider"
                type="range"
                min={30}
                max={150}
                step={5}
                value={hourlyRate}
                onChange={(e) => setHourlyRate(parseInt(e.target.value, 10))}
                className="arch-slider"
              />
              <div className="flex justify-between font-mono text-[10px] text-slateMuted mt-1.5 tabular-nums">
                <span>$30/hr</span>
                <span>$90/hr</span>
                <span>$150/hr</span>
              </div>
            </div>

            {/* 4. Launch Urgency Toggle */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-6 border-t border-hairline">
              <div>
                <p className="font-mono text-xs font-semibold text-obsidian">
                  4. Target Launch Urgency
                </p>
                <p className="text-xs text-slateMuted mt-0.5">
                  Accelerated adds a parallel principal squad (-25% timeline).
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-hairline bg-alabaster p-1 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setUrgency('standard')}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap ${
                    urgency === 'standard'
                      ? 'bg-white text-obsidian shadow-sm'
                      : 'text-slateMuted hover:text-obsidian'
                  }`}
                >
                  Standard
                </button>
                <button
                  type="button"
                  onClick={() => setUrgency('accelerated')}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap ${
                    urgency === 'accelerated'
                      ? 'bg-white text-obsidian shadow-sm'
                      : 'text-slateMuted hover:text-obsidian'
                  }`}
                >
                  Accelerated
                </button>
              </div>
            </div>
          </div>

          {/* Right Elevated Live Output Panel with Animated SVG Gauge */}
          <div className="lg:col-span-5 bg-white rounded-2xl border-2 border-obsidian shadow-card-elevated p-6 sm:p-8 lg:sticky lg:top-24">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-hairline">
              <div>
                <p className="font-mono text-[11px] text-slateMuted">
                  Live Financial Model
                </p>
                <h3 className="text-base font-extrabold text-obsidian mt-0.5">
                  {selectedInitiative.title}
                </h3>
              </div>
              {/* Live Animated Circular SVG ROI Efficiency Gauge */}
              <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
                <svg
                  className="w-16 h-16 -rotate-90"
                  viewBox="0 0 64 64"
                  aria-label="ROI Efficiency Gauge"
                >
                  <circle
                    cx="32"
                    cy="32"
                    r="26"
                    fill="none"
                    stroke="#F1F5F9"
                    strokeWidth="5.5"
                  />
                  <circle
                    className="gauge-arc"
                    cx="32"
                    cy="32"
                    r="26"
                    fill="none"
                    stroke="#15803D"
                    strokeWidth="5.5"
                    strokeLinecap="round"
                    strokeDasharray="163.36"
                    strokeDashoffset={gaugeDashoffset}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-xs font-bold text-obsidian tabular-nums">
                    {gaugePercent}%
                  </span>
                  <span className="font-mono text-[7px] text-slateMuted">
                    ROI IDX
                  </span>
                </div>
              </div>
            </div>

            {/* Primary Rolling ROI Metric */}
            <div className="p-5 rounded-xl bg-alabaster border border-hairline mb-4">
              <p className="font-mono text-[11px] text-slateMuted">
                Est. Annual Cost Savings / ROI Lift
              </p>
              <p className="text-3xl sm:text-4xl font-extrabold text-forest tracking-tight mt-1.5 font-mono tabular-nums">
                {formatCurrency(displaySavings)}
              </p>
              <p className="text-xs text-slateMuted mt-1.5">
                Est. Fixed-Fee Investment:{' '}
                <span className="font-mono font-bold text-obsidian tabular-nums">
                  {formatCurrency(displayFee)}
                </span>
              </p>
            </div>

            {/* Secondary Metrics Grid */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="p-4 rounded-xl bg-white border border-hairline">
                <p className="font-mono text-[10px] text-slateMuted">
                  Payback Period
                </p>
                <p className="text-2xl font-extrabold text-obsidian mt-1 font-mono tabular-nums">
                  {displayPayback.toFixed(1)} mo
                </p>
                <p className="text-[11px] text-forest font-semibold mt-0.5">
                  Break-even point
                </p>
              </div>
              <div className="p-4 rounded-xl bg-white border border-hairline">
                <p className="font-mono text-[10px] text-slateMuted">
                  Delivery Window
                </p>
                <p className="text-2xl font-extrabold text-obsidian mt-1 font-mono tabular-nums">
                  {deliveryWeeks} wks
                </p>
                <p className="text-[11px] text-slateMuted font-medium mt-0.5">
                  {isAccel ? 'Accelerated parallel squad' : 'Standard cadence'}
                </p>
              </div>
            </div>

            {/* Lock In CTA */}
            <button
              type="button"
              onClick={handleLockClick}
              className="btn-magnetic w-full inline-flex items-center justify-center gap-2 px-6 py-4 rounded-xl bg-obsidian text-white text-sm font-semibold shadow-btn-obsidian hover:bg-slate-800 whitespace-nowrap"
            >
              <span>Lock In This Scope &amp; Get Audit</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <p className="text-center font-mono text-[11px] text-slateMuted mt-3.5">
              Syncs parameters directly into your Architecture Audit Brief.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
