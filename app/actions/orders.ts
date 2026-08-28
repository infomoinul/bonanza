'use server';

import { revalidatePath } from 'next/cache';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db/prisma';
import { assertUser } from '@/lib/auth/guards';
import {
  checkRateLimit,
  clientKey,
  rateLimitMessage,
  RATE_LIMITS,
} from '@/lib/auth/rate-limit';
import { getStoreStatus } from '@/lib/settings';
import { calculateTotals, meetsMinimumOrder } from '@/lib/orders/totals';
import { nextOrderNumber } from '@/lib/orders/number';
import { formatMoney, multiply, toNumber } from '@/lib/money';
import {
  fieldErrors,
  formValue,
  placeOrderSchema,
} from '@/lib/validation/schemas';
import { actionError, actionSuccess, type ActionState } from '@/types';

/**
 * Places an order.
 *
 * Nothing from the browser is trusted:
 *   • prices come from the database, not the basket
 *   • availability is re-checked
 *   • the delivery fee, VAT rate and minimum order come from settings
 *   • the address must belong to the signed-in customer
 *   • the address is copied onto the order as an immutable snapshot
 */
export async function placeOrderAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await assertUser();

  const limit = await checkRateLimit(RATE_LIMITS.placeOrder, user.id);
  if (!limit.allowed) return actionError(rateLimitMessage(limit));

  let payload: unknown;
  try {
    payload = JSON.parse(formValue(formData, 'payload') || '{}');
  } catch {
    return actionError('We could not read your basket. Please try again.');
  }

  const parsed = placeOrderSchema.safeParse(payload);
  if (!parsed.success) {
    return actionError(
      'Please check your basket and delivery address.',
      fieldErrors(parsed.error),
    );
  }
  const input = parsed.data;

  // ---- Restaurant must be accepting orders --------------------------------
  const status = await getStoreStatus();
  if (!status.accepting) {
    return actionError(status.reason ?? 'We are not accepting orders right now.');
  }
  const settings = status.settings;

  // ---- Address must belong to this customer -------------------------------
  const address = await prisma.address.findFirst({
    where: { id: input.addressId, userId: user.id },
  });
  if (!address) {
    return actionError('Please choose a delivery address.', {
      addressId: 'Select one of your saved addresses.',
    });
  }

  // ---- Re-price every line from the database -------------------------------
  const menuItems = await prisma.menuItem.findMany({
    where: { id: { in: input.lines.map((line) => line.menuItemId) } },
    include: { variants: true },
  });
  const itemsById = new Map(menuItems.map((item) => [item.id, item]));

  const unavailable: string[] = [];
  const priced = input.lines.map((line) => {
    const item = itemsById.get(line.menuItemId);
    if (!item) {
      unavailable.push('An item in your basket is no longer on the menu');
      return null;
    }
    if (!item.available) {
      unavailable.push(`${item.name} is currently unavailable`);
      return null;
    }

    const variant = line.variantId
      ? item.variants.find((candidate) => candidate.id === line.variantId)
      : undefined;
    if (line.variantId && (!variant || !variant.active)) {
      unavailable.push(`The selected size for ${item.name} is no longer available`);
      return null;
    }

    const unitPrice = toNumber(variant ? variant.price : item.price);
    if (unitPrice <= 0) {
      unavailable.push(`${item.name} has no price set`);
      return null;
    }

    return {
      menuItemId: item.id,
      variantId: variant ? variant.id : null,
      itemNumber: item.itemNumber,
      name: item.name,
      nameBn: item.nameBn,
      variantName: variant ? variant.name : null,
      unitPrice,
      quantity: line.quantity,
      lineTotal: multiply(unitPrice, line.quantity),
      note: line.note ? line.note.trim() : null,
    };
  });

  if (unavailable.length > 0) {
    return actionError(
      `${unavailable[0]}. Please update your basket and try again.`,
    );
  }

  const lines = priced.filter(
    (line): line is NonNullable<(typeof priced)[number]> => line !== null,
  );
  if (lines.length === 0) return actionError('Your basket is empty.');

  // ---- Totals --------------------------------------------------------------
  const totals = calculateTotals({
    lines,
    deliveryFee: settings.deliveryFee,
    vatEnabled: settings.vatEnabled,
    vatRate: settings.vatRate,
  });

  if (!meetsMinimumOrder(totals.subtotal, settings.minimumOrder)) {
    return actionError(
      `The minimum order is ${formatMoney(settings.minimumOrder, settings.currency)}. ` +
        `Your basket is ${formatMoney(totals.subtotal, settings.currency)}.`,
    );
  }

  if (input.paymentMethod === 'CARD') {
    return actionError(
      'Card payment is not switched on yet. Please choose Cash on Delivery.',
      { paymentMethod: 'Card payment is coming soon.' },
    );
  }

  // ---- Create ---------------------------------------------------------------
  const now = new Date();
  const orderNumber = await nextOrderNumber(settings.timezone, now);
  const estimatedDeliveryAt = new Date(
    now.getTime() + settings.estimatedDeliveryMins * 60 * 1000,
  );

  try {
    await prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          orderNumber,
          userId: user.id,
          customerName: user.fullName,
          customerPhone: user.phone,
          customerEmail: user.email,

          addressId: address.id,
          addrLabel: address.label,
          addrBuilding: address.building,
          addrApartment: address.apartment,
          addrStreet: address.street,
          addrArea: address.area,
          addrCity: address.city,
          addrDirections: address.directions,
          addrFormatted: address.formatted,
          latitude: address.latitude,
          longitude: address.longitude,

          subtotal: new Prisma.Decimal(totals.subtotal.toFixed(2)),
          deliveryFee: new Prisma.Decimal(totals.deliveryFee.toFixed(2)),
          vatRate: new Prisma.Decimal(totals.vatRate.toFixed(4)),
          vatAmount: new Prisma.Decimal(totals.vatAmount.toFixed(2)),
          discount: new Prisma.Decimal(totals.discount.toFixed(2)),
          grandTotal: new Prisma.Decimal(totals.grandTotal.toFixed(2)),
          currency: settings.currency,

          paymentMethod: 'CASH_ON_DELIVERY',
          paymentStatus: 'PENDING',
          status: 'NEW',
          customerNote: input.customerNote ? input.customerNote.trim() : null,
          estimatedDeliveryMins: settings.estimatedDeliveryMins,
          estimatedDeliveryAt,
          placedAt: now,
          items: {
            create: lines.map((line) => ({
              menuItemId: line.menuItemId,
              variantId: line.variantId,
              itemNumber: line.itemNumber,
              name: line.name,
              nameBn: line.nameBn,
              variantName: line.variantName,
              unitPrice: new Prisma.Decimal(line.unitPrice.toFixed(2)),
              quantity: line.quantity,
              lineTotal: new Prisma.Decimal(line.lineTotal.toFixed(2)),
              note: line.note,
            })),
          },
        },
        select: { id: true },
      });

      await tx.orderStatusEvent.create({
        data: {
          orderId: order.id,
          from: null,
          to: 'NEW',
          note: 'Order placed by customer',
          changedById: user.id,
        },
      });
    });
  } catch (cause) {
    console.error('Failed to create order', cause);
    return actionError(
      'Something went wrong while placing your order. Nothing was charged — please try again.',
    );
  }

  revalidatePath('/orders');
  revalidatePath('/admin/orders/active');

  return {
    ...actionSuccess('Order placed.'),
    redirectTo: `/orders/${orderNumber}`,
  };
}

/** Customer-initiated cancellation, only while the order is still NEW. */
export async function cancelOrderAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await assertUser();
  const orderNumber = formValue(formData, 'orderNumber');

  const order = await prisma.order.findFirst({
    where: { orderNumber, userId: user.id },
    select: { id: true, status: true },
  });
  if (!order) return actionError('Order not found.');

  if (order.status !== 'NEW') {
    return actionError(
      'This order is already being prepared. Please call the restaurant to cancel.',
    );
  }

  await prisma.$transaction([
    prisma.order.update({
      where: { id: order.id },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
        cancelReason: 'Cancelled by customer',
      },
    }),
    prisma.orderStatusEvent.create({
      data: {
        orderId: order.id,
        from: order.status,
        to: 'CANCELLED',
        note: 'Cancelled by customer',
        changedById: user.id,
      },
    }),
  ]);

  revalidatePath(`/orders/${orderNumber}`);
  revalidatePath('/admin/orders/active');
  return actionSuccess('Your order has been cancelled.');
}
