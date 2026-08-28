'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db/prisma';
import { hashPassword, verifyPassword, fakeVerify } from '@/lib/auth/password';
import {
  createSession,
  destroySession,
  destroyAllSessionsForUser,
} from '@/lib/auth/session';
import { assertUser } from '@/lib/auth/guards';
import { hashToken, randomToken } from '@/lib/auth/tokens';
import {
  checkRateLimit,
  clientKey,
  rateLimitMessage,
  resetRateLimit,
  RATE_LIMITS,
} from '@/lib/auth/rate-limit';
import { mailer, passwordResetEmail } from '@/lib/mail';
import { getSettings } from '@/lib/settings';
import { publicEnv } from '@/lib/env';
import {
  changePasswordSchema,
  fieldErrors,
  forgotPasswordSchema,
  formValue,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from '@/lib/validation/schemas';
import { actionError, actionSuccess, type ActionState } from '@/types';

const RESET_TTL_MINUTES = 60;

/** Only allow same-origin relative paths as a post-login redirect target. */
function safeNext(value: string | undefined): string {
  if (!value) return '/account';
  if (!value.startsWith('/') || value.startsWith('//')) return '/account';
  return value;
}

// --------------------------------------------------------------------------
// Register
// --------------------------------------------------------------------------

export async function registerAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = registerSchema.safeParse({
    fullName: formValue(formData, 'fullName'),
    email: formValue(formData, 'email'),
    phone: formValue(formData, 'phone'),
    password: formValue(formData, 'password'),
    confirmPassword: formValue(formData, 'confirmPassword'),
  });

  if (!parsed.success) {
    return actionError('Please fix the highlighted fields.', fieldErrors(parsed.error));
  }

  const limit = await checkRateLimit(RATE_LIMITS.register, await clientKey());
  if (!limit.allowed) return actionError(rateLimitMessage(limit));

  const existing = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true },
  });
  if (existing) {
    return actionError('Please fix the highlighted fields.', {
      email: 'An account with this email already exists.',
    });
  }

  const user = await prisma.user.create({
    data: {
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      phone: parsed.data.phone,
      passwordHash: await hashPassword(parsed.data.password),
      role: 'CUSTOMER',
    },
    select: { id: true },
  });

  await createSession(user.id);
  redirect('/account');
}

// --------------------------------------------------------------------------
// Login
// --------------------------------------------------------------------------

export async function loginAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formValue(formData, 'email'),
    password: formValue(formData, 'password'),
    next: formValue(formData, 'next') || undefined,
  });

  if (!parsed.success) {
    return actionError('Enter your email and password.', fieldErrors(parsed.error));
  }

  const ipKey = await clientKey();
  const byIp = await checkRateLimit(RATE_LIMITS.login, ipKey);
  if (!byIp.allowed) return actionError(rateLimitMessage(byIp));

  const byEmail = await checkRateLimit(RATE_LIMITS.login, parsed.data.email);
  if (!byEmail.allowed) return actionError(rateLimitMessage(byEmail));

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });

  if (!user) {
    // Same work as a real verification so timing does not leak account existence.
    await fakeVerify(parsed.data.password);
    return actionError('Email or password is incorrect.');
  }

  const valid = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!valid || !user.isActive) {
    return actionError('Email or password is incorrect.');
  }

  await resetRateLimit(RATE_LIMITS.login, parsed.data.email);
  await resetRateLimit(RATE_LIMITS.login, ipKey);
  await createSession(user.id);

  const fallback = user.role === 'ADMIN' ? '/admin' : '/account';
  redirect(parsed.data.next ? safeNext(parsed.data.next) : fallback);
}

// --------------------------------------------------------------------------
// Logout
// --------------------------------------------------------------------------

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect('/');
}

// --------------------------------------------------------------------------
// Forgot / reset password
// --------------------------------------------------------------------------

export async function forgotPasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = forgotPasswordSchema.safeParse({
    email: formValue(formData, 'email'),
  });
  if (!parsed.success) {
    return actionError('Enter a valid email address.', fieldErrors(parsed.error));
  }

  const limit = await checkRateLimit(RATE_LIMITS.passwordReset, await clientKey());
  if (!limit.allowed) return actionError(rateLimitMessage(limit));

  // Always report the same thing, whether or not the account exists.
  const generic =
    'If that email is registered, a reset link is on its way. Check your inbox.';

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, email: true },
  });
  if (!user) return actionSuccess(generic);

  const token = randomToken(32);
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + RESET_TTL_MINUTES * 60 * 1000),
    },
  });

  const settings = await getSettings();
  const resetUrl = `${publicEnv.appUrl}/reset-password?token=${encodeURIComponent(token)}`;
  await mailer.send(passwordResetEmail(user.email, resetUrl, settings.name));

  return actionSuccess(generic);
}

export async function resetPasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = resetPasswordSchema.safeParse({
    token: formValue(formData, 'token'),
    password: formValue(formData, 'password'),
    confirmPassword: formValue(formData, 'confirmPassword'),
  });
  if (!parsed.success) {
    return actionError('Please fix the highlighted fields.', fieldErrors(parsed.error));
  }

  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(parsed.data.token) },
  });

  if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
    return actionError('This reset link is invalid or has expired. Request a new one.');
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash: await hashPassword(parsed.data.password) },
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
    // Any other outstanding reset links become useless.
    prisma.passwordResetToken.deleteMany({
      where: { userId: record.userId, usedAt: null, id: { not: record.id } },
    }),
  ]);

  // Sign out everywhere — a password reset must kill stolen sessions.
  await destroyAllSessionsForUser(record.userId);

  return actionSuccess('Your password has been changed. You can sign in now.');
}

// --------------------------------------------------------------------------
// Profile
// --------------------------------------------------------------------------

export async function updateProfileAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await assertUser();
  const parsed = updateProfileSchema.safeParse({
    fullName: formValue(formData, 'fullName'),
    phone: formValue(formData, 'phone'),
  });
  if (!parsed.success) {
    return actionError('Please fix the highlighted fields.', fieldErrors(parsed.error));
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { fullName: parsed.data.fullName, phone: parsed.data.phone },
  });

  revalidatePath('/account');
  return actionSuccess('Profile updated.');
}

export async function changePasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const sessionUser = await assertUser();
  const parsed = changePasswordSchema.safeParse({
    currentPassword: formValue(formData, 'currentPassword'),
    password: formValue(formData, 'password'),
    confirmPassword: formValue(formData, 'confirmPassword'),
  });
  if (!parsed.success) {
    return actionError('Please fix the highlighted fields.', fieldErrors(parsed.error));
  }

  const user = await prisma.user.findUnique({ where: { id: sessionUser.id } });
  if (!user) return actionError('Your session has expired. Please sign in again.');

  const valid = await verifyPassword(parsed.data.currentPassword, user.passwordHash);
  if (!valid) {
    return actionError('Please fix the highlighted fields.', {
      currentPassword: 'That is not your current password.',
    });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(parsed.data.password) },
  });

  // Revoke every existing session, then issue a fresh one for this device so
  // the customer is not logged out of the page they are standing on.
  await destroyAllSessionsForUser(user.id);
  await createSession(user.id);

  return actionSuccess('Password changed. Other devices have been signed out.');
}
