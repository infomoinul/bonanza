'use client';

import Image from 'next/image';
import { useActionState, useMemo, useState } from 'react';
import {
  createMenuItemAction,
  deleteMenuImageAction,
  toggleAvailabilityAction,
  updateMenuItemAction,
  uploadMenuImageAction,
} from '@/app/actions/admin-menu';
import { Alert } from '@/components/ui/Alert';
import { BengaliText } from '@/components/ui/BengaliText';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { formatMoney } from '@/lib/money';
import { ACCEPTED_IMAGE_TYPES, PLACEHOLDER_IMAGE } from '@/lib/storage/constants';
import { emptyActionState, type MenuItemView } from '@/types';

export interface CategoryOption {
  id: string;
  name: string;
  sections: { id: string; name: string }[];
}

interface Props {
  items: MenuItemView[];
  categories: CategoryOption[];
  currency: string;
}

export function MenuManager({ items, categories, currency }: Props) {
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [onlyUnavailable, setOnlyUnavailable] = useState(false);
  const [onlyReview, setOnlyReview] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const sectionsForFilter = useMemo(
    () => categories.find((category) => category.id === categoryId)?.sections ?? [],
    [categories, categoryId],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryId && item.categoryId !== categoryId) return false;
      if (sectionId && item.sectionId !== sectionId) return false;
      if (onlyUnavailable && item.available) return false;
      if (onlyReview && !item.needsReview) return false;
      if (!needle) return true;
      return (
        item.name.toLowerCase().includes(needle) ||
        (item.nameBn ?? '').includes(query.trim()) ||
        String(item.itemNumber) === needle
      );
    });
  }, [items, query, categoryId, sectionId, onlyUnavailable, onlyReview]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink-900">Menu</h1>
          <p className="text-sm text-ink-600">
            {items.length} items imported from the source menu file. Editing here
            never changes the source file.
          </p>
        </div>
        <button
          type="button"
          className="btn-primary"
          onClick={() => {
            setEditingId(null);
            setAdding((current) => !current);
          }}
        >
          {adding ? 'Close' : '+ New item'}
        </button>
      </div>

      {adding ? (
        <div className="card p-4">
          <h2 className="mb-3 text-lg font-bold">Add a menu item</h2>
          <ItemForm
            categories={categories}
            currency={currency}
            mode="create"
            onDone={() => setAdding(false)}
          />
        </div>
      ) : null}

      <div className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <label className="field-label" htmlFor="menu-search">
            Search
          </label>
          <input
            id="menu-search"
            className="field-input"
            placeholder="Name, Bengali name or item number"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <div>
          <label className="field-label" htmlFor="filter-category">
            Category
          </label>
          <select
            id="filter-category"
            className="field-input"
            value={categoryId}
            onChange={(event) => {
              setCategoryId(event.target.value);
              setSectionId('');
            }}
          >
            <option value="">All</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="field-label" htmlFor="filter-section">
            Section
          </label>
          <select
            id="filter-section"
            className="field-input"
            value={sectionId}
            onChange={(event) => setSectionId(event.target.value)}
            disabled={sectionsForFilter.length === 0}
          >
            <option value="">All</option>
            {sectionsForFilter.map((section) => (
              <option key={section.id} value={section.id}>
                {section.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col justify-end gap-2 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="h-4 w-4"
              checked={onlyUnavailable}
              onChange={(event) => setOnlyUnavailable(event.target.checked)}
            />
            Unavailable only
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="h-4 w-4"
              checked={onlyReview}
              onChange={(event) => setOnlyReview(event.target.checked)}
            />
            Needs review only
          </label>
        </div>
      </div>

      <p className="text-sm text-ink-600">
        Showing {filtered.length} of {items.length} items.
      </p>

      <ul className="space-y-2">
        {filtered.map((item) => (
          <li key={item.id} className="card p-3">
            {editingId === item.id ? (
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-bold">
                    Edit #{item.itemNumber} {item.name}
                  </h3>
                  <button
                    type="button"
                    className="text-sm text-ink-600 hover:underline"
                    onClick={() => setEditingId(null)}
                  >
                    Cancel
                  </button>
                </div>
                <ItemForm
                  item={item}
                  categories={categories}
                  currency={currency}
                  mode="update"
                  onDone={() => setEditingId(null)}
                />
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-brand-50">
                  <Image
                    src={item.imageUrl ?? PLACEHOLDER_IMAGE}
                    alt=""
                    fill
                    sizes="64px"
                    className="object-cover"
                    unoptimized={!item.imageUrl}
                  />
                </div>

                <div className="min-w-[200px] flex-1">
                  <p className="text-xs font-semibold text-brand-700">
                    #{item.itemNumber} · {item.categoryName}
                    {item.sectionName ? ` › ${item.sectionName}` : ''}
                  </p>
                  <p className="font-semibold text-ink-900">{item.name}</p>
                  {item.nameBn ? (
                    <BengaliText className="block text-sm text-ink-600">
                      {item.nameBn}
                    </BengaliText>
                  ) : null}
                  {item.needsReview ? (
                    <span className="badge mt-1 border-amber-300 bg-amber-50 text-amber-800">
                      Needs review
                    </span>
                  ) : null}
                </div>

                <p className="w-24 text-right text-lg font-bold tabular-nums">
                  {formatMoney(item.price, currency)}
                </p>

                <AvailabilityToggle item={item} />

                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setAdding(false);
                    setEditingId(item.id);
                  }}
                >
                  Edit
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function AvailabilityToggle({ item }: { item: MenuItemView }) {
  const [state, action] = useActionState(toggleAvailabilityAction, emptyActionState);

  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="id" value={item.id} />
      <input type="hidden" name="available" value={item.available ? 'false' : 'true'} />
      <SubmitButton
        className={`btn text-xs ${
          item.available
            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
            : 'bg-ink-400 text-white hover:bg-ink-500'
        }`}
        pendingLabel="…"
      >
        {item.available ? 'Available' : 'Unavailable'}
      </SubmitButton>
      {state.message && !state.ok ? (
        <span className="text-xs text-rose-600">{state.message}</span>
      ) : null}
    </form>
  );
}

function ItemForm({
  item,
  categories,
  currency,
  mode,
  onDone,
}: {
  item?: MenuItemView;
  categories: CategoryOption[];
  currency: string;
  mode: 'create' | 'update';
  onDone: () => void;
}) {
  const [state, action] = useActionState(
    mode === 'create' ? createMenuItemAction : updateMenuItemAction,
    emptyActionState,
  );
  const [categoryId, setCategoryId] = useState(
    item?.categoryId ?? categories[0]?.id ?? '',
  );

  const sections =
    categories.find((category) => category.id === categoryId)?.sections ?? [];

  return (
    <div className="space-y-4">
      {state.message ? (
        <Alert tone={state.ok ? 'success' : 'error'}>{state.message}</Alert>
      ) : null}

      <form action={action} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {item ? <input type="hidden" name="id" value={item.id} /> : null}

        {mode === 'create' ? (
          <div>
            <label className="field-label" htmlFor="itemNumber">
              Item number
            </label>
            <input
              id="itemNumber"
              name="itemNumber"
              type="number"
              min={1}
              className="field-input"
              required
            />
            {state.errors.itemNumber ? (
              <p className="field-error">{state.errors.itemNumber}</p>
            ) : null}
          </div>
        ) : (
          <div>
            <span className="field-label">Item number</span>
            <input
              className="field-input bg-ink-100"
              value={item?.itemNumber ?? ''}
              readOnly
              disabled
            />
            <p className="mt-1 text-xs text-ink-500">
              Item numbers are never renumbered.
            </p>
          </div>
        )}

        <div>
          <label className="field-label" htmlFor={`name-${item?.id ?? 'new'}`}>
            Name
          </label>
          <input
            id={`name-${item?.id ?? 'new'}`}
            name="name"
            className="field-input"
            defaultValue={item?.name ?? ''}
            required
          />
          {state.errors.name ? (
            <p className="field-error">{state.errors.name}</p>
          ) : null}
        </div>

        <div>
          <label className="field-label" htmlFor={`nameBn-${item?.id ?? 'new'}`}>
            Bengali name
          </label>
          <input
            id={`nameBn-${item?.id ?? 'new'}`}
            name="nameBn"
            className="field-input bn"
            lang="bn"
            defaultValue={item?.nameBn ?? ''}
          />
        </div>

        <div>
          <label className="field-label" htmlFor={`price-${item?.id ?? 'new'}`}>
            Price ({currency})
          </label>
          <input
            id={`price-${item?.id ?? 'new'}`}
            name="price"
            type="number"
            step="0.01"
            min="0"
            className="field-input"
            defaultValue={item ? item.price.toFixed(2) : ''}
            required
          />
          {state.errors.price ? (
            <p className="field-error">{state.errors.price}</p>
          ) : null}
        </div>

        <div>
          <label className="field-label" htmlFor={`categoryId-${item?.id ?? 'new'}`}>
            Category
          </label>
          <select
            id={`categoryId-${item?.id ?? 'new'}`}
            name="categoryId"
            className="field-input"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
          >
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="field-label" htmlFor={`sectionId-${item?.id ?? 'new'}`}>
            Section
          </label>
          <select
            id={`sectionId-${item?.id ?? 'new'}`}
            name="sectionId"
            className="field-input"
            defaultValue={item?.sectionId ?? ''}
          >
            <option value="">No section</option>
            {sections.map((section) => (
              <option key={section.id} value={section.id}>
                {section.name}
              </option>
            ))}
          </select>
          {state.errors.sectionId ? (
            <p className="field-error">{state.errors.sectionId}</p>
          ) : null}
        </div>

        <div className="sm:col-span-2 lg:col-span-3">
          <label
            className="field-label"
            htmlFor={`description-${item?.id ?? 'new'}`}
          >
            Description (optional)
          </label>
          <textarea
            id={`description-${item?.id ?? 'new'}`}
            name="description"
            rows={2}
            className="field-input"
            defaultValue={item?.description ?? ''}
          />
        </div>

        <div>
          <label className="field-label" htmlFor={`displayOrder-${item?.id ?? 'new'}`}>
            Display order
          </label>
          <input
            id={`displayOrder-${item?.id ?? 'new'}`}
            name="displayOrder"
            type="number"
            min={0}
            className="field-input"
            defaultValue={item ? item.displayOrder : 0}
          />
        </div>

        <div className="flex items-end gap-4 pb-2">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="available"
              className="h-4 w-4"
              defaultChecked={item ? item.available : true}
            />
            Available
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="featured"
              className="h-4 w-4"
              defaultChecked={item ? item.featured : false}
            />
            Featured
          </label>
        </div>

        <div className="flex items-end gap-2">
          <SubmitButton pendingLabel="Saving…">
            {mode === 'create' ? 'Add item' : 'Save changes'}
          </SubmitButton>
          <button type="button" className="btn-secondary" onClick={onDone}>
            Done
          </button>
        </div>
      </form>

      {item ? <PhotoManager item={item} /> : null}
    </div>
  );
}

function PhotoManager({ item }: { item: MenuItemView }) {
  const [uploadState, uploadAction] = useActionState(
    uploadMenuImageAction,
    emptyActionState,
  );
  const [deleteState, deleteAction] = useActionState(
    deleteMenuImageAction,
    emptyActionState,
  );

  return (
    <div className="rounded-lg border border-ink-200 p-3">
      <h4 className="mb-2 font-semibold">Photo</h4>
      {uploadState.message ? (
        <Alert tone={uploadState.ok ? 'success' : 'error'} className="mb-2">
          {uploadState.message}
        </Alert>
      ) : null}
      {deleteState.message ? (
        <Alert tone={deleteState.ok ? 'success' : 'error'} className="mb-2">
          {deleteState.message}
        </Alert>
      ) : null}

      <div className="flex flex-wrap items-center gap-4">
        <div className="relative h-24 w-24 overflow-hidden rounded-lg bg-brand-50">
          <Image
            src={item.imageUrl ?? PLACEHOLDER_IMAGE}
            alt=""
            fill
            sizes="96px"
            className="object-cover"
            unoptimized={!item.imageUrl}
          />
        </div>

        <form action={uploadAction} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="id" value={item.id} />
          <input
            type="file"
            name="photo"
            accept={ACCEPTED_IMAGE_TYPES}
            required
            className="text-sm"
            aria-label={`Upload a photo for ${item.name}`}
          />
          <SubmitButton className="btn-secondary text-sm" pendingLabel="Uploading…">
            Upload photo
          </SubmitButton>
        </form>

        {item.imageUrl ? (
          <form action={deleteAction}>
            <input type="hidden" name="id" value={item.id} />
            <SubmitButton className="btn-danger text-sm" pendingLabel="Removing…">
              Remove photo
            </SubmitButton>
          </form>
        ) : null}
      </div>
      <p className="mt-2 text-xs text-ink-500">
        JPEG, PNG, WebP or AVIF · up to 5 MB. Square or 4:3 photos look best.
      </p>
    </div>
  );
}
