import type { Metadata } from 'next';
import Link from 'next/link';
import { ResetPasswordForm } from '@/components/forms/AuthForms';
import { Alert } from '@/components/ui/Alert';

export const metadata: Metadata = { title: 'Reset password' };
export const dynamic = 'force-dynamic';

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  return (
    <div className="mx-auto max-w-md py-8">
      <h1 className="mb-1 text-2xl font-extrabold text-ink-900">Choose a new password</h1>
      <div className="card mt-6 p-5">
        {token ? (
          <ResetPasswordForm token={token} />
        ) : (
          <div className="space-y-4">
            <Alert tone="error">
              This reset link is missing its token. Please request a new one.
            </Alert>
            <Link className="btn-primary w-full" href="/forgot-password">
              Request a new link
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
