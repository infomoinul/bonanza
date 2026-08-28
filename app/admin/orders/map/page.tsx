import { ActiveOrdersMap } from '@/components/admin/ActiveOrdersMap';
import { getActiveOrders } from '@/lib/orders/queries';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Order map' };

export default async function AdminOrderMapPage() {
  const [orders, settings] = await Promise.all([getActiveOrders(), getSettings()]);

  return (
    <ActiveOrdersMap
      initialOrders={orders}
      restaurant={{
        name: settings.name,
        latitude: settings.latitude,
        longitude: settings.longitude,
      }}
      timezone={settings.timezone}
    />
  );
}
