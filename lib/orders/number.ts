import 'server-only';

import { prisma } from '@/lib/db/prisma';
import {
  buildOrderNumber,
  localDateStamp,
  orderNumberPrefix,
} from './order-number';

export { buildOrderNumber, localDateStamp };

/**
 * Allocates the next free order number for the restaurant's local day.
 *
 * A plain count would race under concurrent checkouts, so the highest existing
 * number is read and then the first free slot after it is confirmed. The
 * unique index on `orders.orderNumber` is the final backstop.
 */
export async function nextOrderNumber(
  timezone: string,
  now: Date = new Date(),
): Promise<string> {
  const stamp = localDateStamp(now, timezone);
  const prefix = orderNumberPrefix(stamp);

  const latest = await prisma.order.findFirst({
    where: { orderNumber: { startsWith: prefix } },
    orderBy: { orderNumber: 'desc' },
    select: { orderNumber: true },
  });

  let sequence = 1;
  if (latest) {
    const tail = Number(latest.orderNumber.slice(prefix.length));
    if (Number.isFinite(tail)) sequence = tail + 1;
  }

  for (let attempt = 0; attempt < 25; attempt += 1) {
    const candidate = buildOrderNumber(stamp, sequence + attempt);
    const clash = await prisma.order.findUnique({
      where: { orderNumber: candidate },
      select: { id: true },
    });
    if (!clash) return candidate;
  }

  throw new Error('Could not allocate an order number. Please try again.');
}
