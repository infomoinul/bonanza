'use client';

import Image from 'next/image';
import { useState } from 'react';
import { useBasket } from '@/components/cart/BasketProvider';
import { BengaliText } from '@/components/ui/BengaliText';
import { QuantityStepper } from '@/components/ui/QuantityStepper';
import { formatMoney } from '@/lib/money';
import { PLACEHOLDER_IMAGE } from '@/lib/storage/constants';
import type { MenuItemView } from '@/types';

interface Props {
  item: MenuItemView;
  /** false when the restaurant is closed or ordering is switched off. */
  orderingEnabled: boolean;
}

export function MenuItemCard({ item, orderingEnabled }: Props) {
  const { addLine } = useBasket();
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');
  const [showNote, setShowNote] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  // Variants are only ever shown when an admin has deliberately created them.
  // The imported menu has none, so no Medium/Large picker appears.
  const hasVariants = item.variants.length > 0;
  const [variantId, setVariantId] = useState<string | null>(
    hasVariants
      ? (item.variants.find((variant) => variant.isDefault)?.id ??
          item.variants[0].id)
      : null,
  );

  const selectedVariant = hasVariants
    ? (item.variants.find((variant) => variant.id === variantId) ?? item.variants[0])
    : null;
  const unitPrice = selectedVariant ? selectedVariant.price : item.price;
  const canOrder = orderingEnabled && item.available;

  function handleAdd(): void {
    if (!canOrder) return;
    addLine({
      menuItemId: item.id,
      variantId: selectedVariant ? selectedVariant.id : null,
      itemNumber: item.itemNumber,
      name: item.name,
      nameBn: item.nameBn,
      variantName: selectedVariant ? selectedVariant.name : null,
      unitPrice,
      quantity,
      note: note.trim(),
      imageUrl: item.imageUrl,
    });
    setQuantity(1);
    setNote('');
    setShowNote(false);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1800);
  }

  return (
    <article
      className={`card flex w-full flex-col overflow-hidden transition ${
        item.available ? '' : 'opacity-75'
      }`}
    >
      <div className="relative aspect-[4/3] w-full bg-brand-50">
        <Image
          src={item.imageUrl ?? PLACEHOLDER_IMAGE}
          alt={item.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 320px"
          className="object-cover"
          unoptimized={!item.imageUrl}
        />
        {item.featured ? (
          <span className="badge absolute left-2 top-2 border-brand-300 bg-brand-600 text-white">
            Special
          </span>
        ) : null}
        {!item.available ? (
          <div className="absolute inset-0 grid place-items-center bg-white/70">
            <span className="badge border-ink-400 bg-white text-ink-700">
              Currently Unavailable
            </span>
          </div>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <header>
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">
            #{item.itemNumber}
          </p>
          <h3 className="mt-0.5 text-base font-semibold leading-snug text-ink-900">
            {item.name}
          </h3>
          {item.nameBn ? (
            <BengaliText className="mt-0.5 block text-sm text-ink-600">
              {item.nameBn}
            </BengaliText>
          ) : null}
          {item.description ? (
            <p className="mt-1 text-sm text-ink-600">{item.description}</p>
          ) : null}
        </header>

        {hasVariants ? (
          <div>
            <label className="field-label" htmlFor={`variant-${item.id}`}>
              Size
            </label>
            <select
              id={`variant-${item.id}`}
              className="field-input"
              value={variantId ?? ''}
              onChange={(event) => setVariantId(event.target.value)}
              disabled={!canOrder}
            >
              {item.variants.map((variant) => (
                <option key={variant.id} value={variant.id}>
                  {variant.name} — {formatMoney(variant.price, item.currency)}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <p className="text-lg font-bold text-ink-900">
          {formatMoney(unitPrice, item.currency)}
        </p>

        <div className="mt-auto space-y-3">
          <div className="flex items-center justify-between gap-3">
            <QuantityStepper
              value={quantity}
              onChange={setQuantity}
              size="sm"
              disabled={!canOrder}
            />
            <button
              type="button"
              className="text-sm font-medium text-brand-700 underline-offset-2 hover:underline disabled:opacity-50"
              onClick={() => setShowNote((current) => !current)}
              disabled={!canOrder}
              aria-expanded={showNote}
            >
              {showNote ? 'Hide note' : 'Special instructions'}
            </button>
          </div>

          {showNote ? (
            <div>
              <label className="sr-only" htmlFor={`note-${item.id}`}>
                Special instructions for {item.name}
              </label>
              <input
                id={`note-${item.id}`}
                type="text"
                className="field-input"
                placeholder="e.g. Less spicy"
                maxLength={200}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                disabled={!canOrder}
              />
            </div>
          ) : null}

          <button
            type="button"
            className="btn-primary w-full"
            onClick={handleAdd}
            disabled={!canOrder}
          >
            {!item.available
              ? 'Currently Unavailable'
              : !orderingEnabled
                ? 'Ordering closed'
                : justAdded
                  ? 'Added ✓'
                  : 'Add to Basket'}
          </button>
        </div>
      </div>
    </article>
  );
}
