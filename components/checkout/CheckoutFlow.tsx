'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useActionState, useEffect, useState } from 'react';
import { placeOrderAction } from '@/app/actions/orders';
import { useBasket } from '@/components/cart/BasketProvider';
import { BasketTotals, type BasketFees } from '@/components/cart/BasketView';
import { AddressForm } from '@/components/forms/AddressForm';
import { formatAddressLine } from '@/components/account/AddressManager';
import { Alert } from '@/components/ui/Alert';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { formatMoney, multiply } from '@/lib/money';
import { emptyActionState, type AddressView } from '@/types';

interface Props {
  addresses: AddressView[];
  fees: BasketFees;
  orderingEnabled: boolean;
  closedReason: string | null;
  estimatedMinutes: number;
}

export function CheckoutFlow({
  addresses,
  fees,
  orderingEnabled,
  closedReason,
  estimatedMinutes,
}: Props) {
  const router = useRouter();
  const { lines, ready, subtotal, clear } = useBasket();
  const [state, action] = useActionState(placeOrderAction, emptyActionState);

  const [addressId, setAddressId] = useState<string>(
    addresses.find((address) => address.isDefault)?.id ?? addresses[0]?.id ?? '',
  );
  const [addingAddress, setAddingAddress] = useState(addresses.length === 0);
  const [customerNote, setCustomerNote] = useState('');

  // On success: empty the basket, then move to the tracking page.
  useEffect(() => {
    if (state.ok && state.redirectTo) {
      clear();
      router.push(state.redirectTo);
    }
  }, [state, clear, router]);

  if (!ready) {
    return <p className="py-12 text-center text-ink-500">Loading…</p>;
  }

  if (lines.length === 0 && !state.ok) {
    return (
      <div className="py-12 text-center">
        <p className="text-lg font-semibold">Your basket is empty.</p>
        <Link href="/" className="btn-primary mt-6">
          Browse the menu
        </Link>
      </div>
    );
  }

  const belowMinimum = subtotal < fees.minimumOrder;
  const canSubmit =
    orderingEnabled && !belowMinimum && addressId.length > 0 && lines.length > 0;

  const payload = JSON.stringify({
    addressId,
    paymentMethod: 'CASH_ON_DELIVERY',
    customerNote,
    lines: lines.map((line) => ({
      menuItemId: line.menuItemId,
      variantId: line.variantId,
      quantity: line.quantity,
      note: line.note,
    })),
  });

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        {/* ---- 1. Delivery address ------------------------------------- */}
        <section className="card p-4 sm:p-5">
          <h2 className="mb-3 text-lg font-bold">1. Delivery address</h2>

          {addresses.length > 0 ? (
            <ul className="space-y-2">
              {addresses.map((address) => (
                <li key={address.id}>
                  <label
                    className={`flex cursor-pointer gap-3 rounded-lg border p-3 transition ${
                      addressId === address.id
                        ? 'border-brand-500 bg-brand-50'
                        : 'border-ink-200 hover:border-ink-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="addressChoice"
                      className="mt-1 h-4 w-4 text-brand-600"
                      checked={addressId === address.id}
                      onChange={() => setAddressId(address.id)}
                    />
                    <span className="min-w-0">
                      <span className="flex items-center gap-2 font-semibold text-ink-900">
                        {address.label}
                        {address.isDefault ? (
                          <span className="badge border-emerald-300 bg-emerald-50 text-emerald-800">
                            Default
                          </span>
                        ) : null}
                      </span>
                      <span className="mt-0.5 block text-sm text-ink-600">
                        {formatAddressLine(address)}
                      </span>
                      {address.directions ? (
                        <span className="mt-0.5 block text-sm text-ink-500">
                          {address.directions}
                        </span>
                      ) : null}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          ) : null}

          {state.errors.addressId ? (
            <p className="field-error">{state.errors.addressId}</p>
          ) : null}

          <div className="mt-3">
            {addingAddress ? (
              <div className="rounded-lg border border-ink-200 p-3">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-semibold">New delivery address</h3>
                  {addresses.length > 0 ? (
                    <button
                      type="button"
                      className="text-sm text-ink-600 hover:underline"
                      onClick={() => setAddingAddress(false)}
                    >
                      Cancel
                    </button>
                  ) : null}
                </div>
                <AddressForm
                  compact
                  onSaved={() => {
                    setAddingAddress(false);
                    router.refresh();
                  }}
                />
              </div>
            ) : (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setAddingAddress(true)}
              >
                + Deliver somewhere else
              </button>
            )}
          </div>
        </section>

        {/* ---- 2. Payment ----------------------------------------------- */}
        <section className="card p-4 sm:p-5">
          <h2 className="mb-3 text-lg font-bold">2. Payment</h2>
          <div className="space-y-2">
            <label className="flex cursor-pointer gap-3 rounded-lg border border-brand-500 bg-brand-50 p-3">
              <input
                type="radio"
                name="paymentMethod"
                className="mt-1 h-4 w-4 text-brand-600"
                defaultChecked
                readOnly
              />
              <span>
                <span className="block font-semibold text-ink-900">
                  Cash on Delivery
                </span>
                <span className="block text-sm text-ink-600">
                  Pay the driver in cash when your food arrives.
                </span>
              </span>
            </label>

            <div className="flex gap-3 rounded-lg border border-dashed border-ink-300 p-3 opacity-60">
              <input
                type="radio"
                className="mt-1 h-4 w-4"
                disabled
                aria-label="Card payment, not available yet"
              />
              <span>
                <span className="block font-semibold text-ink-700">
                  Card payment
                </span>
                <span className="block text-sm text-ink-500">
                  Coming soon — we are finishing the payment gateway setup.
                </span>
              </span>
            </div>
          </div>

          <div className="mt-4">
            <label className="field-label" htmlFor="customerNote">
              Note for the restaurant (optional)
            </label>
            <textarea
              id="customerNote"
              className="field-input"
              rows={2}
              maxLength={500}
              placeholder="Ring the bell twice, no cutlery needed…"
              value={customerNote}
              onChange={(event) => setCustomerNote(event.target.value)}
            />
          </div>
        </section>
      </div>

      {/* ---- 3. Summary + place order ----------------------------------- */}
      <aside className="lg:sticky lg:top-4 lg:h-fit">
        <form action={action} className="card space-y-4 p-4">
          <h2 className="text-lg font-bold">3. Confirm</h2>
          <input type="hidden" name="payload" value={payload} />

          <ul className="max-h-56 space-y-1 overflow-y-auto text-sm">
            {lines.map((line) => (
              <li key={line.key} className="flex justify-between gap-2">
                <span className="truncate">
                  {line.quantity} × #{line.itemNumber} {line.name}
                </span>
                <span className="shrink-0 font-medium">
                  {formatMoney(multiply(line.unitPrice, line.quantity), fees.currency)}
                </span>
              </li>
            ))}
          </ul>

          <BasketTotals fees={fees} className="border-t border-ink-200 pt-3" />

          <p className="text-sm text-ink-600">
            Estimated delivery: about {estimatedMinutes} minutes after the restaurant
            confirms.
          </p>

          {state.message && !state.ok ? (
            <Alert tone="error">{state.message}</Alert>
          ) : null}
          {!orderingEnabled ? <Alert tone="warning">{closedReason}</Alert> : null}
          {belowMinimum ? (
            <Alert tone="warning">
              Minimum order is {formatMoney(fees.minimumOrder, fees.currency)}.
            </Alert>
          ) : null}
          {addresses.length === 0 ? (
            <Alert tone="warning">Add a delivery address to continue.</Alert>
          ) : null}

          <SubmitButton
            className="btn-primary btn-lg w-full"
            pendingLabel="Placing your order…"
            disabled={!canSubmit}
          >
            Place order · <TotalLabel fees={fees} />
          </SubmitButton>

          <p className="text-center text-xs text-ink-500">
            By placing this order you agree to pay the driver in cash on delivery.
          </p>
        </form>
      </aside>
    </div>
  );
}

function TotalLabel({ fees }: { fees: BasketFees }) {
  const { totals } = useBasket();
  return <span>{formatMoney(totals(fees).grandTotal, fees.currency)}</span>;
}
