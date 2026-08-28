'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CUSTOMER_TIMELINE,
  STATUS_LABEL,
  timelineIndex,
} from '@/lib/orders/status';
import type { OrderStatus } from '@/types';

interface Props {
  orderNumber: string;
  initialStatus: OrderStatus;
  /** Poll interval in milliseconds. */
  intervalMs?: number;
}

interface StatusPayload {
  status: OrderStatus;
}

function isStatusPayload(value: unknown): value is StatusPayload {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { status?: unknown }).status === 'string'
  );
}

/**
 * Live order progress.
 *
 * Polls a tiny JSON endpoint every 12 seconds rather than reloading the page,
 * and stops as soon as the order reaches a terminal state. Server-Sent Events
 * or a Postgres LISTEN/NOTIFY subscription can replace `fetchStatus` later
 * without changing anything else in this component.
 */
export function OrderTracker({
  orderNumber,
  initialStatus,
  intervalMs = 12000,
}: Props) {
  const router = useRouter();
  const [status, setStatus] = useState<OrderStatus>(initialStatus);

  useEffect(() => {
    if (status === 'DELIVERED' || status === 'CANCELLED') return;

    let cancelled = false;

    async function fetchStatus(): Promise<void> {
      try {
        const response = await fetch(
          `/api/orders/${encodeURIComponent(orderNumber)}/status`,
          { cache: 'no-store' },
        );
        if (!response.ok) return;
        const data: unknown = await response.json();
        if (cancelled || !isStatusPayload(data)) return;
        if (data.status !== status) {
          setStatus(data.status);
          // Pull in the rest of the page (timestamps, cancel button state).
          router.refresh();
        }
      } catch {
        // Offline or a transient error — the next tick will try again.
      }
    }

    const timer = window.setInterval(() => void fetchStatus(), intervalMs);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [orderNumber, status, intervalMs, router]);

  if (status === 'CANCELLED') {
    return (
      <div className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-rose-900">
        <p className="font-semibold">This order was cancelled.</p>
      </div>
    );
  }

  const current = timelineIndex(status);

  return (
    <ol className="space-y-3" aria-label="Order progress">
      {CUSTOMER_TIMELINE.map((step, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li key={step} className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 text-sm font-bold ${
                done
                  ? 'border-emerald-500 bg-emerald-500 text-white'
                  : active
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-ink-300 bg-white text-ink-400'
              }`}
            >
              {done ? '✓' : index + 1}
            </span>
            <span
              className={`text-sm ${
                active
                  ? 'font-bold text-ink-900'
                  : done
                    ? 'font-medium text-ink-700'
                    : 'text-ink-400'
              }`}
            >
              {STATUS_LABEL[step]}
              {active ? (
                <span className="ml-2 inline-flex h-2 w-2 animate-pulse rounded-full bg-brand-500 align-middle" />
              ) : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
