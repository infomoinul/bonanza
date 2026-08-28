import { describe, expect, it } from 'vitest';
import { buildOrderNumber, localDateStamp } from '@/lib/orders/order-number';
import {
  ACTIVE_STATUSES,
  allowedNextStatuses,
  canTransition,
  isActive,
  timelineIndex,
} from '@/lib/orders/status';

describe('order numbers', () => {
  it('formats as BON-YYYYMMDD-NNNNN', () => {
    expect(buildOrderNumber('20260828', 125)).toBe('BON-20260828-00125');
    expect(buildOrderNumber('20260828', 1)).toBe('BON-20260828-00001');
  });

  it('uses the restaurant timezone for the date part', () => {
    // 21:30 UTC on 27 Aug is already 01:30 on 28 Aug in Dubai.
    const instant = new Date(Date.UTC(2026, 7, 27, 21, 30));
    expect(localDateStamp(instant, 'Asia/Dubai')).toBe('20260828');
    expect(localDateStamp(instant, 'UTC')).toBe('20260827');
  });
});

describe('order status transitions', () => {
  it('walks the happy path', () => {
    expect(canTransition('NEW', 'CONFIRMED')).toBe(true);
    expect(canTransition('CONFIRMED', 'PREPARING')).toBe(true);
    expect(canTransition('PREPARING', 'READY')).toBe(true);
    expect(canTransition('READY', 'OUT_FOR_DELIVERY')).toBe(true);
    expect(canTransition('OUT_FOR_DELIVERY', 'DELIVERED')).toBe(true);
  });

  it('never moves an order backwards', () => {
    expect(canTransition('PREPARING', 'NEW')).toBe(false);
    expect(canTransition('DELIVERED', 'PREPARING')).toBe(false);
    expect(canTransition('READY', 'CONFIRMED')).toBe(false);
  });

  it('locks terminal statuses', () => {
    expect(allowedNextStatuses('DELIVERED')).toEqual([]);
    expect(allowedNextStatuses('CANCELLED')).toEqual([]);
    expect(canTransition('CANCELLED', 'NEW')).toBe(false);
  });

  it('allows cancelling at any live stage', () => {
    for (const status of ACTIVE_STATUSES) {
      expect(canTransition(status, 'CANCELLED')).toBe(true);
    }
  });

  it('knows which statuses are active', () => {
    expect(isActive('NEW')).toBe(true);
    expect(isActive('OUT_FOR_DELIVERY')).toBe(true);
    expect(isActive('DELIVERED')).toBe(false);
    expect(isActive('CANCELLED')).toBe(false);
  });

  it('places statuses on the customer timeline', () => {
    expect(timelineIndex('NEW')).toBe(0);
    expect(timelineIndex('DELIVERED')).toBe(5);
    expect(timelineIndex('CANCELLED')).toBe(-1);
  });
});
