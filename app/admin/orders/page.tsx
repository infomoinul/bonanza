import Link from 'next/link';
import { getOrderHistory } from '@/lib/orders/queries';
import { getSettings } from '@/lib/settings';
import { formatDateTime } from '@/lib/format';
import { formatMoney } from '@/lib/money';
import { ORDER_STATUSES } from '@/lib/validation/schemas';
import { STATUS_ADMIN_LABEL, STATUS_STYLE } from '@/lib/orders/status';
import type { OrderStatus } from '@/types';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Order history' };

function isOrderStatus(value: string | undefined): value is OrderStatus {
  return (
    typeof value === 'string' && (ORDER_STATUSES as readonly string[]).includes(value)
  );
}

export default async function AdminOrderHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const params = await searchParams;
  const status = isOrderStatus(params.status) ? params.status : undefined;

  const [orders, settings] = await Promise.all([
    getOrderHistory({ status, search: params.q }),
    getSettings(),
  ]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-ink-900">Order history</h1>

      <form className="card flex flex-wrap items-end gap-3 p-4" method="get">
        <div className="min-w-[220px] flex-1">
          <label className="field-label" htmlFor="q">
            Search
          </label>
          <input
            id="q"
            name="q"
            className="field-input"
            placeholder="Order number, customer name or phone"
            defaultValue={params.q ?? ''}
          />
        </div>
        <div>
          <label className="field-label" htmlFor="status">
            Status
          </label>
          <select
            id="status"
            name="status"
            className="field-input"
            defaultValue={status ?? ''}
          >
            <option value="">All statuses</option>
            {ORDER_STATUSES.map((value) => (
              <option key={value} value={value}>
                {STATUS_ADMIN_LABEL[value]}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn-primary">
          Filter
        </button>
        <Link href="/admin/orders" className="btn-secondary">
          Clear
        </Link>
      </form>

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs uppercase text-ink-500">
              <th className="p-3">Order</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Placed</th>
              <th className="p-3">Items</th>
              <th className="p-3">Payment</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-ink-500">
                  No orders match this filter.
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr key={order.id} className="border-b border-ink-100 align-top">
                  <td className="p-3 font-semibold">{order.orderNumber}</td>
                  <td className="p-3">
                    {order.customerName}
                    <span className="block text-xs text-ink-500">
                      {order.customerPhone}
                    </span>
                  </td>
                  <td className="p-3 text-ink-600">
                    {formatDateTime(order.placedAt, settings.timezone)}
                  </td>
                  <td className="p-3 text-ink-600">
                    {order.items.reduce((total, item) => total + item.quantity, 0)}
                  </td>
                  <td className="p-3 text-ink-600">
                    {order.paymentMethod === 'CASH_ON_DELIVERY' ? 'COD' : 'Card'}
                    <span className="block text-xs">{order.paymentStatus}</span>
                  </td>
                  <td className="p-3">
                    <span className={`badge ${STATUS_STYLE[order.status]}`}>
                      {STATUS_ADMIN_LABEL[order.status]}
                    </span>
                  </td>
                  <td className="p-3 text-right font-semibold tabular-nums">
                    {formatMoney(order.grandTotal, order.currency)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-ink-500">
        Showing the {orders.length} most recent matching orders.
      </p>
    </div>
  );
}
