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

  const roiRatio = Math.min(
    0.98,
    Math.max(0.32, 1 - targetPaybackMonths / 16)
  );
  const circumference = 163.36;
  const gaugeDashoffset = (circumference * (1 - roiRatio)).toFixed(2);
  const gaugePercent = Math.round(roiRatio * 100);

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
      className="py-14 sm:py-20 lg:py-24 2xl:py-28 mobile-landscape:py-10 bg-dot-architectural bg-dot-vignette border-b border-hairline"
    >
      <div className="relative z-10 arch-container">
        <div className="max-w-2xl 2xl:max-w-3xl mb-9 sm:mb-12 mobile-landscape:mb-6">
          <p className="font-mono text-xs 2xl:text-sm font-semibold text-forest mb-2">
            02. Interactive Estimator
          </p>
          <h2 className="section-title-fluid font-extrabold tracking-tight text-obsidian">
            Model your engineering ROI before writing a single line of code.
          </h2>
          <p className="text-sm sm:text-base 2xl:text-lg mobile-landscape:text-xs text-slateMuted mt-3 mobile-landscape:mt-1.5 leading-relaxed">
            Adjust your initiative scope and operational overhead below to see
            real-time interpolated savings, payback period, and fixed-milestone
            pricing.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 mobile-landscape:grid-cols-12 gap-6 sm:gap-8 2xl:gap-10 mobile-landscape:gap-5 items-start">
          {/* Left Configuration Panel */}
          <div className="lg:col-span-7 mobile-landscape:col-span-7 bg-white rounded-2xl border border-hairline shadow-card-subtle p-5 sm:p-8 2xl:p-10 mobile-landscape:p-4">
            {/* 1. Selectable Initiative Type */}
            <div className="mb-7 mobile-landscape:mb-4">
              <label className="block font-mono text-xs 2xl:text-sm font-semibold text-obsidian mb-3 mobile-landscape:mb-2">
                1. Select Initiative Scope
              </label>
              <div className="grid grid-cols-1 xs:grid-cols-2 gap-3 mobile-landscape:gap-2">
                {INITIATIVE_OPTIONS.map((opt) => {
                  const isSelected = selectedInitiative.id === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedInitiative(opt)}
                      className={`text-left p-3.5 sm:p-4 2xl:p-5 mobile-landscape:p-2.5 rounded-xl transition-all duration-200 focus:outline-none ${
                        isSelected
                          ? 'border-2 border-obsidian bg-alabaster/70'
                          : 'border border-hairline bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-sm 2xl:text-base mobile-landscape:text-xs font-bold text-obsidian">
                          {opt.title}
                        </span>
                        <span
                          className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                            isSelected
                              ? 'bg-forest text-white'
                              : 'bg-slate-200 text-transparent'
                          }`}
                        >
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      </div>
                      <p className="text-xs 2xl:text-sm mobile-landscape:text-[11px] text-slateMuted">
                        {opt.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sliders Grid (Stacks on Portrait/Desktop, 2-Column on Mobile Landscape to save vertical space) */}
            <div className="grid grid-cols-1 mobile-landscape:grid-cols-2 gap-6 mobile-landscape:gap-4 mb-7 mobile-landscape:mb-4">
              {/* 2. Range Slider: Wasted Hours Weekly */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="hoursSlider"
                    className="font-mono text-xs 2xl:text-sm mobile-landscape:text-[11px] font-semibold text-obsidian"
                  >
                    2. Team Hours Lost Weekly
                  </label>
                  <span className="font-mono text-sm 2xl:text-base mobile-landscape:text-xs font-bold text-forest tabular-nums">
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
                <div className="flex justify-between font-mono text-[10px] 2xl:text-xs text-slateMuted mt-1.5 tabular-nums">
                  <span>10 hrs</span>
                  <span>125 hrs</span>
                  <span>250 hrs</span>
                </div>
              </div>

              {/* 3. Range Slider: Blended Hourly Cost */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="rateSlider"
                    className="font-mono text-xs 2xl:text-sm mobile-landscape:text-[11px] font-semibold text-obsidian"
                  >
                    3. Avg. Blended Hourly Cost
                  </label>
                  <span className="font-mono text-sm 2xl:text-base mobile-landscape:text-xs font-bold text-obsidian tabular-nums">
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
                <div className="flex justify-between font-mono text-[10px] 2xl:text-xs text-slateMuted mt-1.5 tabular-nums">
                  <span>$30/hr</span>
                  <span>$90/hr</span>
                  <span>$150/hr</span>
                </div>
              </div>
            </div>

            {/* 4. Launch Urgency Toggle */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 pt-5 mobile-landscape:pt-3 border-t border-hairline">
              <div>
                <p className="font-mono text-xs 2xl:text-sm font-semibold text-obsidian">
                  4. Target Launch Urgency
                </p>
                <p className="text-xs 2xl:text-sm mobile-landscape:text-[11px] text-slateMuted mt-0.5">
                  Accelerated adds a parallel principal squad (-25% timeline).
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-hairline bg-alabaster p-1 self-start sm:self-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setUrgency('standard')}
                  className={`px-3.5 py-1.5 rounded-md text-xs 2xl:text-sm font-semibold transition-all whitespace-nowrap ${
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
                  className={`px-3.5 py-1.5 rounded-md text-xs 2xl:text-sm font-semibold transition-all whitespace-nowrap ${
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
          <div className="lg:col-span-5 mobile-landscape:col-span-5 bg-white rounded-2xl border-2 border-obsidian shadow-card-elevated p-5 sm:p-8 2xl:p-10 mobile-landscape:p-4 lg:sticky lg:top-24">
            <div className="flex items-center justify-between pb-4 mb-5 mobile-landscape:pb-2.5 mobile-landscape:mb-3 border-b border-hairline">
              <div>
                <p className="font-mono text-[11px] 2xl:text-xs text-slateMuted">
                  Live Financial Model
                </p>
                <h3 className="text-base 2xl:text-lg mobile-landscape:text-sm font-extrabold text-obsidian mt-0.5">
                  {selectedInitiative.title}
                </h3>
              </div>
              {/* Live Animated Circular SVG ROI Efficiency Gauge */}
              <div className="relative w-16 h-16 mobile-landscape:w-13 mobile-landscape:h-13 flex items-center justify-center shrink-0">
                <svg
                  className="w-full h-full -rotate-90"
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
                  <span className="font-mono text-xs mobile-landscape:text-[11px] font-bold text-obsidian tabular-nums">
                    {gaugePercent}%
                  </span>
                  <span className="font-mono text-[7px] text-slateMuted">
                    ROI IDX
                  </span>
                </div>
              </div>
            </div>

            {/* Primary Rolling ROI Metric */}
            <div className="p-4 sm:p-5 2xl:p-6 mobile-landscape:p-3 rounded-xl bg-alabaster border border-hairline mb-4 mobile-landscape:mb-3">
              <p className="font-mono text-[11px] 2xl:text-xs text-slateMuted">
                Est. Annual Cost Savings / ROI Lift
              </p>
              <p className="text-3xl sm:text-4xl 2xl:text-[2.6rem] mobile-landscape:text-2xl font-extrabold text-forest tracking-tight mt-1 font-mono tabular-nums">
                {formatCurrency(displaySavings)}
              </p>
              <p className="text-xs 2xl:text-sm text-slateMuted mt-1.5">
                Est. Fixed-Fee Investment:{' '}
                <span className="font-mono font-bold text-obsidian tabular-nums">
                  {formatCurrency(displayFee)}
                </span>
              </p>
            </div>

            {/* Secondary Metrics Grid */}
            <div className="grid grid-cols-2 gap-3.5 sm:gap-4 mobile-landscape:gap-2.5 mb-5 sm:mb-6 mobile-landscape:mb-3.5">
              <div className="p-3.5 sm:p-4 2xl:p-5 mobile-landscape:p-2.5 rounded-xl bg-white border border-hairline">
                <p className="font-mono text-[10px] 2xl:text-xs text-slateMuted">
                  Payback Period
                </p>
                <p className="text-xl sm:text-2xl 2xl:text-3xl mobile-landscape:text-lg font-extrabold text-obsidian mt-1 font-mono tabular-nums">
                  {displayPayback.toFixed(1)} mo
                </p>
                <p className="text-[11px] 2xl:text-xs text-forest font-semibold mt-0.5">
                  Break-even point
                </p>
              </div>
              <div className="p-3.5 sm:p-4 2xl:p-5 mobile-landscape:p-2.5 rounded-xl bg-white border border-hairline">
                <p className="font-mono text-[10px] 2xl:text-xs text-slateMuted">
                  Delivery Window
                </p>
                <p className="text-xl sm:text-2xl 2xl:text-3xl mobile-landscape:text-lg font-extrabold text-obsidian mt-1 font-mono tabular-nums">
                  {deliveryWeeks} wks
                </p>
                <p className="text-[11px] 2xl:text-xs text-slateMuted font-medium mt-0.5">
                  {isAccel ? 'Accelerated parallel squad' : 'Standard cadence'}
                </p>
              </div>
            </div>

            {/* Lock In CTA */}
            <button
              type="button"
              onClick={handleLockClick}
              className="btn-magnetic w-full min-h-[48px] mobile-landscape:min-h-[40px] inline-flex items-center justify-center gap-2 px-6 py-4 mobile-landscape:py-2.5 rounded-xl bg-obsidian text-white text-sm 2xl:text-base mobile-landscape:text-xs font-semibold shadow-btn-obsidian hover:bg-slate-800 whitespace-nowrap"
            >
              <span>Lock In This Scope &amp; Get Audit</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <p className="text-center font-mono text-[11px] 2xl:text-xs text-slateMuted mt-3 mobile-landscape:mt-2">
              Syncs parameters directly into your Architecture Audit Brief.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
