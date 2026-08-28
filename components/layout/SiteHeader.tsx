import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth/session';
import { getStoreStatus } from '@/lib/settings';
import { formatTime12h } from '@/lib/hours';
import { BasketButton } from '@/components/cart/BasketButton';

export async function SiteHeader() {
  const [user, status] = await Promise.all([getCurrentUser(), getStoreStatus()]);
  const { settings, openState, accepting } = status;

  return (
    <header className="border-b border-ink-200 bg-white">
      <div className="container-page flex items-center justify-between gap-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-600 font-black text-white">
            B
          </span>
          <span className="text-lg font-extrabold tracking-tight text-ink-900">
            {settings.name}
          </span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <span
            className={`badge hidden sm:inline-flex ${
              openState.isOpen
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-rose-300 bg-rose-50 text-rose-800'
            }`}
            title={
              openState.isOpen
                ? `Closes at ${formatTime12h(settings.closingTime)}`
                : `Opens at ${formatTime12h(settings.openingTime)}`
            }
          >
            {openState.isOpen ? 'Open now' : 'Closed'}
          </span>

          {user ? (
            <Link href="/account" className="btn-secondary hidden sm:inline-flex">
              {user.role === 'ADMIN' ? 'Admin' : 'My account'}
            </Link>
          ) : (
            <Link href="/login" className="btn-secondary">
              Sign in
            </Link>
          )}

          <BasketButton />
        </div>
      </div>

      {!accepting ? (
        <div className="bg-amber-50 px-4 py-2 text-center text-sm text-amber-900">
          {status.reason}{' '}
          {!openState.isOpen ? (
            <span className="font-semibold">
              Opens {formatTime12h(settings.openingTime)}
            </span>
          ) : null}{' '}
          — you can still browse the full menu.
        </div>
      ) : null}
    </header>
  );
}
