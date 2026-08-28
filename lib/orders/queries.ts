import 'server-only';

import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db/prisma';
import { toNumber } from '@/lib/money';
import { ACTIVE_STATUSES } from './status';
import type { OrderView } from '@/types';

const orderInclude = {
  items: { orderBy: { id: 'asc' as const } },
} satisfies Prisma.OrderInclude;

type OrderRow = Prisma.OrderGetPayload<{ include: typeof orderInclude }>;

export function toOrderView(row: OrderRow): OrderView {
  return {
    id: row.id,
    orderNumber: row.orderNumber,
    status: row.status,
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    customerEmail: row.customerEmail,
    address: {
      label: row.addrLabel,
      building: row.addrBuilding,
      apartment: row.addrApartment,
      street: row.addrStreet,
      area: row.addrArea,
      city: row.addrCity,
      directions: row.addrDirections,
      formatted: row.addrFormatted,
      latitude: row.latitude,
      longitude: row.longitude,
    },
    items: row.items.map((item) => ({
      id: item.id,
      itemNumber: item.itemNumber,
      name: item.name,
      nameBn: item.nameBn,
      variantName: item.variantName,
      unitPrice: toNumber(item.unitPrice),
      quantity: item.quantity,
      lineTotal: toNumber(item.lineTotal),
      note: item.note,
    })),
    subtotal: toNumber(row.subtotal),
    deliveryFee: toNumber(row.deliveryFee),
    vatRate: toNumber(row.vatRate),
    vatAmount: toNumber(row.vatAmount),
    discount: toNumber(row.discount),
    grandTotal: toNumber(row.grandTotal),
    currency: row.currency,
    paymentMethod: row.paymentMethod,
    paymentStatus: row.paymentStatus,
    customerNote: row.customerNote,
    estimatedDeliveryMins: row.estimatedDeliveryMins,
    placedAt: row.placedAt.toISOString(),
    estimatedDeliveryAt: row.estimatedDeliveryAt
      ? row.estimatedDeliveryAt.toISOString()
      : null,
    deliveredAt: row.deliveredAt ? row.deliveredAt.toISOString() : null,
    cancelledAt: row.cancelledAt ? row.cancelledAt.toISOString() : null,
    cancelReason: row.cancelReason,
  };
}

export async function getOrderForCustomer(
  orderNumber: string,
  userId: string,
): Promise<OrderView | null> {
  const row = await prisma.order.findFirst({
    where: { orderNumber, userId },
    include: orderInclude,
  });
  return row ? toOrderView(row) : null;
}

export async function getOrdersForCustomer(userId: string): Promise<OrderView[]> {
  const rows = await prisma.order.findMany({
    where: { userId },
    include: orderInclude,
    orderBy: { placedAt: 'desc' },
    take: 50,
  });
  return rows.map(toOrderView);
}

/** Admin: every order that is not delivered or cancelled. */
export async function getActiveOrders(): Promise<OrderView[]> {
  const rows = await prisma.order.findMany({
    where: { status: { in: ACTIVE_STATUSES } },
    include: orderInclude,
    orderBy: { placedAt: 'asc' },
  });
  return rows.map(toOrderView);
}

export async function getOrderById(id: string): Promise<OrderView | null> {
  const row = await prisma.order.findUnique({ where: { id }, include: orderInclude });
  return row ? toOrderView(row) : null;
}

export interface OrderHistoryFilters {
  status?: OrderView['status'];
  search?: string;
  take?: number;
}

export async function getOrderHistory(
  filters: OrderHistoryFilters = {},
): Promise<OrderView[]> {
  const where: Prisma.OrderWhereInput = {};
  if (filters.status) where.status = filters.status;
  if (filters.search && filters.search.trim().length > 0) {
    const search = filters.search.trim();
    where.OR = [
      { orderNumber: { contains: search, mode: 'insensitive' } },
      { customerName: { contains: search, mode: 'insensitive' } },
      { customerPhone: { contains: search } },
    ];
  }

  const rows = await prisma.order.findMany({
    where,
    include: orderInclude,
    orderBy: { placedAt: 'desc' },
    take: filters.take ?? 100,
  });
  return rows.map(toOrderView);
}
