import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import crypto from 'crypto';

const CLOUDFLARE_TEST_SITE_KEY = '1x00000000000000000000AA';
const CLOUDFLARE_TEST_SECRET_KEY = '1x0000000000000000000000000000000AA';

// Ephemeral fallback secret for HMAC brief signature if AUDIT_SIGNING_SECRET is not set
const BRIEF_SIGNING_SECRET =
  process.env.AUDIT_SIGNING_SECRET || crypto.randomBytes(32).toString('hex');

// Sliding-window rate limiter store (IP -> timestamps[])
const rateLimitMap = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 60_000; // 1 minute window
const RATE_LIMIT_MAX_REQUESTS = 5; // Max 5 contact submissions per minute per IP
const MAX_PAYLOAD_BYTES = 16_384; // 16 KB max request body

const SECURITY_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
  'X-Content-Type-Options': 'nosniff',
};

function sanitizeControlChars(str: string): string {
  return str.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
}

function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Strict Zod schema for contact form submissions
const ContactSubmissionSchema = z.object({
  name: z
    .string()
    .transform(sanitizeControlChars)
    .pipe(
      z
        .string()
        .trim()
        .min(2, 'Please enter your full name (at least 2 characters).')
        .max(120, 'Name must be 120 characters or fewer.')
    ),
  email: z
    .string()
    .transform(sanitizeControlChars)
    .pipe(
      z
        .string()
        .trim()
        .toLowerCase()
        .email('Please provide a valid work email address.')
        .max(160, 'Email must be 160 characters or fewer.')
    ),
  company: z
    .string()
    .transform(sanitizeControlChars)
    .pipe(
      z
        .string()
        .trim()
        .min(2, 'Please enter your company name (at least 2 characters).')
        .max(140, 'Company name must be 140 characters or fewer.')
    ),
  focus: z.enum([
    'Custom SaaS / MVP',
    'Legacy System Modernization',
    'Enterprise Web Platform',
    'AI & Workflow Automation',
  ]),
  goal: z.enum([
    'Reduce Operational Costs',
    'Accelerate Revenue / Launch',
    'Scale Infrastructure',
  ]),
  budget: z.enum(['$15k – $35k', '$35k – $75k', '$75k – $150k', '$150k+']),
  timeline: z.enum([
    'Immediate (Within 2 Weeks)',
    '1 – 2 Months',
    'Next Quarter',
  ]),
  brief: z
    .string()
    .optional()
    .default('')
    .transform((v) => sanitizeControlChars(v).trim().slice(0, 1200)),
  roiContext: z
    .string()
    .optional()
    .default('To be modeled in Audit Call')
    .transform((v) => sanitizeControlChars(v).trim().slice(0, 160)),
  turnstileToken: z
    .string()
    .trim()
    .min(1, 'Please complete the security verification challenge.'),
  website_hp: z.string().optional().default(''),
});

function checkRateLimit(ip: string): {
  allowed: boolean;
  retryAfterSec: number;
} {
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

interface TurnstileVerifyResponse {
  success: boolean;
  'error-codes'?: string[];
  challenge_ts?: string;
  hostname?: string;
}

async function verifyTurnstileToken(
  token: string,
  secretKey: string,
  remoteIp: string
): Promise<{ success: boolean; errorCodes?: string[] }> {
  const formData = new URLSearchParams();
  formData.append('secret', secretKey);
  formData.append('response', token);
  if (remoteIp && remoteIp !== 'local-client') {
    formData.append('remoteip', remoteIp);
  }

  const response = await fetch(
    'https://challenges.cloudflare.com/turnstile/v0/siteverify',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData.toString(),
    }
  );

  if (!response.ok) {
    return { success: false, errorCodes: ['turnstile-network-error'] };
  }

  const data = (await response.json()) as TurnstileVerifyResponse;
  return {
    success: Boolean(data.success),
    errorCodes: data['error-codes'],
  };
}

// Public runtime configuration endpoint so the client widget always uses
// the active runtime Turnstile site key even on Cloudflare Workers secrets.
export async function GET() {
  const runtimeSiteKey =
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ||
    process.env.TURNSTILE_SITE_KEY?.trim() ||
    CLOUDFLARE_TEST_SITE_KEY;

  const liveEmailConfigured = Boolean(process.env.RESEND_API_KEY?.trim());

  return NextResponse.json(
    {
      turnstileSiteKey: runtimeSiteKey,
      liveEmailConfigured,
    },
    { status: 200, headers: SECURITY_HEADERS }
  );
}

