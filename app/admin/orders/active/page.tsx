import { ActiveOrdersBoard } from '@/components/admin/ActiveOrdersBoard';
import { getActiveOrders } from '@/lib/orders/queries';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Active orders' };

export default async function ActiveOrdersPage() {
  const [orders, settings] = await Promise.all([getActiveOrders(), getSettings()]);

  return (
    <ActiveOrdersBoard initialOrders={orders} timezone={settings.timezone} />
  );
}
