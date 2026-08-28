import 'server-only';

import { cookies, headers } from 'next/headers';
import { cache } from 'react';
import type { Role, User } from '@prisma/client';
import { prisma } from '@/lib/db/prisma';
import { serverEnv, isProduction } from '@/lib/env';
import { hashToken, randomToken } from './tokens';

export const SESSION_COOKIE = 'bonanza_session';

export interface SessionUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: Role;
}

function toSessionUser(user: User): SessionUser {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
  };
}

function expiryDate(): Date {
  const days = serverEnv().SESSION_TTL_DAYS;
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

/**
 * Issues a new server-side session and sets the cookie.
 * The cookie is HttpOnly + SameSite=Lax + Secure (in production) and carries
 * only an opaque random token; the authoritative record lives in `sessions`.
 */
export async function createSession(userId: string): Promise<void> {
  const token = randomToken(32);
  const tokenHash = hashToken(token);
  const expiresAt = expiryDate();

  const headerList = await headers();
  const userAgent = headerList.get('user-agent')?.slice(0, 255) ?? null;
  const ipAddress =
    headerList.get('x-forwarded-for')?.split(',')[0]?.trim().slice(0, 64) ?? null;

  await prisma.session.create({
    data: {
      id: randomToken(16),
      userId,
      tokenHash,
      expiresAt,
      userAgent,
      ipAddress,
    },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  });
}

/** Reads the current user. Memoised per request by `react.cache`. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });

  if (!session) return null;
  if (session.expiresAt.getTime() < Date.now()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
    return null;
  }
  if (!session.user.isActive) return null;

  return toSessionUser(session.user);
});

/** Deletes the current session server-side and clears the cookie. */
export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (token) {
    await prisma.session
      .deleteMany({ where: { tokenHash: hashToken(token) } })
      .catch(() => undefined);
  }

  cookieStore.set(SESSION_COOKIE, '', {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

/** Invalidate every session for a user (used after a password change/reset). */
export async function destroyAllSessionsForUser(userId: string): Promise<void> {
  await prisma.session.deleteMany({ where: { userId } });
}

/** Housekeeping — called opportunistically from the admin dashboard. */
export async function purgeExpiredSessions(): Promise<number> {
  const result = await prisma.session.deleteMany({
    where: { expiresAt: { lt: new Date() } },
  });
  return result.count;
}
