/**
 * A deliberately small, hand-written declaration of the Google Maps JavaScript
 * API surface this project actually uses.
 *
 * Using our own declaration instead of `@types/google.maps` keeps the build
 * independent of that package's release cadence, and documents exactly which
 * Maps features the app depends on — Maps JavaScript API, Places (Autocomplete)
 * and Geocoding. Restrict the browser API key to those three.
 */

declare global {
  interface Window {
    google?: typeof google;
    /** Callback name used by the loader in lib/maps/loader.ts. */
    __bonanzaMapsReady?: () => void;
  }

  namespace google.maps {
    interface LatLngLiteral {
      lat: number;
      lng: number;
    }

    class LatLng {
      constructor(lat: number, lng: number);
      lat(): number;
      lng(): number;
      toJSON(): LatLngLiteral;
    }

    class LatLngBounds {
      constructor();
      extend(point: LatLng | LatLngLiteral): LatLngBounds;
      isEmpty(): boolean;
    }

    interface MapOptions {
      center?: LatLng | LatLngLiteral;
      zoom?: number;
      mapId?: string;
      disableDefaultUI?: boolean;
      zoomControl?: boolean;
      streetViewControl?: boolean;
      mapTypeControl?: boolean;
      fullscreenControl?: boolean;
      clickableIcons?: boolean;
      gestureHandling?: string;
    }

    class Map {
      constructor(element: HTMLElement, options?: MapOptions);
      setCenter(latLng: LatLng | LatLngLiteral): void;
      getCenter(): LatLng | undefined;
      setZoom(zoom: number): void;
      getZoom(): number | undefined;
      fitBounds(bounds: LatLngBounds, padding?: number): void;
      addListener(eventName: string, handler: (event: MapMouseEvent) => void): MapsEventListener;
      panTo(latLng: LatLng | LatLngLiteral): void;
    }

    interface MapMouseEvent {
      latLng: LatLng | null;
    }

    interface MapsEventListener {
      remove(): void;
    }

    interface Icon {
      url: string;
      scaledSize?: Size;
    }

    class Size {
      constructor(width: number, height: number);
    }

    interface MarkerOptions {
      position?: LatLng | LatLngLiteral;
      map?: Map | null;
      draggable?: boolean;
      title?: string;
      label?: string | { text: string; color?: string; fontWeight?: string };
      icon?: string | Icon;
      zIndex?: number;
    }

    class Marker {
      constructor(options?: MarkerOptions);
      setPosition(latLng: LatLng | LatLngLiteral): void;
      getPosition(): LatLng | undefined;
      setMap(map: Map | null): void;
      addListener(eventName: string, handler: (event: MapMouseEvent) => void): MapsEventListener;
    }

    interface InfoWindowOptions {
      content?: string | HTMLElement;
    }

    class InfoWindow {
      constructor(options?: InfoWindowOptions);
      setContent(content: string | HTMLElement): void;
      open(options: { map: Map; anchor?: Marker }): void;
      close(): void;
    }

    interface GeocoderAddressComponent {
      long_name: string;
      short_name: string;
      types: string[];
    }

    interface GeocoderResult {
      formatted_address: string;
      address_components: GeocoderAddressComponent[];
      place_id: string;
      geometry: { location: LatLng };
    }

    interface GeocoderRequest {
      location?: LatLng | LatLngLiteral;
      address?: string;
    }

    interface GeocoderResponse {
      results: GeocoderResult[];
    }

    class Geocoder {
      geocode(request: GeocoderRequest): Promise<GeocoderResponse>;
    }

    namespace places {
      interface PlaceGeometry {
        location?: LatLng;
      }

      interface PlaceResult {
        formatted_address?: string;
        name?: string;
        place_id?: string;
        geometry?: PlaceGeometry;
        address_components?: GeocoderAddressComponent[];
      }

      interface AutocompleteOptions {
        fields?: string[];
        componentRestrictions?: { country: string | string[] };
        types?: string[];
      }

      class Autocomplete {
        constructor(input: HTMLInputElement, options?: AutocompleteOptions);
        addListener(eventName: string, handler: () => void): MapsEventListener;
        getPlace(): PlaceResult;
      }
    }
  }
}

export {};
