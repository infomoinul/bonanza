'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { OrderView } from '@/types';

interface Payload {
  orders: OrderView[];
  fetchedAt: string;
}

function isPayload(value: unknown): value is Payload {
  return (
    typeof value === 'object' &&
    value !== null &&
    Array.isArray((value as { orders?: unknown }).orders)
  );
}

/**
 * Keeps the admin boards in sync without reloading the page.
 *
 * Polling every 12 seconds is the deliberate default: it needs no extra
 * infrastructure, survives Vercel's serverless model, and is well inside the
 * 10–15 second target. Swap the body of `refresh` for an EventSource
 * (`/api/admin/orders/stream`) or a Postgres realtime subscription later —
 * the components consuming this hook do not change.
 */
export function useActiveOrders(
  initial: OrderView[],
  intervalMs = 12000,
): {
  orders: OrderView[];
  lastUpdated: Date | null;
  error: string | null;
  refresh: () => Promise<void>;
} {
  const [orders, setOrders] = useState<OrderView[]>(initial);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const response = await fetch('/api/admin/orders/active', {
        cache: 'no-store',
      });
      if (response.status === 401) {
        setError('Your session expired. Please sign in again.');
        return;
      }
      if (!response.ok) {
        setError('Could not refresh orders.');
        return;
      }
      const data: unknown = await response.json();
      if (!isPayload(data)) return;
      setOrders(data.orders);
      setLastUpdated(new Date());
      setError(null);
    } catch {
      setError('Connection lost — retrying…');
    } finally {
      inFlight.current = false;
    }
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => void refresh(), intervalMs);
    // Refresh immediately when the tablet wakes up or the tab regains focus.
    const onVisible = (): void => {
      if (document.visibilityState === 'visible') void refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [refresh, intervalMs]);

  return { orders, lastUpdated, error, refresh };
}
