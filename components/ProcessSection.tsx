'use client';

import React, { useEffect, useRef, useState } from 'react';
import { PROCESS_PHASES } from '@/lib/gorokzq-data';

export default function ProcessSection() {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const wrapper = wrapperRef.current;
      if (!wrapper) return;
      const rect = wrapper.getBoundingClientRect();
      const winH = window.innerHeight;
      const progress = Math.min(
        1,
        Math.max(0, (winH * 0.78 - rect.top) / (rect.height * 0.85))
      );
      setScrollProgress(progress);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <section
      id="process"
      className="py-14 sm:py-20 lg:py-24 2xl:py-28 mobile-landscape:py-10 bg-alabaster border-b border-hairline"
    >
      <div className="arch-container">
        <div className="max-w-2xl 2xl:max-w-3xl mb-10 sm:mb-14 mobile-landscape:mb-6">
          <p className="font-mono text-xs 2xl:text-sm font-semibold text-forest mb-2">
            04. Risk-Reversed Delivery
          </p>
          <h2 className="section-title-fluid font-extrabold tracking-tight text-obsidian">
            A disciplined 4-phase engineering protocol.
          </h2>
          <p className="text-sm sm:text-base 2xl:text-lg mobile-landscape:text-xs text-slateMuted mt-3 mobile-landscape:mt-1.5 leading-relaxed">
            Every engagement follows a transparent architectural sequence
            engineered to eliminate technical risk before capital is committed.
          </p>
        </div>

        {/* Adaptive Scroll-Driven Connecting Line Wrapper */}
        <div
          ref={wrapperRef}
          className="relative pl-6 md:pl-0 mobile-landscape:pl-0"
        >
          {/* Desktop Horizontal Progress Line */}
          <div
            className="hidden lg:block absolute top-11 left-10 right-10 h-[2px] bg-slate-200 z-0"
            aria-hidden="true"
          >
            <div
              className="h-full bg-forest transition-all duration-300 ease-out"
              style={{ width: `${scrollProgress * 100}%` }}
            />
          </div>

          {/* Mobile Portrait Vertical Progress Line */}
          <div
            className="md:hidden mobile-landscape:hidden absolute top-6 bottom-6 left-2 w-[2px] bg-slate-200 z-0"
            aria-hidden="true"
          >
            <div
              className="w-full bg-forest transition-all duration-300 ease-out"
              style={{ height: `${scrollProgress * 100}%` }}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 mobile-landscape:grid-cols-2 gap-4 sm:gap-5 2xl:gap-7 relative z-10">
            {PROCESS_PHASES.map((item, idx) => {
              const threshold = (idx + 0.15) / PROCESS_PHASES.length;
              const isActive = scrollProgress >= threshold;
              return (
                <div
                  key={item.phase}
                  className={`process-card bg-white rounded-2xl border border-hairline p-5 sm:p-6 2xl:p-8 mobile-landscape:p-4 shadow-card-subtle ${
                    isActive ? 'phase-active' : ''
                  }`}
                >
                  <div className="flex items-center justify-between mb-4 sm:mb-5 mobile-landscape:mb-3">
                    <span className="process-node w-10 h-10 mobile-landscape:w-8 mobile-landscape:h-8 rounded-xl bg-forest-soft border border-forest-border font-mono text-xs font-bold text-forest flex items-center justify-center tabular-nums">
                      {item.numberLabel}
                    </span>
                    <span className="font-mono text-[11px] 2xl:text-xs text-slateMuted tabular-nums">
                      {item.timing}
                    </span>
                  </div>
                  <h3 className="text-base 2xl:text-lg mobile-landscape:text-sm font-bold text-obsidian mb-2">
                    {item.title}
                  </h3>
                  <p className="text-sm 2xl:text-base mobile-landscape:text-xs text-slateMuted leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
