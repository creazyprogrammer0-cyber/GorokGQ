'use client';

import React, { useEffect, useState, useRef } from 'react';
import { ArrowRight, Hexagon, Menu, X } from 'lucide-react';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const ctaRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const pct =
        docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
      setScrollPct(pct);
      setScrolled(scrollTop > 36);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : '';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && drawerOpen) {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  const handleMagneticMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = ctaRef.current;
    if (!el) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const rect = el.getBoundingClientRect();
    const relX = e.clientX - rect.left - rect.width / 2;
    const relY = e.clientY - rect.top - rect.height / 2;
    el.style.transform = `translate3d(${relX * 0.14}px, ${relY * 0.18}px, 0)`;
  };

  const handleMagneticLeave = () => {
    const el = ctaRef.current;
    if (!el) return;
    el.style.transform = 'translate3d(0, 0, 0)';
  };

  return (
    <>
      {/* Top Scroll Progress Hairline */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 h-[2.5px] z-[60] pointer-events-none transition-[width] duration-75"
        style={{
          width: `${scrollPct}%`,
          background: 'linear-gradient(90deg, #15803D 0%, #10B981 100%)',
          boxShadow: '0 0 8px rgba(16, 185, 129, 0.35)',
        }}
      />

      {/* Morphing Floating Glassmorphic Header */}
      <header
        className={`sticky top-0 z-40 w-full transition-all duration-300 ${
          scrolled ? 'pt-2 mobile-landscape:pt-1 px-2.5 sm:px-4' : ''
        }`}
      >
        <div
          className={`mx-auto transition-all duration-300 backdrop-blur-md ${
            scrolled
              ? 'max-w-6xl 2xl:max-w-7xl 3xl:max-w-[88rem] rounded-full bg-white/90 border border-obsidian/10 shadow-nav-pill px-4 sm:px-6 2xl:px-8'
              : 'arch-container bg-white/85 border-b border-hairline'
          }`}
        >
          <div className="flex items-center justify-between gap-4 sm:gap-8 h-14 sm:h-16 lg:h-[72px] 2xl:h-20 mobile-landscape:h-12">
            {/* Zone 1: Brand Monogram + Wordmark */}
            <a
              href="#"
              className="flex items-center gap-2.5 group focus:outline-none whitespace-nowrap shrink-0"
            >
              <div className="w-8 h-8 sm:w-9 sm:h-9 mobile-landscape:w-7 mobile-landscape:h-7 rounded-lg bg-obsidian flex items-center justify-center shadow-sm group-hover:bg-forest transition-colors duration-200">
                <Hexagon className="w-4 h-4 sm:w-5 sm:h-5 mobile-landscape:w-4 mobile-landscape:h-4 text-white stroke-[1.8]" />
              </div>
              <span className="text-base sm:text-lg 2xl:text-xl font-extrabold tracking-tight text-obsidian leading-none">
                GorokZQ
              </span>
            </a>

            {/* Zone 2: Desktop & Tablet Landscape Navigation */}
            <nav className="hidden md:flex items-center gap-5 lg:gap-8 2xl:gap-10 text-xs lg:text-sm 2xl:text-[15px] font-medium text-slateMuted">
              <a
                href="#why-gorokzq"
                className="hover:text-obsidian transition-colors whitespace-nowrap shrink-0"
              >
                Why GorokZQ
              </a>
              <a
                href="#roi-calculator"
                className="hover:text-obsidian transition-colors whitespace-nowrap shrink-0"
              >
                ROI Calculator
              </a>
              <a
                href="#case-studies"
                className="hover:text-obsidian transition-colors whitespace-nowrap shrink-0"
              >
                Case Studies
              </a>
              <a
                href="#process"
                className="hover:text-obsidian transition-colors whitespace-nowrap shrink-0"
              >
                Process
              </a>
            </nav>

            {/* Zone 3: Primary Header CTA + Mobile Drawer Trigger */}
            <div className="flex items-center gap-2.5 shrink-0">
              <a
                ref={ctaRef}
                onMouseMove={handleMagneticMove}
                onMouseLeave={handleMagneticLeave}
                href="#lead-funnel"
                className="btn-magnetic hidden sm:inline-flex items-center gap-2 px-3.5 py-2 sm:px-5 sm:py-2.5 2xl:px-6 2xl:py-3 mobile-landscape:py-1.5 mobile-landscape:px-3.5 rounded-full bg-obsidian text-white text-xs sm:text-sm font-semibold shadow-btn-obsidian hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <span>Book Architecture Audit</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                aria-label="Toggle navigation menu"
                aria-expanded={drawerOpen}
                onClick={() => setDrawerOpen((prev) => !prev)}
                className="md:hidden w-10 h-10 mobile-landscape:w-9 mobile-landscape:h-9 flex items-center justify-center rounded-xl border border-hairline bg-white text-obsidian hover:bg-alabaster active:scale-95 transition-all"
              >
                {drawerOpen ? (
                  <X className="w-5 h-5" />
                ) : (
                  <Menu className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Spring-Animated Mobile Navigation Drawer (Portrait & Mobile Landscape Responsive) */}
      <div
        aria-hidden={!drawerOpen}
        onClick={(e) => {
          if (e.target === e.currentTarget) setDrawerOpen(false);
        }}
        className={`fixed inset-0 z-50 md:hidden bg-obsidian/40 backdrop-blur-sm transition-opacity duration-300 ${
          drawerOpen
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        }`}
      >
        <div
          className={`ml-auto w-[85vw] max-w-xs mobile-landscape:max-w-md h-full bg-white shadow-card-elevated flex flex-col justify-between p-6 mobile-landscape:p-4 overflow-y-auto transition-transform duration-300 ${
            drawerOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div>
            <div className="flex items-center justify-between pb-4 mb-4 mobile-landscape:pb-2.5 mobile-landscape:mb-3 border-b border-hairline">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 mobile-landscape:w-7 mobile-landscape:h-7 rounded-lg bg-obsidian flex items-center justify-center">
                  <Hexagon className="w-4 h-4 text-white" />
                </div>
                <span className="text-base font-extrabold tracking-tight text-obsidian">
                  GorokZQ
                </span>
              </div>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setDrawerOpen(false)}
                className="w-10 h-10 mobile-landscape:w-8 mobile-landscape:h-8 flex items-center justify-center rounded-xl border border-hairline text-slateMuted hover:text-obsidian hover:bg-alabaster"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="grid grid-cols-1 mobile-landscape:grid-cols-2 gap-2">
              {[
                { href: '#why-gorokzq', label: 'Why GorokZQ', num: '01' },
                { href: '#roi-calculator', label: 'ROI Calculator', num: '02' },
                { href: '#case-studies', label: 'Case Studies', num: '03' },
                { href: '#process', label: 'Process', num: '04' },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center justify-between px-4 py-3.5 mobile-landscape:py-2.5 min-h-[48px] mobile-landscape:min-h-[40px] rounded-xl text-base mobile-landscape:text-sm font-semibold text-obsidian hover:bg-alabaster transition-colors"
                >
                  <span>{item.label}</span>
                  <span className="font-mono text-xs text-slateMuted tabular-nums">
                    {item.num}
                  </span>
                </a>
              ))}
            </nav>
          </div>

          <div className="pt-5 mobile-landscape:pt-3 border-t border-hairline space-y-2.5">
            <a
              href="#lead-funnel"
              onClick={() => setDrawerOpen(false)}
              className="btn-magnetic w-full min-h-[48px] mobile-landscape:min-h-[40px] inline-flex items-center justify-center gap-2 px-5 py-3.5 mobile-landscape:py-2 rounded-xl bg-obsidian text-white text-sm font-semibold shadow-btn-obsidian whitespace-nowrap"
            >
              <span>Book Architecture Audit</span>
              <ArrowRight className="w-4 h-4" />
            </a>
            <p className="text-center font-mono text-[11px] text-slateMuted">
              2 Q1 Engineering Slots Open
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
