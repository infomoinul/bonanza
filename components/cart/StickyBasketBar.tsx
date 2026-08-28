'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useBasket } from './BasketProvider';
import { formatMoney } from '@/lib/money';

const HIDDEN_ON = ['/basket', '/checkout'];

/**
 * Mobile-first sticky basket bar:
 *   Basket · 3 items | AED 52        [ VIEW BASKET ]
 */
export function StickyBasketBar({ currency = 'AED' }: { currency?: string }) {
  const { itemCount, subtotal, ready } = useBasket();
  const pathname = usePathname();

  if (!ready || itemCount === 0) return null;
  if (HIDDEN_ON.some((path) => pathname.startsWith(path))) return null;

  return (
    <div className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-brand-700 bg-brand-600 pb-[env(safe-area-inset-bottom)] text-white shadow-lg">
      <div className="container-page flex items-center justify-between gap-3 py-3">
        <p className="text-sm font-semibold">
          Basket · {itemCount} item{itemCount === 1 ? '' : 's'}
          <span className="mx-2 opacity-60">|</span>
          {formatMoney(subtotal, currency)}
        </p>
        <Link
          href="/basket"
          className="rounded-lg bg-white px-4 py-2 text-sm font-bold text-brand-700 hover:bg-brand-50"
        >
          VIEW BASKET
        </Link>
      </div>
    </div>
  );
}
