'use client';

import { useActionState, useEffect, useState } from 'react';
import { updateOrderStatusAction } from '@/app/actions/admin-orders';
import { useActiveOrders } from '@/hooks/useActiveOrders';
import { Alert } from '@/components/ui/Alert';
import { BengaliText } from '@/components/ui/BengaliText';
import {
  allowedNextStatuses,
  STATUS_ADMIN_LABEL,
  STATUS_STYLE,
} from '@/lib/orders/status';
import { formatClock, formatElapsed, googleMapsDirectionsUrl, telHref } from '@/lib/format';
import { formatMoney } from '@/lib/money';
import { emptyActionState, type OrderStatus, type OrderView } from '@/types';

/**
 * Active Orders board.
 *
 * Designed for a 10-inch Android tablet in landscape: large cards, large
 * buttons, no hover-only affordances, and status changes that are one tap.
 */
export function ActiveOrdersBoard({
  initialOrders,
  timezone,
}: {
  initialOrders: OrderView[];
  timezone: string;
}) {
  const { orders, lastUpdated, error, refresh } = useActiveOrders(initialOrders);
  const [now, setNow] = useState<Date>(() => new Date());
  const [filter, setFilter] = useState<OrderStatus | 'ALL'>('ALL');

  // Tick the elapsed timers once a minute.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const visible =
    filter === 'ALL' ? orders : orders.filter((order) => order.status === filter);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink-900">Active orders</h1>
          <p className="text-sm text-ink-600">
            {orders.length} in progress
            {lastUpdated ? ` · updated ${formatClock(lastUpdated, timezone)}` : null}
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={() => void refresh()}>
          Refresh now
        </button>
      </div>

      {error ? <Alert tone="warning">{error}</Alert> : null}

      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {(['ALL', 'NEW', 'CONFIRMED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY'] as const).map(
          (value) => {
            const count =
              value === 'ALL'
                ? orders.length
                : orders.filter((order) => order.status === value).length;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold ${
                  filter === value
                    ? 'border-ink-900 bg-ink-900 text-white'
                    : 'border-ink-300 bg-white text-ink-700'
                }`}
              >
                {value === 'ALL' ? 'All' : STATUS_ADMIN_LABEL[value]} ({count})
              </button>
            );
          },
        )}
      </div>

      {visible.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-lg font-semibold text-ink-700">
            No orders in this list right now.
          </p>
        </div>
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {visible.map((order) => (
            <li key={order.id}>
              <OrderCard order={order} now={now} timezone={timezone} onDone={refresh} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function OrderCard({
  order,
  now,
  timezone,
  onDone,
}: {
  order: OrderView;
  now: Date;
  timezone: string;
  onDone: () => Promise<void>;
}) {
  const [state, action] = useActionState(updateOrderStatusAction, emptyActionState);

  useEffect(() => {
    if (state.ok) void onDone();
  }, [state, onDone]);

  const elapsed = formatElapsed(order.placedAt, now);
  const minutes = Math.floor(
    (now.getTime() - new Date(order.placedAt).getTime()) / 60000,
  );
  const late = minutes > 45 && order.status !== 'OUT_FOR_DELIVERY';

  return (
    <article
      className={`card overflow-hidden ${late ? 'ring-2 ring-rose-400' : ''}`}
    >
      <header className="flex flex-wrap items-start justify-between gap-2 border-b border-ink-200 bg-ink-50 p-4">
        <div>
          <p className="text-xl font-extrabold text-ink-900">{order.orderNumber}</p>
          <p className="text-sm text-ink-600">
            {formatClock(order.placedAt, timezone)} · {elapsed} ago
          </p>
        </div>
        <span className={`badge ${STATUS_STYLE[order.status]} text-sm`}>
          {STATUS_ADMIN_LABEL[order.status]}
        </span>
      </header>

      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-semibold text-ink-900">{order.customerName}</p>
            <a
              className="text-sm text-brand-700 underline"
              href={telHref(order.customerPhone)}
            >
              {order.customerPhone}
            </a>
          </div>
          <div className="text-right">
            <p className="text-xl font-extrabold tabular-nums">
              {formatMoney(order.grandTotal, order.currency)}
            </p>
            <p className="text-xs text-ink-600">
              {order.paymentMethod === 'CASH_ON_DELIVERY' ? 'Cash on delivery' : 'Card'}{' '}
              · {order.paymentStatus}
            </p>
          </div>
        </div>

        <ul className="space-y-1 text-sm">
          {order.items.map((item) => (
            <li key={item.id} className="flex gap-2">
              <span className="font-bold tabular-nums">{item.quantity}×</span>
              <span>
                <span className="font-medium">
                  #{item.itemNumber} {item.name}
                </span>
                {item.nameBn ? (
                  <BengaliText className="ml-1 text-ink-600">{item.nameBn}</BengaliText>
                ) : null}
                {item.variantName ? (
                  <span className="text-ink-600"> ({item.variantName})</span>
                ) : null}
                {item.note ? (
                  <span className="mt-0.5 block rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
                    {item.note}
                  </span>
                ) : null}
              </span>
            </li>
          ))}
        </ul>

        {order.customerNote ? (
          <p className="rounded bg-amber-50 px-3 py-2 text-sm text-amber-900">
            Order note: {order.customerNote}
          </p>
        ) : null}

        <div className="rounded-lg bg-ink-50 p-3 text-sm">
          <p className="font-semibold text-ink-900">{order.address.label}</p>
          <p className="text-ink-700">
            {[
              order.address.apartment,
              order.address.building,
              order.address.street,
              order.address.area,
              order.address.city,
            ]
              .filter(Boolean)
              .join(', ')}
          </p>
          {order.address.directions ? (
            <p className="mt-1 text-ink-600">{order.address.directions}</p>
          ) : null}
          <a
            className="mt-2 inline-block font-semibold text-brand-700 underline"
            href={googleMapsDirectionsUrl(
              order.address.latitude,
              order.address.longitude,
            )}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open in Google Maps
          </a>
        </div>

        {state.message && !state.ok ? (
          <Alert tone="error">{state.message}</Alert>
        ) : null}

        <form action={action} className="flex flex-wrap gap-2">
          <input type="hidden" name="orderId" value={order.id} />
          {allowedNextStatuses(order.status).map((next) => (
            <button
              key={next}
              type="submit"
              name="status"
              value={next}
              className={`min-h-[3rem] flex-1 rounded-lg px-4 py-3 text-base font-bold text-white ${
                next === 'CANCELLED'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-brand-600 hover:bg-brand-700'
              }`}
            >
              {next === 'CANCELLED' ? 'Cancel' : STATUS_ADMIN_LABEL[next]}
            </button>
          ))}
        </form>
      </div>
    </article>
  );
}
