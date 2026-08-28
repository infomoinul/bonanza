import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/forms/AuthForms';
import { getCurrentUser } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Sign in' };
export const dynamic = 'force-dynamic';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect(user.role === 'ADMIN' ? '/admin' : '/account');

  const params = await searchParams;

  return (
    <div className="mx-auto max-w-md py-8">
      <h1 className="mb-1 text-2xl font-extrabold text-ink-900">Sign in</h1>
      <p className="mb-6 text-sm text-ink-600">
        Sign in to place an order and track it live.
      </p>
      <div className="card p-5">
        <LoginForm next={params.next} />
      </div>
    </div>
  );
}
