import 'server-only';

import { prisma } from '@/lib/db/prisma';
import type { AddressView } from '@/types';

export async function getAddressesForUser(userId: string): Promise<AddressView[]> {
  const rows = await prisma.address.findMany({
    where: { userId },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
  });

  return rows.map((row) => ({
    id: row.id,
    label: row.label,
    building: row.building,
    apartment: row.apartment,
    street: row.street,
    area: row.area,
    city: row.city,
    directions: row.directions,
    latitude: row.latitude,
    longitude: row.longitude,
    formatted: row.formatted,
    isDefault: row.isDefault,
  }));
}
