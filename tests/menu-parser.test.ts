import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  formatRanges,
  parseMenuSource,
  parseName,
  parsePriceAndName,
  slugify,
  toTitleCase,
} from '@/lib/menu/parser';

const SOURCE = readFileSync(
  path.join(process.cwd(), 'data', 'Item NAme.txt'),
  'utf8',
);
const result = parseMenuSource(SOURCE);

function item(number: number) {
  const found = result.items.find((candidate) => candidate.itemNumber === number);
  if (!found) throw new Error(`Item ${number} was not imported`);
  return found;
}

describe('price parsing — "/" inside a food name is never two prices', () => {
  it('keeps "Regula/Spice" in the name and reads a single price', () => {
    const parsed = parsePriceAndName('Chicken Shawarma Regula/Spice - 6');
    expect(parsed.price).toBe(6);
    expect(parsed.ambiguous).toBe(false);
    expect(parseName(parsed.namePart).name).toBe('Chicken Shawarma Regula/Spice');
  });

  it('keeps "Masala/Bhuna" in the name', () => {
    const parsed = parsePriceAndName('Beef Masala/Bhuna -     17');
    expect(parsed.price).toBe(17);
    expect(parseName(parsed.namePart).name).toBe('Beef Masala/Bhuna');
  });

  it('keeps "Half/Full" in the name when there is no separator', () => {
    const parsed = parsePriceAndName('Chicken Fry Half/Full 19');
    expect(parsed.price).toBe(19);
    expect(parseName(parsed.namePart).name).toBe('Chicken Fry Half/Full');
  });

  it('imports those three items from the real source file unchanged', () => {
    expect(item(7).name).toBe('Chicken Shawarma Regula/Spice');
    expect(item(7).price).toBe(6);
    expect(item(18).name).toBe('Chicken Fry Half/Full');
    expect(item(18).price).toBe(19);
    expect(item(82).name).toBe('Beef Masala/Bhuna');
    expect(item(82).price).toBe(17);
  });
});

describe('price parsing — genuinely ambiguous lines are flagged, not guessed', () => {
  it('refuses to interpret "17/22"', () => {
    const parsed = parsePriceAndName('Mystery Curry 17/22');
    expect(parsed.ambiguous).toBe(true);
    expect(parsed.price).toBeNull();
    expect(parsed.reason).toMatch(/17\/22/);
  });

  it('refuses to interpret "17 / 22" with spaces', () => {
    expect(parsePriceAndName('Mystery Curry 17 / 22').ambiguous).toBe(true);
  });

  it('reports no price at all when the line has no number', () => {
    const parsed = parsePriceAndName('Just A Name');
    expect(parsed.price).toBeNull();
    expect(parsed.ambiguous).toBe(false);
  });

  it('the supplied source file contains no ambiguous price lines', () => {
    const ambiguous = result.issues.filter(
      (issue) => issue.kind === 'ambiguous_price',
    );
    expect(ambiguous).toHaveLength(0);
  });
});

describe('separator handling', () => {
  const cases: [string, string, number][] = [
    ['French Fry – 9', 'French Fry', 9],
    ['Fufu With Egussi Soup—17', 'Fufu With Egussi Soup', 17],
    ['Fufu with Okro Soup..17', 'Fufu with Okro Soup', 17],
    ['Fufu With Stew--17', 'Fufu With Stew', 17],
    ['Vegetable Clear Soup 26 AED', 'Vegetable Clear Soup', 26],
    ['Sweet Lassi -10 AED', 'Sweet Lassi', 10],
    ['Plain Parata - 1.5 AED', 'Plain Parata', 1.5],
    ['Garlic Naan - 3.5 AED', 'Garlic Naan', 3.5],
    ['Chicken Broast 2pcs – 13', 'Chicken Broast 2pcs', 13],
    ['Jollof Rice with Chicken— 22', 'Jollof Rice with Chicken', 22],
    [
      'Beef Mejbani Regular (Rice, Mejbani Beef, Dal Kadu, 2 type Vorta) - 21',
      'Beef Mejbani Regular (Rice, Mejbani Beef, Dal Kadu, 2 type Vorta)',
      21,
    ],
  ];

  for (const [line, expectedName, expectedPrice] of cases) {
    it(`parses "${line}"`, () => {
      const parsed = parsePriceAndName(line);
      expect(parsed.price).toBe(expectedPrice);
      expect(parseName(parsed.namePart).name).toBe(expectedName);
    });
  }
});

