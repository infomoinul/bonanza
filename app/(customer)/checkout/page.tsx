import type { Metadata } from 'next';
import { CheckoutFlow } from '@/components/checkout/CheckoutFlow';
import { requireUser } from '@/lib/auth/guards';
import { getAddressesForUser } from '@/lib/addresses/queries';
import { getStoreStatus } from '@/lib/settings';

export const metadata: Metadata = { title: 'Checkout' };
export const dynamic = 'force-dynamic';

export default async function CheckoutPage() {
  const user = await requireUser('/checkout');
  const [addresses, status] = await Promise.all([
    getAddressesForUser(user.id),
    getStoreStatus(),
  ]);
  const { settings, accepting, reason } = status;

  return (
    <div className="py-6">
      <h1 className="mb-1 text-2xl font-extrabold text-ink-900">Checkout</h1>
      <p className="mb-6 text-sm text-ink-600">
        Delivering to {user.fullName} · {user.phone}
      </p>

      <CheckoutFlow
        addresses={addresses}
        fees={{
          deliveryFee: settings.deliveryFee,
          vatEnabled: settings.vatEnabled,
          vatRate: settings.vatRate,
          minimumOrder: settings.minimumOrder,
          currency: settings.currency,
        }}
        orderingEnabled={accepting}
        closedReason={reason}
        estimatedMinutes={settings.estimatedDeliveryMins}
      />
    </div>
  );
}
