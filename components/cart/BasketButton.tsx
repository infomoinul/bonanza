'use client';

import Link from 'next/link';
import { useBasket } from './BasketProvider';

export function BasketButton() {
  const { itemCount, ready } = useBasket();

  return (
    <Link href="/basket" className="btn-primary relative" aria-label="View basket">
      Basket
      {ready && itemCount > 0 ? (
        <span className="grid min-w-6 place-items-center rounded-full bg-white px-1.5 text-xs font-bold text-brand-700">
          {itemCount}
        </span>
      ) : null}
    </Link>
  );
}
