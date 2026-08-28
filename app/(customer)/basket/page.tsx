import type { Metadata } from 'next';
import { BasketView } from '@/components/cart/BasketView';
import { getStoreStatus } from '@/lib/settings';

export const metadata: Metadata = { title: 'Your basket' };
export const dynamic = 'force-dynamic';

export default async function BasketPage() {
  const { settings, accepting, reason } = await getStoreStatus();

  return (
    <div className="py-6">
      <h1 className="mb-6 text-2xl font-extrabold text-ink-900">Your basket</h1>
      <BasketView
        fees={{
          deliveryFee: settings.deliveryFee,
          vatEnabled: settings.vatEnabled,
          vatRate: settings.vatRate,
          minimumOrder: settings.minimumOrder,
          currency: settings.currency,
        }}
        orderingEnabled={accepting}
        closedReason={reason}
      />
    </div>
  );
}
