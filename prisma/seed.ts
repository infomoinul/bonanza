/**
 * Database seed / menu import.
 *
 *   npm run db:seed
 *
 * What it does, in order:
 *   1. Parses `data/Item NAme.txt`.
 *   2. Writes `menu-import-report.md` BEFORE touching the database.
 *   3. Creates the restaurant settings row (if missing).
 *   4. Creates the bootstrap admin from SEED_ADMIN_* env vars (if missing).
 *   5. Inserts categories, sections and items.
 *
 * Re-running is safe. By default existing menu rows are left ALONE so that
 * prices and names an admin has edited in /admin/menu are never overwritten by
 * a re-import. Set MENU_IMPORT_OVERWRITE=true to force source values back on.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { PrismaClient, Prisma } from '@prisma/client';
import { parseMenuSource } from '../lib/menu/parser';
import { buildImportReport } from '../lib/menu/report';
import { hashPassword } from '../lib/auth/password';

const prisma = new PrismaClient();
const SOURCE_FILE = 'data/Item NAme.txt';
const OVERWRITE = process.env.MENU_IMPORT_OVERWRITE === 'true';

function decimal(value: number): Prisma.Decimal {
  return new Prisma.Decimal(value.toFixed(2));
}

async function seedSettings(): Promise<void> {
  await prisma.restaurantSettings.upsert({
    where: { id: 'singleton' },
    create: {
      id: 'singleton',
      name: 'Bonanza Restaurant',
      address: '',
      phone: '',
      email: '',
      currency: 'AED',
      timezone: 'Asia/Dubai',
    },
    update: {},
  });
  console.info('• Restaurant settings ready');
}

async function seedAdmin(): Promise<void> {
  const email = (process.env.SEED_ADMIN_EMAIL ?? '').trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD ?? '';

  if (!email || !password) {
    console.warn(
      '• Skipping admin creation — set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in .env, ' +
        'or run `npm run admin:create` later.',
    );
    return;
  }
  if (password.length < 8) {
    console.warn('• Skipping admin creation — SEED_ADMIN_PASSWORD must be 8+ characters.');
    return;
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    if (existing.role !== 'ADMIN') {
      await prisma.user.update({ where: { id: existing.id }, data: { role: 'ADMIN' } });
      console.info(`• Promoted ${email} to ADMIN`);
    } else {
      console.info(`• Admin ${email} already exists`);
    }
    return;
  }

  await prisma.user.create({
    data: {
      fullName: process.env.SEED_ADMIN_NAME ?? 'Bonanza Admin',
      email,
      phone: process.env.SEED_ADMIN_PHONE ?? '+971500000000',
      passwordHash: await hashPassword(password),
      role: 'ADMIN',
    },
  });
  console.info(`• Created admin ${email}`);
}

async function seedMenu(projectRoot: string): Promise<void> {
  const source = readFileSync(path.join(projectRoot, SOURCE_FILE), 'utf8');
  const result = parseMenuSource(source);

  // ---- Report first, always -----------------------------------------------
  const reportPath = path.join(projectRoot, 'menu-import-report.md');
  writeFileSync(
    reportPath,
    buildImportReport(result, { sourceFile: SOURCE_FILE, generatedAt: new Date() }),
    'utf8',
  );
  console.info(`• Wrote ${reportPath}`);

  const blocking = result.issues.filter((issue) => issue.level === 'error');
  if (blocking.length > 0) {
    console.warn(
      `• ${blocking.length} source line(s) need manual review — they are imported as ` +
        'unavailable and flagged in the report.',
    );
  }

  // ---- Categories ----------------------------------------------------------
  const categoryIds = new Map<string, string>();
  for (const category of result.categories) {
    const row = await prisma.menuCategory.upsert({
      where: { slug: category.slug },
      create: {
        slug: category.slug,
        name: category.name,
        displayOrder: category.displayOrder,
      },
      update: { displayOrder: category.displayOrder },
    });
    categoryIds.set(category.slug, row.id);
  }
  console.info(`• ${result.categories.length} categories`);

  // ---- Sections ------------------------------------------------------------
  const sectionIds = new Map<string, string>();
  for (const section of result.sections) {
    const categoryId = categoryIds.get(section.categorySlug);
    if (!categoryId) continue;
    const row = await prisma.menuSection.upsert({
      where: { categoryId_slug: { categoryId, slug: section.slug } },
      create: {
        categoryId,
        slug: section.slug,
        name: section.name,
        sourceHeading: section.sourceHeading,
        displayOrder: section.displayOrder,
      },
      update: { displayOrder: section.displayOrder, sourceHeading: section.sourceHeading },
    });
    sectionIds.set(`${section.categorySlug}::${section.slug}`, row.id);
  }
  console.info(`• ${result.sections.length} sections`);

  // ---- Items ---------------------------------------------------------------
  let created = 0;
  let updated = 0;
  let skipped = 0;

  for (const item of result.items) {
    const categoryId = categoryIds.get(item.categorySlug);
    if (!categoryId) continue;
    const sectionId = item.sectionSlug
      ? (sectionIds.get(`${item.categorySlug}::${item.sectionSlug}`) ?? null)
      : null;

    const sourceData = {
      name: item.name,
      nameBn: item.nameBn,
      categoryId,
      sectionId,
      price: decimal(item.price ?? 0),
      currency: 'AED',
      // An item with no usable price must never be orderable.
      available: item.price !== null && item.price > 0,
      displayOrder: item.displayOrder,
      sourceLine: item.sourceLine,
      needsReview: item.needsReview || item.price === null,
      reviewNote: item.reviewNote,
    };

    const existing = await prisma.menuItem.findUnique({
      where: { itemNumber: item.itemNumber },
      select: { id: true },
    });

    if (!existing) {
      await prisma.menuItem.create({
        data: { itemNumber: item.itemNumber, ...sourceData },
      });
      created += 1;
    } else if (OVERWRITE) {
      await prisma.menuItem.update({ where: { id: existing.id }, data: sourceData });
      updated += 1;
    } else {
      skipped += 1;
    }
  }

  console.info(
    `• Items: ${created} created, ${updated} overwritten, ${skipped} left untouched ` +
      `(${result.items.length} in source)`,
  );
  if (skipped > 0 && !OVERWRITE) {
    console.info(
      '  Existing items were not modified. Re-run with MENU_IMPORT_OVERWRITE=true to ' +
        'force the source values back on.',
    );
  }
}

async function main(): Promise<void> {
  const projectRoot = process.cwd();
  console.info('Seeding Bonanza Restaurant…');
  await seedSettings();
  await seedAdmin();
  await seedMenu(projectRoot);
  console.info('Done.');
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => {
    void prisma.$disconnect();
  });
