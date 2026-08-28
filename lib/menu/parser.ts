/**
 * Bonanza menu importer — parser for `data/Item NAme.txt`.
 *
 * Design rules (from the project brief, enforced here and covered by tests):
 *
 *  1. The source file is the single source of truth. Item numbers, names,
 *     Bengali names and prices are imported VERBATIM. Nothing is renumbered,
 *     re-spelled or re-priced.
 *  2. Only the FINAL numeric value on a line is the price. A "/" inside a food
 *     name (e.g. "Chicken Shawarma Regula/Spice - 6",
 *     "Beef Masala/Bhuna - 17", "Chicken Fry Half/Full 19") is part of the
 *     NAME and never means two prices.
 *  3. A genuine multi-price shape such as "17/22" is NOT interpreted. The item
 *     is imported with no price, flagged `needsReview`, and listed in
 *     `menu-import-report.md` for a human.
 *  4. No size variants are created. One selling price per item.
 *
 * The parser is pure (no fs, no db) so it can be unit tested and re-run.
 */

// --------------------------------------------------------------------------
// Types
// --------------------------------------------------------------------------

export type IssueLevel = 'error' | 'warning' | 'info';

export interface ParseIssue {
  level: IssueLevel;
  kind:
    | 'missing_price'
    | 'ambiguous_price'
    | 'duplicate_item_number'
    | 'missing_item_number'
    | 'unrecognized_line'
    | 'suspicious_format'
    | 'section_renamed'
    | 'category_merged'
    | 'implicit_section'
    | 'duplicate_item_name';
  lineNumber?: number;
  itemNumber?: number;
  message: string;
  raw?: string;
}

export interface ParsedItem {
  itemNumber: number;
  name: string;
  nameBn: string | null;
  /** null when the line had no unambiguous price. */
  price: number | null;
  categorySlug: string;
  sectionSlug: string | null;
  displayOrder: number;
  sourceLine: string;
  lineNumber: number;
  needsReview: boolean;
  reviewNote: string | null;
}

export interface ParsedSection {
  slug: string;
  name: string;
  /** Heading exactly as printed in the source file. */
  sourceHeading: string | null;
  categorySlug: string;
  displayOrder: number;
}

export interface ParsedCategory {
  slug: string;
  name: string;
  displayOrder: number;
  /** Every "Tab Heading:" value in the source that maps to this category. */
  sourceHeadings: string[];
}

export interface ParseResult {
  categories: ParsedCategory[];
  sections: ParsedSection[];
  items: ParsedItem[];
  issues: ParseIssue[];
  stats: {
    totalLines: number;
    totalCategories: number;
    totalSections: number;
    totalItems: number;
    itemsNeedingReview: number;
    missingItemNumbers: number[];
    duplicateItemNumbers: number[];
    lowestItemNumber: number | null;
    highestItemNumber: number | null;
  };
}

// --------------------------------------------------------------------------
// Configuration — the only place where source text is deliberately mapped to
// different display text. Every entry here is reported in the import report.
// --------------------------------------------------------------------------

/**
 * "Tab Heading:" value (normalized upper-case) -> website category.
 * `THAI/CHINESE2` is a continuation page of `Thai & Chinese`, not a category.
 */
const CATEGORY_MAP: Record<string, { slug: string; name: string; order: number }> = {
  'SNACKS': { slug: 'snacks', name: 'Snacks', order: 1 },
  'BIRYANI': { slug: 'biryani', name: 'Biryani', order: 2 },
  'BENGALI': { slug: 'bengali', name: 'Bengali', order: 3 },
  'ASIAN': { slug: 'asian', name: 'Asian', order: 4 },
  'AFRICAN': { slug: 'african', name: 'African', order: 5 },
  'THAI & CHINESE': { slug: 'thai-chinese', name: 'Thai & Chinese', order: 6 },
  'THAI/CHINESE2': { slug: 'thai-chinese', name: 'Thai & Chinese', order: 6 },
  'NAAN,PARATA, RICE': { slug: 'naan-parata-rice', name: 'Naan, Parata, Rice', order: 7 },
  'NAAN, PARATA, RICE': { slug: 'naan-parata-rice', name: 'Naan, Parata, Rice', order: 7 },
  'JUICE AND DRINKS': { slug: 'juice-drinks', name: 'Juice and Drinks', order: 8 },
};

