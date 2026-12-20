export type TravelMode = 'driving' | 'transit' | 'walking';

// Exact plot location coordinates provided by the owner
export const PLOT_COORDS = {
  lat: 10.548385501838483,
  lng: 77.0192701394142,
} as const;

export const PLOT_MAPS_SHARE_URL = 'https://maps.app.goo.gl/nCnH482LhRu36rMy6';

export const PLOT_LOCATION_LABEL = `Sabari Garden, Manjanaickanur (${PLOT_COORDS.lat.toFixed(6)}, ${PLOT_COORDS.lng.toFixed(6)})`;

export interface DirectionsOptions {
  origin?: string;
  travelMode?: TravelMode;
}

/**
 * Builds a Google Maps Directions URL targeting Sabari Garden.
 * When `origin` is omitted, Google Maps routes from the visitor's current location.
 */
export function buildGoogleMapsDirectionsUrl(options: DirectionsOptions = {}): string {
  const travelMode: TravelMode = options.travelMode ?? 'driving';
  const params = new URLSearchParams({
    api: '1',
    destination: `${PLOT_COORDS.lat},${PLOT_COORDS.lng}`,
    travelmode: travelMode,
  });
  const trimmedOrigin = options.origin?.trim();
  if (trimmedOrigin) {
    params.set('origin', trimmedOrigin);
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

/**
 * Formats GPS latitude/longitude coordinates cleanly for Google Maps `origin`.
 */
export function formatCoordsParam(lat: number, lng: number): string {
  return `${lat.toFixed(6)},${lng.toFixed(6)}`;
}
