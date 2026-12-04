export function haversineDistanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function estimateRoadDistanceKm(lat1, lng1, lat2, lng2) {
  // Road factor 1.25x over straight-line Haversine when OSRM is unavailable
  return Math.round(haversineDistanceKm(lat1, lng1, lat2, lng2) * 1.25 * 10) / 10;
}

export const CITY_COORDINATES = {
  Nashik: { lat: 19.9975, lng: 73.7898 },
  Pune: { lat: 18.5204, lng: 73.8567 },
  Mumbai: { lat: 19.076, lng: 72.8777 },
  Nagpur: { lat: 21.1458, lng: 79.0882 },
  Aurangabad: { lat: 19.8762, lng: 75.3433 },
  Solapur: { lat: 17.6599, lng: 75.9064 },
  Kolhapur: { lat: 16.705, lng: 74.2433 },
  Satara: { lat: 17.6805, lng: 74.0183 },
};
