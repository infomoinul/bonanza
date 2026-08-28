'use server';

import { revalidatePath } from 'next/cache';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db/prisma';
import { assertAdmin } from '@/lib/auth/guards';
import { SETTINGS_ID } from '@/lib/settings';
import {
  fieldErrors,
  formChecked,
  formValue,
  settingsSchema,
} from '@/lib/validation/schemas';
import { actionError, actionSuccess, type ActionState } from '@/types';

export async function updateSettingsAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await assertAdmin();

  const parsed = settingsSchema.safeParse({
    name: formValue(formData, 'name'),
    address: formValue(formData, 'address'),
    phone: formValue(formData, 'phone'),
    email: formValue(formData, 'email'),
    latitude: formValue(formData, 'latitude'),
    longitude: formValue(formData, 'longitude'),
    openingTime: formValue(formData, 'openingTime'),
    closingTime: formValue(formData, 'closingTime'),
    minimumOrder: formValue(formData, 'minimumOrder'),
    deliveryFee: formValue(formData, 'deliveryFee'),
    vatEnabled: formChecked(formData, 'vatEnabled'),
    vatRate: formValue(formData, 'vatRate'),
    estimatedDeliveryMins: formValue(formData, 'estimatedDeliveryMins'),
    onlineOrderingEnabled: formChecked(formData, 'onlineOrderingEnabled'),
    currency: formValue(formData, 'currency') || 'AED',
  });

  if (!parsed.success) {
    return actionError('Please fix the highlighted fields.', fieldErrors(parsed.error));
  }
  const input = parsed.data;

  await prisma.restaurantSettings.upsert({
    where: { id: SETTINGS_ID },
    create: {
      id: SETTINGS_ID,
      ...toRow(input),
    },
    update: toRow(input),
  });

  revalidatePath('/admin/settings');
  revalidatePath('/');
  return actionSuccess('Settings saved.');
}

function toRow(input: ReturnType<typeof settingsSchema.parse>) {
  return {
    name: input.name,
    address: input.address,
    phone: input.phone,
    email: input.email,
    latitude: input.latitude,
    longitude: input.longitude,
    openingTime: input.openingTime,
    closingTime: input.closingTime,
    minimumOrder: new Prisma.Decimal(input.minimumOrder.toFixed(2)),
    deliveryFee: new Prisma.Decimal(input.deliveryFee.toFixed(2)),
    vatEnabled: input.vatEnabled,
    vatRate: new Prisma.Decimal(input.vatRate.toFixed(4)),
    estimatedDeliveryMins: input.estimatedDeliveryMins,
    onlineOrderingEnabled: input.onlineOrderingEnabled,
    currency: input.currency,
  };
}

/** The big "Accept Online Orders" switch on the dashboard. */
export async function toggleOnlineOrderingAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await assertAdmin();
  const enabled = formValue(formData, 'enabled') === 'true';

  await prisma.restaurantSettings.upsert({
    where: { id: SETTINGS_ID },
    create: { id: SETTINGS_ID, onlineOrderingEnabled: enabled },
    update: { onlineOrderingEnabled: enabled },
  });

  revalidatePath('/admin');
  revalidatePath('/admin/settings');
  revalidatePath('/');
  return actionSuccess(
    enabled
      ? 'Online ordering is ON — customers can place orders.'
      : 'Online ordering is OFF — customers can browse but not order.',
  );
}
