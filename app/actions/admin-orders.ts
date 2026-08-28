'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db/prisma';
import { assertAdmin } from '@/lib/auth/guards';
import { canTransition, STATUS_ADMIN_LABEL } from '@/lib/orders/status';
import {
  fieldErrors,
  formValue,
  orderStatusSchema,
  paymentStatusSchema,
} from '@/lib/validation/schemas';
import { actionError, actionSuccess, type ActionState } from '@/types';

export async function updateOrderStatusAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await assertAdmin();

  const parsed = orderStatusSchema.safeParse({
    orderId: formValue(formData, 'orderId'),
    status: formValue(formData, 'status'),
    note: formValue(formData, 'note'),
  });
  if (!parsed.success) {
    return actionError('Could not update that order.', fieldErrors(parsed.error));
  }
  const { orderId, status, note } = parsed.data;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, orderNumber: true, status: true },
  });
  if (!order) return actionError('Order not found.');

  if (order.status === status) {
    return actionSuccess(`Order ${order.orderNumber} is already ${STATUS_ADMIN_LABEL[status]}.`);
  }

  // Server-side transition check: a stale tablet cannot move an order
  // backwards or reopen a delivered/cancelled one.
  if (!canTransition(order.status, status)) {
    return actionError(
      `Cannot move ${order.orderNumber} from ${STATUS_ADMIN_LABEL[order.status]} to ${STATUS_ADMIN_LABEL[status]}.`,
    );
  }

  const now = new Date();
  await prisma.$transaction([
    prisma.order.update({
      where: { id: order.id },
      data: {
        status,
        confirmedAt: status === 'CONFIRMED' ? now : undefined,
        deliveredAt: status === 'DELIVERED' ? now : undefined,
        cancelledAt: status === 'CANCELLED' ? now : undefined,
        cancelReason: status === 'CANCELLED' ? (note || 'Cancelled by restaurant') : undefined,
        // Cash is collected at the door.
        paymentStatus: status === 'DELIVERED' ? 'PAID' : undefined,
      },
    }),
    prisma.orderStatusEvent.create({
      data: {
        orderId: order.id,
        from: order.status,
        to: status,
        note: note || null,
        changedById: admin.id,
      },
    }),
  ]);

  revalidatePath('/admin/orders/active');
  revalidatePath('/admin/orders');
  revalidatePath('/admin');
  revalidatePath(`/orders/${order.orderNumber}`);

  return actionSuccess(
    `${order.orderNumber} → ${STATUS_ADMIN_LABEL[status]}.`,
  );
}

export async function updatePaymentStatusAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await assertAdmin();

  const parsed = paymentStatusSchema.safeParse({
    orderId: formValue(formData, 'orderId'),
    paymentStatus: formValue(formData, 'paymentStatus'),
  });
  if (!parsed.success) return actionError('Could not update the payment status.');

  const order = await prisma.order.update({
    where: { id: parsed.data.orderId },
    data: { paymentStatus: parsed.data.paymentStatus },
    select: { orderNumber: true, paymentStatus: true },
  });

  revalidatePath('/admin/orders/active');
  revalidatePath('/admin/orders');
  return actionSuccess(
    `${order.orderNumber} payment marked ${order.paymentStatus.toLowerCase()}.`,
  );
}
