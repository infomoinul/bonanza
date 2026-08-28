'use client';

/**
 * Loads the Google Maps JavaScript API exactly once per page, no matter how
 * many map components mount. The key is the *browser* key
 * (NEXT_PUBLIC_GOOGLE_MAPS_API_KEY) which must be restricted by HTTP referrer
 * and limited to Maps JavaScript API + Places + Geocoding in Google Cloud
 * Console. The unrestricted server key is never sent to the browser.
 */

const SCRIPT_ID = 'bonanza-google-maps';
let loadPromise: Promise<typeof google.maps> | null = null;

export class MapsUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MapsUnavailableError';
  }
}

export function mapsApiKey(): string {
  return process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? '';
}

export function mapsConfigured(): boolean {
  return mapsApiKey().length > 0;
}

export function loadGoogleMaps(): Promise<typeof google.maps> {
  if (typeof window === 'undefined') {
    return Promise.reject(new MapsUnavailableError('Maps can only load in a browser.'));
  }
  if (window.google?.maps) return Promise.resolve(window.google.maps);
  if (loadPromise) return loadPromise;

  const key = mapsApiKey();
  if (!key) {
    return Promise.reject(
      new MapsUnavailableError(
        'NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is not set. Add it to .env to enable the map.',
      ),
    );
  }

  loadPromise = new Promise<typeof google.maps>((resolve, reject) => {
    const existing = document.getElementById(SCRIPT_ID);
    if (existing) {
      existing.addEventListener('load', () => {
        if (window.google?.maps) resolve(window.google.maps);
        else reject(new MapsUnavailableError('Google Maps failed to initialise.'));
      });
      return;
    }

    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.async = true;
    script.defer = true;
    script.src =
      'https://maps.googleapis.com/maps/api/js' +
      `?key=${encodeURIComponent(key)}` +
      '&libraries=places' +
      '&loading=async' +
      '&v=weekly';
    script.onload = () => {
      if (window.google?.maps) resolve(window.google.maps);
      else reject(new MapsUnavailableError('Google Maps failed to initialise.'));
    };
    script.onerror = () => {
      loadPromise = null;
      reject(
        new MapsUnavailableError(
          'Could not load Google Maps. Check the API key and its referrer restrictions.',
        ),
      );
    };
    document.head.appendChild(script);
  });

  return loadPromise;
}

/** Pulls the useful pieces out of a geocoder / places address component list. */
export function readAddressComponents(
  components: google.maps.GeocoderAddressComponent[] | undefined,
): { street: string; area: string; city: string; building: string } {
  const find = (type: string): string =>
    components?.find((component) => component.types.includes(type))?.long_name ?? '';

  return {
    building: find('premise') || find('street_number'),
    street: find('route'),
    area:
      find('sublocality_level_1') ||
      find('sublocality') ||
      find('neighborhood') ||
      find('administrative_area_level_2'),
    city: find('locality') || find('administrative_area_level_1'),
  };
}
