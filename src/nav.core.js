// Pure helpers for the driver map (tested). Distances in metres, times in seconds.
const R = 6371000;
const rad = (d) => (d * Math.PI) / 180;

export const haversine = (a, b) => {
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
};

const ok = (lat, lng) => lat !== "" && lng !== "" && lat != null && lng != null && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng)) && !(Number(lat) === 0 && Number(lng) === 0);

/** The customer's exact pin on a job (stored as drop.latitude / drop.longitude), or null. */
export const dropPin = (job) => (ok(job?.drop?.latitude, job?.drop?.longitude) ? { lat: Number(job.drop.latitude), lng: Number(job.drop.longitude) } : null);
/** The shop's pin on a job (pickup.coordinates), or null. */
export const pickupPin = (job) => (ok(job?.pickup?.coordinates?.lat, job?.pickup?.coordinates?.lng) ? { lat: Number(job.pickup.coordinates.lat), lng: Number(job.pickup.coordinates.lng) } : null);

export const km = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 10) * 10} m`);
export const mins = (s) => (s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min` : `${Math.max(1, Math.round(s / 60))} min`);

/** When the routing service is down: straight-line distance and a rough time at town speed. Always shown as approximate. */
export const straightLine = (a, b, kmh = 25) => { const distance = haversine(a, b); return { distance, duration: (distance / (kmh * 1000 / 3600)) * 1.0 }; };

/** Legs of a trip through `stops` ([me, pickup?, drop]), from a routing answer or, failing that, straight lines. */
export const legSummary = (stops, names, legs) => stops.slice(1).map((s, i) => {
  const real = legs?.[i];
  const f = real ? { distance: real.distance, duration: real.duration } : straightLine(stops[i], s);
  return { to: names[i], distance: f.distance, duration: f.duration, approx: !real };
});

export const NEAR_METRES = 150;
export const isNear = (me, target, metres = NEAR_METRES) => !!(me && target && haversine(me, target) <= metres);

/** Plain words for a browser location error (code 1 denied, 2 unavailable, 3 timeout). */
export const gpsMessage = (code, secure = true) => {
  if (!secure) return "Location only works on a secure (https) page.";
  if (code === 1) return "Location is blocked. Allow it for this site in your browser settings to see yourself on the map.";
  if (code === 3) return "Finding your location is taking too long. Move to open sky or try again.";
  return "Your phone could not find its location. Check that GPS is on, then try again.";
};

/** A tel: link that always includes the country code. */
export const telLink = (phone) => {
  const d = String(phone || "").replace(/[^\d+]/g, "");
  if (!d) return "";
  if (d.startsWith("+")) return `tel:${d}`;
  return /^[6-9]\d{9}$/.test(d) ? `tel:+91${d}` : `tel:${d}`;
};

/** What the driver's phone should do about sharing location, given the jobs on screen. */
export const jobMode = (jobs) => {
  const list = Array.isArray(jobs) ? jobs : [];
  if (list.some((j) => ["picked_up", "on_the_way"].includes(j.status))) return "transit";
  if (list.some((j) => ["assigned", "accepted"].includes(j.status))) return "pending";
  return "none";
};
/** Seconds between location updates: frequent while carrying an order, relaxed before pickup, none when idle. */
export const shareInterval = (mode) => (mode === "transit" ? 10_000 : mode === "pending" ? 30_000 : null);
/** Skip an update when the driver has barely moved, unless a minute has passed (so the customer still sees it is live). */
export const worthSending = (prev, next, nowMs, metres = 15, maxAgeMs = 60_000) => !prev || nowMs - prev.at >= maxAgeMs || haversine(prev, next) >= metres;
