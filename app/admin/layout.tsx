import Link from 'next/link';
import { LogoutButton } from '@/components/account/LogoutButton';
import { AdminNav } from '@/components/admin/AdminNav';
import { requireAdmin } from '@/lib/auth/guards';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: { default: 'Admin', template: '%s · Bonanza Admin' },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin('/admin');
  const settings = await getSettings();

  return (
    <div className="flex min-h-dvh flex-col bg-ink-100">
      <header className="border-b border-ink-300 bg-ink-900 text-white">
        <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <Link href="/admin" className="text-lg font-extrabold">
              {settings.name}
              <span className="ml-2 rounded bg-brand-600 px-2 py-0.5 text-xs font-bold">
                ADMIN
              </span>
            </Link>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden sm:inline text-ink-300">{admin.email}</span>
            <Link
              href="/"
              className="rounded-lg border border-ink-600 px-3 py-2 hover:bg-ink-800"
            >
              View site
            </Link>
            <LogoutButton className="rounded-lg border border-ink-600 px-3 py-2 hover:bg-ink-800" />
          </div>
        </div>
        <AdminNav />
      </header>

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-5">
        {children}
      </main>
    </div>
  );
}
