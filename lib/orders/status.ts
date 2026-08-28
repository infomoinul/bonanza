import type { OrderStatus } from '@prisma/client';

/**
 * Order lifecycle. Transitions are validated server-side so a stale admin
 * tablet cannot move an order backwards or resurrect a cancelled one.
 */

export const ACTIVE_STATUSES: OrderStatus[] = [
  'NEW',
  'CONFIRMED',
  'PREPARING',
  'READY',
  'OUT_FOR_DELIVERY',
];

export const TERMINAL_STATUSES: OrderStatus[] = ['DELIVERED', 'CANCELLED'];

/** The linear progress the customer sees. */
export const CUSTOMER_TIMELINE: OrderStatus[] = [
  'NEW',
  'CONFIRMED',
  'PREPARING',
  'READY',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  NEW: 'Order Received',
  CONFIRMED: 'Confirmed',
  PREPARING: 'Preparing',
  READY: 'Ready',
  OUT_FOR_DELIVERY: 'Out for Delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

export const STATUS_ADMIN_LABEL: Record<OrderStatus, string> = {
  NEW: 'New',
  CONFIRMED: 'Confirmed',
  PREPARING: 'Preparing',
  READY: 'Ready',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

/** Tailwind classes per status — one place so admin and customer agree. */
export const STATUS_STYLE: Record<OrderStatus, string> = {
  NEW: 'bg-amber-100 text-amber-900 border-amber-300',
  CONFIRMED: 'bg-sky-100 text-sky-900 border-sky-300',
  PREPARING: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  READY: 'bg-violet-100 text-violet-900 border-violet-300',
  OUT_FOR_DELIVERY: 'bg-blue-100 text-blue-900 border-blue-300',
  DELIVERED: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  CANCELLED: 'bg-rose-100 text-rose-900 border-rose-300',
};

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  NEW: ['CONFIRMED', 'PREPARING', 'CANCELLED'],
  CONFIRMED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['READY', 'CANCELLED'],
  READY: ['OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'CANCELLED'],
  DELIVERED: [],
  CANCELLED: [],
};

export function allowedNextStatuses(current: OrderStatus): OrderStatus[] {
  return ALLOWED_TRANSITIONS[current];
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function isActive(status: OrderStatus): boolean {
  return ACTIVE_STATUSES.includes(status);
}

/** 0-based index in the customer timeline; -1 for cancelled. */
export function timelineIndex(status: OrderStatus): number {
  return CUSTOMER_TIMELINE.indexOf(status);
}
