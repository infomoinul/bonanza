import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { OrderTracker } from '@/components/orders/OrderTracker';
import { CancelOrderButton } from '@/components/orders/CancelOrderButton';
import {
  OrderAddressBlock,
  OrderItemsTable,
  OrderTotalsList,
} from '@/components/orders/OrderSummaryCard';
import { requireUser } from '@/lib/auth/guards';
import { getOrderForCustomer } from '@/lib/orders/queries';
import { formatClock, formatDateTime, googleMapsDirectionsUrl } from '@/lib/format';
import { STATUS_LABEL, STATUS_STYLE } from '@/lib/orders/status';

export const metadata: Metadata = { title: 'Order tracking' };
export const dynamic = 'force-dynamic';

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;
  const user = await requireUser(`/orders/${orderNumber}`);
  const order = await getOrderForCustomer(orderNumber, user.id);

  if (!order) notFound();

  return (
    <div className="mx-auto max-w-3xl py-6">
      <nav className="mb-2 text-sm">
        <Link href="/orders" className="text-brand-700 hover:underline">
          ← All orders
        </Link>
      </nav>

      <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink-900">
            {order.orderNumber}
          </h1>
          <p className="text-sm text-ink-500">
            Placed {formatDateTime(order.placedAt)}
          </p>
        </div>
        <span className={`badge ${STATUS_STYLE[order.status]}`}>
          {STATUS_LABEL[order.status]}
        </span>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-4 text-lg font-bold">Progress</h2>
          <OrderTracker
            orderNumber={order.orderNumber}
            initialStatus={order.status}
          />
          {order.estimatedDeliveryAt && order.status !== 'CANCELLED' ? (
            <p className="mt-4 text-sm text-ink-600">
              Estimated arrival around{' '}
              <span className="font-semibold text-ink-900">
                {formatClock(order.estimatedDeliveryAt)}
              </span>
            </p>
          ) : null}
          {order.status === 'NEW' ? (
            <div className="mt-4">
              <CancelOrderButton orderNumber={order.orderNumber} />
            </div>
          ) : null}
        </section>

        <section className="card p-5">
          <h2 className="mb-3 text-lg font-bold">Delivering to</h2>
          <OrderAddressBlock order={order} />
          <p className="mt-3 text-sm text-ink-600">
            {order.customerName} · {order.customerPhone}
          </p>
          <a
            className="btn-secondary mt-3 text-sm"
            href={googleMapsDirectionsUrl(
              order.address.latitude,
              order.address.longitude,
            )}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open in Google Maps
          </a>
        </section>
      </div>

      <section className="card mt-4 p-5">
        <h2 className="mb-3 text-lg font-bold">Your order</h2>
        <OrderItemsTable order={order} />
        {order.customerNote ? (
          <p className="mt-3 rounded bg-amber-50 px-3 py-2 text-sm text-amber-900">
            Note for the restaurant: {order.customerNote}
          </p>
        ) : null}
        <div className="mt-4 border-t border-ink-200 pt-4">
          <OrderTotalsList order={order} />
        </div>
        <p className="mt-3 text-sm text-ink-600">
          Payment:{' '}
          {order.paymentMethod === 'CASH_ON_DELIVERY'
            ? 'Cash on Delivery'
            : 'Card'}{' '}
          · {order.paymentStatus === 'PAID' ? 'Paid' : 'Pending'}
        </p>
      </section>
    </div>
  );
}
