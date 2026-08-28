import type { Metadata } from 'next';
import Link from 'next/link';
import { ChangePasswordForm, ProfileForm } from '@/components/forms/AuthForms';
import { LogoutButton } from '@/components/account/LogoutButton';
import { requireUser } from '@/lib/auth/guards';
import { prisma } from '@/lib/db/prisma';
import { formatDateTime } from '@/lib/format';
import { formatMoney } from '@/lib/money';
import { STATUS_LABEL } from '@/lib/orders/status';

export const metadata: Metadata = { title: 'My account' };
export const dynamic = 'force-dynamic';

export default async function AccountPage() {
  const user = await requireUser('/account');

  const [addressCount, recentOrders] = await Promise.all([
    prisma.address.count({ where: { userId: user.id } }),
    prisma.order.findMany({
      where: { userId: user.id },
      orderBy: { placedAt: 'desc' },
      take: 3,
      select: {
        id: true,
        orderNumber: true,
        status: true,
        grandTotal: true,
        currency: true,
        placedAt: true,
      },
    }),
  ]);

  return (
    <div className="mx-auto max-w-3xl py-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink-900">My account</h1>
          <p className="text-sm text-ink-600">{user.email}</p>
        </div>
        <div className="flex gap-2">
          {user.role === 'ADMIN' ? (
            <Link href="/admin" className="btn-secondary">
              Admin dashboard
            </Link>
          ) : null}
          <LogoutButton />
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <Link href="/account/addresses" className="card p-4 hover:border-brand-400">
          <p className="text-sm text-ink-500">Saved addresses</p>
          <p className="mt-1 text-2xl font-bold">{addressCount}</p>
        </Link>
        <Link href="/orders" className="card p-4 hover:border-brand-400">
          <p className="text-sm text-ink-500">My orders</p>
          <p className="mt-1 text-2xl font-bold">View</p>
        </Link>
        <Link href="/" className="card p-4 hover:border-brand-400">
          <p className="text-sm text-ink-500">Ready to eat?</p>
          <p className="mt-1 text-2xl font-bold">Menu</p>
        </Link>
      </div>

      {recentOrders.length > 0 ? (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-bold text-ink-900">Recent orders</h2>
          <ul className="space-y-2">
            {recentOrders.map((order) => (
              <li key={order.id}>
                <Link
                  href={`/orders/${order.orderNumber}`}
                  className="card flex items-center justify-between p-4 hover:border-brand-400"
                >
                  <div>
                    <p className="font-semibold">{order.orderNumber}</p>
                    <p className="text-sm text-ink-500">
                      {formatDateTime(order.placedAt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">
                      {formatMoney(order.grandTotal, order.currency)}
                    </p>
                    <p className="text-sm text-ink-500">{STATUS_LABEL[order.status]}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-bold text-ink-900">Profile</h2>
        <div className="card p-5">
          <ProfileForm
            fullName={user.fullName}
            phone={user.phone}
            email={user.email}
          />
        </div>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-bold text-ink-900">Password</h2>
        <div className="card p-5">
          <ChangePasswordForm />
        </div>
      </section>
    </div>
  );
}
