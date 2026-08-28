import 'server-only';

import { redirect } from 'next/navigation';
import { getCurrentUser, type SessionUser } from './session';

/**
 * Server-side authorization. Every protected page and every mutating server
 * action calls one of these — the UI never decides who is allowed to do what.
 */

export async function requireUser(returnTo?: string): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    const target = returnTo ? `?next=${encodeURIComponent(returnTo)}` : '';
    redirect(`/login${target}`);
  }
  return user;
}

export async function requireAdmin(returnTo?: string): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    const target = returnTo ? `?next=${encodeURIComponent(returnTo)}` : '';
    redirect(`/login${target}`);
  }
  if (user.role !== 'ADMIN') {
    // Do not reveal that the admin area exists.
    redirect('/');
  }
  return user;
}

/** For server actions / route handlers that must not redirect. */
export class AuthorizationError extends Error {
  constructor(message = 'Not authorized') {
    super(message);
    this.name = 'AuthorizationError';
  }
}

export async function assertUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new AuthorizationError('You must be signed in.');
  return user;
}

export async function assertAdmin(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    throw new AuthorizationError('Administrator access required.');
  }
  return user;
}
