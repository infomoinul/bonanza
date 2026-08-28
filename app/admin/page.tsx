import Link from 'next/link';
import { OnlineOrderingToggle } from '@/components/admin/OnlineOrderingToggle';
import { getSettings, getStoreStatus } from '@/lib/settings';
import {
  getDashboardStats,
  getPopularItems,
  getRecentOrders,
  getUnavailableItems,
} from '@/lib/admin/dashboard';
import { formatDateTime } from '@/lib/format';
import { formatMoney } from '@/lib/money';
import { STATUS_ADMIN_LABEL, STATUS_STYLE } from '@/lib/orders/status';
import { formatTime12h } from '@/lib/hours';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Dashboard' };

function StatCard({
  label,
  value,
  href,
  tone = 'default',
}: {
  label: string;
  value: string;
  href?: string;
  tone?: 'default' | 'alert' | 'good';
}) {
  const toneClass =
    tone === 'alert'
      ? 'border-amber-300 bg-amber-50'
      : tone === 'good'
        ? 'border-emerald-300 bg-emerald-50'
        : 'border-ink-200 bg-white';

  const body = (
    <div className={`rounded-xl border p-4 shadow-sm ${toneClass}`}>
      <p className="text-sm text-ink-600">{label}</p>
      <p className="mt-1 text-3xl font-extrabold tabular-nums text-ink-900">{value}</p>
    </div>
  );

  return href ? (
    <Link href={href} className="block transition hover:opacity-90">
      {body}
    </Link>
  ) : (
    body
  );
}

export default async function AdminDashboardPage() {
  const settings = await getSettings();
  const [status, stats, recent, popular, unavailable] = await Promise.all([
    getStoreStatus(),
    getDashboardStats(settings.timezone),
    getRecentOrders(),
    getPopularItems(),
    getUnavailableItems(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink-900">Dashboard</h1>
          <p className="text-sm text-ink-600">
            {status.openState.isOpen ? 'Open' : 'Closed'} ·{' '}
            {formatTime12h(settings.openingTime)}–
            {formatTime12h(settings.closingTime)} ({settings.timezone})
          </p>
        </div>
        <OnlineOrderingToggle enabled={settings.onlineOrderingEnabled} />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard
          label="New orders"
          value={String(stats.newOrders)}
          href="/admin/orders/active"
          tone={stats.newOrders > 0 ? 'alert' : 'default'}
        />
        <StatCard
          label="Active orders"
          value={String(stats.activeOrders)}
          href="/admin/orders/active"
        />
        <StatCard label="Orders today" value={String(stats.ordersToday)} />
        <StatCard
          label="Revenue today"
          value={formatMoney(stats.revenueToday, settings.currency)}
          tone="good"
        />
        <StatCard label="Delivered today" value={String(stats.deliveredToday)} />
        <StatCard label="Cancelled today" value={String(stats.cancelledToday)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card p-4 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold">Recent orders</h2>
            <Link href="/admin/orders" className="text-sm text-brand-700 hover:underline">
              View all
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="py-6 text-center text-ink-500">No orders yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-ink-200 text-left text-xs uppercase text-ink-500">
                    <th className="py-2 pr-2">Order</th>
                    <th className="py-2 px-2">Customer</th>
                    <th className="py-2 px-2">Placed</th>
                    <th className="py-2 px-2">Status</th>
                    <th className="py-2 pl-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((order) => (
                    <tr key={order.id} className="border-b border-ink-100">
                      <td className="py-2 pr-2 font-semibold">{order.orderNumber}</td>
                      <td className="py-2 px-2">{order.customerName}</td>
                      <td className="py-2 px-2 text-ink-500">
                        {formatDateTime(order.placedAt, settings.timezone)}
                      </td>
                      <td className="py-2 px-2">
                        <span className={`badge ${STATUS_STYLE[order.status]}`}>
                          {STATUS_ADMIN_LABEL[order.status]}
                        </span>
                      </td>
                      <td className="py-2 pl-2 text-right font-semibold tabular-nums">
                        {formatMoney(order.grandTotal, order.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="space-y-4">
          <section className="card p-4">
            <h2 className="mb-3 text-lg font-bold">Popular items (30 days)</h2>
            {popular.length === 0 ? (
              <p className="text-sm text-ink-500">Not enough data yet.</p>
            ) : (
              <ol className="space-y-2 text-sm">
                {popular.map((item) => (
                  <li key={item.itemNumber} className="flex justify-between gap-2">
                    <span className="truncate">
                      #{item.itemNumber} {item.name}
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums">
                      {item.quantity}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="card p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold">Unavailable items</h2>
              <Link
                href="/admin/menu"
                className="text-sm text-brand-700 hover:underline"
              >
                Manage
              </Link>
            </div>
            {unavailable.length === 0 ? (
              <p className="text-sm text-ink-500">Everything is available.</p>
            ) : (
              <ul className="space-y-1.5 text-sm">
                {unavailable.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2">
                    <span className="truncate">
                      #{item.itemNumber} {item.name}
                    </span>
                    {item.needsReview ? (
                      <span className="badge shrink-0 border-amber-300 bg-amber-50 text-amber-800">
                        Review
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
            {stats.itemsNeedingReview > 0 ? (
              <p className="mt-3 rounded bg-amber-50 px-3 py-2 text-xs text-amber-900">
                {stats.itemsNeedingReview} item(s) were flagged during the menu
                import. See <code>menu-import-report.md</code>.
              </p>
            ) : null}
          </section>
        </div>
      </div>
    </div>
  );
}
