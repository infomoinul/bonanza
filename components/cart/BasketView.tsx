'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useBasket } from './BasketProvider';
import { BengaliText } from '@/components/ui/BengaliText';
import { Alert } from '@/components/ui/Alert';
import { formatMoney, multiply } from '@/lib/money';
import { PLACEHOLDER_IMAGE } from '@/lib/storage/constants';

export interface BasketFees {
  deliveryFee: number;
  vatEnabled: boolean;
  vatRate: number;
  minimumOrder: number;
  currency: string;
}

export function BasketTotals({
  fees,
  className = '',
}: {
  fees: BasketFees;
  className?: string;
}) {
  const { totals } = useBasket();
  const amounts = totals(fees);

  return (
    <dl className={`space-y-2 text-sm ${className}`}>
      <div className="flex justify-between">
        <dt className="text-ink-600">Subtotal</dt>
        <dd className="font-medium">{formatMoney(amounts.subtotal, fees.currency)}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-ink-600">Delivery fee</dt>
        <dd className="font-medium">
          {amounts.deliveryFee > 0
            ? formatMoney(amounts.deliveryFee, fees.currency)
            : 'Free'}
        </dd>
      </div>
      {amounts.discount > 0 ? (
        <div className="flex justify-between text-emerald-700">
          <dt>Discount</dt>
          <dd className="font-medium">
            −{formatMoney(amounts.discount, fees.currency)}
          </dd>
        </div>
      ) : null}
      {fees.vatEnabled ? (
        <div className="flex justify-between">
          <dt className="text-ink-600">
            VAT ({(amounts.vatRate * 100).toFixed(0)}%)
          </dt>
          <dd className="font-medium">
            {formatMoney(amounts.vatAmount, fees.currency)}
          </dd>
        </div>
      ) : null}
      <div className="flex justify-between border-t border-ink-200 pt-2 text-base font-bold">
        <dt>Total</dt>
        <dd>{formatMoney(amounts.grandTotal, fees.currency)}</dd>
      </div>
    </dl>
  );
}

export function BasketView({
  fees,
  orderingEnabled,
  closedReason,
}: {
  fees: BasketFees;
  orderingEnabled: boolean;
  closedReason: string | null;
}) {
  const { lines, ready, increment, decrement, removeLine, setNote, clear, subtotal } =
    useBasket();

  if (!ready) {
    return <p className="py-12 text-center text-ink-500">Loading your basket…</p>;
  }

  if (lines.length === 0) {
    return (
      <div className="py-12 text-center">
        <p className="text-lg font-semibold text-ink-800">Your basket is empty</p>
        <p className="mt-1 text-sm text-ink-600">
          Add something from the menu and it will show up here.
        </p>
        <Link href="/" className="btn-primary mt-6">
          Browse the menu
        </Link>
      </div>
    );
  }

  const belowMinimum = subtotal < fees.minimumOrder;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <ul className="space-y-3">
        {lines.map((line) => (
          <li key={line.key} className="card p-3 sm:p-4">
            <div className="flex gap-3">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-brand-50">
                <Image
                  src={line.imageUrl ?? PLACEHOLDER_IMAGE}
                  alt={line.name}
                  fill
                  sizes="80px"
                  className="object-cover"
                  unoptimized={!line.imageUrl}
                />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-brand-700">
                  #{line.itemNumber}
                </p>
                <p className="font-semibold leading-snug text-ink-900">{line.name}</p>
                {line.nameBn ? (
                  <BengaliText className="block text-sm text-ink-600">
                    {line.nameBn}
                  </BengaliText>
                ) : null}
                {line.variantName ? (
                  <p className="text-sm text-ink-600">{line.variantName}</p>
                ) : null}
                <p className="mt-1 text-sm text-ink-600">
                  {formatMoney(line.unitPrice, fees.currency)} each
                </p>
              </div>

              <div className="text-right">
                <p className="font-bold">
                  {formatMoney(multiply(line.unitPrice, line.quantity), fees.currency)}
                </p>
                <button
                  type="button"
                  className="mt-2 text-xs text-rose-600 hover:underline"
                  onClick={() => removeLine(line.key)}
                >
                  Remove
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center rounded-lg border border-ink-300">
                <button
                  type="button"
                  className="h-10 w-10 text-xl font-semibold text-ink-700 hover:bg-ink-100"
                  onClick={() => decrement(line.key)}
                  aria-label={`Decrease quantity of ${line.name}`}
                >
                  −
                </button>
                <span className="grid h-10 w-10 place-items-center border-x border-ink-200 font-semibold tabular-nums">
                  {line.quantity}
                </span>
                <button
                  type="button"
                  className="h-10 w-10 text-xl font-semibold text-ink-700 hover:bg-ink-100"
                  onClick={() => increment(line.key)}
                  aria-label={`Increase quantity of ${line.name}`}
                >
                  +
                </button>
              </div>

              <input
                type="text"
                className="field-input flex-1"
                placeholder="Special instructions (e.g. less spicy)"
                maxLength={200}
                value={line.note}
                onChange={(event) => setNote(line.key, event.target.value)}
                aria-label={`Special instructions for ${line.name}`}
              />
            </div>
          </li>
        ))}

        <li className="pt-1">
          <button
            type="button"
            className="text-sm text-ink-500 hover:text-rose-600 hover:underline"
            onClick={clear}
          >
            Empty basket
          </button>
        </li>
      </ul>

      <aside className="lg:sticky lg:top-4 lg:h-fit">
        <div className="card space-y-4 p-4">
          <h2 className="text-lg font-bold">Order summary</h2>
          <BasketTotals fees={fees} />

          {!orderingEnabled ? (
            <Alert tone="warning">{closedReason}</Alert>
          ) : belowMinimum ? (
            <Alert tone="warning">
              Minimum order is {formatMoney(fees.minimumOrder, fees.currency)}. Add{' '}
              {formatMoney(fees.minimumOrder - subtotal, fees.currency)} more to check
              out.
            </Alert>
          ) : null}

          <Link
            href="/checkout"
            className={`btn-primary btn-lg w-full ${
              !orderingEnabled || belowMinimum ? 'pointer-events-none opacity-50' : ''
            }`}
            aria-disabled={!orderingEnabled || belowMinimum}
          >
            Go to checkout
          </Link>

          <Link href="/" className="btn-secondary w-full">
            Add more items
          </Link>
        </div>
      </aside>
    </div>
  );
}