export async function POST(req: NextRequest) {
  try {
    // 1. Verify custom anti-CSRF header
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

    const contentLength = parseInt(
      req.headers.get('content-length') || '0',
      10
    );
    if (contentLength > MAX_PAYLOAD_BYTES) {
      return NextResponse.json(
        { error: 'Request payload exceeds maximum allowed size.' },
        { status: 413, headers: SECURITY_HEADERS }
      );
    }

    // 3. Extract client IP (Cloudflare Workers header priority) & enforce rate limit
    const cfIp = req.headers.get('cf-connecting-ip');
    const forwardedFor = req.headers.get('x-forwarded-for');
    const clientIp = cfIp
      ? cfIp.trim()
      : forwardedFor
        ? forwardedFor.split(',')[0].trim()
        : 'local-client';

    const rateStatus = checkRateLimit(clientIp);
    if (!rateStatus.allowed) {
      return NextResponse.json(
        {
          error: `Rate limit reached. Please wait ${rateStatus.retryAfterSec} seconds before submitting again.`,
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

    // 4. Parse JSON body safely
    const rawText = await req.text();
    if (rawText.length > MAX_PAYLOAD_BYTES) {
      return NextResponse.json(
        { error: 'Request payload exceeds maximum allowed size.' },
        { status: 413, headers: SECURITY_HEADERS }
      );
    }

    let rawJson: unknown;
    try {
      rawJson = JSON.parse(rawText);
    } catch {
      return NextResponse.json(
        { error: 'Malformed JSON payload.' },
        { status: 400, headers: SECURITY_HEADERS }
      );
    }

    // 5. Honeypot spam trap check (before heavy validation)
    if (
      typeof rawJson === 'object' &&
      rawJson !== null &&
      'website_hp' in rawJson &&
      typeof (rawJson as Record<string, unknown>).website_hp === 'string' &&
      ((rawJson as Record<string, unknown>).website_hp as string).trim()
        .length > 0
    ) {
      return NextResponse.json(
        { error: 'Automated spam submission rejected.' },
        { status: 400, headers: SECURITY_HEADERS }
      );
    }

    // 6. Zod Schema Validation
    const parsed = ContactSubmissionSchema.safeParse(rawJson);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        {
          error:
            firstIssue?.message ||
            'Please check all required fields and try again.',
        },
        { status: 400, headers: SECURITY_HEADERS }
      );
    }

    const data = parsed.data;

    // 7. Mandatory Cloudflare Turnstile Server-Side Token Verification
    const configuredSecretKey = process.env.TURNSTILE_SECRET_KEY?.trim();
    const configuredSiteKey =
      process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ||
      process.env.TURNSTILE_SITE_KEY?.trim();

    // Use the configured production secret key when present; if the environment
    // has not configured custom Turnstile keys yet (or the frontend used the fallback
    // test site key because no custom site key was provided), verify against
    // Cloudflare's official test secret key via /turnstile/v0/siteverify.
    const isUsingTestSiteKey =
      !configuredSiteKey || configuredSiteKey === CLOUDFLARE_TEST_SITE_KEY;
    const effectiveTurnstileSecret =
      configuredSecretKey && !isUsingTestSiteKey
        ? configuredSecretKey
        : configuredSecretKey &&
            !data.turnstileToken.includes('DUMMY.TOKEN')
          ? configuredSecretKey
          : CLOUDFLARE_TEST_SECRET_KEY;

    const turnstileResult = await verifyTurnstileToken(
      data.turnstileToken,
      effectiveTurnstileSecret,
      clientIp
    );

    if (!turnstileResult.success) {
      return NextResponse.json(
        {
          error:
            'Cloudflare Turnstile security verification failed or expired. Please complete the challenge again.',
        },
        { status: 403, headers: SECURITY_HEADERS }
      );
    }

    // 8. Generate Cryptographic Reference ID & HMAC-SHA256 Audit Signature
    const refNumber = crypto.randomInt(100000, 999999);
    const referenceId = `GZQ-2026-${refNumber}`;
    const submittedAt = new Date().toISOString();

    const canonicalPayload = `${referenceId}|${submittedAt}|${data.company}|${data.email}|${data.focus}|${data.budget}`;
    const signatureHash = crypto
      .createHmac('sha256', BRIEF_SIGNING_SECRET)
      .update(canonicalPayload)
      .digest('hex')
      .slice(0, 16)
      .toUpperCase();
    const formattedSignature = `SHA256-${signatureHash}`;

    // 9. Deliver Email via Resend API (when RESEND_API_KEY is configured)
    const resendApiKey = process.env.RESEND_API_KEY?.trim();
    const senderEmail =
      process.env.CONTACT_SENDER_EMAIL?.trim() ||
      'GorokZQ Architecture Audit <onboarding@resend.dev>';
    const receiverEmail =
      process.env.CONTACT_RECEIVER_EMAIL?.trim() ||
      'creazyprogrammer0@gmail.com';

    let emailId: string | null = null;
    let deliveryStatus: 'delivered' | 'preview_mode' = 'preview_mode';

    if (resendApiKey) {
      const safeName = escapeHtml(data.name);
      const safeEmail = escapeHtml(data.email);
      const safeCompany = escapeHtml(data.company);
      const safeFocus = escapeHtml(data.focus);
      const safeGoal = escapeHtml(data.goal);
      const safeBudget = escapeHtml(data.budget);
      const safeTimeline = escapeHtml(data.timeline);
      const safeRoiContext = escapeHtml(data.roiContext);
      const safeBrief = data.brief
        ? escapeHtml(data.brief).replace(/\n/g, '<br />')
        : '<em>No additional technical brief provided.</em>';

      const emailSubject = `[GorokZQ Audit ${referenceId}] ${data.company} — ${data.focus} (${data.budget})`;

      const emailHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(emailSubject)}</title>
</head>
<body style="margin:0;padding:24px;background-color:#F8F9FB;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0B1221;">
  <div style="max-width:620px;margin:0 auto;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:14px;overflow:hidden;">
    <div style="background-color:#0B1221;padding:22px 28px;color:#FFFFFF;">
      <div style="font-family:monospace;font-size:11px;letter-spacing:1.2px;color:#10B981;text-transform:uppercase;">
        GOROKZQ ARCHITECTURE AUDIT BRIEF · ${referenceId}
      </div>
      <h1 style="margin:6px 0 0 0;font-size:20px;font-weight:800;color:#FFFFFF;">
        ${safeCompany} — ${safeFocus}
      </h1>
    </div>

    <div style="padding:26px 28px;">
      <p style="margin:0 0 18px 0;font-size:14px;line-height:1.6;color:#475569;">
        A new verified Architecture Audit inquiry was submitted on GorokZQ. Hit <strong>Reply</strong> directly in Gmail to respond to <strong>${safeName}</strong> (${safeEmail}).
      </p>

      <table style="width:100%;border-collapse:collapse;font-size:13px;background-color:#F8F9FB;border:1px solid #E2E8F0;border-radius:10px;overflow:hidden;">
        <tr style="border-bottom:1px solid #E2E8F0;">
          <td style="padding:11px 16px;font-family:monospace;color:#64748B;width:38%;">CONTACT</td>
          <td style="padding:11px 16px;font-weight:700;color:#0B1221;">${safeName} &lt;<a href="mailto:${safeEmail}" style="color:#15803D;text-decoration:none;">${safeEmail}</a>&gt;</td>
        </tr>
        <tr style="border-bottom:1px solid #E2E8F0;">
          <td style="padding:11px 16px;font-family:monospace;color:#64748B;">COMPANY</td>
          <td style="padding:11px 16px;font-weight:700;color:#0B1221;">${safeCompany}</td>
        </tr>
        <tr style="border-bottom:1px solid #E2E8F0;">
          <td style="padding:11px 16px;font-family:monospace;color:#64748B;">INITIATIVE FOCUS</td>
          <td style="padding:11px 16px;font-weight:700;color:#0B1221;">${safeFocus}</td>
        </tr>
        <tr style="border-bottom:1px solid #E2E8F0;">
          <td style="padding:11px 16px;font-family:monospace;color:#64748B;">PRIMARY GOAL</td>
          <td style="padding:11px 16px;font-weight:700;color:#0B1221;">${safeGoal}</td>
        </tr>
        <tr style="border-bottom:1px solid #E2E8F0;">
          <td style="padding:11px 16px;font-family:monospace;color:#64748B;">BUDGET &amp; TIMELINE</td>
          <td style="padding:11px 16px;font-weight:700;color:#0B1221;">${safeBudget} · ${safeTimeline}</td>
        </tr>
        <tr style="border-bottom:1px solid #E2E8F0;">
          <td style="padding:11px 16px;font-family:monospace;color:#64748B;">EST. ROI CONTEXT</td>
          <td style="padding:11px 16px;font-weight:700;color:#15803D;">${safeRoiContext}</td>
        </tr>
        <tr>
          <td style="padding:11px 16px;font-family:monospace;color:#64748B;">INTEGRITY SIGNATURE</td>
          <td style="padding:11px 16px;font-family:monospace;font-weight:700;color:#0B1221;">${formattedSignature}</td>
        </tr>
      </table>

      <div style="margin-top:20px;padding:16px;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:10px;">
        <div style="font-family:monospace;font-size:11px;font-weight:700;color:#0B1221;text-transform:uppercase;margin-bottom:8px;">
          TECHNICAL BRIEF / NOTES
        </div>
        <div style="font-size:13px;line-height:1.6;color:#334155;">
          ${safeBrief}
        </div>
      </div>

      <div style="margin-top:20px;padding-top:14px;border-top:1px solid #E2E8F0;font-family:monospace;font-size:11px;color:#64748B;">
        Submitted: ${submittedAt} · Turnstile Verified · Client IP: ${escapeHtml(clientIp)}
      </div>
    </div>
  </div>
</body>
</html>
      `.trim();

      const emailText = [
        `GOROKZQ ARCHITECTURE AUDIT BRIEF [${referenceId}]`,
        `Integrity Signature: ${formattedSignature}`,
        `Submitted: ${submittedAt}`,
        `--------------------------------------------------`,
        `Contact: ${data.name} <${data.email}>`,
        `Company: ${data.company}`,
        `Initiative Focus: ${data.focus}`,
        `Primary Goal: ${data.goal}`,
        `Target Budget: ${data.budget}`,
        `Target Timeline: ${data.timeline}`,
        `Est. ROI Context: ${data.roiContext}`,
        `--------------------------------------------------`,
        `Technical Brief:`,
        data.brief || 'No additional technical brief provided.',
      ].join('\n');

      const resendResponse = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: senderEmail,
          to: [receiverEmail],
          reply_to: data.email,
          subject: emailSubject,
          html: emailHtml,
          text: emailText,
        }),
      });

      if (!resendResponse.ok) {
        let resendReason =
          'Unable to deliver email notification right now. Please verify your Resend API key and receiver address.';
        try {
          const errJson = (await resendResponse.json()) as {
            message?: string;
          };
          if (errJson?.message) {
            resendReason = `Email delivery error: ${errJson.message}`;
          }
        } catch {
          // ignore JSON parse error on failure payload
        }
        console.error(
          `[GorokZQ Contact API] Resend API error (${resendResponse.status}):`,
          resendReason
        );
        return NextResponse.json(
          { error: resendReason },
          { status: 502, headers: SECURITY_HEADERS }
        );
      }

      const resendData = (await resendResponse.json()) as { id?: string };
      emailId = resendData.id || null;
      deliveryStatus = 'delivered';
    }

    return NextResponse.json(
      {
        referenceId,
        signatureHash: formattedSignature,
        emailId,
        deliveryStatus,
        submittedAt,
        assignedArchitect: 'Principal Systems Architect (Staff L7)',
        brief: {
          name: data.name,
          email: data.email,
          company: data.company,
          focus: data.focus,
          goal: data.goal,
          budget: data.budget,
          timeline: data.timeline,
          notes: data.brief,
          roiContext: data.roiContext,
        },
      },
      { status: 200, headers: SECURITY_HEADERS }
    );
  } catch (err) {
    console.error('[GorokZQ Contact API] Unexpected error:', err);
    return NextResponse.json(
      { error: 'Unable to process architecture audit brief.' },
      { status: 500, headers: SECURITY_HEADERS }
    );
  }
}
