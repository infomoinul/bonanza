import 'server-only';

import { prisma } from '@/lib/db/prisma';
import { toNumber } from '@/lib/money';
import { ACTIVE_STATUSES } from '@/lib/orders/status';
import type { OrderStatus } from '@prisma/client';

/** Start of "today" in the restaurant's timezone, as a UTC Date. */
export function startOfLocalDay(timezone: string, now: Date = new Date()): Date {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(now);

    const get = (type: string): number =>
      Number(parts.find((part) => part.type === type)?.value ?? '0');

    const localMs = Date.UTC(
      get('year'),
      get('month') - 1,
      get('day'),
      get('hour') % 24,
      get('minute'),
      get('second'),
    );
    // offset = how far the zone is ahead of UTC at this instant
    const offset = localMs - now.getTime();
    const localMidnight = Date.UTC(get('year'), get('month') - 1, get('day'));
    return new Date(localMidnight - offset);
  } catch {
    const fallback = new Date(now);
    fallback.setUTCHours(0, 0, 0, 0);
    return fallback;
  }
}

export interface DashboardStats {
  newOrders: number;
  activeOrders: number;
  ordersToday: number;
  revenueToday: number;
  deliveredToday: number;
  cancelledToday: number;
  unavailableItems: number;
  itemsNeedingReview: number;
}

export async function getDashboardStats(timezone: string): Promise<DashboardStats> {
  const dayStart = startOfLocalDay(timezone);

  const [
    newOrders,
    activeOrders,
    ordersToday,
    deliveredToday,
    cancelledToday,
    revenue,
    unavailableItems,
    itemsNeedingReview,
  ] = await Promise.all([
    prisma.order.count({ where: { status: 'NEW' } }),
    prisma.order.count({ where: { status: { in: ACTIVE_STATUSES } } }),
    prisma.order.count({ where: { placedAt: { gte: dayStart } } }),
    prisma.order.count({
      where: { status: 'DELIVERED', placedAt: { gte: dayStart } },
    }),
    prisma.order.count({
      where: { status: 'CANCELLED', placedAt: { gte: dayStart } },
    }),
    prisma.order.aggregate({
      _sum: { grandTotal: true },
      where: {
        placedAt: { gte: dayStart },
        status: { not: 'CANCELLED' },
      },
    }),
    prisma.menuItem.count({ where: { available: false } }),
    prisma.menuItem.count({ where: { needsReview: true } }),
  ]);

  return {
    newOrders,
    activeOrders,
    ordersToday,
    revenueToday: toNumber(revenue._sum.grandTotal),
    deliveredToday,
    cancelledToday,
    unavailableItems,
    itemsNeedingReview,
  };
}

export interface PopularItem {
  itemNumber: number;
  name: string;
  quantity: number;
}

/** Best sellers over the last `days` days, by quantity ordered. */
export async function getPopularItems(days = 30, take = 8): Promise<PopularItem[]> {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const grouped = await prisma.orderItem.groupBy({
    by: ['itemNumber', 'name'],
    where: {
      order: { placedAt: { gte: since }, status: { not: 'CANCELLED' } },
    },
    _sum: { quantity: true },
    orderBy: { _sum: { quantity: 'desc' } },
    take,
  });

  return grouped.map((row) => ({
    itemNumber: row.itemNumber,
    name: row.name,
    quantity: row._sum.quantity ?? 0,
  }));
}

export interface RecentOrderRow {
  id: string;
  orderNumber: string;
  customerName: string;
  status: OrderStatus;
  grandTotal: number;
  currency: string;
  placedAt: string;
}

export async function getRecentOrders(take = 8): Promise<RecentOrderRow[]> {
  const rows = await prisma.order.findMany({
    orderBy: { placedAt: 'desc' },
    take,
    select: {
      id: true,
      orderNumber: true,
      customerName: true,
      status: true,
      grandTotal: true,
      currency: true,
      placedAt: true,
    },
  });

  return rows.map((row) => ({
    id: row.id,
    orderNumber: row.orderNumber,
    customerName: row.customerName,
    status: row.status,
    grandTotal: toNumber(row.grandTotal),
    currency: row.currency,
    placedAt: row.placedAt.toISOString(),
  }));
}

export async function getUnavailableItems(take = 20) {
  return prisma.menuItem.findMany({
    where: { available: false },
    orderBy: { itemNumber: 'asc' },
    take,
    select: { id: true, itemNumber: true, name: true, needsReview: true },
  });
}