/**
 * Section heading text (upper-case) that should be displayed under a different
 * name on the website, scoped by category. The verbatim source heading is kept
 * on the record and every rename is listed in the import report.
 */
const SECTION_DISPLAY_OVERRIDES: Record<string, Record<string, string>> = {
  bengali: {
    // The source file labels the fish/curry block "CHICKEN CURRY" although it
    // contains fish, prawn and duck. The brief calls this section
    // "Bengali Curry / Fish Items".
    'CHICKEN CURRY': 'Bengali Curry / Fish Items',
  },
};

/**
 * Categories whose first items appear BEFORE any printed section heading.
 * Those items are placed in an explicitly named leading section rather than
 * being left unsectioned. Every use is reported.
 */
const LEADING_SECTIONS: Record<string, { name: string; note: string }> = {
  biryani: {
    name: 'Biryani',
    note: 'Items 21-28 appear before the first printed section heading ("PULAO"). They are grouped into an implicit "Biryani" section.',
  },
  asian: {
    name: 'Chicken',
    note: 'Items 74-81 appear before the first printed section heading ("BEEF CURRY"). They are grouped into an implicit "Chicken" section.',
  },
  'naan-parata-rice': {
    name: 'Rice, Parata & Naan',
    note: 'Items 185-193 (rice, parata and naan) appear in one unlabelled block before "SWEETS". They are grouped into a single implicit "Rice, Parata & Naan" section. Split them in /admin/menu if you want Rice / Parata / Naan as three separate sections.',
  },
};

// --------------------------------------------------------------------------
// Small helpers
// --------------------------------------------------------------------------

const BENGALI_RANGE = /[ঀ-৿]/;

/** All dash characters that appear as separators in the source file. */
const DASHES = '-‐‑‒–—―−';

