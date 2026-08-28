'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import {
  changePasswordAction,
  forgotPasswordAction,
  loginAction,
  registerAction,
  resetPasswordAction,
  updateProfileAction,
} from '@/app/actions/auth';
import { Alert } from '@/components/ui/Alert';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { emptyActionState } from '@/types';

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      {children}
      {error ? (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

// --------------------------------------------------------------------------

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(loginAction, emptyActionState);

  return (
    <form action={action} className="space-y-4" noValidate>
      {state.message && !state.ok ? <Alert tone="error">{state.message}</Alert> : null}
      {next ? <input type="hidden" name="next" value={next} /> : null}

      <Field id="email" label="Email" error={state.errors.email}>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="field-input"
        />
      </Field>

      <Field id="password" label="Password" error={state.errors.password}>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="field-input"
        />
      </Field>

      <SubmitButton className="btn-primary w-full" pendingLabel="Signing in…">
        Sign in
      </SubmitButton>

      <div className="flex justify-between text-sm">
        <Link className="text-brand-700 hover:underline" href="/forgot-password">
          Forgot password?
        </Link>
        <Link className="text-brand-700 hover:underline" href="/register">
          Create an account
        </Link>
      </div>
    </form>
  );
}

// --------------------------------------------------------------------------

export function RegisterForm() {
  const [state, action] = useActionState(registerAction, emptyActionState);

  return (
    <form action={action} className="space-y-4" noValidate>
      {state.message && !state.ok ? <Alert tone="error">{state.message}</Alert> : null}

      <Field id="fullName" label="Full name" error={state.errors.fullName}>
        <input
          id="fullName"
          name="fullName"
          type="text"
          autoComplete="name"
          required
          className="field-input"
        />
      </Field>

      <Field id="email" label="Email" error={state.errors.email}>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="field-input"
        />
      </Field>

      <Field id="phone" label="Mobile number" error={state.errors.phone}>
        <input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+971 50 123 4567"
          required
          className="field-input"
        />
      </Field>

      <Field id="password" label="Password" error={state.errors.password}>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          className="field-input"
        />
        <p className="mt-1 text-xs text-ink-500">
          At least 8 characters, with an uppercase letter, a lowercase letter and a
          number.
        </p>
      </Field>

      <Field
        id="confirmPassword"
        label="Confirm password"
        error={state.errors.confirmPassword}
      >
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          className="field-input"
        />
      </Field>

      <SubmitButton className="btn-primary w-full" pendingLabel="Creating account…">
        Create account
      </SubmitButton>

      <p className="text-center text-sm text-ink-600">
        Already registered?{' '}
        <Link className="text-brand-700 hover:underline" href="/login">
          Sign in
        </Link>
      </p>
    </form>
  );
}

// --------------------------------------------------------------------------

export function ForgotPasswordForm() {
  const [state, action] = useActionState(forgotPasswordAction, emptyActionState);

  return (
    <form action={action} className="space-y-4" noValidate>
      {state.message ? (
        <Alert tone={state.ok ? 'success' : 'error'}>{state.message}</Alert>
      ) : null}

      <Field id="email" label="Email" error={state.errors.email}>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="field-input"
        />
      </Field>

      <SubmitButton className="btn-primary w-full" pendingLabel="Sending…">
        Send reset link
      </SubmitButton>

      <p className="text-center text-sm">
        <Link className="text-brand-700 hover:underline" href="/login">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}

// --------------------------------------------------------------------------

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action] = useActionState(resetPasswordAction, emptyActionState);

  if (state.ok) {
    return (
      <div className="space-y-4">
        <Alert tone="success">{state.message}</Alert>
        <Link className="btn-primary w-full" href="/login">
          Go to sign in
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4" noValidate>
      {state.message ? <Alert tone="error">{state.message}</Alert> : null}
      <input type="hidden" name="token" value={token} />

      <Field id="password" label="New password" error={state.errors.password}>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          className="field-input"
        />
      </Field>

      <Field
        id="confirmPassword"
        label="Confirm new password"
        error={state.errors.confirmPassword}
      >
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          className="field-input"
        />
      </Field>

      <SubmitButton className="btn-primary w-full" pendingLabel="Saving…">
        Change password
      </SubmitButton>
    </form>
  );
}

// --------------------------------------------------------------------------

export function ProfileForm({
  fullName,
  phone,
  email,
}: {
  fullName: string;
  phone: string;
  email: string;
}) {
  const [state, action] = useActionState(updateProfileAction, emptyActionState);

  return (
    <form action={action} className="space-y-4" noValidate>
      {state.message ? (
        <Alert tone={state.ok ? 'success' : 'error'}>{state.message}</Alert>
      ) : null}

      <Field id="profile-fullName" label="Full name" error={state.errors.fullName}>
        <input
          id="profile-fullName"
          name="fullName"
          defaultValue={fullName}
          required
          className="field-input"
        />
      </Field>

      <Field id="profile-phone" label="Mobile number" error={state.errors.phone}>
        <input
          id="profile-phone"
          name="phone"
          type="tel"
          defaultValue={phone}
          required
          className="field-input"
        />
      </Field>

      <div>
        <span className="field-label">Email</span>
        <input className="field-input bg-ink-100" value={email} disabled readOnly />
        <p className="mt-1 text-xs text-ink-500">
          Contact the restaurant to change the email on your account.
        </p>
      </div>

      <SubmitButton pendingLabel="Saving…">Save changes</SubmitButton>
    </form>
  );
}

// --------------------------------------------------------------------------

export function ChangePasswordForm() {
  const [state, action] = useActionState(changePasswordAction, emptyActionState);

  return (
    <form action={action} className="space-y-4" noValidate>
      {state.message ? (
        <Alert tone={state.ok ? 'success' : 'error'}>{state.message}</Alert>
      ) : null}

      <Field
        id="currentPassword"
        label="Current password"
        error={state.errors.currentPassword}
      >
        <input
          id="currentPassword"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
          className="field-input"
        />
      </Field>

      <Field id="new-password" label="New password" error={state.errors.password}>
        <input
          id="new-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          className="field-input"
        />
      </Field>

      <Field
        id="new-confirmPassword"
        label="Confirm new password"
        error={state.errors.confirmPassword}
      >
        <input
          id="new-confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          className="field-input"
        />
      </Field>

      <SubmitButton pendingLabel="Saving…">Change password</SubmitButton>
    </form>
  );
}
