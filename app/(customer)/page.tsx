import { MenuBrowser } from '@/components/menu/MenuBrowser';
import { getMenu } from '@/lib/menu/queries';
import { getStoreStatus } from '@/lib/settings';
import { formatTime12h } from '@/lib/hours';
import { formatMoney } from '@/lib/money';

export const dynamic = 'force-dynamic';

export default async function MenuPage() {
  const [categories, status] = await Promise.all([getMenu(), getStoreStatus()]);
  const { settings, accepting, openState } = status;

  return (
    <div>
      <section className="mb-4 rounded-xl bg-gradient-to-r from-brand-600 to-brand-700 px-5 py-6 text-white">
        <h1 className="text-2xl font-extrabold sm:text-3xl">
          Order from {settings.name}
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-brand-50 sm:text-base">
          Snacks, Biryani, Bengali, Asian, African, Thai &amp; Chinese, breads and
          fresh juices — delivered across the UAE.
        </p>
        <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <div className="flex gap-1.5">
            <dt className="text-brand-100">Status:</dt>
            <dd className="font-semibold">
              {openState.isOpen ? 'Open now' : 'Closed'}
            </dd>
          </div>
          <div className="flex gap-1.5">
            <dt className="text-brand-100">Hours:</dt>
            <dd className="font-semibold">
              {formatTime12h(settings.openingTime)}–
              {formatTime12h(settings.closingTime)}
            </dd>
          </div>
          <div className="flex gap-1.5">
            <dt className="text-brand-100">Delivery:</dt>
            <dd className="font-semibold">
              {settings.deliveryFee > 0
                ? formatMoney(settings.deliveryFee, settings.currency)
                : 'Free'}
            </dd>
          </div>
          {settings.minimumOrder > 0 ? (
            <div className="flex gap-1.5">
              <dt className="text-brand-100">Minimum order:</dt>
              <dd className="font-semibold">
                {formatMoney(settings.minimumOrder, settings.currency)}
              </dd>
            </div>
          ) : null}
        </dl>
      </section>

      <MenuBrowser categories={categories} orderingEnabled={accepting} />
    </div>
  );
}
