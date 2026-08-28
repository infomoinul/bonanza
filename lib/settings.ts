import 'server-only';

import { cache } from 'react';
import { prisma } from '@/lib/db/prisma';
import { toNumber } from '@/lib/money';
import { canAcceptOrders, type OpenState } from '@/lib/hours';
import type { RestaurantSettingsView } from '@/types';

export const SETTINGS_ID = 'singleton';

export type { RestaurantSettingsView };

/**
 * Reads the single settings row, creating it with sensible defaults the first
 * time. Memoised per request.
 */
export const getSettings = cache(async (): Promise<RestaurantSettingsView> => {
  const row = await prisma.restaurantSettings.upsert({
    where: { id: SETTINGS_ID },
    create: { id: SETTINGS_ID },
    update: {},
  });

  return {
    id: row.id,
    name: row.name,
    address: row.address,
    phone: row.phone,
    email: row.email,
    latitude: row.latitude,
    longitude: row.longitude,
    openingTime: row.openingTime,
    closingTime: row.closingTime,
    timezone: row.timezone,
    minimumOrder: toNumber(row.minimumOrder),
    deliveryFee: toNumber(row.deliveryFee),
    vatEnabled: row.vatEnabled,
    vatRate: toNumber(row.vatRate),
    estimatedDeliveryMins: row.estimatedDeliveryMins,
    onlineOrderingEnabled: row.onlineOrderingEnabled,
    currency: row.currency,
  };
});

export interface StoreStatus {
  accepting: boolean;
  reason: string | null;
  openState: OpenState;
  settings: RestaurantSettingsView;
}

export async function getStoreStatus(now: Date = new Date()): Promise<StoreStatus> {
  const settings = await getSettings();
  const { accepting, reason, openState } = canAcceptOrders(
    {
      openingTime: settings.openingTime,
      closingTime: settings.closingTime,
      timezone: settings.timezone,
    },
    settings.onlineOrderingEnabled,
    now,
  );
  return { accepting, reason, openState, settings };
}
