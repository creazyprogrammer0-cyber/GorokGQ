import React from 'react';
import { Hexagon } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-hairline py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
          {/* Col 1: Brand */}
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-7 h-7 rounded-md bg-obsidian flex items-center justify-center">
                <Hexagon className="w-4 h-4 text-white" />
              </div>
              <span className="text-base font-extrabold tracking-tight text-obsidian">
                GorokZQ
              </span>
            </div>
            <p className="text-xs text-slateMuted leading-relaxed">
              Principal-led software engineering studio delivering
              fixed-milestone platforms engineered for measurable ROI.
            </p>
          </div>

          {/* Col 2: Navigation */}
          <div>
            <p className="font-mono text-[11px] font-semibold text-obsidian mb-3">
              Navigation
            </p>
            <ul className="space-y-2 text-xs text-slateMuted">
              <li>
                <a
                  href="#why-gorokzq"
                  className="hover:text-obsidian transition-colors"
                >
                  Engineering Model
                </a>
              </li>
              <li>
                <a
                  href="#roi-calculator"
                  className="hover:text-obsidian transition-colors"
                >
                  ROI Calculator
                </a>
              </li>
              <li>
                <a
                  href="#case-studies"
                  className="hover:text-obsidian transition-colors"
                >
                  Verified Outcomes
                </a>
              </li>
              <li>
                <a
                  href="#process"
                  className="hover:text-obsidian transition-colors"
                >
                  4-Phase Protocol
                </a>
              </li>
            </ul>
          </div>

          {/* Col 3: Guarantees */}
          <div>
            <p className="font-mono text-[11px] font-semibold text-obsidian mb-3">
              Guarantees
            </p>
            <ul className="space-y-2 text-xs text-slateMuted font-mono">
              <li>100% IP Ownership</li>
              <li>Fixed-Fee Milestones</li>
              <li>60-Day Defect Warranty</li>
              <li>SOC2-Ready Standards</li>
            </ul>
          </div>

          {/* Col 4: Direct Contact */}
          <div>
            <p className="font-mono text-[11px] font-semibold text-obsidian mb-3">
              Direct Engineering
            </p>
            <a
              href="mailto:hello@gorokzq.com"
              className="inline-block font-mono text-xs font-semibold text-obsidian hover:text-forest transition-colors mb-2"
            >
              hello@gorokzq.com
            </a>
            <p className="text-xs text-slateMuted leading-relaxed">
              Response within 4 business hours from a Principal Architect.
            </p>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-hairline flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono text-slateMuted text-center sm:text-left">
          <span>
            &copy; 2026 GorokZQ Engineering LLC. All rights reserved.
          </span>
          <span>100% IP OWNERSHIP · FIXED-MILESTONE DELIVERY</span>
        </div>
      </div>
    </footer>
  );
}
