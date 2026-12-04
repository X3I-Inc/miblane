/**
 * Where address suggestions lean. A city page leans to that city; everywhere
 * else nothing is set, so Google leans to wherever the customer is browsing
 * from and every US city's addresses come up. It only reorders suggestions:
 * the country restriction (US) is what limits them. Safe to import from the client.
 */

export interface LatLngLiteral {
  lat: number;
  lng: number;
}

/** A city page's area: its center, and its state so an address that names
 * another state can still be found. */
export interface SearchArea extends LatLngLiteral {
  state?: string;
}

export interface Bounds {
  south: number;
  west: number;
  north: number;
  east: number;
}

/** About 35 miles each way, enough for a metro area and its airports. */
const HALF_SPAN_DEG = 0.5;

export function searchBounds(center?: LatLngLiteral): Bounds | null {
  if (!center) return null;
  // A degree of longitude shrinks towards the poles; keep the box about square.
  const lngSpan = HALF_SPAN_DEG / Math.cos((center.lat * Math.PI) / 180);
  return {
    south: center.lat - HALF_SPAN_DEG,
    north: center.lat + HALF_SPAN_DEG,
    west: center.lng - lngSpan,
    east: center.lng + lngSpan,
  };
}
