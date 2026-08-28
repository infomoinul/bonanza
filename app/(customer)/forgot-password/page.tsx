import type { Metadata } from 'next';
import { ForgotPasswordForm } from '@/components/forms/AuthForms';

export const metadata: Metadata = { title: 'Forgot password' };

export default function ForgotPasswordPage() {
  return (
    <div className="mx-auto max-w-md py-8">
      <h1 className="mb-1 text-2xl font-extrabold text-ink-900">Forgot password</h1>
      <p className="mb-6 text-sm text-ink-600">
        Enter your email and we will send you a link to choose a new password.
      </p>
      <div className="card p-5">
        <ForgotPasswordForm />
      </div>
    </div>
  );
}
