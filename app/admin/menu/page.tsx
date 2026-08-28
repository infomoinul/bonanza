import { MenuManager, type CategoryOption } from '@/components/admin/MenuManager';
import { prisma } from '@/lib/db/prisma';
import { getMenu } from '@/lib/menu/queries';
import { getSettings } from '@/lib/settings';
import type { MenuItemView } from '@/types';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Menu management' };

export default async function AdminMenuPage() {
  const [menu, categoryRows, settings] = await Promise.all([
    getMenu(),
    prisma.menuCategory.findMany({
      orderBy: { displayOrder: 'asc' },
      include: {
        sections: {
          orderBy: { displayOrder: 'asc' },
          select: { id: true, name: true },
        },
      },
    }),
    getSettings(),
  ]);

  // Flatten the grouped menu back into a single ordered list for the table.
  const items: MenuItemView[] = menu
    .flatMap((category) => [
      ...category.items,
      ...category.sections.flatMap((section) => section.items),
    ])
    .sort((a, b) => a.itemNumber - b.itemNumber);

  const categories: CategoryOption[] = categoryRows.map((category) => ({
    id: category.id,
    name: category.name,
    sections: category.sections,
  }));

  return (
    <MenuManager items={items} categories={categories} currency={settings.currency} />
  );
}
