'use client';

import { useEffect, useRef, useState } from 'react';
import { useActiveOrders } from '@/hooks/useActiveOrders';
import { loadGoogleMaps, mapsConfigured } from '@/lib/maps/loader';
import { Alert } from '@/components/ui/Alert';
import { formatClock, googleMapsDirectionsUrl } from '@/lib/format';
import { formatMoney } from '@/lib/money';
import { STATUS_ADMIN_LABEL } from '@/lib/orders/status';
import type { OrderView } from '@/types';

interface Props {
  initialOrders: OrderView[];
  restaurant: { name: string; latitude: number; longitude: number };
  timezone: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function infoWindowHtml(order: OrderView, timezone: string): string {
  const address = [
    order.address.apartment,
    order.address.building,
    order.address.street,
    order.address.area,
    order.address.city,
  ]
    .filter(Boolean)
    .join(', ');

  return `
    <div style="min-width:220px;font-family:system-ui,sans-serif;line-height:1.45">
      <div style="font-weight:800;font-size:15px">${escapeHtml(order.orderNumber)}</div>
      <div style="margin-top:4px">${escapeHtml(order.customerName)}</div>
      <div><a href="tel:${escapeHtml(order.customerPhone.replace(/[^+0-9]/g, ''))}">${escapeHtml(order.customerPhone)}</a></div>
      <div style="margin-top:6px;color:#475569">${escapeHtml(address)}</div>
      <div style="margin-top:6px">Placed ${escapeHtml(formatClock(order.placedAt, timezone))}</div>
      <div>Status: <strong>${escapeHtml(STATUS_ADMIN_LABEL[order.status])}</strong></div>
      <div>Total: <strong>${escapeHtml(formatMoney(order.grandTotal, order.currency))}</strong></div>
      <div style="margin-top:8px">
        <a href="${escapeHtml(googleMapsDirectionsUrl(order.address.latitude, order.address.longitude))}"
           target="_blank" rel="noopener noreferrer"
           style="color:#c2410c;font-weight:700">Open in Google Maps</a>
      </div>
    </div>
  `;
}

/**
 * One map with the restaurant plus every active delivery location.
 * Markers are rebuilt whenever the polled order list changes.
 */
export function ActiveOrdersMap({ initialOrders, restaurant, timezone }: Props) {
  const { orders, lastUpdated, error } = useActiveOrders(initialOrders);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const infoRef = useRef<google.maps.InfoWindow | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!mapsConfigured()) {
      setMapError(
        'Google Maps is not configured. Add NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to .env to see the map.',
      );
      return;
    }

    let cancelled = false;
    loadGoogleMaps()
      .then((maps) => {
        if (cancelled || !containerRef.current) return;
        const map = new maps.Map(containerRef.current, {
          center: { lat: restaurant.latitude, lng: restaurant.longitude },
          zoom: 12,
          disableDefaultUI: false,
          streetViewControl: false,
          mapTypeControl: false,
        });
        mapRef.current = map;
        infoRef.current = new maps.InfoWindow();

        new maps.Marker({
          position: { lat: restaurant.latitude, lng: restaurant.longitude },
          map,
          title: restaurant.name,
          label: { text: 'R', color: '#ffffff', fontWeight: '700' },
          zIndex: 999,
        });

        setReady(true);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setMapError(
          cause instanceof Error ? cause.message : 'Could not load Google Maps.',
        );
      });

    return () => {
      cancelled = true;
    };
  }, [restaurant.latitude, restaurant.longitude, restaurant.name]);

  // Rebuild order markers whenever the list changes.
  useEffect(() => {
    const map = mapRef.current;
    const maps = typeof window !== 'undefined' ? window.google?.maps : undefined;
    if (!ready || !map || !maps) return;

    for (const marker of markersRef.current) marker.setMap(null);
    markersRef.current = [];

    const bounds = new maps.LatLngBounds();
    bounds.extend({ lat: restaurant.latitude, lng: restaurant.longitude });

    orders.forEach((order, index) => {
      const marker = new maps.Marker({
        position: { lat: order.address.latitude, lng: order.address.longitude },
        map,
        title: `${order.orderNumber} — ${order.customerName}`,
        label: {
          text: String(index + 1),
          color: '#ffffff',
          fontWeight: '700',
        },
      });
      marker.addListener('click', () => {
        infoRef.current?.setContent(infoWindowHtml(order, timezone));
        infoRef.current?.open({ map, anchor: marker });
      });
      markersRef.current.push(marker);
      bounds.extend({
        lat: order.address.latitude,
        lng: order.address.longitude,
      });
    });

    if (orders.length > 0) map.fitBounds(bounds, 48);
  }, [orders, ready, restaurant.latitude, restaurant.longitude, timezone]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink-900">Active order map</h1>
          <p className="text-sm text-ink-600">
            {orders.length} delivery location{orders.length === 1 ? '' : 's'}
            {lastUpdated ? ` · updated ${formatClock(lastUpdated, timezone)}` : null}
          </p>
        </div>
      </div>

      {error ? <Alert tone="warning">{error}</Alert> : null}
      {mapError ? <Alert tone="warning">{mapError}</Alert> : null}

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div
          ref={containerRef}
          className="h-[60vh] min-h-[20rem] w-full overflow-hidden rounded-xl border border-ink-300 bg-ink-200"
          role="application"
          aria-label="Map of active delivery locations"
        />

        <ol className="card max-h-[60vh] space-y-2 overflow-y-auto p-3 text-sm">
          {orders.length === 0 ? (
            <li className="p-4 text-center text-ink-500">No active deliveries.</li>
          ) : (
            orders.map((order, index) => (
              <li key={order.id} className="rounded-lg border border-ink-200 p-3">
                <p className="font-bold">
                  {index + 1}. {order.orderNumber}
                </p>
                <p className="text-ink-700">{order.customerName}</p>
                <p className="text-ink-600">
                  {order.address.area}, {order.address.city}
                </p>
                <p className="mt-1 text-ink-600">
                  {STATUS_ADMIN_LABEL[order.status]} ·{' '}
                  {formatMoney(order.grandTotal, order.currency)}
                </p>
                <a
                  className="mt-1 inline-block font-semibold text-brand-700 underline"
                  href={googleMapsDirectionsUrl(
                    order.address.latitude,
                    order.address.longitude,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open in Google Maps
                </a>
              </li>
            ))
          )}
        </ol>
      </div>
    </div>
  );
}
