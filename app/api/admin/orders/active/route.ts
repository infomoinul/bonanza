import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { getActiveOrders } from '@/lib/orders/queries';

export const dynamic = 'force-dynamic';

/**
 * Feed for the admin Active Orders board and the Active Order Map.
 * Authorization is checked here, server-side, on every request.
 */
export async function GET(): Promise<NextResponse> {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Not authorized' }, { status: 401 });
  }

  const orders = await getActiveOrders();

  return NextResponse.json(
    { orders, fetchedAt: new Date().toISOString() },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
