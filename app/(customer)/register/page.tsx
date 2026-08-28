import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { RegisterForm } from '@/components/forms/AuthForms';
import { getCurrentUser } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Create an account' };
export const dynamic = 'force-dynamic';

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect('/account');

  return (
    <div className="mx-auto max-w-md py-8">
      <h1 className="mb-1 text-2xl font-extrabold text-ink-900">Create an account</h1>
      <p className="mb-6 text-sm text-ink-600">
        It takes a minute and lets you save addresses and reorder quickly.
      </p>
      <div className="card p-5">
        <RegisterForm />
      </div>
    </div>
  );
}
