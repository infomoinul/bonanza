import { formatRanges, type ParseIssue, type ParseResult } from './parser';

function table(headers: string[], rows: string[][]): string {
  if (rows.length === 0) return '_None._\n';
  const head = `| ${headers.join(' | ')} |`;
  const rule = `| ${headers.map(() => '---').join(' | ')} |`;
  const body = rows.map((row) => `| ${row.join(' | ')} |`).join('\n');
  return `${head}\n${rule}\n${body}\n`;
}

function escapePipes(value: string): string {
  return value.replace(/\|/g, '\\|');
}

function byKind(issues: ParseIssue[], kind: ParseIssue['kind']): ParseIssue[] {
  return issues.filter((issue) => issue.kind === kind);
}

/**
 * Builds `menu-import-report.md`. This runs BEFORE anything is written to the
 * database so a human can review questionable source lines first.
 */
export function buildImportReport(
  result: ParseResult,
  options: { sourceFile: string; generatedAt: Date },
): string {
  const { stats, issues, categories, sections, items } = result;

  const errors = issues.filter((issue) => issue.level === 'error');
  const warnings = issues.filter((issue) => issue.level === 'warning');

  const lines: string[] = [];
  const push = (value = ''): void => {
    lines.push(value);
  };

  push('# Menu Import Report — Bonanza Restaurant');
  push();
  push(`- **Source file:** \`${options.sourceFile}\``);
  push(`- **Generated:** ${options.generatedAt.toISOString()}`);
  push(`- **Currency:** AED`);
  push();
  push(
    '> This report is generated from the source file only. Nothing in the source is auto-corrected: ' +
      'spellings, item numbers, Bengali names and prices are imported exactly as printed. ' +
      'Anything questionable is listed below for a human to decide on.',
  );
  push();

  // ---- Summary -------------------------------------------------------------
  push('## 1. Summary');
  push();
  push(
    table(
      ['Metric', 'Value'],
      [
        ['Total lines read', String(stats.totalLines)],
        ['Total categories', String(stats.totalCategories)],
        ['Total sections', String(stats.totalSections)],
        ['Total items imported', String(stats.totalItems)],
        ['Items flagged for review', String(stats.itemsNeedingReview)],
        [
          'Item number range',
          stats.lowestItemNumber === null
            ? '—'
            : `${stats.lowestItemNumber} – ${stats.highestItemNumber}`,
        ],
        ['Errors', String(errors.length)],
        ['Warnings', String(warnings.length)],
      ],
    ),
  );

  // ---- Categories ----------------------------------------------------------
  push('## 2. Categories');
  push();
  push(
    table(
      ['#', 'Category', 'Slug', 'Source tab heading(s)', 'Sections', 'Items'],
      categories.map((category) => [
        String(category.displayOrder),
        escapePipes(category.name),
        category.slug,
        escapePipes(category.sourceHeadings.join(' + ')),
        String(sections.filter((s) => s.categorySlug === category.slug).length),
        String(items.filter((i) => i.categorySlug === category.slug).length),
      ]),
    ),
  );

  // ---- Sections ------------------------------------------------------------
  push('## 3. Sections');
  push();
  push(
    table(
      ['Category', 'Section (displayed)', 'Source heading', 'Items'],
      sections
        .slice()
        .sort(
          (a, b) =>
            a.categorySlug.localeCompare(b.categorySlug) ||
            a.displayOrder - b.displayOrder,
        )
        .map((section) => [
          section.categorySlug,
          escapePipes(section.name),
          section.sourceHeading ? escapePipes(section.sourceHeading) : '_(implicit)_',
          String(
            items.filter(
              (item) =>
                item.categorySlug === section.categorySlug &&
                item.sectionSlug === section.slug,
            ).length,
          ),
        ]),
    ),
  );

  const unsectioned = items.filter((item) => item.sectionSlug === null);
  if (unsectioned.length > 0) {
    push(
      `_${unsectioned.length} item(s) sit directly under their category with no section (Snacks and African have no printed sub-headings)._`,
    );
    push();
  }

  // ---- Missing item numbers ------------------------------------------------
  push('## 4. Missing item numbers');
  push();
  if (stats.missingItemNumbers.length === 0) {
    push('_No gaps — the item numbers are contiguous._');
  } else {
    push(
      `The source file skips **${stats.missingItemNumbers.length}** number(s) inside the range ` +
        `${stats.lowestItemNumber}–${stats.highestItemNumber}:`,
    );
    push();
    push(`\`\`\`\n${formatRanges(stats.missingItemNumbers)}\n\`\`\``);
    push();
    push(
      '**No renumbering was performed.** These are simply numbers that do not appear on the ' +
        'printed menu. If any of them are real dishes that were left out of the file, add them ' +
        'from `/admin/menu`.',
    );
  }
  push();

  // ---- Duplicates ----------------------------------------------------------
  push('## 5. Duplicate item numbers');
  push();
  const dupNumbers = byKind(issues, 'duplicate_item_number');
  if (dupNumbers.length === 0) {
    push('_No duplicate item numbers._');
  } else {
    push(
      table(
        ['Item #', 'Line', 'Detail', 'Source line'],
        dupNumbers.map((issue) => [
          String(issue.itemNumber ?? ''),
          String(issue.lineNumber ?? ''),
          escapePipes(issue.message),
          issue.raw ? `\`${escapePipes(issue.raw.trim())}\`` : '',
        ]),
      ),
    );
  }
  push();

  push('### 5b. Repeated item names (different item numbers)');
  push();
  const dupNames = byKind(issues, 'duplicate_item_name');
  if (dupNames.length === 0) {
    push('_No repeated names._');
  } else {
    push('These are **not** errors — the printed menu lists them twice. Both were imported.');
    push();
    for (const issue of dupNames) push(`- ${issue.message}`);
  }
  push();

  // ---- Missing prices ------------------------------------------------------
  push('## 6. Missing prices');
  push();
  const missingPrices = byKind(issues, 'missing_price');
  if (missingPrices.length === 0) {
    push('_Every imported item has a price._');
  } else {
    push(
      '⚠️ These items were imported **without a price** and are automatically marked ' +
        '`Unavailable` until an admin sets one.',
    );
    push();
    push(
      table(
        ['Item #', 'Line', 'Reason', 'Source line'],
        missingPrices.map((issue) => [
          String(issue.itemNumber ?? ''),
          String(issue.lineNumber ?? ''),
          escapePipes(issue.message),
          issue.raw ? `\`${escapePipes(issue.raw.trim())}\`` : '',
        ]),
      ),
    );
  }
  push();

  // ---- Suspicious price formats -------------------------------------------
  push('## 7. Suspicious price formats (manual review required)');
  push();
  const ambiguous = byKind(issues, 'ambiguous_price');
  if (ambiguous.length === 0) {
    push(
      '_No line contained more than one price._ Every `/` found in the file is inside a food ' +
        'name (for example `Chicken Shawarma Regula/Spice`, `Beef Masala/Bhuna`, ' +
        '`Chicken Fry Half/Full`) and was treated as part of the name, never as two prices.',
    );
  } else {
    push(
      '⚠️ These lines contain a `number/number` shape. **Nothing was guessed.** They are ' +
        'imported with no price, flagged `needsReview`, and set to `Unavailable`.',
    );
    push();
    push(
      table(
        ['Item #', 'Line', 'Detail', 'Source line'],
        ambiguous.map((issue) => [
          String(issue.itemNumber ?? ''),
          String(issue.lineNumber ?? ''),
          escapePipes(issue.message),
          issue.raw ? `\`${escapePipes(issue.raw.trim())}\`` : '',
        ]),
      ),
    );
  }
  push();

  // ---- Unrecognized lines --------------------------------------------------
  push('## 8. Unrecognized lines');
  push();
  const unrecognized = byKind(issues, 'unrecognized_line');
  if (unrecognized.length === 0) {
    push('_Every non-empty line was classified as a category, a section or an item._');
  } else {
    push(
      table(
        ['Line', 'Level', 'Detail', 'Source line'],
        unrecognized.map((issue) => [
          String(issue.lineNumber ?? ''),
          issue.level,
          escapePipes(issue.message),
          issue.raw ? `\`${escapePipes(issue.raw.trim())}\`` : '',
        ]),
      ),
    );
  }
  push();

  // ---- Formatting notes ----------------------------------------------------
  push('## 9. Possible formatting errors and interpretation notes');
  push();
  const notes = issues.filter((issue) =>
    (
      [
        'suspicious_format',
        'section_renamed',
        'category_merged',
        'implicit_section',
      ] as ParseIssue['kind'][]
    ).includes(issue.kind),
  );
  if (notes.length === 0) {
    push('_Nothing to note._');
  } else {
    for (const issue of notes) {
      const prefix = issue.lineNumber ? `**Line ${issue.lineNumber}** — ` : '';
      push(`- ${prefix}${issue.message}`);
    }
  }
  push();
  push('Separator characters found in the source and treated as "name / price" dividers:');
  push();
  push('```');
  push('-    hyphen            e.g. "1. Chicken Burger - 12"');
  push('–    en dash           e.g. "16. French Fry – 9"');
  push('—    em dash           e.g. "106. Fufu With Egussi Soup—17"');
  push('..   double dot        e.g. "107. Fufu with Okro Soup..17"');
  push('--   double hyphen     e.g. "108. Fufu With Stew--17"');
  push('(none) bare number     e.g. "18. Chicken Fry Half/Full 19"');
  push('trailing "AED"         e.g. "152. Vegetable Clear Soup 26 AED"');
  push('leading  "AED"         e.g. "47. Deshi Chicken Vuna — দেশি মুরগির ভুনা — AED 18"');
  push('```');
  push();

  // ---- Full item listing ---------------------------------------------------
  push('## 10. Full imported item list');
  push();
  push(
    table(
      ['#', 'Name', 'Bengali', 'Price (AED)', 'Category', 'Section', 'Review'],
      items.map((item) => [
        String(item.itemNumber),
        escapePipes(item.name),
        item.nameBn ? escapePipes(item.nameBn) : '',
        item.price === null ? '**—**' : item.price.toFixed(2),
        item.categorySlug,
        item.sectionSlug ?? '',
        item.needsReview ? `⚠️ ${escapePipes(item.reviewNote ?? '')}` : '',
      ]),
    ),
  );

  push('---');
  push();
  push(
    '_Generated by `npm run menu:report`. Re-run it after editing the source file. ' +
      'The seed script (`npm run db:seed`) regenerates this report before it writes anything._',
  );
  push();

  return lines.join('\n');
}
