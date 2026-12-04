import React from 'react';
import { MARQUEE_GUARANTEES } from '@/lib/gorokzq-data';

export default function TelemetryMarquee() {
  return (
    <section
      className="bg-white border-b border-hairline py-3.5 sm:py-4 2xl:py-5 mobile-landscape:py-2.5"
      aria-label="Engineering Guarantees"
    >
      <div className="marquee-wrapper arch-container">
        <div className="marquee-track font-mono text-xs 2xl:text-sm font-semibold tracking-wider text-obsidian">
          {[0, 1].map((dupIdx) => (
            <div
              key={dupIdx}
              aria-hidden={dupIdx === 1}
              className="flex items-center gap-6 sm:gap-8 2xl:gap-10 px-4"
            >
              {MARQUEE_GUARANTEES.map((item) => (
                <React.Fragment key={`${dupIdx}-${item}`}>
                  <span className="whitespace-nowrap">{item}</span>
                  <span className="text-slate-300" aria-hidden="true">
                    /
                  </span>
                </React.Fragment>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
