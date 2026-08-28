/**
 * Generates `menu-import-report.md` from the source menu file WITHOUT touching
 * the database. Run this first, read the report, then run `npm run db:seed`.
 *
 *   npm run menu:report
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseMenuSource } from '../lib/menu/parser';
import { buildImportReport } from '../lib/menu/report';

export const MENU_SOURCE_FILE = 'data/Item NAme.txt';

export function generateReport(projectRoot: string): {
  reportPath: string;
  itemCount: number;
  errorCount: number;
} {
  const sourcePath = path.join(projectRoot, MENU_SOURCE_FILE);
  const source = readFileSync(sourcePath, 'utf8');
  const result = parseMenuSource(source);
  const markdown = buildImportReport(result, {
    sourceFile: MENU_SOURCE_FILE,
    generatedAt: new Date(),
  });

  const reportPath = path.join(projectRoot, 'menu-import-report.md');
  writeFileSync(reportPath, markdown, 'utf8');

  return {
    reportPath,
    itemCount: result.items.length,
    errorCount: result.issues.filter((issue) => issue.level === 'error').length,
  };
}

function main(): void {
  const projectRoot = process.cwd();
  const { reportPath, itemCount, errorCount } = generateReport(projectRoot);
  console.info(`Parsed ${itemCount} items from ${MENU_SOURCE_FILE}`);
  console.info(`Report written to ${reportPath}`);
  if (errorCount > 0) {
    console.warn(
      `${errorCount} line(s) need manual review — see section 6 and 7 of the report.`,
    );
  }
}

main();