export function containsBengali(value: string): boolean {
  return BENGALI_RANGE.test(value);
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function toTitleCase(value: string): string {
  return value
    .toLowerCase()
    .split(/(\s+|\/|,)/)
    .map((part) =>
      /^[a-z]/.test(part) ? part.charAt(0).toUpperCase() + part.slice(1) : part,
    )
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Collapse tabs / NBSP / repeated spaces without touching the characters. */
function normalizeWhitespace(value: string): string {
  return value.replace(/[\t ​]+/g, ' ').replace(/ {2,}/g, ' ').trim();
}

/** Strip separator punctuation left dangling at the end of a name. */
function trimTrailingSeparators(value: string): string {
  return value.replace(new RegExp(`[${DASHES}.,:;\\s]+$`), '').trim();
}

function trimLeadingSeparators(value: string): string {
  return value.replace(new RegExp(`^[${DASHES}.,:;\\s]+`), '').trim();
}

// --------------------------------------------------------------------------
// Line classification
// --------------------------------------------------------------------------

const PAGE_MARKER = /^\[\s*page\s+\d+\s*\]$/i;
const TAB_HEADING = /^tab\s+heading\s*:\s*(.+)$/i;
/** `12.` / `12)` / `12 .` optionally followed by a tab. */
const ITEM_PREFIX = /^(\d{1,4})\s*[.)]\s*/;

/**
 * A genuine "two prices on one line" shape, e.g. `17/22` or `17 / 22`.
 * Deliberately requires digits on BOTH sides of the slash so that a slash
 * inside a NAME ("Regula/Spice", "Half/Full", "Masala/Bhuna") never matches.
 */
const MULTI_PRICE = /\d+(?:\.\d+)?\s*\/\s*\d+(?:\.\d+)?/;

/**
 * The price is the last numeric token on the line, optionally followed by a
 * currency word. Accepts `12`, `1.5`, `- 12`, `–12`, `..17`, `26 AED`, `AED 18`.
 */
const TRAILING_PRICE = /(\d+(?:[.,]\d{1,2})?)\s*(?:aed|dhs?|د\.إ)?\s*$/i;

export interface PriceParse {
  price: number | null;
  namePart: string;
  ambiguous: boolean;
  reason: string | null;
}

/**
 * Split "<name> <price>" using only the final numeric value.
 * `body` must already have the leading item number removed.
 */
export function parsePriceAndName(body: string): PriceParse {
  const line = normalizeWhitespace(body);

  if (MULTI_PRICE.test(line)) {
    const match = line.match(MULTI_PRICE);
    return {
      price: null,
      namePart: trimTrailingSeparators(line.replace(MULTI_PRICE, '')),
      ambiguous: true,
      reason: `Line contains a multi-price shape "${match ? match[0] : ''}". Not interpreted — needs manual review.`,
    };
  }

  const match = line.match(TRAILING_PRICE);
  if (!match) {
    return {
      price: null,
      namePart: trimTrailingSeparators(line),
      ambiguous: false,
      reason: 'No numeric price found at the end of the line.',
    };
  }

  const rawPrice = match[1].replace(',', '.');
  const price = Number(rawPrice);
  const namePart = line.slice(0, match.index).trim();

  if (!Number.isFinite(price)) {
    return {
      price: null,
      namePart: trimTrailingSeparators(namePart),
      ambiguous: false,
      reason: `Could not read "${rawPrice}" as a number.`,
    };
  }

  return { price, namePart, ambiguous: false, reason: null };
}

export interface NameParse {
  name: string;
  nameBn: string | null;
}

/**
 * Split the name portion into English + Bengali.
 * Em/en dashes are only treated as a name/Bengali separator when the portion
 * actually contains Bengali script — otherwise a dash is just the price
 * separator that was left behind (e.g. "Fufu With Egussi Soup—").
 */
export function parseName(namePart: string): NameParse {
  let working = normalizeWhitespace(namePart);
  // Drop a dangling currency word left over from "— AED 18".
  working = working.replace(/[\s–—-]*\b(aed|dhs?)\b\s*$/i, '');

  if (!containsBengali(working)) {
    return { name: trimTrailingSeparators(working), nameBn: null };
  }

  const segments = working
    .split(/[–—―]/)
    .map((segment) => segment.trim())
    .filter((segment) => segment.length > 0);

  const englishParts: string[] = [];
  const bengaliParts: string[] = [];

  for (const segment of segments) {
    const cleaned = trimTrailingSeparators(trimLeadingSeparators(segment));
    if (cleaned.length === 0) continue;
    if (/^(aed|dhs?)$/i.test(cleaned)) continue;
    if (containsBengali(cleaned)) bengaliParts.push(cleaned);
    else englishParts.push(cleaned);
  }

  return {
    name: trimTrailingSeparators(englishParts.join(' - ')),
    nameBn: bengaliParts.length > 0 ? bengaliParts.join(' ') : null,
  };
}

// --------------------------------------------------------------------------
// Main parser
// --------------------------------------------------------------------------

export function parseMenuSource(source: string): ParseResult {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');

  const categories = new Map<string, ParsedCategory>();
  const sections = new Map<string, ParsedSection>();
  const items: ParsedItem[] = [];
  const issues: ParseIssue[] = [];

  let currentCategory: ParsedCategory | null = null;
  let currentSection: ParsedSection | null = null;
  /** Categories where a leading implicit section has already been created. */
  const leadingSectionCreated = new Set<string>();
  const orderCounters = new Map<string, number>();
  const seenItemNumbers = new Map<number, number>();
  const seenNames = new Map<string, number[]>();

  const nextOrder = (key: string): number => {
    const value = (orderCounters.get(key) ?? 0) + 1;
    orderCounters.set(key, value);
    return value;
  };

  const registerSection = (
    categorySlug: string,
    displayName: string,
    sourceHeading: string | null,
  ): ParsedSection => {
    const slug = slugify(displayName);
    const key = `${categorySlug}::${slug}`;
    const existing = sections.get(key);
    if (existing) return existing;
    const section: ParsedSection = {
      slug,
      name: displayName,
      sourceHeading,
      categorySlug,
      displayOrder: nextOrder(`section:${categorySlug}`),
    };
    sections.set(key, section);
    return section;
  };

  for (let index = 0; index < lines.length; index += 1) {
    const rawLine = lines[index];
    const lineNumber = index + 1;
    const line = normalizeWhitespace(rawLine);

    if (line.length === 0) continue;
    if (PAGE_MARKER.test(line)) continue;

    // ---- Category ("Tab Heading: X") -------------------------------------
    const tabMatch = line.match(TAB_HEADING);
    if (tabMatch) {
      const heading = tabMatch[1].trim();
      const key = heading.toUpperCase().replace(/\s+/g, ' ');
      const mapped = CATEGORY_MAP[key];

      if (!mapped) {
        issues.push({
          level: 'error',
          kind: 'unrecognized_line',
          lineNumber,
          raw: rawLine,
          message: `Unknown tab heading "${heading}". Items under it were skipped — add it to CATEGORY_MAP in lib/menu/parser.ts.`,
        });
        currentCategory = null;
        currentSection = null;
        continue;
      }

      const existing = categories.get(mapped.slug);
      if (existing) {
        if (!existing.sourceHeadings.includes(heading)) {
          existing.sourceHeadings.push(heading);
          issues.push({
            level: 'info',
            kind: 'category_merged',
            lineNumber,
            raw: rawLine,
            message: `Source tab "${heading}" was merged into the single website category "${existing.name}".`,
          });
        }
        currentCategory = existing;
        // A continuation page starts a fresh section context.
        currentSection = null;
      } else {
        const created: ParsedCategory = {
          slug: mapped.slug,
          name: mapped.name,
          displayOrder: mapped.order,
          sourceHeadings: [heading],
        };
        categories.set(mapped.slug, created);
        currentCategory = created;
        currentSection = null;
      }
      continue;
    }

    // ---- Item -------------------------------------------------------------
    const itemMatch = line.match(ITEM_PREFIX);
    if (itemMatch) {
      const itemNumber = Number(itemMatch[1]);
      const body = line.slice(itemMatch[0].length);

      if (!currentCategory) {
        issues.push({
          level: 'error',
          kind: 'unrecognized_line',
          lineNumber,
          itemNumber,
          raw: rawLine,
          message: 'Item found before any "Tab Heading:" line — skipped.',
        });
        continue;
      }

      // Items printed before the first section heading in categories that are
      // configured to have a leading section.
      if (!currentSection) {
        const leading = LEADING_SECTIONS[currentCategory.slug];
        if (leading) {
          currentSection = registerSection(currentCategory.slug, leading.name, null);
          if (!leadingSectionCreated.has(currentCategory.slug)) {
            leadingSectionCreated.add(currentCategory.slug);
            issues.push({
              level: 'info',
              kind: 'implicit_section',
              lineNumber,
              message: `${currentCategory.name}: ${leading.note}`,
            });
          }
        }
      }

      const { price, namePart, ambiguous, reason } = parsePriceAndName(body);
      const { name, nameBn } = parseName(namePart);

      const reviewNotes: string[] = [];
      if (ambiguous && reason) reviewNotes.push(reason);
      if (price === null && !ambiguous && reason) reviewNotes.push(reason);
      if (name.length === 0) reviewNotes.push('Item name is empty after parsing.');
      if (price !== null && price <= 0) reviewNotes.push(`Price parsed as ${price}.`);
      if (price !== null && price > 500) {
        reviewNotes.push(`Price ${price} looks unusually high — please confirm.`);
      }

      const previousLine = seenItemNumbers.get(itemNumber);
      if (previousLine !== undefined) {
        issues.push({
          level: 'error',
          kind: 'duplicate_item_number',
          lineNumber,
          itemNumber,
          raw: rawLine,
          message: `Item number ${itemNumber} appears again (first seen on line ${previousLine}). Only the first occurrence was imported.`,
        });
        continue;
      }
      seenItemNumbers.set(itemNumber, lineNumber);

      const nameKey = name.toLowerCase();
      const nameSeen = seenNames.get(nameKey);
      if (nameSeen) nameSeen.push(itemNumber);
      else seenNames.set(nameKey, [itemNumber]);

      if (ambiguous) {
        issues.push({
          level: 'error',
          kind: 'ambiguous_price',
          lineNumber,
          itemNumber,
          raw: rawLine,
          message: reason ?? 'Ambiguous price.',
        });
      } else if (price === null) {
        issues.push({
          level: 'error',
          kind: 'missing_price',
          lineNumber,
          itemNumber,
          raw: rawLine,
          message: reason ?? 'No price found.',
        });
      }

      items.push({
        itemNumber,
        name,
        nameBn,
        price,
        categorySlug: currentCategory.slug,
        sectionSlug: currentSection ? currentSection.slug : null,
        displayOrder: nextOrder(
          `item:${currentCategory.slug}:${currentSection ? currentSection.slug : '-'}`,
        ),
        sourceLine: rawLine.trim(),
        lineNumber,
        needsReview: reviewNotes.length > 0,
        reviewNote: reviewNotes.length > 0 ? reviewNotes.join(' ') : null,
      });
      continue;
    }

    // ---- Section heading ---------------------------------------------------
    if (currentCategory) {
      const heading = trimTrailingSeparators(line);
      const overrides = SECTION_DISPLAY_OVERRIDES[currentCategory.slug];
      const override = overrides ? overrides[heading.toUpperCase()] : undefined;
      const displayName = override ?? toTitleCase(heading);

      currentSection = registerSection(currentCategory.slug, displayName, heading);

      if (override) {
        issues.push({
          level: 'info',
          kind: 'section_renamed',
          lineNumber,
          raw: rawLine,
          message: `Section heading "${heading}" is displayed as "${override}" (source heading preserved on the record).`,
        });
      }
      if (!/^[A-Z0-9 ,.&/'()-]+$/.test(heading)) {
        issues.push({
          level: 'warning',
          kind: 'suspicious_format',
          lineNumber,
          raw: rawLine,
          message: `Line was treated as a section heading but is not fully upper-case: "${heading}". Confirm it is not a menu item.`,
        });
      }
      continue;
    }

    issues.push({
      level: 'warning',
      kind: 'unrecognized_line',
      lineNumber,
      raw: rawLine,
      message: 'Line could not be classified and was ignored.',
    });
  }

  // ---- Cross-item checks ---------------------------------------------------
  const numbers = items.map((item) => item.itemNumber).sort((a, b) => a - b);
  const lowest = numbers.length > 0 ? numbers[0] : null;
  const highest = numbers.length > 0 ? numbers[numbers.length - 1] : null;
  const missing: number[] = [];

  if (lowest !== null && highest !== null) {
    const present = new Set(numbers);
    for (let n = lowest; n <= highest; n += 1) {
      if (!present.has(n)) missing.push(n);
    }
  }

  if (missing.length > 0) {
    issues.push({
      level: 'info',
      kind: 'missing_item_number',
      message: `${missing.length} item number(s) in the range ${lowest}-${highest} are not present in the source file: ${formatRanges(missing)}. Nothing was renumbered.`,
    });
  }

  for (const [nameKey, itemNumbers] of seenNames.entries()) {
    if (itemNumbers.length > 1) {
      issues.push({
        level: 'warning',
        kind: 'duplicate_item_name',
        message: `The name "${nameKey}" is used by item numbers ${itemNumbers.join(', ')}. Both were imported as printed.`,
      });
    }
  }

  const duplicates = Array.from(
    issues
      .filter((issue) => issue.kind === 'duplicate_item_number')
      .reduce((set, issue) => {
        if (issue.itemNumber !== undefined) set.add(issue.itemNumber);
        return set;
      }, new Set<number>()),
  );

  return {
    categories: Array.from(categories.values()).sort(
      (a, b) => a.displayOrder - b.displayOrder,
    ),
    sections: Array.from(sections.values()),
    items,
    issues,
    stats: {
      totalLines: lines.length,
      totalCategories: categories.size,
      totalSections: sections.size,
      totalItems: items.length,
      itemsNeedingReview: items.filter((item) => item.needsReview).length,
      missingItemNumbers: missing,
      duplicateItemNumbers: duplicates,
      lowestItemNumber: lowest,
      highestItemNumber: highest,
    },
  };
}

/** "44, 91, 131-149" */
export function formatRanges(values: number[]): string {
  if (values.length === 0) return '—';
  const out: string[] = [];
  let start = values[0];
  let previous = values[0];

  for (let i = 1; i <= values.length; i += 1) {
    const current = values[i];
    if (current !== undefined && current === previous + 1) {
      previous = current;
      continue;
    }
    out.push(start === previous ? String(start) : `${start}-${previous}`);
    if (current !== undefined) {
      start = current;
      previous = current;
    }
  }
  return out.join(', ');
}
