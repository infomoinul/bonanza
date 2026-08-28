import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/guards';
import { getOrdersForCustomer } from '@/lib/orders/queries';
import { formatDateTime, pluralize } from '@/lib/format';
import { formatMoney } from '@/lib/money';
import { STATUS_LABEL, STATUS_STYLE } from '@/lib/orders/status';

export const metadata: Metadata = { title: 'My orders' };
export const dynamic = 'force-dynamic';

export default async function OrdersPage() {
  const user = await requireUser('/orders');
  const orders = await getOrdersForCustomer(user.id);

  return (
    <div className="mx-auto max-w-3xl py-6">
      <h1 className="mb-6 text-2xl font-extrabold text-ink-900">My orders</h1>

      {orders.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="font-semibold text-ink-800">You have not ordered yet.</p>
          <Link href="/" className="btn-primary mt-4">
            Browse the menu
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {orders.map((order) => (
            <li key={order.id}>
              <Link
                href={`/orders/${order.orderNumber}`}
                className="card block p-4 hover:border-brand-400"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-ink-900">{order.orderNumber}</p>
                    <p className="text-sm text-ink-500">
                      {formatDateTime(order.placedAt)}
                    </p>
                  </div>
                  <span className={`badge ${STATUS_STYLE[order.status]}`}>
                    {STATUS_LABEL[order.status]}
                  </span>
                </div>
                <p className="mt-2 text-sm text-ink-600">
                  {order.items.length}{' '}
                  {pluralize(order.items.length, 'item')} ·{' '}
                  <span className="font-semibold text-ink-900">
                    {formatMoney(order.grandTotal, order.currency)}
                  </span>
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
