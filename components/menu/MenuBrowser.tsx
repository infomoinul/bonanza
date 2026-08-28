'use client';

import { useMemo, useState } from 'react';
import { MenuItemCard } from './MenuItemCard';
import type { MenuCategoryView } from '@/types';

interface Props {
  categories: MenuCategoryView[];
  orderingEnabled: boolean;
}

/**
 * Category tabs + sections + item grid.
 *
 * Tabs are horizontally scrollable and sticky on mobile so the customer can
 * always jump between categories with one thumb.
 */
export function MenuBrowser({ categories, orderingEnabled }: Props) {
  const [activeSlug, setActiveSlug] = useState<string>(
    categories.length > 0 ? categories[0].slug : '',
  );
  const [query, setQuery] = useState('');

  const active = useMemo(
    () => categories.find((category) => category.slug === activeSlug) ?? categories[0],
    [categories, activeSlug],
  );

  const searching = query.trim().length >= 2;
  const searchResults = useMemo(() => {
    if (!searching) return [];
    const needle = query.trim().toLowerCase();
    return categories
      .flatMap((category) => [
        ...category.items,
        ...category.sections.flatMap((section) => section.items),
      ])
      .filter(
        (item) =>
          item.name.toLowerCase().includes(needle) ||
          (item.nameBn ?? '').includes(query.trim()) ||
          String(item.itemNumber) === needle,
      )
      .slice(0, 60);
  }, [categories, query, searching]);

  if (categories.length === 0) {
    return (
      <p className="py-16 text-center text-ink-600">
        The menu has not been imported yet. Run <code>npm run db:seed</code>.
      </p>
    );
  }

  return (
    <div>
      <div className="sticky top-0 z-20 -mx-4 border-b border-ink-200 bg-ink-50/95 px-4 pb-2 pt-3 backdrop-blur sm:-mx-6 sm:px-6">
        <label className="sr-only" htmlFor="menu-search">
          Search the menu
        </label>
        <input
          id="menu-search"
          type="search"
          className="field-input mb-2"
          placeholder="Search dishes or item number…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <nav aria-label="Menu categories">
          <ul className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {categories.map((category) => {
              const isActive = !searching && category.slug === active.slug;
              return (
                <li key={category.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setActiveSlug(category.slug);
                    }}
                    aria-current={isActive ? 'true' : undefined}
                    className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition ${
                      isActive
                        ? 'border-brand-600 bg-brand-600 text-white'
                        : 'border-ink-300 bg-white text-ink-700 hover:border-brand-400 hover:text-brand-700'
                    }`}
                  >
                    {category.name}
                    <span className="ml-1.5 text-xs opacity-70">
                      {category.itemCount}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {searching ? (
        <section className="pt-6">
          <h2 className="mb-4 text-lg font-bold text-ink-900">
            {searchResults.length} result{searchResults.length === 1 ? '' : 's'} for
            “{query.trim()}”
          </h2>
          <ItemGrid items={searchResults} orderingEnabled={orderingEnabled} />
        </section>
      ) : (
        <section className="pt-6" aria-live="polite">
          <h2 className="sr-only">{active.name}</h2>

          {active.items.length > 0 ? (
            <ItemGrid items={active.items} orderingEnabled={orderingEnabled} />
          ) : null}

          {active.sections.map((section) =>
            section.items.length === 0 ? null : (
              <div key={section.id} className="mt-8 first:mt-0">
                <h3
                  id={`section-${section.id}`}
                  className="mb-4 border-l-4 border-brand-500 pl-3 text-lg font-bold text-ink-900"
                >
                  {section.name}
                </h3>
                <ItemGrid items={section.items} orderingEnabled={orderingEnabled} />
              </div>
            ),
          )}
        </section>
      )}
    </div>
  );
}

function ItemGrid({
  items,
  orderingEnabled,
}: {
  items: MenuCategoryView['items'];
  orderingEnabled: boolean;
}) {
  if (items.length === 0) {
    return <p className="py-8 text-center text-ink-500">Nothing here yet.</p>;
  }
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <li key={item.id} className="flex">
          <MenuItemCard item={item} orderingEnabled={orderingEnabled} />
        </li>
      ))}
    </ul>
  );
}
