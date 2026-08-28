'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  loadGoogleMaps,
  mapsConfigured,
  readAddressComponents,
} from '@/lib/maps/loader';
import { Alert } from '@/components/ui/Alert';

export interface PickedLocation {
  latitude: number;
  longitude: number;
  formatted?: string;
  placeId?: string;
  street?: string;
  area?: string;
  city?: string;
  building?: string;
}

interface Props {
  latitude: number;
  longitude: number;
  onChange: (location: PickedLocation) => void;
  heightClass?: string;
}

const DUBAI: google.maps.LatLngLiteral = { lat: 25.2048, lng: 55.2708 };

/**
 * Map + search box + draggable pin + "use my current location".
 *
 * Degrades gracefully: if no API key is configured, or the script fails to
 * load, the customer can still type latitude/longitude manually and the rest
 * of the address form keeps working.
 */
export function LocationPicker({
  latitude,
  longitude,
  onChange,
  heightClass = 'h-64 sm:h-80',
}: Props) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const mapInstance = useRef<google.maps.Map | null>(null);
  const markerInstance = useRef<google.maps.Marker | null>(null);
  const geocoderInstance = useRef<google.maps.Geocoder | null>(null);
  const onChangeRef = useRef(onChange);

  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  /** Reverse-geocodes a point and reports it upwards. */
  const publish = useCallback(async (lat: number, lng: number) => {
    const base: PickedLocation = { latitude: lat, longitude: lng };
    const geocoder = geocoderInstance.current;
    if (!geocoder) {
      onChangeRef.current(base);
      return;
    }
    try {
      const response = await geocoder.geocode({ location: { lat, lng } });
      const best = response.results[0];
      if (!best) {
        onChangeRef.current(base);
        return;
      }
      onChangeRef.current({
        ...base,
        formatted: best.formatted_address,
        placeId: best.place_id,
        ...readAddressComponents(best.address_components),
      });
    } catch {
      onChangeRef.current(base);
    }
  }, []);

  useEffect(() => {
    if (!mapsConfigured()) {
      setError(
        'Map search is not configured yet. Enter the location manually, or add NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to .env.',
      );
      return;
    }

    let cancelled = false;
    const listeners: google.maps.MapsEventListener[] = [];

    loadGoogleMaps()
      .then((maps) => {
        if (cancelled || !mapRef.current) return;

        const start =
          latitude !== 0 || longitude !== 0 ? { lat: latitude, lng: longitude } : DUBAI;

        const map = new maps.Map(mapRef.current, {
          center: start,
          zoom: latitude !== 0 || longitude !== 0 ? 17 : 11,
          disableDefaultUI: true,
          zoomControl: true,
          clickableIcons: false,
          gestureHandling: 'greedy',
        });
        const marker = new maps.Marker({
          position: start,
          map,
          draggable: true,
          title: 'Delivery location — drag to adjust',
        });

        mapInstance.current = map;
        markerInstance.current = marker;
        geocoderInstance.current = new maps.Geocoder();

        listeners.push(
          marker.addListener('dragend', () => {
            const position = marker.getPosition();
            if (position) void publish(position.lat(), position.lng());
          }),
        );

        listeners.push(
          map.addListener('click', (event: google.maps.MapMouseEvent) => {
            if (!event.latLng) return;
            marker.setPosition(event.latLng);
            void publish(event.latLng.lat(), event.latLng.lng());
          }),
        );

        if (searchRef.current) {
          const autocomplete = new maps.places.Autocomplete(searchRef.current, {
            fields: ['geometry', 'formatted_address', 'place_id', 'address_components'],
            componentRestrictions: { country: ['ae'] },
          });
          listeners.push(
            autocomplete.addListener('place_changed', () => {
              const place = autocomplete.getPlace();
              const location = place.geometry?.location;
              if (!location) return;
              const lat = location.lat();
              const lng = location.lng();
              map.panTo({ lat, lng });
              map.setZoom(17);
              marker.setPosition({ lat, lng });
              onChangeRef.current({
                latitude: lat,
                longitude: lng,
                formatted: place.formatted_address,
                placeId: place.place_id,
                ...readAddressComponents(place.address_components),
              });
            }),
          );
        }
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setError(
          cause instanceof Error
            ? cause.message
            : 'Could not load the map. You can still enter the address manually.',
        );
      });

    return () => {
      cancelled = true;
      for (const listener of listeners) listener.remove();
    };
    // Deliberately runs once: subsequent coordinate changes are pushed with
    // the effect below rather than re-creating the map.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the pin in sync when the parent changes coordinates (e.g. the customer
  // picked a different saved address).
  useEffect(() => {
    const marker = markerInstance.current;
    const map = mapInstance.current;
    if (!marker || !map) return;
    if (latitude === 0 && longitude === 0) return;
    const current = marker.getPosition();
    if (
      current &&
      Math.abs(current.lat() - latitude) < 1e-7 &&
      Math.abs(current.lng() - longitude) < 1e-7
    ) {
      return;
    }
    marker.setPosition({ lat: latitude, lng: longitude });
    map.panTo({ lat: latitude, lng: longitude });
  }, [latitude, longitude]);

  function useCurrentLocation(): void {
    if (!navigator.geolocation) {
      setError('This browser cannot share your location.');
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setBusy(false);
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        markerInstance.current?.setPosition({ lat, lng });
        mapInstance.current?.panTo({ lat, lng });
        mapInstance.current?.setZoom(17);
        void publish(lat, lng);
      },
      () => {
        setBusy(false);
        setError(
          'We could not get your location. Allow location access, or drop the pin manually.',
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          ref={searchRef}
          type="text"
          className="field-input"
          placeholder="Search for a building, street or landmark"
          aria-label="Search for your delivery location"
          onKeyDown={(event) => {
            // Stop Enter in the search box from submitting the address form.
            if (event.key === 'Enter') event.preventDefault();
          }}
        />
        <button
          type="button"
          className="btn-secondary whitespace-nowrap"
          onClick={useCurrentLocation}
          disabled={busy}
        >
          {busy ? 'Locating…' : 'Use my location'}
        </button>
      </div>

      <div
        ref={mapRef}
        className={`${heightClass} w-full overflow-hidden rounded-lg border border-ink-300 bg-ink-100`}
        role="application"
        aria-label="Delivery location map"
      />

      <p className="text-xs text-ink-500">
        Tap the map or drag the pin to set the exact delivery point.
      </p>

      {error ? <Alert tone="warning">{error}</Alert> : null}
    </div>
  );
}
