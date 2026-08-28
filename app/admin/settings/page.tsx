import { SettingsForm } from '@/components/admin/SettingsForm';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Settings' };

export default async function AdminSettingsPage() {
  const settings = await getSettings();

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold text-ink-900">Restaurant settings</h1>
        <p className="text-sm text-ink-600">
          These values drive the customer site: opening hours, delivery fee, VAT,
          minimum order and the Open / Closed badge.
        </p>
      </div>
      <SettingsForm settings={settings} />
    </div>
  );
}
