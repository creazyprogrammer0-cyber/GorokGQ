import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

// Sliding-window rate limiter store (IP -> timestamps[])
const rateLimitMap = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 60_000; // 1 minute window
const RATE_LIMIT_MAX_REQUESTS = 5; // Max 5 contact submissions per minute per IP
const MAX_PAYLOAD_BYTES = 16_384; // 16 KB max request body
const UPSTREAM_TIMEOUT_MS = 10_000; // 10s timeout for Turnstile & Resend requests

const SECURITY_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
  'X-Content-Type-Options': 'nosniff',
};

/**
 * Reads the Cloudflare Workers execution context env bindings exposed by
 * @opennextjs/cloudflare (without requiring a compile-time dependency).
 */
function getCloudflareEnv(): Record<string, unknown> | undefined {
  try {
    const cfContextSymbol = Symbol.for('__cloudflare-context__');
    const cfContext = (globalThis as unknown as Record<symbol, unknown>)[
      cfContextSymbol
    ] as { env?: Record<string, unknown> } | undefined;
    return cfContext?.env;
  } catch {
    return undefined;
  }
}

/**
 * Dynamically reads runtime environment variables and Cloudflare Worker secrets
 * from both Cloudflare's Worker env bindings and Node.js process.env so Next.js
 * never inlines build-time undefined values.
 */
function getRuntimeEnv(key: string): string {
  const cfEnv = getCloudflareEnv();
  const cfVal = cfEnv?.[key];
  if (typeof cfVal === 'string' && cfVal.trim().length > 0) {
    return cfVal.trim();
  }

  const procVal = process.env[key];
  if (typeof procVal === 'string' && procVal.trim().length > 0) {
    return procVal.trim();
  }

  return '';
}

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

// Web Crypto helpers compatible with both Node.js 22+ and Cloudflare Workers (workerd)
function generateRandomSixDigits(): number {
  const arr = new Uint32Array(1);
  globalThis.crypto.getRandomValues(arr);
  return 100000 + (arr[0] % 900000);
}

async function computeHmacSignature(
  payload: string,
  secretText: string
): Promise<string> {
  const encoder = new TextEncoder();
  let keyBytes: Uint8Array<ArrayBuffer>;

  if (secretText) {
    const encoded = encoder.encode(secretText);
    keyBytes = new Uint8Array(encoded.length);
    keyBytes.set(encoded);
  } else {
    keyBytes = new Uint8Array(32);
    globalThis.crypto.getRandomValues(keyBytes);
  }

  const cryptoKey = await globalThis.crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signatureBuffer = await globalThis.crypto.subtle.sign(
    'HMAC',
    cryptoKey,
    encoder.encode(payload)
  );

  const hex = Array.from(new Uint8Array(signatureBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 16)
    .toUpperCase();

  return `SHA256-${hex}`;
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

  // Opportunistic cleanup to keep isolate memory bounded
  if (rateLimitMap.size > 500) {
    for (const [key, times] of rateLimitMap.entries()) {
      const validTimes = times.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
      if (validTimes.length === 0) {
        rateLimitMap.delete(key);
      } else {
        rateLimitMap.set(key, validTimes);
      }
    }
  }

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

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const response = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData.toString(),
        signal: controller.signal,
      }
    );

    if (!response.ok) {
      console.error(
        `[GorokZQ Contact API] Turnstile siteverify HTTP error: ${response.status}`
      );
      return { success: false, errorCodes: [`http-${response.status}`] };
    }

    const data = (await response.json()) as TurnstileVerifyResponse;
    if (!data.success) {
      console.error(
        '[GorokZQ Contact API] Turnstile verification rejected token:',
        data['error-codes'] || ['unknown-error']
      );
    }

    return {
      success: Boolean(data.success),
      errorCodes: data['error-codes'],
    };
  } catch (err) {
    console.error(
      '[GorokZQ Contact API] Turnstile verification request failed:',
      err instanceof Error ? err.message : err
    );
    return { success: false, errorCodes: ['turnstile-network-error'] };
  } finally {
    clearTimeout(timeout);
  }
}

interface GoogleSheetsLeadPayload {
  submissionId: string;
  leadId: string;
  submittedAt: string;
  name: string;
  email: string;
  company: string;
  focus: string;
  goal: string;
  budget: string;
  timeline: string;
  roiContext: string;
  subject: string;
  message: string;
  source: string;
  status: string;
  emailId: string;
  integritySignature: string;
}

function isValidAppsScriptWebhookUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    return (
      parsed.hostname === 'script.google.com' ||
      parsed.hostname === 'script.googleusercontent.com'
    );
  } catch {
    return false;
  }
}

/**
 * Syncs a verified lead to Google Sheets via Google Apps Script Web App.
 * Runs server-to-server after Resend delivery and catches all errors gracefully
 * so spreadsheet issues never disrupt email notifications or form confirmation.
 */
async function syncLeadToGoogleSheets(
  payload: GoogleSheetsLeadPayload
): Promise<boolean> {
  const webhookUrl = getRuntimeEnv('GOOGLE_SHEETS_WEBHOOK_URL');
  const sharedSecret = getRuntimeEnv('GOOGLE_SHEETS_SHARED_SECRET');

  if (!webhookUrl || !sharedSecret) {
    console.warn(
      `[GorokZQ Contact API] Google Sheets sync skipped for ${payload.leadId}: GOOGLE_SHEETS_WEBHOOK_URL or GOOGLE_SHEETS_SHARED_SECRET is not configured.`
    );
    return false;
  }

  if (!isValidAppsScriptWebhookUrl(webhookUrl)) {
    console.error(
      `[GorokZQ Contact API] Google Sheets sync aborted for ${payload.leadId}: GOOGLE_SHEETS_WEBHOOK_URL must be an HTTPS script.google.com URL.`
    );
    return false;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8_000);

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      redirect: 'follow',
      body: JSON.stringify({
        secret: sharedSecret,
        ...payload,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      console.error(
        `[GorokZQ Contact API] Google Sheets Apps Script returned HTTP ${response.status} for ${payload.leadId}.`
      );
      return false;
    }

    const contentType = response.headers.get('content-type') || '';
    if (contentType.toLowerCase().includes('application/json')) {
      const result = (await response.json()) as {
        ok?: boolean;
        error?: string;
      };
      if (result.ok === false) {
        console.error(
          `[GorokZQ Contact API] Google Sheets Apps Script rejected ${payload.leadId}:`,
          result.error || 'Unknown error'
        );
        return false;
      }
    }

    return true;
  } catch (err) {
    console.error(
      `[GorokZQ Contact API] Google Sheets sync failed for ${payload.leadId}:`,
      err instanceof Error ? err.message : err
    );
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Public runtime config endpoint.
 * Exposes ONLY the public Turnstile site key.
 * Private secrets and email addresses are never returned to the client.
 */
export async function GET() {
  const turnstileSiteKey =
    getRuntimeEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY') ||
    getRuntimeEnv('TURNSTILE_SITE_KEY');

  if (!turnstileSiteKey) {
    console.error(
      '[GorokZQ Contact API] NEXT_PUBLIC_TURNSTILE_SITE_KEY is not set in runtime environment.'
    );
  }

  return NextResponse.json(
    {
      turnstileSiteKey,
    },
    { status: 200, headers: SECURITY_HEADERS }
  );
}

export async function POST(req: NextRequest) {
  try {
    // 1. Verify custom anti-CSRF header
    const requestedWith = req.headers.get('x-requested-with');
    if (requestedWith !== 'GorokZQ-Audit-Client') {
      console.warn('[GorokZQ Contact API] Rejected request missing CSRF header.');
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
      console.warn(
        `[GorokZQ Contact API] Rate limit exceeded for client IP: ${clientIp}`
      );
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
      console.warn(
        `[GorokZQ Contact API] Honeypot triggered from IP: ${clientIp}`
      );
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

    // 7. Read & Validate Required Runtime Secrets/Variables from Cloudflare Workers Environment
    const turnstileSecretKey = getRuntimeEnv('TURNSTILE_SECRET_KEY');
    const resendApiKey = getRuntimeEnv('RESEND_API_KEY');
    const senderEmail = getRuntimeEnv('CONTACT_SENDER_EMAIL');
    const receiverEmail = getRuntimeEnv('CONTACT_RECEIVER_EMAIL');

    const missingEnvVars: string[] = [];
    if (!turnstileSecretKey) missingEnvVars.push('TURNSTILE_SECRET_KEY');
    if (!resendApiKey) missingEnvVars.push('RESEND_API_KEY');
    if (!senderEmail) missingEnvVars.push('CONTACT_SENDER_EMAIL');
    if (!receiverEmail) missingEnvVars.push('CONTACT_RECEIVER_EMAIL');

    if (missingEnvVars.length > 0) {
      console.error(
        `[GorokZQ Contact API] Missing required runtime environment variables/secrets: ${missingEnvVars.join(', ')}`
      );
      return NextResponse.json(
        {
          error:
            'Contact service is temporarily unavailable due to incomplete server configuration. Please try again later.',
        },
        { status: 503, headers: SECURITY_HEADERS }
      );
    }

    // 8. Mandatory Cloudflare Turnstile Server-Side Token Verification
    const turnstileResult = await verifyTurnstileToken(
      data.turnstileToken,
      turnstileSecretKey,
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

    // 9. Generate Cryptographic Submission ID, Reference ID & HMAC-SHA256 Audit Signature
    const submissionId = globalThis.crypto.randomUUID();
    const refNumber = generateRandomSixDigits();
    const referenceId = `GZQ-2026-${refNumber}`;
    const submittedAt = new Date().toISOString();

    const canonicalPayload = `${referenceId}|${submittedAt}|${data.company}|${data.email}|${data.focus}|${data.budget}`;
    const formattedSignature = await computeHmacSignature(
      canonicalPayload,
      getRuntimeEnv('AUDIT_SIGNING_SECRET')
    );

    // 10. Deliver Email via Resend API (from CONTACT_SENDER_EMAIL to CONTACT_RECEIVER_EMAIL)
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

    const resendController = new AbortController();
    const resendTimeout = setTimeout(
      () => resendController.abort(),
      UPSTREAM_TIMEOUT_MS
    );

    let resendResponse: Response;
    try {
      resendResponse = await fetch('https://api.resend.com/emails', {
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
        signal: resendController.signal,
      });
    } catch (fetchErr) {
      console.error(
        `[GorokZQ Contact API] Resend network/timeout error for ${referenceId}:`,
        fetchErr instanceof Error ? fetchErr.message : fetchErr
      );
      return NextResponse.json(
        {
          error:
            'Unable to reach email delivery service right now. Please try again shortly.',
        },
        { status: 502, headers: SECURITY_HEADERS }
      );
    } finally {
      clearTimeout(resendTimeout);
    }

    if (!resendResponse.ok) {
      const errorBody = await resendResponse.text();
      console.error(
        `[GorokZQ Contact API] Resend API rejected email for ${referenceId} (HTTP ${resendResponse.status}):`,
        errorBody
      );
      return NextResponse.json(
        {
          error:
            'Unable to deliver email notification right now. Please try again shortly.',
        },
        { status: 502, headers: SECURITY_HEADERS }
      );
    }

    const resendData = (await resendResponse.json()) as { id?: string };
    if (!resendData?.id) {
      console.error(
        `[GorokZQ Contact API] Resend API returned HTTP ${resendResponse.status} without an email confirmation ID for ${referenceId}.`
      );
      return NextResponse.json(
        {
          error:
            'Email delivery could not be confirmed. Please try again shortly.',
        },
        { status: 502, headers: SECURITY_HEADERS }
      );
    }

    // 11. Sync Lead to Google Sheets via Apps Script Web App (non-blocking for email success)
    await syncLeadToGoogleSheets({
      submissionId,
      leadId: referenceId,
      submittedAt,
      name: data.name,
      email: data.email,
      company: data.company,
      focus: data.focus,
      goal: data.goal,
      budget: data.budget,
      timeline: data.timeline,
      roiContext: data.roiContext,
      subject: emailSubject,
      message: data.brief || 'No additional technical brief provided.',
      source: 'GorokZQ Website Contact Form',
      status: 'New',
      emailId: resendData.id,
      integritySignature: formattedSignature,
    });

    return NextResponse.json(
      {
        referenceId,
        signatureHash: formattedSignature,
        emailId: resendData.id,
        deliveryStatus: 'delivered',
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
    console.error(
      '[GorokZQ Contact API] Unexpected error processing contact submission:',
      err instanceof Error ? err.stack || err.message : err
    );
    return NextResponse.json(
      { error: 'Unable to process architecture audit brief.' },
      { status: 500, headers: SECURITY_HEADERS }
    );
  }
}
