'use client';

import { useActionState, useEffect, useState } from 'react';
import { saveAddressAction } from '@/app/actions/addresses';
import { LocationPicker, type PickedLocation } from '@/components/maps/LocationPicker';
import { Alert } from '@/components/ui/Alert';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { emptyActionState, type AddressView } from '@/types';

interface Props {
  address?: AddressView;
  onSaved?: () => void;
  compact?: boolean;
}

const EMPTY: AddressView = {
  id: '',
  label: '',
  building: '',
  apartment: '',
  street: '',
  area: '',
  city: 'Dubai',
  directions: '',
  latitude: 0,
  longitude: 0,
  formatted: '',
  isDefault: false,
};

export function AddressForm({ address, onSaved, compact = false }: Props) {
  const initial = address ?? EMPTY;
  const [state, action] = useActionState(saveAddressAction, emptyActionState);

  const [coords, setCoords] = useState({
    latitude: initial.latitude,
    longitude: initial.longitude,
  });
  const [formatted, setFormatted] = useState(initial.formatted ?? '');
  const [placeId, setPlaceId] = useState('');
  const [fields, setFields] = useState({
    building: initial.building,
    street: initial.street,
    area: initial.area,
    city: initial.city,
  });

  function handlePicked(location: PickedLocation): void {
    setCoords({ latitude: location.latitude, longitude: location.longitude });
    if (location.formatted) setFormatted(location.formatted);
    if (location.placeId) setPlaceId(location.placeId);
    setFields((current) => ({
      building: current.building || (location.building ?? ''),
      street: location.street || current.street,
      area: location.area || current.area,
      city: location.city || current.city,
    }));
  }

  // Close the editor once the server confirms the save.
  useEffect(() => {
    if (state.ok && onSaved) onSaved();
  }, [state, onSaved]);

  return (
    <form action={action} className="space-y-4">
      {state.message ? (
        <Alert tone={state.ok ? 'success' : 'error'}>{state.message}</Alert>
      ) : null}

      {address?.id ? <input type="hidden" name="id" value={address.id} /> : null}
      <input type="hidden" name="latitude" value={coords.latitude} />
      <input type="hidden" name="longitude" value={coords.longitude} />
      <input type="hidden" name="formatted" value={formatted} />
      <input type="hidden" name="placeId" value={placeId} />

      <LocationPicker
        latitude={coords.latitude}
        longitude={coords.longitude}
        onChange={handlePicked}
        heightClass={compact ? 'h-56' : 'h-64 sm:h-80'}
      />
      {state.errors.latitude ? (
        <p className="field-error">{state.errors.latitude}</p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="field-label" htmlFor="address-label">
            Address label
          </label>
          <input
            id="address-label"
            name="label"
            className="field-input"
            placeholder="Home, Office, Mum's place…"
            defaultValue={initial.label}
            maxLength={40}
            required
          />
          {state.errors.label ? (
            <p className="field-error">{state.errors.label}</p>
          ) : null}
        </div>

        <div>
          <label className="field-label" htmlFor="address-building">
            Building
          </label>
          <input
            id="address-building"
            name="building"
            className="field-input"
            value={fields.building}
            onChange={(event) =>
              setFields((current) => ({ ...current, building: event.target.value }))
            }
            required
          />
          {state.errors.building ? (
            <p className="field-error">{state.errors.building}</p>
          ) : null}
        </div>

        <div>
          <label className="field-label" htmlFor="address-apartment">
            Apartment / Villa
          </label>
          <input
            id="address-apartment"
            name="apartment"
            className="field-input"
            defaultValue={initial.apartment ?? ''}
            placeholder="Flat 402"
          />
        </div>

        <div>
          <label className="field-label" htmlFor="address-street">
            Street
          </label>
          <input
            id="address-street"
            name="street"
            className="field-input"
            value={fields.street}
            onChange={(event) =>
              setFields((current) => ({ ...current, street: event.target.value }))
            }
            required
          />
          {state.errors.street ? (
            <p className="field-error">{state.errors.street}</p>
          ) : null}
        </div>

        <div>
          <label className="field-label" htmlFor="address-area">
            Area
          </label>
          <input
            id="address-area"
            name="area"
            className="field-input"
            value={fields.area}
            onChange={(event) =>
              setFields((current) => ({ ...current, area: event.target.value }))
            }
            required
          />
          {state.errors.area ? <p className="field-error">{state.errors.area}</p> : null}
        </div>

        <div>
          <label className="field-label" htmlFor="address-city">
            City
          </label>
          <input
            id="address-city"
            name="city"
            className="field-input"
            value={fields.city}
            onChange={(event) =>
              setFields((current) => ({ ...current, city: event.target.value }))
            }
            required
          />
          {state.errors.city ? <p className="field-error">{state.errors.city}</p> : null}
        </div>

        <div className="sm:col-span-2">
          <label className="field-label" htmlFor="address-directions">
            Additional directions
          </label>
          <textarea
            id="address-directions"
            name="directions"
            className="field-input"
            rows={2}
            maxLength={400}
            placeholder="Second entrance, next to the pharmacy, call on arrival…"
            defaultValue={initial.directions ?? ''}
          />
        </div>

        <div className="sm:col-span-2">
          <label className="flex items-center gap-2 text-sm text-ink-700">
            <input
              type="checkbox"
              name="isDefault"
              defaultChecked={initial.isDefault}
              className="h-4 w-4 rounded border-ink-300 text-brand-600"
            />
            Use this as my default delivery address
          </label>
        </div>
      </div>

      {formatted ? (
        <p className="text-xs text-ink-500">
          Map location: <span className="font-medium">{formatted}</span> (
          {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)})
        </p>
      ) : null}

      <SubmitButton pendingLabel="Saving…">
        {address?.id ? 'Save changes' : 'Save address'}
      </SubmitButton>
    </form>
  );
}
