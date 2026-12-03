'use client';

import React, { useRef, useState, useSyncExternalStore } from 'react';
import { Check } from 'lucide-react';
import Navbar from '@/components/Navbar';
import HeroSection from '@/components/HeroSection';
import TelemetryMarquee from '@/components/TelemetryMarquee';
import DifferentiationMatrix from '@/components/DifferentiationMatrix';
import RoiCalculator from '@/components/RoiCalculator';
import CaseStudiesSection from '@/components/CaseStudiesSection';
import ProcessSection from '@/components/ProcessSection';
import LeadFunnelSection from '@/components/LeadFunnelSection';
import Footer from '@/components/Footer';
import { RoiScopeSnapshot, formatCurrency } from '@/lib/gorokzq-data';

const emptySubscribe = () => () => {};

export default function GorokLandingClient() {
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [syncedRoiScope, setSyncedRoiScope] =
    useState<RoiScopeSnapshot | null>(null);
  const [syncCount, setSyncCount] = useState<number>(0);
  const [toastMessage, setToastMessage] = useState<string>('');
  const [toastVisible, setToastVisible] = useState<boolean>(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setToastVisible(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastVisible(false);
    }, 3200);
  };

  const handleLockScope = (snapshot: RoiScopeSnapshot) => {
    setSyncedRoiScope(snapshot);
    setSyncCount((c) => c + 1);
    showToast(
      `Synced: ${snapshot.initiative} (${formatCurrency(snapshot.annualSavings)}/yr ROI)`
    );
    const funnelEl = document.getElementById('lead-funnel');
    if (funnelEl) {
      funnelEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  if (!isHydrated) {
    return (
      <div
        suppressHydrationWarning
        className="min-h-screen bg-alabaster text-obsidian"
      />
    );
  }

  return (
    <div suppressHydrationWarning className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <TelemetryMarquee />
        <DifferentiationMatrix />
        <RoiCalculator onLockScope={handleLockScope} />
        <CaseStudiesSection />
        <ProcessSection />
        <LeadFunnelSection
          key={syncCount}
          syncedRoiScope={syncedRoiScope}
          onNotify={showToast}
        />
      </main>
      <Footer />

      {/* Floating Toast Notification */}
      <div
        role="status"
        aria-live="polite"
        className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl sm:rounded-full bg-obsidian text-white shadow-card-elevated border border-white/10 max-w-[calc(100vw-32px)] transition-all duration-300 ${
          toastVisible
            ? 'translate-y-0 opacity-100 pointer-events-auto'
            : 'translate-y-6 opacity-0 pointer-events-none'
        }`}
      >
        <Check className="w-3.5 h-3.5 text-forest-live shrink-0" />
        <span className="font-mono text-[11px] sm:text-xs font-medium leading-snug">
          {toastMessage}
        </span>
      </div>
    </div>
  );
}
