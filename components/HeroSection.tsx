'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, ShieldCheck } from 'lucide-react';

interface ChartNodeData {
  id: string;
  cx: number;
  cy: number;
  r: number;
  isEnd?: boolean;
  month: string;
  delta: string;
}

const CHART_NODES: ChartNodeData[] = [
  {
    id: 'm1',
    cx: 115,
    cy: 89,
    r: 4.5,
    month: 'MONTH 01 — BLUEPRINT',
    delta: 'Velocity: 1.8x | Arch Risk: -90%',
  },
  {
    id: 'm2',
    cx: 228,
    cy: 52,
    r: 4.5,
    month: 'MONTH 02 — CORE BUILD',
    delta: 'Velocity: 2.6x | Cost Delta: -34%',
  },
  {
    id: 'm3',
    cx: 336,
    cy: 24,
    r: 4.5,
    month: 'MONTH 03 — HARDENING',
    delta: 'Velocity: 3.1x | Cost Delta: -39%',
  },
  {
    id: 'm4',
    cx: 426,
    cy: 12,
    r: 5.5,
    isEnd: true,
    month: 'LAUNCH — ROI POSITIVE',
    delta: 'Velocity: 3.4x | Net TCO: -41%',
  },
];

export default function HeroSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tiltCardRef = useRef<HTMLDivElement | null>(null);
  const primaryCtaRef = useRef<HTMLAnchorElement | null>(null);

  const [curveDrawn, setCurveDrawn] = useState(false);
  const [activeNode, setActiveNode] = useState<ChartNodeData | null>(null);

  const [kpiVelocity, setKpiVelocity] = useState('0.0x');
  const [kpiTco, setKpiTco] = useState('0%');
  const [kpiIp, setKpiIp] = useState('0%');

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const timer = setTimeout(() => setCurveDrawn(true), 260);

    const duration = prefersReducedMotion ? 1 : 1150;
    const start = performance.now();
    let frameId: number;

    const animateCounters = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setKpiVelocity(`${(3.4 * eased).toFixed(1)}x`);
      setKpiTco(`${Math.round(41 * eased)}%`);
      setKpiIp(`${Math.round(100 * eased)}%`);
      if (progress < 1) {
        frameId = requestAnimationFrame(animateCounters);
      }
    };

    frameId = requestAnimationFrame(animateCounters);

    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frameId);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReducedMotion) return;

    const isFinePointer = window.matchMedia(
      '(hover: hover) and (pointer: fine)'
    ).matches;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    const spacing = 24;
    const mouse = { x: -9999, y: -9999, active: false };
    let rafId: number;

    const resizeCanvas = () => {
      const rect = section.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const handleMouseMove = (e: MouseEvent) => {
      const rect = section.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = true;
    };

    const handleMouseLeave = () => {
      mouse.active = false;
    };

    if (isFinePointer) {
      section.addEventListener('mousemove', handleMouseMove);
      section.addEventListener('mouseleave', handleMouseLeave);
    }

    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('orientationchange', resizeCanvas);
    resizeCanvas();

    const renderDots = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      let focusX = mouse.x;
      let focusY = mouse.y;
      let shouldDraw = mouse.active;

      if (!isFinePointer) {
        shouldDraw = true;
        focusX = width * (0.5 + 0.32 * Math.sin(time * 0.00055));
        focusY = height * (0.38 + 0.22 * Math.cos(time * 0.00042));
      }

      if (shouldDraw) {
        const radius = isFinePointer ? 145 : 115;
        const startX = Math.max(
          0,
          Math.floor((focusX - radius) / spacing) * spacing
        );
        const endX = Math.min(
          width,
          Math.ceil((focusX + radius) / spacing) * spacing
        );
        const startY = Math.max(
          0,
          Math.floor((focusY - radius) / spacing) * spacing
        );
        const endY = Math.min(
          height,
          Math.ceil((focusY + radius) / spacing) * spacing
        );

        for (let x = startX; x <= endX; x += spacing) {
          for (let y = startY; y <= endY; y += spacing) {
            const dx = x - focusX;
            const dy = y - focusY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < radius) {
              const factor = 1 - dist / radius;
              const dotSize = 1.2 + factor * (isFinePointer ? 2.1 : 1.5);
              ctx.beginPath();
              ctx.arc(x, y, dotSize, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(21, 128, 61, ${
                0.12 + factor * (isFinePointer ? 0.52 : 0.32)
              })`;
              ctx.fill();
            }
          }
        }
      }
      rafId = requestAnimationFrame(renderDots);
    };

    rafId = requestAnimationFrame(renderDots);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('orientationchange', resizeCanvas);
      section.removeEventListener('mousemove', handleMouseMove);
      section.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  const handleTiltMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = tiltCardRef.current;
    if (!card) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const rotateY = (x - 0.5) * 9;
    const rotateX = (0.5 - y) * 9;
    card.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    card.style.setProperty('--glare-x', `${x * 100}%`);
    card.style.setProperty('--glare-y', `${y * 100}%`);
  };

  const handleTiltLeave = () => {
    const card = tiltCardRef.current;
    if (!card) return;
    card.style.transform = 'rotateX(0deg) rotateY(0deg)';
  };

  const handleMagneticMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = primaryCtaRef.current;
    if (!el) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const rect = el.getBoundingClientRect();
    const relX = e.clientX - rect.left - rect.width / 2;
    const relY = e.clientY - rect.top - rect.height / 2;
    el.style.transform = `translate3d(${relX * 0.14}px, ${relY * 0.18}px, 0)`;
  };

  const handleMagneticLeave = () => {
    const el = primaryCtaRef.current;
    if (!el) return;
    el.style.transform = 'translate3d(0, 0, 0)';
  };

  return (
    <section
      ref={sectionRef}
      id="heroSection"
      className="bg-dot-architectural bg-dot-vignette pt-10 pb-14 sm:pt-14 sm:pb-20 lg:pt-20 lg:pb-24 2xl:pt-24 2xl:pb-28 3xl:pt-28 3xl:pb-32 mobile-landscape:py-6 border-b border-hairline overflow-hidden"
    >
      {/* Interactive Cursor-Reactive Dotted Matrix Canvas */}
      <canvas
        ref={canvasRef}
        className="dot-matrix-canvas"
        aria-hidden="true"
      />

      <div className="relative z-10 arch-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 mobile-landscape:grid-cols-12 gap-8 sm:gap-10 lg:gap-10 2xl:gap-14 mobile-landscape:gap-6 items-center">
          {/* Left Column: Kinetic Editorial Value Proposition */}
          <div className="lg:col-span-6 mobile-landscape:col-span-6">
            <div className="inline-flex items-center gap-2 text-xs 2xl:text-sm font-mono text-slateMuted mb-5 mobile-landscape:mb-2.5">
              <span>Engineering Capacity</span>
              <span aria-hidden="true">·</span>
              <span className="text-forest font-bold">2 Q1 Slots Open</span>
            </div>

            {/* Staggered Clip-Mask Kinetic Headline */}
            <h1 className="hero-title-fluid font-extrabold tracking-tight text-obsidian mb-5 mobile-landscape:mb-3">
              <span className="clip-line">
                <span className="clip-line-inner clip-delay-1">
                  Software engineered
                </span>
              </span>
              <span className="clip-line">
                <span className="clip-line-inner clip-delay-2">
                  for <span className="text-forest">measurable ROI</span>,
                </span>
              </span>
              <span className="clip-line">
                <span className="clip-line-inner clip-delay-3">
                  not billable hours.
                </span>
              </span>
            </h1>

            {/* Concise Subheadline */}
            <p className="text-sm sm:text-base lg:text-lg 2xl:text-xl mobile-landscape:text-xs text-slateMuted leading-relaxed mb-7 mobile-landscape:mb-4 max-w-xl 2xl:max-w-2xl">
              GorokZQ partners with funded startups and enterprise leaders to
              architect custom web platforms, modernize legacy systems, and ship
              mission-critical software on fixed-fee milestones with 100% IP
              ownership.
            </p>

            {/* Primary Magnetic CTA & Secondary CTA */}
            <div className="flex flex-col xs:flex-row items-stretch xs:items-center gap-3 2xl:gap-4">
              <a
                ref={primaryCtaRef}
                onMouseMove={handleMagneticMove}
                onMouseLeave={handleMagneticLeave}
                href="#roi-calculator"
                className="btn-magnetic min-h-[48px] mobile-landscape:min-h-[40px] inline-flex items-center justify-center gap-2.5 px-6 py-3.5 mobile-landscape:px-4 mobile-landscape:py-2 2xl:px-7 2xl:py-4 rounded-xl bg-obsidian text-white text-sm 2xl:text-base mobile-landscape:text-xs font-semibold shadow-btn-obsidian hover:bg-slate-800 whitespace-nowrap"
              >
                <span>Estimate Project ROI</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="#case-studies"
                className="min-h-[48px] mobile-landscape:min-h-[40px] inline-flex items-center justify-center gap-2 px-6 py-3.5 mobile-landscape:px-4 mobile-landscape:py-2 2xl:px-7 2xl:py-4 rounded-xl bg-white/95 text-obsidian border border-hairline text-sm 2xl:text-base mobile-landscape:text-xs font-semibold shadow-card-subtle hover:border-slate-300 hover:bg-white active:scale-[0.98] transition-all duration-200 whitespace-nowrap"
              >
                <span>View Verified Outcomes</span>
              </a>
            </div>

            {/* Micro Proof Line */}
            <div className="mt-7 pt-5 mobile-landscape:mt-4 mobile-landscape:pt-3 border-t border-hairline flex flex-wrap items-center gap-x-5 sm:gap-x-6 gap-y-2 text-xs 2xl:text-sm mobile-landscape:text-[11px] text-slateMuted font-mono">
              <span className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-forest stroke-[2.5]" />
                Principal-Led Squads
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-forest stroke-[2.5]" />
                Fixed-Milestone Pricing
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-forest stroke-[2.5]" />
                SOC2-Ready Standards
              </span>
            </div>
          </div>

          {/* Right Column: Interactive 3D Perspective Tilt Telemetry Dashboard */}
          <div className="lg:col-span-6 mobile-landscape:col-span-6 tilt-stage relative py-2 sm:py-5 mobile-landscape:py-1">
            {/* Floating Satellite Micro-Card A */}
            <div className="satellite-a hidden md:flex mobile-landscape:hidden items-center gap-2 px-3.5 py-2 rounded-xl bg-white/95 backdrop-blur-md border border-hairline shadow-card-elevated absolute -top-1 right-0 xl:-right-2 z-30">
              <div className="font-mono text-[11px] 2xl:text-xs">
                <span className="font-bold text-obsidian">
                  Milestone 02 Shipped
                </span>
                <span className="text-forest font-semibold ml-1">
                  · -14 days ahead
                </span>
              </div>
            </div>

            {/* Floating Satellite Micro-Card B */}
            <div className="satellite-b hidden md:flex mobile-landscape:hidden items-center gap-2 px-3.5 py-2 rounded-xl bg-white/95 backdrop-blur-md border border-hairline shadow-card-elevated absolute -bottom-1 left-0 xl:-left-3 z-30">
              <ShieldCheck className="w-3.5 h-3.5 text-forest" />
              <span className="font-mono text-[11px] 2xl:text-xs font-semibold text-obsidian">
                Zero Hidden Fees · Fixed Scope
              </span>
            </div>

            {/* Main 3D Tilting Telemetry Card */}
            <div
              ref={tiltCardRef}
              onMouseMove={handleTiltMove}
              onMouseLeave={handleTiltLeave}
              className="tilt-card bg-white rounded-2xl border border-hairline shadow-card-elevated p-4 sm:p-6 lg:p-7 2xl:p-9 mobile-landscape:p-4"
            >
              <div className="tilt-glare" aria-hidden="true" />

              {/* Telemetry Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 mb-4 mobile-landscape:pb-2.5 mobile-landscape:mb-3 border-b border-hairline">
                <div>
                  <p className="font-mono text-[11px] 2xl:text-xs text-slateMuted">
                    GorokZQ Telemetry · Audited FY26
                  </p>
                  <h2 className="text-sm sm:text-base 2xl:text-lg font-bold text-obsidian mt-0.5">
                    Engineering Velocity &amp; ROI Delta
                  </h2>
                </div>
                <span className="font-mono text-[11px] 2xl:text-xs font-semibold text-forest">
                  96.4% On-Time
                </span>
              </div>

              {/* 3 Live Rolling KPI Tiles */}
              <div className="grid grid-cols-3 gap-2 sm:gap-3 2xl:gap-4 mb-5 mobile-landscape:mb-3">
                <div className="p-2.5 sm:p-3.5 2xl:p-4 mobile-landscape:p-2 rounded-xl bg-alabaster border border-hairline">
                  <p className="font-mono text-[10px] 2xl:text-xs text-slateMuted">
                    Velocity
                  </p>
                  <p className="kpi-value-fluid font-extrabold text-obsidian mt-0.5 tabular-nums">
                    {kpiVelocity}
                  </p>
                  <p className="text-[10px] sm:text-[11px] 2xl:text-xs text-forest font-semibold mt-0.5">
                    Faster ship
                  </p>
                </div>
                <div className="p-2.5 sm:p-3.5 2xl:p-4 mobile-landscape:p-2 rounded-xl bg-alabaster border border-hairline">
                  <p className="font-mono text-[10px] 2xl:text-xs text-slateMuted">
                    Lower TCO
                  </p>
                  <p className="kpi-value-fluid font-extrabold text-obsidian mt-0.5 tabular-nums">
                    {kpiTco}
                  </p>
                  <p className="text-[10px] sm:text-[11px] 2xl:text-xs text-forest font-semibold mt-0.5">
                    vs. agencies
                  </p>
                </div>
                <div className="p-2.5 sm:p-3.5 2xl:p-4 mobile-landscape:p-2 rounded-xl bg-alabaster border border-hairline">
                  <p className="font-mono text-[10px] 2xl:text-xs text-slateMuted">
                    IP Rights
                  </p>
                  <p className="kpi-value-fluid font-extrabold text-obsidian mt-0.5 tabular-nums">
                    {kpiIp}
                  </p>
                  <p className="text-[10px] sm:text-[11px] 2xl:text-xs text-forest font-semibold mt-0.5">
                    Day-1 owned
                  </p>
                </div>
              </div>

              {/* Interactive Self-Drawing SVG Chart with Hover & Tap Tooltips */}
              <div className="rounded-xl border border-hairline bg-white p-3 sm:p-4 2xl:p-5 mobile-landscape:p-2.5 mb-4 mobile-landscape:mb-3 relative">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <span className="font-mono text-[10px] sm:text-[11px] 2xl:text-xs font-semibold text-obsidian">
                    Cumulative ROI Lift (Tap / hover nodes)
                  </span>
                  <div className="flex items-center gap-3 font-mono text-[10px] 2xl:text-xs">
                    <span className="text-forest font-semibold">
                      — GorokZQ
                    </span>
                    <span className="text-slateMuted">
                      -- Legacy Agency
                    </span>
                  </div>
                </div>

                {/* Interactive Tooltip Popover */}
                {activeNode && (
                  <div
                    className="absolute z-30 pointer-events-none px-3 py-2 rounded-lg bg-obsidian text-white shadow-card-elevated font-mono text-[10px] leading-relaxed transition-all duration-150"
                    style={{
                      left: `${Math.min(62, Math.max(4, (activeNode.cx / 440) * 100 - 18))}%`,
                      top: '34px',
                    }}
                  >
                    <div className="text-forest-live font-bold mb-0.5">
                      {activeNode.month}
                    </div>
                    <div>{activeNode.delta}</div>
                  </div>
                )}

                <svg
                  viewBox="0 0 440 148"
                  className="w-full h-auto overflow-visible"
                  aria-label="Interactive engineering velocity chart"
                >
                  <line
                    x1="0"
                    y1="24"
                    x2="440"
                    y2="24"
                    stroke="#F1F5F9"
                    strokeWidth="1"
                  />
                  <line
                    x1="0"
                    y1="58"
                    x2="440"
                    y2="58"
                    stroke="#F1F5F9"
                    strokeWidth="1"
                  />
                  <line
                    x1="0"
                    y1="92"
                    x2="440"
                    y2="92"
                    stroke="#F1F5F9"
                    strokeWidth="1"
                  />
                  <line
                    x1="0"
                    y1="126"
                    x2="440"
                    y2="126"
                    stroke="#E2E8F0"
                    strokeWidth="1"
                  />

                  <path
                    d="M 14 122 C 95 117, 175 108, 255 98 C 335 90, 385 85, 426 80"
                    fill="none"
                    stroke="#CBD5E1"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />

                  <defs>
                    <linearGradient
                      id="emeraldAreaGrad"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#15803D"
                        stopOpacity="0.16"
                      />
                      <stop
                        offset="100%"
                        stopColor="#15803D"
                        stopOpacity="0.0"
                      />
                    </linearGradient>
                  </defs>
                  <path
                    d="M 14 122 C 84 108, 152 76, 228 52 C 302 29, 366 19, 426 12 L 426 126 L 14 126 Z"
                    fill="url(#emeraldAreaGrad)"
                  />

                  <path
                    className={`svg-draw-path ${curveDrawn ? 'drawn' : ''}`}
                    d="M 14 122 C 84 108, 152 76, 228 52 C 302 29, 366 19, 426 12"
                    fill="none"
                    stroke="#15803D"
                    strokeWidth="2.75"
                    strokeLinecap="round"
                  />

                  {CHART_NODES.map((node) => (
                    <g
                      key={node.id}
                      className="cursor-pointer"
                      onMouseEnter={() => setActiveNode(node)}
                      onMouseLeave={() => setActiveNode(null)}
                      onClick={() =>
                        setActiveNode((prev) =>
                          prev?.id === node.id ? null : node
                        )
                      }
                    >
                      <circle
                        cx={node.cx}
                        cy={node.cy}
                        r={13}
                        fill="transparent"
                      />
                      <circle
                        cx={node.cx}
                        cy={node.cy}
                        r={node.r}
                        fill={node.isEnd ? '#15803D' : '#FFFFFF'}
                        stroke={node.isEnd ? '#FFFFFF' : '#15803D'}
                        strokeWidth="2.2"
                      />
                    </g>
                  ))}

                  <text
                    x="14"
                    y="142"
                    fontFamily="var(--font-jetbrains), monospace"
                    fontSize="9"
                    fill="#64748B"
                  >
                    M01
                  </text>
                  <text
                    x="115"
                    y="142"
                    fontFamily="var(--font-jetbrains), monospace"
                    fontSize="9"
                    fill="#64748B"
                    textAnchor="middle"
                  >
                    M02
                  </text>
                  <text
                    x="228"
                    y="142"
                    fontFamily="var(--font-jetbrains), monospace"
                    fontSize="9"
                    fill="#64748B"
                    textAnchor="middle"
                  >
                    M03
                  </text>
                  <text
                    x="336"
                    y="142"
                    fontFamily="var(--font-jetbrains), monospace"
                    fontSize="9"
                    fill="#64748B"
                    textAnchor="middle"
                  >
                    M04
                  </text>
                  <text
                    x="426"
                    y="142"
                    fontFamily="var(--font-jetbrains), monospace"
                    fontSize="9"
                    fill="#0B1221"
                    fontWeight="700"
                    textAnchor="end"
                  >
                    LAUNCH
                  </text>
                </svg>
              </div>

              {/* Telemetry Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-hairline text-xs 2xl:text-sm">
                <span className="font-semibold text-obsidian">
                  96.4% On-Time Milestone Delivery
                </span>
                <span className="font-mono text-[11px] 2xl:text-xs text-slateMuted tabular-nums">
                  48 Prod Launches
                </span>
              </div>
            </div>

            {/* Mobile & Mobile Landscape Sub-Grid for Satellite Proof Cards */}
            <div className="grid grid-cols-1 xs:grid-cols-2 gap-2.5 mt-3 md:hidden mobile-landscape:grid">
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-hairline shadow-card-subtle">
                <span className="font-mono text-[11px] text-obsidian font-semibold">
                  Milestone 02{' '}
                  <span className="text-forest">· -14d ahead</span>
                </span>
              </div>
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-hairline shadow-card-subtle">
                <ShieldCheck className="w-3.5 h-3.5 text-forest shrink-0" />
                <span className="font-mono text-[11px] font-semibold text-obsidian">
                  Zero Hidden Fees · Fixed
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
