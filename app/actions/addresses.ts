'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db/prisma';
import { assertUser } from '@/lib/auth/guards';
import {
  addressSchema,
  fieldErrors,
  formChecked,
  formValue,
} from '@/lib/validation/schemas';
import { actionError, actionSuccess, type ActionState } from '@/types';

const MAX_ADDRESSES = 15;

function readAddressForm(formData: FormData) {
  return {
    id: formValue(formData, 'id') || undefined,
    label: formValue(formData, 'label'),
    building: formValue(formData, 'building'),
    apartment: formValue(formData, 'apartment'),
    street: formValue(formData, 'street'),
    area: formValue(formData, 'area'),
    city: formValue(formData, 'city'),
    directions: formValue(formData, 'directions'),
    latitude: formValue(formData, 'latitude'),
    longitude: formValue(formData, 'longitude'),
    placeId: formValue(formData, 'placeId'),
    formatted: formValue(formData, 'formatted'),
    isDefault: formChecked(formData, 'isDefault'),
  };
}

export async function saveAddressAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await assertUser();
  const parsed = addressSchema.safeParse(readAddressForm(formData));

  if (!parsed.success) {
    return actionError('Please fix the highlighted fields.', fieldErrors(parsed.error));
  }
  const input = parsed.data;

  if (input.latitude === 0 && input.longitude === 0) {
    return actionError('Please set the delivery location on the map.', {
      latitude: 'Drop a pin on the map so the driver can find you.',
    });
  }

  const data = {
    label: input.label,
    building: input.building,
    apartment: input.apartment || null,
    street: input.street,
    area: input.area,
    city: input.city,
    directions: input.directions || null,
    latitude: input.latitude,
    longitude: input.longitude,
    placeId: input.placeId || null,
    formatted: input.formatted || null,
  };

  if (input.id) {
    // Ownership check — a customer may only edit their own address.
    const existing = await prisma.address.findFirst({
      where: { id: input.id, userId: user.id },
      select: { id: true },
    });
    if (!existing) return actionError('That address could not be found.');

    await prisma.$transaction(async (tx) => {
      if (input.isDefault) {
        await tx.address.updateMany({
          where: { userId: user.id },
          data: { isDefault: false },
        });
      }
      await tx.address.update({
        where: { id: existing.id },
        data: { ...data, isDefault: input.isDefault },
      });
    });
  } else {
    const count = await prisma.address.count({ where: { userId: user.id } });
    if (count >= MAX_ADDRESSES) {
      return actionError(
        `You can save up to ${MAX_ADDRESSES} addresses. Delete one to add another.`,
      );
    }

    const makeDefault = input.isDefault || count === 0;
    await prisma.$transaction(async (tx) => {
      if (makeDefault) {
        await tx.address.updateMany({
          where: { userId: user.id },
          data: { isDefault: false },
        });
      }
      await tx.address.create({
        data: { ...data, userId: user.id, isDefault: makeDefault },
      });
    });
  }

  revalidatePath('/account/addresses');
  revalidatePath('/checkout');
  return actionSuccess(input.id ? 'Address updated.' : 'Address saved.');
}

export async function deleteAddressAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await assertUser();
  const id = formValue(formData, 'id');
  if (!id) return actionError('Address not found.');

  const address = await prisma.address.findFirst({
    where: { id, userId: user.id },
    select: { id: true, isDefault: true },
  });
  if (!address) return actionError('Address not found.');

  await prisma.address.delete({ where: { id: address.id } });

  // Promote another address to default if we just removed the default one.
  if (address.isDefault) {
    const next = await prisma.address.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });
    if (next) {
      await prisma.address.update({
        where: { id: next.id },
        data: { isDefault: true },
      });
    }
  }

  revalidatePath('/account/addresses');
  revalidatePath('/checkout');
  return actionSuccess('Address deleted.');
}

export async function setDefaultAddressAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await assertUser();
  const id = formValue(formData, 'id');

  const address = await prisma.address.findFirst({
    where: { id, userId: user.id },
    select: { id: true },
  });
  if (!address) return actionError('Address not found.');

  await prisma.$transaction([
    prisma.address.updateMany({
      where: { userId: user.id },
      data: { isDefault: false },
    }),
    prisma.address.update({
      where: { id: address.id },
      data: { isDefault: true },
    }),
  ]);

  revalidatePath('/account/addresses');
  revalidatePath('/checkout');
  return actionSuccess('Default address updated.');
}
