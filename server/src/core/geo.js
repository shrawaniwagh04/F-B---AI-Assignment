// core/geo.js: straight-line distance (Q-01 interim default: "near" = haversine km
// from the kitchen, compared against sub.searchRadiusKm).

const EARTH_RADIUS_KM = 6371.0088; // mean Earth radius

function checkPoint(p, name) {
  if (!p || !Number.isFinite(p.lat) || !Number.isFinite(p.lng)) throw new TypeError(`${name} needs numeric lat and lng`);
  if (p.lat < -90 || p.lat > 90 || p.lng < -180 || p.lng > 180) throw new RangeError(`${name} is out of range`);
}

const rad = (deg) => (deg * Math.PI) / 180;

/** Great-circle distance in km between { lat, lng } points. */
export function haversineKm(a, b) {
  checkPoint(a, 'a');
  checkPoint(b, 'b');
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Round km to one decimal place (for display and comparisons shown to users). */
export function roundKm(km) {
  return Math.round(km * 10) / 10;
}

/** Distance rounded to 0.1 km. */
export function distanceKm(a, b) {
  return roundKm(haversineKm(a, b));
}

/** Is `b` within `radiusKm` of `a` (on the rounded distance shown to the user)? */
export function withinKm(a, b, radiusKm) {
  return distanceKm(a, b) <= radiusKm;
}

export const geo = { haversineKm, roundKm, distanceKm, withinKm };
export default geo;
