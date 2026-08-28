import 'server-only';

import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db/prisma';
import { toNumber } from '@/lib/money';
import type { MenuCategoryView, MenuItemView } from '@/types';

/**
 * Read model for the customer menu. Everything is fetched in one query and
 * shaped into plain JSON so it can be handed to client components.
 */

const itemInclude = {
  category: { select: { id: true, slug: true, name: true } },
  section: { select: { id: true, name: true, slug: true, displayOrder: true } },
  variants: {
    where: { active: true },
    orderBy: [{ displayOrder: 'asc' as const }, { price: 'asc' as const }],
  },
} satisfies Prisma.MenuItemInclude;

type ItemRow = Prisma.MenuItemGetPayload<{ include: typeof itemInclude }>;

function toItemView(row: ItemRow): MenuItemView {
  return {
    id: row.id,
    itemNumber: row.itemNumber,
    name: row.name,
    nameBn: row.nameBn,
    description: row.description,
    price: toNumber(row.price),
    currency: row.currency,
    available: row.available,
    featured: row.featured,
    imageUrl: row.imageUrl,
    categoryId: row.category.id,
    categorySlug: row.category.slug,
    categoryName: row.category.name,
    sectionId: row.section ? row.section.id : null,
    sectionName: row.section ? row.section.name : null,
    displayOrder: row.displayOrder,
    needsReview: row.needsReview,
    variants: row.variants.map((variant) => ({
      id: variant.id,
      name: variant.name,
      nameBn: variant.nameBn,
      price: toNumber(variant.price),
      isDefault: variant.isDefault,
    })),
  };
}

/** Full menu grouped by category then section, in printed-menu order. */
export async function getMenu(): Promise<MenuCategoryView[]> {
  const [categories, items] = await Promise.all([
    prisma.menuCategory.findMany({
      where: { active: true },
      orderBy: { displayOrder: 'asc' },
      include: {
        sections: {
          where: { active: true },
          orderBy: { displayOrder: 'asc' },
          select: { id: true, slug: true, name: true },
        },
      },
    }),
    prisma.menuItem.findMany({
      include: itemInclude,
      orderBy: [{ displayOrder: 'asc' }, { itemNumber: 'asc' }],
    }),
  ]);

  const views = items.map(toItemView);

  return categories.map((category) => {
    const categoryItems = views.filter((item) => item.categoryId === category.id);
    return {
      id: category.id,
      slug: category.slug,
      name: category.name,
      items: categoryItems.filter((item) => item.sectionId === null),
      sections: category.sections.map((section) => ({
        id: section.id,
        slug: section.slug,
        name: section.name,
        items: categoryItems.filter((item) => item.sectionId === section.id),
      })),
      itemCount: categoryItems.length,
    };
  });
}

/** Used by the basket/checkout to re-price from the database. */
export async function getMenuItemsByIds(ids: string[]): Promise<MenuItemView[]> {
  if (ids.length === 0) return [];
  const rows = await prisma.menuItem.findMany({
    where: { id: { in: ids } },
    include: itemInclude,
  });
  return rows.map(toItemView);
}

export async function getFeaturedItems(limit = 8): Promise<MenuItemView[]> {
  const rows = await prisma.menuItem.findMany({
    where: { featured: true, available: true },
    include: itemInclude,
    orderBy: [{ displayOrder: 'asc' }, { itemNumber: 'asc' }],
    take: limit,
  });
  return rows.map(toItemView);
}
