'use client';

import React, { useEffect, useRef, useState } from 'react';
import Script from 'next/script';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { RoiScopeSnapshot, formatCurrency } from '@/lib/gorokzq-data';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement | string,
        options: {
          sitekey: string;
          theme?: 'light' | 'dark' | 'auto';
          size?: 'normal' | 'compact' | 'flexible';
          callback?: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: () => void;
        }
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

const BUILD_TIME_TURNSTILE_SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || '';

const FOCUS_OPTIONS = [
  'Custom SaaS / MVP',
  'Legacy System Modernization',
  'Enterprise Web Platform',
  'AI & Workflow Automation',
];

const GOAL_OPTIONS = [
  'Reduce Operational Costs',
  'Accelerate Revenue / Launch',
  'Scale Infrastructure',
];

const BUDGET_OPTIONS = [
  '$15k – $35k',
  '$35k – $75k',
  '$75k – $150k',
  '$150k+',
];

const TIMELINE_OPTIONS = [
  { label: 'Immediate', value: 'Immediate (Within 2 Weeks)' },
  { label: '1 – 2 Months', value: '1 – 2 Months' },
  { label: 'Next Quarter', value: 'Next Quarter' },
];

const STEP_META: Record<
  1 | 2 | 3,
  { text: string; shortLabel: string; pct: string; width: string }
> = {
  1: {
    text: 'STEP 01 OF 03 — PROJECT FOCUS',
    shortLabel: '01. Focus',
    pct: '33%',
    width: '33.33%',
  },
  2: {
    text: 'STEP 02 OF 03 — INVESTMENT & TIMELINE',
    shortLabel: '02. Budget',
    pct: '66%',
    width: '66.66%',
  },
  3: {
    text: 'STEP 03 OF 03 — CONTACT DETAILS',
    shortLabel: '03. Contact',
    pct: '100%',
    width: '100%',
  },
};

interface LeadFunnelSectionProps {
  syncedRoiScope: RoiScopeSnapshot | null;
  onNotify: (message: string) => void;
}

interface VerifiedBriefRecord {
  referenceId: string;
  signatureHash: string;
  emailId: string;
  name: string;
  email: string;
  company: string;
  focus: string;
  goal: string;
  budget: string;
  timeline: string;
  roiContext: string;
}

