import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { getCurrentUser } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

/**
 * Lightweight status endpoint for the customer's live order tracker.
 * Returns only what the tracker renders, and only for the order's owner.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ orderNumber: string }> },
): Promise<NextResponse> {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 401 });
  }

  const { orderNumber } = await context.params;
  const order = await prisma.order.findFirst({
    where: { orderNumber, userId: user.id },
    select: {
      status: true,
      paymentStatus: true,
      estimatedDeliveryAt: true,
      updatedAt: true,
    },
  });

  if (!order) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  return NextResponse.json(
    {
      status: order.status,
      paymentStatus: order.paymentStatus,
      estimatedDeliveryAt: order.estimatedDeliveryAt?.toISOString() ?? null,
      updatedAt: order.updatedAt.toISOString(),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
