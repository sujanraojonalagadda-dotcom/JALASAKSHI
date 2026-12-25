import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { createClient } from '@supabase/supabase-js';
import { getIvrConfig } from './ivrConfig.ts';

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function isValidHttpUrl(raw: string | null | undefined): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '169.254.169.254' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function safeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Verifies Twilio's X-Twilio-Signature HMAC-SHA1 signature using the server's
 * TWILIO_AUTH_TOKEN and public APP_URL (never trusts spoofed Host headers).
 */
export function verifyTwilioRequest(req: Request): boolean {
  const cfg = getIvrConfig();
  if (cfg.provider !== 'twilio' || !cfg.twilioAuthToken) {
    return false;
  }

  const signature = req.header('x-twilio-signature');
  if (!signature) return false;

  const baseUrl =
    cfg.appUrl || `${req.protocol}://${req.get('host') || 'localhost'}`;
  const fullUrl = `${baseUrl.replace(/\/$/, '')}${req.originalUrl}`;

  const body =
    req.body && typeof req.body === 'object'
      ? (req.body as Record<string, unknown>)
      : {};
  const sortedKeys = Object.keys(body).sort();
  let data = fullUrl;
  for (const key of sortedKeys) {
    const val = body[key];
    data += key + (typeof val === 'string' ? val : String(val ?? ''));
  }

  const computed = crypto
    .createHmac('sha1', cfg.twilioAuthToken)
    .update(data, 'utf8')
    .digest('base64');

  return safeEqualString(computed, signature);
}

/**
 * Verifies Exotel or generic webhook shared token header / query parameter.
 * Always fails closed if provider or IVR_WEBHOOK_SECRET is unset.
 */
export function verifySharedWebhookSecret(req: Request): boolean {
  const cfg = getIvrConfig();
  if (
    (cfg.provider !== 'exotel' && cfg.provider !== 'generic') ||
    !cfg.webhookSecret
  ) {
    return false;
  }

  const headerToken =
    req.header('x-ivr-webhook-secret') ||
    req.header('x-webhook-secret') ||
    '';
  const authHeader = req.header('authorization') || '';
  const bearerToken = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : '';
  const queryToken =
    typeof req.query.token === 'string' ? req.query.token : '';

  const candidate = headerToken || bearerToken || queryToken;
  if (!candidate) return false;
  return safeEqualString(candidate, cfg.webhookSecret);
}

export function ivrRateLimit(maxRequests = 40, windowMs = 60_000) {
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const key = req.ip || 'unknown';
    const current = rateBuckets.get(key);

    if (!current || now >= current.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      if (rateBuckets.size > 2000) {
        for (const [k, v] of rateBuckets) {
          if (now >= v.resetAt) rateBuckets.delete(k);
        }
      }
      next();
      return;
    }

    if (current.count >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please slow down.' });
      return;
    }

    current.count += 1;
    next();
  };
}

export interface AuthenticatedAdminRequest extends Request {
  adminUserId?: string;
}

/**
 * Protects admin IVR endpoints (/api/ivr/status, /api/ivr/simulate, /api/ivr/complaints)
 * by verifying the caller's Supabase Bearer JWT and checking that their profile
 * is an ACTIVE ADMINISTRATOR.
 */
export async function requireAdminBearer(
  req: AuthenticatedAdminRequest,
  res: Response,
  next: NextFunction
) {
  const cfg = getIvrConfig();
  const anonKey =
    process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '';
  const authHeader = req.header('authorization') || '';

  if (!authHeader.toLowerCase().startsWith('bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token missing.' });
    return;
  }

  if (!cfg.supabaseUrl || !anonKey) {
    res.status(503).json({
      error: 'Supabase authentication is not configured on the server.',
    });
    return;
  }

  try {
    const userClient = createClient(cfg.supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });

    const { data: userData, error: userErr } =
      await userClient.auth.getUser(token);
    if (userErr || !userData?.user) {
      res.status(401).json({ error: 'Invalid or expired session.' });
      return;
    }

    const { data: profile, error: profErr } = await userClient
      .from('profiles')
      .select('role, account_status')
      .eq('id', userData.user.id)
      .maybeSingle();

    if (
      profErr ||
      !profile ||
      profile.role !== 'ADMINISTRATOR' ||
      profile.account_status !== 'ACTIVE'
    ) {
      res
        .status(403)
        .json({ error: 'Administrator access is required for IVR settings.' });
      return;
    }

    req.adminUserId = userData.user.id;
    next();
  } catch {
    res.status(401).json({ error: 'Unable to verify administrator session.' });
  }
}

export function sanitizeDtmf(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[^0-9*#]/g, '').slice(0, 16);
}

export function sanitizeCallId(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 96);
}
