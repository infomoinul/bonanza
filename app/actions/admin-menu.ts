'use server';

import { revalidatePath } from 'next/cache';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db/prisma';
import { assertAdmin } from '@/lib/auth/guards';
import {
  checkRateLimit,
  clientKey,
  rateLimitMessage,
  RATE_LIMITS,
} from '@/lib/auth/rate-limit';
import { deleteMenuImage, saveMenuImage, UploadError } from '@/lib/storage';
import {
  availabilityToggleSchema,
  fieldErrors,
  formChecked,
  formValue,
  menuItemCreateSchema,
  menuItemUpdateSchema,
} from '@/lib/validation/schemas';
import { actionError, actionSuccess, type ActionState } from '@/types';

/** Customer menu pages are dynamic, but revalidate anyway for edge caches. */
function revalidateMenu(): void {
  revalidatePath('/');
  revalidatePath('/admin/menu');
}

export async function updateMenuItemAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await assertAdmin();

  const parsed = menuItemUpdateSchema.safeParse({
    id: formValue(formData, 'id'),
    name: formValue(formData, 'name'),
    nameBn: formValue(formData, 'nameBn'),
    description: formValue(formData, 'description'),
    price: formValue(formData, 'price'),
    categoryId: formValue(formData, 'categoryId'),
    sectionId: formValue(formData, 'sectionId') || null,
    available: formChecked(formData, 'available'),
    featured: formChecked(formData, 'featured'),
    displayOrder: formValue(formData, 'displayOrder') || 0,
  });

  if (!parsed.success) {
    return actionError('Please fix the highlighted fields.', fieldErrors(parsed.error));
  }
  const input = parsed.data;

  // The section, if given, must belong to the chosen category.
  if (input.sectionId) {
    const section = await prisma.menuSection.findFirst({
      where: { id: input.sectionId, categoryId: input.categoryId },
      select: { id: true },
    });
    if (!section) {
      return actionError('That section does not belong to the chosen category.', {
        sectionId: 'Pick a section from the selected category.',
      });
    }
  }

  await prisma.menuItem.update({
    where: { id: input.id },
    data: {
      name: input.name,
      nameBn: input.nameBn || null,
      description: input.description || null,
      price: new Prisma.Decimal(input.price.toFixed(2)),
      categoryId: input.categoryId,
      sectionId: input.sectionId ?? null,
      available: input.available,
      featured: input.featured,
      displayOrder: input.displayOrder,
      // An admin has now looked at this item.
      needsReview: false,
      reviewNote: null,
    },
  });

  revalidateMenu();
  return actionSuccess(`“${input.name}” saved.`);
}

export async function createMenuItemAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await assertAdmin();

  const parsed = menuItemCreateSchema.safeParse({
    itemNumber: formValue(formData, 'itemNumber'),
    name: formValue(formData, 'name'),
    nameBn: formValue(formData, 'nameBn'),
    description: formValue(formData, 'description'),
    price: formValue(formData, 'price'),
    categoryId: formValue(formData, 'categoryId'),
    sectionId: formValue(formData, 'sectionId') || null,
    available: formChecked(formData, 'available'),
    featured: formChecked(formData, 'featured'),
    displayOrder: formValue(formData, 'displayOrder') || 0,
  });

  if (!parsed.success) {
    return actionError('Please fix the highlighted fields.', fieldErrors(parsed.error));
  }
  const input = parsed.data;

  const clash = await prisma.menuItem.findUnique({
    where: { itemNumber: input.itemNumber },
    select: { id: true, name: true },
  });
  if (clash) {
    return actionError('That item number is already used.', {
      itemNumber: `Item number ${input.itemNumber} is already “${clash.name}”.`,
    });
  }

  await prisma.menuItem.create({
    data: {
      itemNumber: input.itemNumber,
      name: input.name,
      nameBn: input.nameBn || null,
      description: input.description || null,
      price: new Prisma.Decimal(input.price.toFixed(2)),
      currency: 'AED',
      categoryId: input.categoryId,
      sectionId: input.sectionId ?? null,
      available: input.available,
      featured: input.featured,
      displayOrder: input.displayOrder,
      sourceLine: null,
    },
  });

  revalidateMenu();
  return actionSuccess(`“${input.name}” added to the menu.`);
}

export async function toggleAvailabilityAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await assertAdmin();

  const parsed = availabilityToggleSchema.safeParse({
    id: formValue(formData, 'id'),
    available: formValue(formData, 'available') === 'true',
  });
  if (!parsed.success) return actionError('Could not update that item.');

  const item = await prisma.menuItem.update({
    where: { id: parsed.data.id },
    data: { available: parsed.data.available },
    select: { name: true, available: true },
  });

  revalidateMenu();
  return actionSuccess(
    `${item.name} is now ${item.available ? 'available' : 'unavailable'}.`,
  );
}

export async function uploadMenuImageAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await assertAdmin();

  const limit = await checkRateLimit(RATE_LIMITS.upload, await clientKey());
  if (!limit.allowed) return actionError(rateLimitMessage(limit));

  const id = formValue(formData, 'id');
  const file = formData.get('photo');

  if (!(file instanceof File)) {
    return actionError('Choose an image file to upload.');
  }

  const item = await prisma.menuItem.findUnique({
    where: { id },
    select: { id: true, name: true, imageUrl: true },
  });
  if (!item) return actionError('Menu item not found.');

  try {
    const stored = await saveMenuImage(file);

    await prisma.$transaction([
      prisma.menuImage.create({
        data: {
          menuItemId: item.id,
          url: stored.url,
          storageKey: stored.key,
          isPrimary: true,
          alt: item.name,
        },
      }),
      prisma.menuImage.updateMany({
        where: { menuItemId: item.id, url: { not: stored.url } },
        data: { isPrimary: false },
      }),
      prisma.menuItem.update({
        where: { id: item.id },
        data: { imageUrl: stored.url },
      }),
    ]);

    revalidateMenu();
    return actionSuccess(`Photo updated for “${item.name}”.`);
  } catch (cause) {
    if (cause instanceof UploadError) return actionError(cause.message);
    console.error('Image upload failed', cause);
    return actionError('The photo could not be saved. Please try again.');
  }
}

export async function deleteMenuImageAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await assertAdmin();
  const id = formValue(formData, 'id');

  const item = await prisma.menuItem.findUnique({
    where: { id },
    select: { id: true, imageUrl: true, images: true },
  });
  if (!item) return actionError('Menu item not found.');

  const current = item.images.find((image) => image.url === item.imageUrl);

  await prisma.$transaction([
    prisma.menuImage.deleteMany({ where: { menuItemId: item.id } }),
    prisma.menuItem.update({ where: { id: item.id }, data: { imageUrl: null } }),
  ]);

  await deleteMenuImage(current?.storageKey ?? null);

  revalidateMenu();
  return actionSuccess('Photo removed. The placeholder is showing again.');
}
