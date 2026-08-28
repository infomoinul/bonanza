import Link from 'next/link';
import { BasketProvider } from '@/components/cart/BasketProvider';
import { StickyBasketBar } from '@/components/cart/StickyBasketBar';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { getSettings } from '@/lib/settings';
import { formatTime12h } from '@/lib/hours';
import { telHref } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getSettings();

  return (
    <BasketProvider>
      <div className="flex min-h-dvh flex-col">
        <SiteHeader />
        <main className="container-page flex-1 pb-28 pt-4">{children}</main>

        <footer className="no-print border-t border-ink-200 bg-white">
          <div className="container-page grid gap-6 py-8 text-sm text-ink-600 sm:grid-cols-3">
            <div>
              <p className="font-bold text-ink-900">{settings.name}</p>
              {settings.address ? <p className="mt-1">{settings.address}</p> : null}
              {settings.phone ? (
                <p className="mt-1">
                  <a className="hover:underline" href={telHref(settings.phone)}>
                    {settings.phone}
                  </a>
                </p>
              ) : null}
            </div>
            <div>
              <p className="font-bold text-ink-900">Opening hours</p>
              <p className="mt-1">
                {formatTime12h(settings.openingTime)} –{' '}
                {formatTime12h(settings.closingTime)} daily
              </p>
              <p className="mt-1">
                Estimated delivery: {settings.estimatedDeliveryMins} minutes
              </p>
            </div>
            <div>
              <p className="font-bold text-ink-900">Your account</p>
              <ul className="mt-1 space-y-1">
                <li>
                  <Link className="hover:underline" href="/account">
                    Profile
                  </Link>
                </li>
                <li>
                  <Link className="hover:underline" href="/account/addresses">
                    Saved addresses
                  </Link>
                </li>
                <li>
                  <Link className="hover:underline" href="/orders">
                    My orders
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-ink-100 py-4 text-center text-xs text-ink-500">
            All prices in {settings.currency}. © {new Date().getFullYear()}{' '}
            {settings.name}.
          </div>
        </footer>

        <StickyBasketBar currency={settings.currency} />
      </div>
    </BasketProvider>
  );
}