describe('Bengali names', () => {
  it('splits English and Bengali around the em dash', () => {
    const parsed = parsePriceAndName(
      'Deshi Chicken Vuna — দেশি মুরগির ভুনা — AED 18',
    );
    expect(parsed.price).toBe(18);
    const named = parseName(parsed.namePart);
    expect(named.name).toBe('Deshi Chicken Vuna');
    expect(named.nameBn).toBe('দেশি মুরগির ভুনা');
  });

  it('keeps Bengali digits inside the Bengali name', () => {
    expect(item(61).name).toBe('Prawn Masala 6 Pcs');
    expect(item(61).nameBn).toBe('চিংড়ি ভুনা (৬ পিস)');
    expect(item(61).price).toBe(19);
  });

  it('imports the Bhorta section verbatim', () => {
    expect(item(64).nameBn).toBe('আলু ভর্তা');
    expect(item(72).nameBn).toBe('ইলিশ মাছ ভর্তা');
    expect(item(72).price).toBe(15);
  });

  it('does not treat a trailing em dash as a Bengali separator', () => {
    expect(item(106).nameBn).toBeNull();
    expect(item(106).name).toBe('Fufu With Egussi Soup');
  });
});

describe('source data preservation', () => {
  it('does not "correct" spellings', () => {
    expect(item(50).name).toBe('Rue Fish');
    expect(item(42).name).toBe('Rohu Fish, Dal, Plain Rice');
    expect(item(123).name).toContain('Indomiw');
    expect(item(114).name).toContain('Telapia');
    expect(item(115).name).toContain('Samolina');
  });

  it('does not renumber items — the gaps stay as gaps', () => {
    expect(result.stats.missingItemNumbers).toContain(44);
    expect(result.stats.missingItemNumbers).toContain(91);
    expect(result.items.some((entry) => entry.itemNumber === 44)).toBe(false);
    expect(item(43).itemNumber).toBe(43);
    expect(item(45).itemNumber).toBe(45);
  });

  it('has no duplicate item numbers', () => {
    const numbers = result.items.map((entry) => entry.itemNumber);
    expect(new Set(numbers).size).toBe(numbers.length);
  });

  it('imports every item with a positive price', () => {
    const priceless = result.items.filter(
      (entry) => entry.price === null || entry.price <= 0,
    );
    expect(priceless).toHaveLength(0);
  });
});

describe('categories and sections', () => {
  it('produces the eight website categories', () => {
    expect(result.categories.map((category) => category.slug)).toEqual([
      'snacks',
      'biryani',
      'bengali',
      'asian',
      'african',
      'thai-chinese',
      'naan-parata-rice',
      'juice-drinks',
    ]);
  });

  it('merges "THAI/CHINESE2" into the single Thai & Chinese category', () => {
    const thai = result.categories.find(
      (category) => category.slug === 'thai-chinese',
    );
    expect(thai?.sourceHeadings).toEqual(['Thai & Chinese', 'THAI/CHINESE2']);
    expect(item(150).categorySlug).toBe('thai-chinese');
    expect(item(184).categorySlug).toBe('thai-chinese');
  });

  it('keeps the Thai & Chinese sections from both pages', () => {
    const slugs = result.sections
      .filter((section) => section.categorySlug === 'thai-chinese')
      .map((section) => section.slug);
    expect(slugs).toEqual([
      'soup',
      'continental-platter',
      'pasta',
      'chow-mein',
      'fried-rice',
      'chicken',
      'beef',
      'prawn',
      'others',
    ]);
  });

  it('renames the Bengali "CHICKEN CURRY" heading but keeps the source heading', () => {
    const section = result.sections.find(
      (candidate) =>
        candidate.categorySlug === 'bengali' &&
        candidate.slug === 'bengali-curry-fish-items',
    );
    expect(section?.name).toBe('Bengali Curry / Fish Items');
    expect(section?.sourceHeading).toBe('CHICKEN CURRY');
  });

  it('leaves Snacks and African without sections, as printed', () => {
    expect(item(1).sectionSlug).toBeNull();
    expect(item(120).sectionSlug).toBeNull();
  });

  it('counts the whole menu', () => {
    expect(result.stats.totalItems).toBe(199);
    expect(result.stats.totalCategories).toBe(8);
    expect(result.stats.lowestItemNumber).toBe(1);
    expect(result.stats.highestItemNumber).toBe(238);
  });
});

describe('no automatic size variants', () => {
  it('never emits more than one price per item', () => {
    for (const entry of result.items) {
      expect(typeof entry.price === 'number' || entry.price === null).toBe(true);
    }
  });
});

describe('helpers', () => {
  it('formats number ranges compactly', () => {
    expect(formatRanges([44, 91, 131, 132, 133])).toBe('44, 91, 131-133');
    expect(formatRanges([])).toBe('—');
    expect(formatRanges([5])).toBe('5');
  });

  it('slugifies category names', () => {
    expect(slugify('Thai & Chinese')).toBe('thai-and-chinese');
    expect(slugify('NAAN,PARATA, RICE')).toBe('naan-parata-rice');
  });

  it('title-cases section headings', () => {
    expect(toTitleCase('CONTINENTAL PLATTER')).toBe('Continental Platter');
    expect(toTitleCase('BANGLA COMBO')).toBe('Bangla Combo');
  });
});
