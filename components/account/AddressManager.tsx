'use client';

import { useActionState, useState } from 'react';
import {
  deleteAddressAction,
  setDefaultAddressAction,
} from '@/app/actions/addresses';
import { AddressForm } from '@/components/forms/AddressForm';
import { Alert } from '@/components/ui/Alert';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { emptyActionState, type AddressView } from '@/types';

export function formatAddressLine(address: AddressView): string {
  return [
    address.apartment,
    address.building,
    address.street,
    address.area,
    address.city,
  ]
    .filter((part) => part && part.trim().length > 0)
    .join(', ');
}

export function AddressManager({ addresses }: { addresses: AddressView[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(addresses.length === 0);
  const [deleteState, deleteAction] = useActionState(
    deleteAddressAction,
    emptyActionState,
  );
  const [defaultState, defaultAction] = useActionState(
    setDefaultAddressAction,
    emptyActionState,
  );

  return (
    <div className="space-y-4">
      {deleteState.message ? (
        <Alert tone={deleteState.ok ? 'success' : 'error'}>{deleteState.message}</Alert>
      ) : null}
      {defaultState.message ? (
        <Alert tone={defaultState.ok ? 'success' : 'error'}>
          {defaultState.message}
        </Alert>
      ) : null}

      <ul className="space-y-3">
        {addresses.map((address) => (
          <li key={address.id} className="card p-4">
            {editing === address.id ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">Edit “{address.label}”</h3>
                  <button
                    type="button"
                    className="text-sm text-ink-600 hover:underline"
                    onClick={() => setEditing(null)}
                  >
                    Cancel
                  </button>
                </div>
                <AddressForm address={address} onSaved={() => setEditing(null)} compact />
              </div>
            ) : (
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-semibold text-ink-900">
                    {address.label}
                    {address.isDefault ? (
                      <span className="badge border-emerald-300 bg-emerald-50 text-emerald-800">
                        Default
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-0.5 text-sm text-ink-600">
                    {formatAddressLine(address)}
                  </p>
                  {address.directions ? (
                    <p className="mt-0.5 text-sm text-ink-500">{address.directions}</p>
                  ) : null}
                  <p className="mt-0.5 text-xs text-ink-400">
                    {address.latitude.toFixed(5)}, {address.longitude.toFixed(5)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!address.isDefault ? (
                    <form action={defaultAction}>
                      <input type="hidden" name="id" value={address.id} />
                      <SubmitButton
                        className="btn-secondary text-xs"
                        pendingLabel="Saving…"
                      >
                        Set as default
                      </SubmitButton>
                    </form>
                  ) : null}
                  <button
                    type="button"
                    className="btn-secondary text-xs"
                    onClick={() => {
                      setAdding(false);
                      setEditing(address.id);
                    }}
                  >
                    Edit
                  </button>
                  <form action={deleteAction}>
                    <input type="hidden" name="id" value={address.id} />
                    <SubmitButton className="btn-danger text-xs" pendingLabel="Deleting…">
                      Delete
                    </SubmitButton>
                  </form>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>

      {adding ? (
        <div className="card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold">Add a new address</h3>
            {addresses.length > 0 ? (
              <button
                type="button"
                className="text-sm text-ink-600 hover:underline"
                onClick={() => setAdding(false)}
              >
                Cancel
              </button>
            ) : null}
          </div>
          <AddressForm onSaved={() => setAdding(false)} />
        </div>
      ) : (
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            setEditing(null);
            setAdding(true);
          }}
        >
          + Add a new address
        </button>
      )}
    </div>
  );
}
