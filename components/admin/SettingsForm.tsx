'use client';

import { useActionState, useState } from 'react';
import { updateSettingsAction } from '@/app/actions/admin-settings';
import { LocationPicker, type PickedLocation } from '@/components/maps/LocationPicker';
import { Alert } from '@/components/ui/Alert';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { emptyActionState, type RestaurantSettingsView } from '@/types';

export function SettingsForm({ settings }: { settings: RestaurantSettingsView }) {
  const [state, action] = useActionState(updateSettingsAction, emptyActionState);
  const [coords, setCoords] = useState({
    latitude: settings.latitude,
    longitude: settings.longitude,
  });

  function handlePicked(location: PickedLocation): void {
    setCoords({ latitude: location.latitude, longitude: location.longitude });
  }

  return (
    <form action={action} className="space-y-6">
      {state.message ? (
        <Alert tone={state.ok ? 'success' : 'error'}>{state.message}</Alert>
      ) : null}

      <section className="card p-4">
        <h2 className="mb-3 text-lg font-bold">Restaurant</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="field-label" htmlFor="name">
              Restaurant name
            </label>
            <input
              id="name"
              name="name"
              className="field-input"
              defaultValue={settings.name}
              required
            />
            {state.errors.name ? (
              <p className="field-error">{state.errors.name}</p>
            ) : null}
          </div>
          <div className="sm:col-span-2">
            <label className="field-label" htmlFor="address">
              Address
            </label>
            <input
              id="address"
              name="address"
              className="field-input"
              defaultValue={settings.address}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="phone">
              Phone
            </label>
            <input
              id="phone"
              name="phone"
              className="field-input"
              defaultValue={settings.phone}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              className="field-input"
              defaultValue={settings.email}
            />
            {state.errors.email ? (
              <p className="field-error">{state.errors.email}</p>
            ) : null}
          </div>
        </div>
      </section>

      <section className="card p-4">
        <h2 className="mb-3 text-lg font-bold">Location</h2>
        <input type="hidden" name="latitude" value={coords.latitude} />
        <input type="hidden" name="longitude" value={coords.longitude} />
        <LocationPicker
          latitude={coords.latitude}
          longitude={coords.longitude}
          onChange={handlePicked}
          heightClass="h-64"
        />
        <p className="mt-2 text-xs text-ink-500">
          The restaurant marker on the Active Order Map uses this point.
          Currently {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}.
        </p>
      </section>

      <section className="card p-4">
        <h2 className="mb-3 text-lg font-bold">Opening hours &amp; ordering</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="field-label" htmlFor="openingTime">
              Opening time
            </label>
            <input
              id="openingTime"
              name="openingTime"
              type="time"
              className="field-input"
              defaultValue={settings.openingTime}
              required
            />
            {state.errors.openingTime ? (
              <p className="field-error">{state.errors.openingTime}</p>
            ) : null}
          </div>
          <div>
            <label className="field-label" htmlFor="closingTime">
              Closing time
            </label>
            <input
              id="closingTime"
              name="closingTime"
              type="time"
              className="field-input"
              defaultValue={settings.closingTime}
              required
            />
            {state.errors.closingTime ? (
              <p className="field-error">{state.errors.closingTime}</p>
            ) : null}
            <p className="mt-1 text-xs text-ink-500">
              A closing time earlier than the opening time means the kitchen runs
              past midnight.
            </p>
          </div>
          <div>
            <label className="field-label" htmlFor="estimatedDeliveryMins">
              Estimated delivery (minutes)
            </label>
            <input
              id="estimatedDeliveryMins"
              name="estimatedDeliveryMins"
              type="number"
              min={5}
              max={240}
              className="field-input"
              defaultValue={settings.estimatedDeliveryMins}
              required
            />
          </div>
          <div>
            <label className="field-label" htmlFor="currency">
              Currency
            </label>
            <input
              id="currency"
              name="currency"
              className="field-input"
              defaultValue={settings.currency}
              required
            />
          </div>
        </div>

        <label className="mt-4 flex items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            name="onlineOrderingEnabled"
            className="h-4 w-4"
            defaultChecked={settings.onlineOrderingEnabled}
          />
          Accept online orders
        </label>
      </section>

      <section className="card p-4">
        <h2 className="mb-3 text-lg font-bold">Charges</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="field-label" htmlFor="minimumOrder">
              Minimum order ({settings.currency})
            </label>
            <input
              id="minimumOrder"
              name="minimumOrder"
              type="number"
              step="0.01"
              min="0"
              className="field-input"
              defaultValue={settings.minimumOrder.toFixed(2)}
              required
            />
          </div>
          <div>
            <label className="field-label" htmlFor="deliveryFee">
              Delivery fee ({settings.currency})
            </label>
            <input
              id="deliveryFee"
              name="deliveryFee"
              type="number"
              step="0.01"
              min="0"
              className="field-input"
              defaultValue={settings.deliveryFee.toFixed(2)}
              required
            />
          </div>
          <div>
            <label className="field-label" htmlFor="vatRate">
              VAT rate (0.05 = 5%)
            </label>
            <input
              id="vatRate"
              name="vatRate"
              type="number"
              step="0.0001"
              min="0"
              max="1"
              className="field-input"
              defaultValue={settings.vatRate.toFixed(4)}
              required
            />
            <label className="mt-2 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="vatEnabled"
                className="h-4 w-4"
                defaultChecked={settings.vatEnabled}
              />
              Charge VAT
            </label>
          </div>
        </div>
      </section>

      <SubmitButton className="btn-primary btn-lg" pendingLabel="Saving…">
        Save settings
      </SubmitButton>
    </form>
  );
}
