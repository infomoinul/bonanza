import 'server-only';

import { headers } from 'next/headers';
import { createHash } from 'node:crypto';
import { prisma } from '@/lib/db/prisma';

/**
 * Fixed-window rate limiter backed by Postgres.
 *
 * Postgres (rather than in-memory) because Vercel runs many short-lived
 * instances — an in-memory counter would reset constantly and protect nothing.
 */

export interface RateLimitRule {
  /** Logical action, e.g. "login". */
  action: string;
  /** Attempts allowed inside the window. */
  limit: number;
  /** Window length in seconds. */
  windowSeconds: number;
  /** How long to lock out after the limit is hit, in seconds. */
  blockSeconds: number;
}

export const RATE_LIMITS = {
  login: { action: 'login', limit: 8, windowSeconds: 600, blockSeconds: 900 },
  register: { action: 'register', limit: 5, windowSeconds: 3600, blockSeconds: 3600 },
  passwordReset: {
    action: 'password-reset',
    limit: 5,
    windowSeconds: 3600,
    blockSeconds: 3600,
  },
  placeOrder: { action: 'place-order', limit: 12, windowSeconds: 600, blockSeconds: 600 },
  upload: { action: 'upload', limit: 40, windowSeconds: 600, blockSeconds: 300 },
} as const satisfies Record<string, RateLimitRule>;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/** Best-effort client identifier. Hashed so raw IPs are not stored. */
export async function clientKey(): Promise<string> {
  const headerList = await headers();
  const ip =
    headerList.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    headerList.get('x-real-ip') ??
    'unknown';
  return createHash('sha256').update(ip).digest('hex').slice(0, 32);
}

export async function checkRateLimit(
  rule: RateLimitRule,
  identifier: string,
): Promise<RateLimitResult> {
  const key = `${rule.action}:${identifier}`;
  const now = new Date();

  try {
    const existing = await prisma.rateLimit.findUnique({ where: { key } });

    if (existing?.blockedTill && existing.blockedTill > now) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.ceil(
          (existing.blockedTill.getTime() - now.getTime()) / 1000,
        ),
      };
    }

    const windowExpired =
      !existing ||
      now.getTime() - existing.windowStart.getTime() > rule.windowSeconds * 1000;

    if (windowExpired) {
      await prisma.rateLimit.upsert({
        where: { key },
        create: { key, count: 1, windowStart: now, blockedTill: null },
        update: { count: 1, windowStart: now, blockedTill: null },
      });
      return { allowed: true, remaining: rule.limit - 1, retryAfterSeconds: 0 };
    }

    const nextCount = existing.count + 1;

    if (nextCount > rule.limit) {
      const blockedTill = new Date(now.getTime() + rule.blockSeconds * 1000);
      await prisma.rateLimit.update({
        where: { key },
        data: { count: nextCount, blockedTill },
      });
      return { allowed: false, remaining: 0, retryAfterSeconds: rule.blockSeconds };
    }

    await prisma.rateLimit.update({ where: { key }, data: { count: nextCount } });
    return {
      allowed: true,
      remaining: rule.limit - nextCount,
      retryAfterSeconds: 0,
    };
  } catch {
    // Never let the limiter take the site down. Fail open, but loudly.
    console.error('Rate limiter unavailable — request allowed through.');
    return { allowed: true, remaining: rule.limit, retryAfterSeconds: 0 };
  }
}

/** Successful login clears the counter for that identifier. */
export async function resetRateLimit(
  rule: RateLimitRule,
  identifier: string,
): Promise<void> {
  await prisma.rateLimit
    .deleteMany({ where: { key: `${rule.action}:${identifier}` } })
    .catch(() => undefined);
}

export function rateLimitMessage(result: RateLimitResult): string {
  const minutes = Math.max(1, Math.ceil(result.retryAfterSeconds / 60));
  return `Too many attempts. Please try again in about ${minutes} minute${minutes === 1 ? '' : 's'}.`;
}
