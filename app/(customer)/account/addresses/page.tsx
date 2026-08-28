import type { Metadata } from 'next';
import Link from 'next/link';
import { AddressManager } from '@/components/account/AddressManager';
import { requireUser } from '@/lib/auth/guards';
import { getAddressesForUser } from '@/lib/addresses/queries';

export const metadata: Metadata = { title: 'Saved addresses' };
export const dynamic = 'force-dynamic';

export default async function AddressesPage() {
  const user = await requireUser('/account/addresses');
  const addresses = await getAddressesForUser(user.id);

  return (
    <div className="mx-auto max-w-3xl py-6">
      <nav className="mb-2 text-sm">
        <Link href="/account" className="text-brand-700 hover:underline">
          ← My account
        </Link>
      </nav>
      <h1 className="mb-1 text-2xl font-extrabold text-ink-900">Saved addresses</h1>
      <p className="mb-6 text-sm text-ink-600">
        Drop a pin so our driver reaches you quickly. You can save several
        addresses and pick one at checkout.
      </p>
      <AddressManager addresses={addresses} />
    </div>
  );
}
