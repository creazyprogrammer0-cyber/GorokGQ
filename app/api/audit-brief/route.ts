import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

// Server-only in-memory HMAC signing secret (falls back to ephemeral 32-byte CSPRNG key)
const BRIEF_SIGNING_SECRET =
  process.env.AUDIT_SIGNING_SECRET || crypto.randomBytes(32).toString('hex');

// Sliding-window rate limiter store (IP -> timestamps[])
const rateLimitMap = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 60_000; // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 10; // 10 submissions per minute per IP
const MAX_PAYLOAD_BYTES = 16_384; // 16 KB max request payload

const ALLOWED_FOCUS = new Set([
  'Custom SaaS / MVP',
  'Legacy System Modernization',
  'Enterprise Web Platform',
  'AI & Workflow Automation',
]);

const ALLOWED_GOALS = new Set([
  'Reduce Operational Costs',
  'Accelerate Revenue / Launch',
  'Scale Infrastructure',
]);

const ALLOWED_BUDGETS = new Set([
  '$15k – $35k',
  '$35k – $75k',
  '$75k – $150k',
  '$150k+',
]);

const ALLOWED_TIMELINES = new Set([
  'Immediate (Within 2 Weeks)',
  '1 – 2 Months',
  'Next Quarter',
]);

const SECURITY_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
  'X-Content-Type-Options': 'nosniff',
};

function sanitizeText(input: unknown, maxLength: number): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[\u0000-\u001F\u007F]/g, ' ') // strip control characters
    .replace(/[<>]/g, '') // strip raw angle brackets to prevent HTML injection
    .trim()
    .slice(0, maxLength);
}

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const timestamps = rateLimitMap.get(ip) || [];
  const recent = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);

  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldest = recent[0];
    const retryAfterSec = Math.max(
      1,
      Math.ceil((RATE_LIMIT_WINDOW_MS - (now - oldest)) / 1000)
    );
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  rateLimitMap.set(ip, recent);
  return { allowed: true, retryAfterSec: 0 };
}

export async function POST(req: NextRequest) {
  try {
    // 1. Verify custom anti-CSRF client header
    const requestedWith = req.headers.get('x-requested-with');
    if (requestedWith !== 'GorokZQ-Audit-Client') {
      return NextResponse.json(
        { error: 'Unauthorized request origin.' },
        { status: 403, headers: SECURITY_HEADERS }
      );
    }

    // 2. Verify Content-Type & Payload Size Cap
    const contentType = req.headers.get('content-type') || '';
    if (!contentType.toLowerCase().includes('application/json')) {
      return NextResponse.json(
        { error: 'Content-Type must be application/json.' },
        { status: 415, headers: SECURITY_HEADERS }
      );
    }

    const contentLength = parseInt(req.headers.get('content-length') || '0', 10);
    if (contentLength > MAX_PAYLOAD_BYTES) {
      return NextResponse.json(
        { error: 'Request payload exceeds maximum allowed size.' },
        { status: 413, headers: SECURITY_HEADERS }
      );
    }

    // 3. Enforce per-IP sliding window rate limiting
    const forwardedFor = req.headers.get('x-forwarded-for');
    const clientIp = forwardedFor
      ? forwardedFor.split(',')[0].trim()
      : 'local-client';
    const rateStatus = checkRateLimit(clientIp);
    if (!rateStatus.allowed) {
      return NextResponse.json(
        {
          error: `Too many requests. Please retry in ${rateStatus.retryAfterSec} seconds.`,
        },
        {
          status: 429,
          headers: {
            ...SECURITY_HEADERS,
            'Retry-After': String(rateStatus.retryAfterSec),
          },
        }
      );
    }

    const rawText = await req.text();
    if (rawText.length > MAX_PAYLOAD_BYTES) {
      return NextResponse.json(
        { error: 'Request payload exceeds maximum allowed size.' },
        { status: 413, headers: SECURITY_HEADERS }
      );
    }

    const body = JSON.parse(rawText);

    // 4. Honeypot Bot Trap Check
    if (body.website_hp && String(body.website_hp).trim().length > 0) {
      return NextResponse.json(
        { error: 'Automated submission rejected.' },
        { status: 400, headers: SECURITY_HEADERS }
      );
    }

    // 5. Sanitize & Validate Required Inputs
    const cleanName = sanitizeText(body.name, 120);
    const cleanEmail = sanitizeText(body.email, 160).toLowerCase();
    const cleanCompany = sanitizeText(body.company, 140);
    const cleanBrief = sanitizeText(body.brief, 1200);
    const cleanRoiContext = sanitizeText(
      body.roiContext || 'To be modeled in Audit Call',
      160
    );

    if (!cleanName || !cleanCompany || !cleanEmail) {
      return NextResponse.json(
        {
          error:
            'Please provide your full name, a valid work email, and company name.',
        },
        { status: 400, headers: SECURITY_HEADERS }
      );
    }

    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(cleanEmail)) {
      return NextResponse.json(
        { error: 'Please enter a valid work email address.' },
        { status: 400, headers: SECURITY_HEADERS }
      );
    }

    // 6. Strict Allowlist Validation for Enum Fields
    const cleanFocus = ALLOWED_FOCUS.has(body.focus)
      ? body.focus
      : 'Custom SaaS / MVP';
    const cleanGoal = ALLOWED_GOALS.has(body.goal)
      ? body.goal
      : 'Reduce Operational Costs';
    const cleanBudget = ALLOWED_BUDGETS.has(body.budget)
      ? body.budget
      : '$35k – $75k';
    const cleanTimeline = ALLOWED_TIMELINES.has(body.timeline)
      ? body.timeline
      : 'Immediate (Within 2 Weeks)';

    // 7. Cryptographically Secure Reference ID & HMAC-SHA256 Audit Signature
    const refNumber = crypto.randomInt(100000, 999999);
    const referenceId = `GZQ-2026-${refNumber}`;
    const submittedAt = new Date().toISOString();

    const canonicalPayload = `${referenceId}|${submittedAt}|${cleanCompany}|${cleanEmail}|${cleanFocus}|${cleanBudget}`;
    const signatureHash = crypto
      .createHmac('sha256', BRIEF_SIGNING_SECRET)
      .update(canonicalPayload)
      .digest('hex')
      .slice(0, 16)
      .toUpperCase();

    return NextResponse.json(
      {
        referenceId,
        signatureHash: `SHA256-${signatureHash}`,
        submittedAt,
        assignedArchitect: 'Principal Systems Architect (Staff L7)',
        brief: {
          name: cleanName,
          email: cleanEmail,
          company: cleanCompany,
          focus: cleanFocus,
          goal: cleanGoal,
          budget: cleanBudget,
          timeline: cleanTimeline,
          notes: cleanBrief,
          roiContext: cleanRoiContext,
        },
      },
      { status: 200, headers: SECURITY_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { error: 'Unable to process architecture audit brief.' },
      { status: 500, headers: SECURITY_HEADERS }
    );
  }
}