export default function LeadFunnelSection({
  syncedRoiScope,
  onNotify,
}: LeadFunnelSectionProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');

  const [focus, setFocus] = useState<string>(
    syncedRoiScope?.initiative || 'Custom SaaS / MVP'
  );
  const [goal, setGoal] = useState<string>('Reduce Operational Costs');
  const [budget, setBudget] = useState<string>('$35k – $75k');
  const [timeline, setTimeline] = useState<string>(
    'Immediate (Within 2 Weeks)'
  );

  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [company, setCompany] = useState<string>('');
  const [brief, setBrief] = useState<string>('');
  const [honeypot, setHoneypot] = useState<string>('');

  const [invalidField, setInvalidField] = useState<
    'name' | 'email' | 'company' | 'turnstile' | null
  >(null);

  const [turnstileSiteKey, setTurnstileSiteKey] = useState<string>(
    BUILD_TIME_TURNSTILE_SITE_KEY
  );
  const [siteKeyResolved, setSiteKeyResolved] = useState<boolean>(
    Boolean(BUILD_TIME_TURNSTILE_SITE_KEY)
  );
  const [turnstileScriptLoaded, setTurnstileScriptLoaded] =
    useState<boolean>(false);
  const [turnstileToken, setTurnstileToken] = useState<string>('');
  const [turnstileError, setTurnstileError] = useState<boolean>(false);
  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);

  const [errorMsg, setErrorMsg] = useState<string>('');
  const [shakeKey, setShakeKey] = useState<number>(0);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [verifiedBrief, setVerifiedBrief] =
    useState<VerifiedBriefRecord | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  // Discover live runtime Turnstile site key from server (supports Cloudflare Worker env vars)
  useEffect(() => {
    let active = true;
    fetch('/api/contact', { method: 'GET', cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { turnstileSiteKey?: string } | null) => {
        if (!active) return;
        const runtimeKey = data?.turnstileSiteKey?.trim() || '';
        if (runtimeKey) {
          setTurnstileSiteKey(runtimeKey);
        }
        setSiteKeyResolved(true);
      })
      .catch(() => {
        if (active) {
          setSiteKeyResolved(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  // Render Cloudflare Turnstile widget when Step 3 is active and site key is resolved
  useEffect(() => {
    if (step !== 3 || verifiedBrief || !siteKeyResolved || !turnstileSiteKey) {
      return;
    }

    let pollTimer: ReturnType<typeof setInterval> | null = null;
    let isMounted = true;

    const mountWidget = () => {
      if (!isMounted || !window.turnstile || !turnstileContainerRef.current) {
        return false;
      }

      if (turnstileWidgetIdRef.current) {
        try {
          window.turnstile.remove(turnstileWidgetIdRef.current);
        } catch {
          // ignore cleanup errors
        }
        turnstileWidgetIdRef.current = null;
      }

      turnstileContainerRef.current.innerHTML = '';
      setTurnstileToken('');
      setTurnstileError(false);

      try {
        const widgetId = window.turnstile.render(
          turnstileContainerRef.current,
          {
            sitekey: turnstileSiteKey,
            theme: 'light',
            callback: (token: string) => {
              if (!isMounted) return;
              setTurnstileToken(token);
              setTurnstileError(false);
              setInvalidField((prev) => (prev === 'turnstile' ? null : prev));
            },
            'expired-callback': () => {
              if (!isMounted) return;
              setTurnstileToken('');
            },
            'error-callback': () => {
              if (!isMounted) return;
              setTurnstileToken('');
              setTurnstileError(true);
            },
          }
        );
        turnstileWidgetIdRef.current = widgetId;
        return true;
      } catch {
        setTurnstileError(true);
        return false;
      }
    };

    if (!mountWidget()) {
      pollTimer = setInterval(() => {
        if (mountWidget() && pollTimer) {
          clearInterval(pollTimer);
          pollTimer = null;
        }
      }, 150);
    }

    return () => {
      isMounted = false;
      if (pollTimer) {
        clearInterval(pollTimer);
      }
      if (turnstileWidgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(turnstileWidgetIdRef.current);
        } catch {
          // ignore cleanup errors
        }
        turnstileWidgetIdRef.current = null;
      }
    };
  }, [
    step,
    verifiedBrief,
    turnstileScriptLoaded,
    siteKeyResolved,
    turnstileSiteKey,
  ]);

  const resetTurnstile = () => {
    setTurnstileToken('');
    setTurnstileError(false);
    if (turnstileWidgetIdRef.current && window.turnstile) {
      try {
        window.turnstile.reset(turnstileWidgetIdRef.current);
      } catch {
        // ignore reset error
      }
    }
  };

  const navigateStep = (nextStep: 1 | 2 | 3, dir?: 'forward' | 'back') => {
    setErrorMsg('');
    setInvalidField(null);
    setDirection(dir || (nextStep >= step ? 'forward' : 'back'));
    setStep(nextStep);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedCompany = company.trim();
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    if (trimmedName.length < 2) {
      setInvalidField('name');
      setErrorMsg('Please enter your full name (at least 2 characters).');
      setShakeKey((prev) => prev + 1);
      return;
    }

    if (!emailRegex.test(trimmedEmail)) {
      setInvalidField('email');
      setErrorMsg('Please enter a valid work email address.');
      setShakeKey((prev) => prev + 1);
      return;
    }

    if (trimmedCompany.length < 2) {
      setInvalidField('company');
      setErrorMsg('Please enter your company name (at least 2 characters).');
      setShakeKey((prev) => prev + 1);
      return;
    }

    if (!turnstileToken) {
      setInvalidField('turnstile');
      setErrorMsg(
        'Please complete the Cloudflare Turnstile security verification check before submitting.'
      );
      setShakeKey((prev) => prev + 1);
      return;
    }

    setErrorMsg('');
    setInvalidField(null);
    setSubmitting(true);

    const roiContextStr = syncedRoiScope
      ? `${formatCurrency(syncedRoiScope.annualSavings)}/yr (${syncedRoiScope.paybackMonths} mo payback)`
      : 'To be modeled in Audit Call';

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'GorokZQ-Audit-Client',
        },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          company: trimmedCompany,
          focus,
          goal,
          budget,
          timeline,
          brief: brief.trim(),
          roiContext: roiContextStr,
          turnstileToken,
          website_hp: honeypot,
        }),
      });

      let data: {
        error?: string;
        referenceId?: string;
        signatureHash?: string;
        emailId?: string;
        deliveryStatus?: string;
        brief?: {
          name: string;
          email: string;
          company: string;
          focus: string;
          goal: string;
          budget: string;
          timeline: string;
          roiContext: string;
        };
      } | null = null;

      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (
        !res.ok ||
        data?.deliveryStatus !== 'delivered' ||
        !data?.emailId ||
        !data?.referenceId ||
        !data?.brief
      ) {
        setErrorMsg(
          data?.error ||
            `Submission could not be delivered (HTTP ${res.status}). Please verify your details and try again.`
        );
        resetTurnstile();
        setShakeKey((prev) => prev + 1);
        setSubmitting(false);
        return;
      }

      setVerifiedBrief({
        referenceId: data.referenceId,
        signatureHash: data.signatureHash || 'SHA256-VERIFIED',
        emailId: data.emailId,
        name: data.brief.name,
        email: data.brief.email,
        company: data.brief.company,
        focus: data.brief.focus,
        goal: data.brief.goal,
        budget: data.brief.budget,
        timeline: data.brief.timeline,
        roiContext: data.brief.roiContext,
      });
      onNotify(
        'Architecture Audit Brief verified & emailed to Principal Engineering.'
      );
    } catch {
      setErrorMsg(
        'Network error while submitting your audit brief. Please check your connection and try again.'
      );
      resetTurnstile();
      setShakeKey((prev) => prev + 1);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyBrief = () => {
    if (!verifiedBrief) return;
    const briefText = [
      `GorokZQ Architecture Audit Brief [${verifiedBrief.referenceId}]`,
      `Integrity Signature: ${verifiedBrief.signatureHash}`,
      `Company: ${verifiedBrief.company}`,
      `Contact: ${verifiedBrief.name} (${verifiedBrief.email})`,
      `Focus: ${verifiedBrief.focus}`,
      `Goal: ${verifiedBrief.goal}`,
      `Scope: ${verifiedBrief.budget} | ${verifiedBrief.timeline}`,
      `ROI Context: ${verifiedBrief.roiContext}`,
    ].join('\n');

    const textarea = document.createElement('textarea');
    textarea.value = briefText;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      setCopied(true);
      onNotify('Signed brief copied to clipboard.');
      setTimeout(() => setCopied(false), 2400);
    } catch {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(briefText);
        setCopied(true);
        onNotify('Signed brief copied to clipboard.');
        setTimeout(() => setCopied(false), 2400);
      }
    }
    document.body.removeChild(textarea);
  };

  const handleReset = () => {
    setName('');
    setEmail('');
    setCompany('');
    setBrief('');
    setHoneypot('');
    setTurnstileToken('');
    setTurnstileError(false);
    setInvalidField(null);
    setVerifiedBrief(null);
    setErrorMsg('');
    setDirection('forward');
    setStep(1);
  };

  const currentMeta = STEP_META[step];

  return (
    <section
      id="lead-funnel"
      className="py-14 sm:py-24 lg:py-28 2xl:py-32 mobile-landscape:py-10 bg-dot-architectural bg-dot-vignette"
    >
      {/* Official Cloudflare Turnstile Explicit Render Script */}
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onLoad={() => setTurnstileScriptLoaded(true)}
        onReady={() => setTurnstileScriptLoaded(true)}
      />

      <div className="relative z-10 max-w-3xl 2xl:max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8 sm:mb-10 mobile-landscape:mb-5">
          <p className="font-mono text-xs 2xl:text-sm font-semibold text-forest mb-2">
            05. Request Architecture Audit
          </p>
          <h2 className="section-title-fluid font-extrabold tracking-tight text-obsidian">
            Get a fixed-milestone blueprint &amp; ROI projection.
          </h2>
          <p className="text-sm sm:text-base 2xl:text-lg mobile-landscape:text-xs text-slateMuted mt-3 mobile-landscape:mt-1.5 max-w-xl 2xl:max-w-2xl mx-auto">
            Complete the 3-step brief below. A Principal Engineer will review
            your requirements and respond within 4 business hours.
          </p>
        </div>

        {/* Elevated Funnel Card */}
        <div
          className={`bg-white rounded-2xl border border-hairline shadow-card-elevated p-5 sm:p-10 2xl:p-12 mobile-landscape:p-5 ${
            shakeKey > 0 && errorMsg ? 'animate-shake' : ''
          }`}
        >
          {/* Synced Calculator Context Banner */}
          {syncedRoiScope && (
            <div className="mb-5 sm:mb-6 mobile-landscape:mb-4 p-3.5 mobile-landscape:p-2.5 rounded-xl bg-forest-soft border border-forest-border flex items-center justify-between gap-3">
              <div className="text-xs 2xl:text-sm text-forest font-semibold tabular-nums">
                {syncedRoiScope.initiative} · Est.{' '}
                {formatCurrency(syncedRoiScope.annualSavings)}/yr ROI ·{' '}
                {syncedRoiScope.deliveryWeeks} wks
              </div>
              <span className="font-mono text-[10px] font-bold text-forest shrink-0">
                SYNCED
              </span>
            </div>
          )}

          {!verifiedBrief ? (
            <>
              {/* 3-Step Visual Progress Bar + Clickable Step Tabs */}
              <div className="mb-7 sm:mb-8 mobile-landscape:mb-4">
                <div className="flex items-center justify-between font-mono text-xs 2xl:text-sm mb-2.5">
                  <span className="font-semibold text-obsidian">
                    {currentMeta.text}
                  </span>
                  <span className="text-forest font-bold tabular-nums">
                    {currentMeta.pct}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-alabaster rounded-full overflow-hidden border border-hairline mb-3">
                  <div
                    className="h-full bg-forest transition-all duration-300 ease-out"
                    style={{ width: currentMeta.width }}
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {([1, 2, 3] as const).map((s) => {
                    const isCurrent = step === s;
                    const isCompleted = step > s;
                    return (
                      <button
                        key={s}
                        type="button"
                        disabled={submitting}
                        onClick={() => navigateStep(s)}
                        className={`px-2.5 py-1.5 rounded-lg font-mono text-[11px] font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                          isCurrent
                            ? 'bg-obsidian text-white'
                            : isCompleted
                              ? 'bg-forest-soft text-forest border border-forest-border hover:bg-forest-soft/80'
                              : 'bg-alabaster text-slateMuted border border-hairline hover:text-obsidian'
                        }`}
                      >
                        {isCompleted && <Check className="w-3 h-3 stroke-[2.5]" />}
                        <span>{STEP_META[s].shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Inline Validation Error Box */}
              {errorMsg && (
                <div
                  role="alert"
                  className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700"
                >
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate>
                {/* Anti-Bot Honeypot Field */}
                <div
                  aria-hidden="true"
                  className="absolute -left-[9999px] top-auto w-px h-px overflow-hidden"
                >
                  <label htmlFor="website_hp">Website</label>
                  <input
                    id="website_hp"
                    name="website_hp"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                {/* STEP 1: Project Focus & Primary Goal */}
                {step === 1 && (
                  <div
                    className={
                      direction === 'forward'
                        ? 'slide-in-right'
                        : 'slide-in-left'
                    }
                  >
                    <div className="mb-6 mobile-landscape:mb-4">
                      <label className="block text-sm 2xl:text-base font-bold text-obsidian mb-3 mobile-landscape:mb-2">
                        What are we engineering together?
                      </label>
                      <div className="grid grid-cols-1 xs:grid-cols-2 gap-3 mobile-landscape:gap-2">
                        {FOCUS_OPTIONS.map((opt) => {
                          const isSelected = focus === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setFocus(opt)}
                              className={`flex items-center justify-between text-left p-3.5 sm:p-4 mobile-landscape:p-2.5 rounded-xl text-sm 2xl:text-base mobile-landscape:text-xs font-semibold text-obsidian transition-all ${
                                isSelected
                                  ? 'border-2 border-obsidian bg-alabaster/70'
                                  : 'border border-hairline bg-white hover:border-slate-300'
                              }`}
                            >
                              <span>{opt}</span>
                              <span
                                className={`w-5 h-5 rounded-full bg-forest text-white flex items-center justify-center shrink-0 transition-all duration-200 ${
                                  isSelected
                                    ? 'scale-100 opacity-100'
                                    : 'scale-50 opacity-0'
                                }`}
                              >
                                <Check className="w-3 h-3 stroke-[3]" />
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mb-7 sm:mb-8 mobile-landscape:mb-4">
                      <label className="block text-sm 2xl:text-base font-bold text-obsidian mb-3 mobile-landscape:mb-2">
                        Primary commercial objective:
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 mobile-landscape:grid-cols-3 gap-2.5">
                        {GOAL_OPTIONS.map((opt) => {
                          const isSelected = goal === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setGoal(opt)}
                              className={`px-3.5 py-3 mobile-landscape:py-2 rounded-xl text-xs 2xl:text-sm font-semibold text-obsidian transition-all ${
                                isSelected
                                  ? 'border-2 border-obsidian bg-alabaster/70'
                                  : 'border border-hairline bg-white hover:border-slate-300'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => navigateStep(2, 'forward')}
                        className="btn-magnetic min-h-[48px] mobile-landscape:min-h-[40px] inline-flex items-center gap-2 px-6 py-3.5 mobile-landscape:py-2.5 rounded-xl bg-obsidian text-white text-sm 2xl:text-base mobile-landscape:text-xs font-semibold shadow-btn-obsidian hover:bg-slate-800 whitespace-nowrap"
                      >
                        <span>Continue to Scope &amp; Budget</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 2: Investment Range & Timeline */}
                {step === 2 && (
                  <div
                    className={
                      direction === 'forward'
                        ? 'slide-in-right'
                        : 'slide-in-left'
                    }
                  >
                    <div className="mb-6 mobile-landscape:mb-4">
                      <label className="block text-sm 2xl:text-base font-bold text-obsidian mb-3 mobile-landscape:mb-2">
                        Target investment range:
                      </label>
                      <div className="grid grid-cols-2 mobile-landscape:grid-cols-4 gap-3 mobile-landscape:gap-2">
                        {BUDGET_OPTIONS.map((opt) => {
                          const isSelected = budget === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setBudget(opt)}
                              className={`p-3.5 sm:p-4 mobile-landscape:p-2.5 rounded-xl text-sm 2xl:text-base mobile-landscape:text-xs font-semibold text-obsidian transition-all tabular-nums ${
                                isSelected
                                  ? 'border-2 border-obsidian bg-alabaster/70'
                                  : 'border border-hairline bg-white hover:border-slate-300'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mb-7 sm:mb-8 mobile-landscape:mb-4">
                      <label className="block text-sm 2xl:text-base font-bold text-obsidian mb-3 mobile-landscape:mb-2">
                        Target kickoff timeline:
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 mobile-landscape:grid-cols-3 gap-2.5">
                        {TIMELINE_OPTIONS.map((opt) => {
                          const isSelected = timeline === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setTimeline(opt.value)}
                              className={`px-3.5 py-3 mobile-landscape:py-2 rounded-xl text-xs 2xl:text-sm font-semibold text-obsidian transition-all ${
                                isSelected
                                  ? 'border-2 border-obsidian bg-alabaster/70'
                                  : 'border border-hairline bg-white hover:border-slate-300'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => navigateStep(1, 'back')}
                        className="min-h-[48px] mobile-landscape:min-h-[40px] inline-flex items-center gap-1.5 px-5 py-3 mobile-landscape:py-2 rounded-xl border border-hairline text-sm mobile-landscape:text-xs font-semibold text-slateMuted hover:text-obsidian hover:bg-alabaster transition-all whitespace-nowrap"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Back</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateStep(3, 'forward')}
                        className="btn-magnetic min-h-[48px] mobile-landscape:min-h-[40px] inline-flex items-center gap-2 px-6 py-3.5 mobile-landscape:py-2.5 rounded-xl bg-obsidian text-white text-sm 2xl:text-base mobile-landscape:text-xs font-semibold shadow-btn-obsidian hover:bg-slate-800 whitespace-nowrap"
                      >
                        <span>Continue to Contact Details</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 3: Contact Details & Cloudflare Turnstile */}
                {step === 3 && (
                  <div
                    className={
                      direction === 'forward'
                        ? 'slide-in-right'
                        : 'slide-in-left'
                    }
                  >
                    {/* Selected Scope Summary Pill */}
                    <div className="mb-4 p-3 rounded-xl bg-alabaster border border-hairline flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="text-slateMuted">
                        <span className="font-semibold text-obsidian">
                          {focus}
                        </span>{' '}
                        · {budget} · {timeline}
                      </div>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => navigateStep(1, 'back')}
                        className="font-mono text-[11px] font-semibold text-forest hover:underline"
                      >
                        Edit Scope
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 mobile-landscape:grid-cols-3 gap-4 mobile-landscape:gap-3 mb-4 mobile-landscape:mb-3">
                      <div>
                        <label
                          htmlFor="leadName"
                          className="block font-mono text-xs font-semibold text-obsidian mb-1.5"
                        >
                          Full Name *
                        </label>
                        <input
                          id="leadName"
                          name="name"
                          type="text"
                          required
                          maxLength={120}
                          autoComplete="name"
                          disabled={submitting}
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            if (invalidField === 'name') {
                              setInvalidField(null);
                              setErrorMsg('');
                            }
                          }}
                          placeholder="Alex Mercer"
                          className={`w-full min-h-[46px] mobile-landscape:min-h-[40px] px-4 py-3 mobile-landscape:py-2 rounded-xl border bg-alabaster/60 text-base sm:text-sm text-obsidian placeholder:text-slate-400 focus:bg-white focus:outline-none transition-colors disabled:opacity-60 ${
                            invalidField === 'name'
                              ? 'border-red-500 bg-red-50/30 focus:border-red-600'
                              : 'border-hairline focus:border-obsidian'
                          }`}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="leadEmail"
                          className="block font-mono text-xs font-semibold text-obsidian mb-1.5"
                        >
                          Work Email *
                        </label>
                        <input
                          id="leadEmail"
                          name="email"
                          type="email"
                          required
                          maxLength={160}
                          autoComplete="email"
                          disabled={submitting}
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (invalidField === 'email') {
                              setInvalidField(null);
                              setErrorMsg('');
                            }
                          }}
                          placeholder="alex@company.com"
                          className={`w-full min-h-[46px] mobile-landscape:min-h-[40px] px-4 py-3 mobile-landscape:py-2 rounded-xl border bg-alabaster/60 text-base sm:text-sm text-obsidian placeholder:text-slate-400 focus:bg-white focus:outline-none transition-colors disabled:opacity-60 ${
                            invalidField === 'email'
                              ? 'border-red-500 bg-red-50/30 focus:border-red-600'
                              : 'border-hairline focus:border-obsidian'
                          }`}
                        />
                      </div>
                      <div className="sm:col-span-2 mobile-landscape:col-span-1">
                        <label
                          htmlFor="leadCompany"
                          className="block font-mono text-xs font-semibold text-obsidian mb-1.5"
                        >
                          Company Name *
                        </label>
                        <input
                          id="leadCompany"
                          name="company"
                          type="text"
                          required
                          maxLength={140}
                          autoComplete="organization"
                          disabled={submitting}
                          value={company}
                          onChange={(e) => {
                            setCompany(e.target.value);
                            if (invalidField === 'company') {
                              setInvalidField(null);
                              setErrorMsg('');
                            }
                          }}
                          placeholder="Acme Logistics Inc."
                          className={`w-full min-h-[46px] mobile-landscape:min-h-[40px] px-4 py-3 mobile-landscape:py-2 rounded-xl border bg-alabaster/60 text-base sm:text-sm text-obsidian placeholder:text-slate-400 focus:bg-white focus:outline-none transition-colors disabled:opacity-60 ${
                            invalidField === 'company'
                              ? 'border-red-500 bg-red-50/30 focus:border-red-600'
                              : 'border-hairline focus:border-obsidian'
                          }`}
                        />
                      </div>
                    </div>

                    <div className="mb-4 mobile-landscape:mb-3">
                      <label
                        htmlFor="leadBrief"
                        className="block font-mono text-xs font-semibold text-obsidian mb-1.5"
                      >
                        Optional Technical Brief
                      </label>
                      <textarea
                        id="leadBrief"
                        name="brief"
                        rows={3}
                        maxLength={1200}
                        disabled={submitting}
                        value={brief}
                        onChange={(e) => setBrief(e.target.value)}
                        placeholder="Share any key technical constraints, existing stack, or target launch date..."
                        className="w-full px-4 py-3 mobile-landscape:py-2 rounded-xl border border-hairline bg-alabaster/60 text-base sm:text-sm text-obsidian placeholder:text-slate-400 focus:bg-white focus:border-obsidian focus:outline-none transition-colors resize-none disabled:opacity-60"
                      />
                    </div>

                    {/* Cloudflare Turnstile Widget Container */}
                    <div
                      className={`mb-5 mobile-landscape:mb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-alabaster border ${
                        invalidField === 'turnstile'
                          ? 'border-red-400'
                          : 'border-hairline'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs text-slateMuted">
                        <ShieldCheck className="w-4 h-4 text-forest shrink-0" />
                        <span>
                          Protected by Cloudflare Turnstile &amp; Zod Validation
                        </span>
                      </div>
                      <div className="flex flex-col items-center sm:items-end gap-1.5">
                        {!siteKeyResolved ? (
                          <div className="min-h-[65px] flex items-center justify-center sm:justify-end text-xs font-mono text-slateMuted">
                            Initializing security check...
                          </div>
                        ) : !turnstileSiteKey ? (
                          <div className="min-h-[65px] flex items-center justify-center sm:justify-end text-xs font-semibold text-red-600">
                            Security verification widget unavailable
                            (missing site key).
                          </div>
                        ) : (
                          <div
                            ref={turnstileContainerRef}
                            className="min-h-[65px] flex items-center justify-center sm:justify-end"
                          />
                        )}
                        {turnstileError && (
                          <button
                            type="button"
                            onClick={resetTurnstile}
                            className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-forest hover:underline"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Retry security verification</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="p-3.5 mobile-landscape:p-2.5 rounded-xl bg-alabaster border border-hairline mb-5 sm:mb-6 mobile-landscape:mb-3.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] font-mono text-slateMuted">
                      <span className="inline-flex items-center gap-1 text-obsidian font-semibold">
                        <ShieldCheck className="w-3.5 h-3.5 text-forest" />
                        HMAC-SHA256 Signed Brief
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span>Mutual NDA provided</span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span>Response within 4 business hours</span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => navigateStep(2, 'back')}
                        className="min-h-[48px] mobile-landscape:min-h-[40px] inline-flex items-center gap-1.5 px-5 py-3 mobile-landscape:py-2 rounded-xl border border-hairline text-sm mobile-landscape:text-xs font-semibold text-slateMuted hover:text-obsidian hover:bg-alabaster transition-all whitespace-nowrap disabled:opacity-50"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Back</span>
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="btn-magnetic min-h-[48px] mobile-landscape:min-h-[40px] inline-flex items-center gap-2 px-6 py-3.5 mobile-landscape:py-2.5 rounded-xl bg-forest text-white text-sm 2xl:text-base mobile-landscape:text-xs font-semibold shadow-btn-obsidian hover:bg-forest-hover disabled:opacity-60 whitespace-nowrap"
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Verifying &amp; Sending Brief...</span>
                          </>
                        ) : (
                          <>
                            <span>Request Architecture Audit</span>
                            <ArrowRight className="w-4 h-4" />
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </form>
            </>
          ) : (
            /* CONFIRMATION STATE: Structured Architecture Audit Brief + Verified Stamp */
            <div className="relative">
              <div className="flex items-start justify-between gap-4 mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-forest-soft border border-forest-border flex items-center justify-center text-forest shrink-0">
                    <Check className="w-5 h-5 stroke-[2.5]" />
                  </div>
                  <div>
                    <p className="font-mono text-[11px] font-semibold text-forest">
                      Brief Delivered &amp; Assigned ·{' '}
                      {verifiedBrief.referenceId}
                    </p>
                    <h3 className="text-xl font-extrabold text-obsidian">
                      Architecture Audit Brief
                    </h3>
                  </div>
                </div>
                {/* Animated Stamp */}
                <div className="verified-stamp hidden sm:inline-flex items-center px-3 py-1 rounded-md border-2 border-forest text-forest font-mono text-[11px] font-extrabold tracking-widest bg-forest-soft/80">
                  VERIFIED BRIEF
                </div>
              </div>

              <p className="text-sm text-slateMuted mb-6 leading-relaxed">
                Thank you,{' '}
                <span className="font-semibold text-obsidian">
                  {verifiedBrief.name}
                </span>
                . Your brief has been dispatched to our Principal Engineering
                team and we will reach out to{' '}
                <span className="font-semibold text-obsidian">
                  {verifiedBrief.email}
                </span>{' '}
                within 4 business hours with a mutual NDA and calendar link.
              </p>

              <div className="rounded-xl border border-hairline bg-alabaster p-5 font-mono text-xs space-y-2.5 mb-6">
                <div className="flex justify-between gap-4 pb-2 border-b border-hairline">
                  <span className="text-slateMuted">COMPANY</span>
                  <span className="font-semibold text-obsidian text-right">
                    {verifiedBrief.company}
                  </span>
                </div>
                <div className="flex justify-between gap-4 pb-2 border-b border-hairline">
                  <span className="text-slateMuted">INITIATIVE FOCUS</span>
                  <span className="font-semibold text-obsidian text-right">
                    {verifiedBrief.focus}
                  </span>
                </div>
                <div className="flex justify-between gap-4 pb-2 border-b border-hairline">
                  <span className="text-slateMuted">PRIMARY GOAL</span>
                  <span className="font-semibold text-obsidian text-right">
                    {verifiedBrief.goal}
                  </span>
                </div>
                <div className="flex justify-between gap-4 pb-2 border-b border-hairline">
                  <span className="text-slateMuted">INVESTMENT / TIMELINE</span>
                  <span className="font-semibold text-obsidian text-right tabular-nums">
                    {verifiedBrief.budget} · {verifiedBrief.timeline}
                  </span>
                </div>
                <div className="flex justify-between gap-4 pb-2 border-b border-hairline">
                  <span className="text-slateMuted">EST. ROI CONTEXT</span>
                  <span className="font-semibold text-forest text-right tabular-nums">
                    {verifiedBrief.roiContext}
                  </span>
                </div>
                <div className="flex justify-between gap-4 pb-2 border-b border-hairline">
                  <span className="text-slateMuted">DELIVERY CHANNEL</span>
                  <span className="font-semibold text-forest text-right">
                    Email Dispatched (Reply-To Active)
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slateMuted">INTEGRITY SIGNATURE</span>
                  <span className="font-semibold text-obsidian text-right tabular-nums">
                    {verifiedBrief.signatureHash}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleCopyBrief}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-hairline bg-white text-xs font-semibold text-obsidian hover:bg-alabaster transition-colors whitespace-nowrap"
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-forest" />
                  ) : (
                    <Copy className="w-4 h-4 text-slateMuted" />
                  )}
                  <span>
                    {copied ? 'Copied to Clipboard' : 'Copy Signed Brief'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-xs font-semibold text-slateMuted hover:text-obsidian transition-colors whitespace-nowrap"
                >
                  Submit another inquiry
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
