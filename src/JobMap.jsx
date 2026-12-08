import React, { useEffect, useMemo, useRef, useState } from "react";
import { escapeHtml } from "./html.core";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Crosshair, ExternalLink, LocateFixed, Navigation, Phone, RefreshCw } from "lucide-react";
import { cx } from "./ui";
import { dropPin, gpsMessage, isNear, km, legSummary, mins, pickupPin, telLink, haversine } from "./nav.core";

/*
 * Free map for delivery partners — no API keys, no billing:
 *   tiles      OpenStreetMap          (tile.openstreetmap.org)
 *   addresses  Nominatim geocoding    (nominatim.openstreetmap.org, cached on the device)
 *   route      OSRM public router     (router.project-osrm.org; if it is down the map shows a straight line and says so)
 *   navigate   opens Google Maps / OpenStreetMap directions in the phone's map app
 * If an address can't be found, tap the map to drop the pin by hand (remembered for that job).
 */

const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };

// Nominatim asks for at most 1 request per second
let queue = Promise.resolve();
const geocode = (queries) => {
  const run = async () => {
    for (const q of queries.filter(Boolean)) {
      const key = `pj-geo:${q}`;
      const cached = read(key);
      if (cached) return cached;
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=in&q=${encodeURIComponent(q)}`, { headers: { Accept: "application/json" } });
        const rows = res.ok ? await res.json() : [];
        await new Promise((r) => setTimeout(r, 1100));
        if (rows[0]) { const hit = { lat: Number(rows[0].lat), lng: Number(rows[0].lon) }; write(key, hit); return hit; }
      } catch { /* try the next, simpler query */ }
    }
    return null;
  };
  const next = queue.then(run, run);
  queue = next.catch(() => {});
  return next;
};

const addressQueries = (a = {}) => {
  const place = a.location || a.city;
  return [
    [a.street || a.address, a.landmark, place, a.zipCode, "Kerala, India"].filter(Boolean).join(", "),
    [a.street || a.address, place, "Kerala, India"].filter(Boolean).join(", "),
    [a.landmark, place, "Kerala, India"].filter(Boolean).join(", "),
    a.zipCode ? `${a.zipCode}, Kerala, India` : "",
    place ? `${place}, Kerala, India` : "",
  ];
};

const pinIcon = (label, color) => L.divIcon({
  className: "",
  html: `<div style="width:32px;height:32px;border-radius:50% 50% 50% 0;background:${color};transform:rotate(-45deg);display:grid;place-items:center;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)"><span style="transform:rotate(45deg);color:#fff;font:700 13px system-ui">${label}</span></div>`,
  iconSize: [32, 32], iconAnchor: [16, 32],
});
const meIcon = L.divIcon({ className: "", html: '<div style="width:16px;height:16px;border-radius:50%;background:#2563eb;border:3px solid #fff;box-shadow:0 0 0 4px rgba(37,99,235,.25)"></div>', iconSize: [16, 16], iconAnchor: [8, 8] });

const gmaps = (p) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}&travelmode=driving`;
const osm = (p) => `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=%3B${p.lat}%2C${p.lng}`;
const ROUTE_GAP_MS = 15000; // at most one routing request per 15 s, however much the GPS jitters

export default function JobMap({ job }) {
  const el = useRef(null);
  const map = useRef(null);
  const layers = useRef({});
  // the customer's own pin (and the shop's) come first; only if they are missing do we search by address
  const [pickup, setPickup] = useState(pickupPin(job) || read(`pj-pin:${job._id}:pickup`));
  const [drop, setDrop] = useState(dropPin(job) || read(`pj-pin:${job._id}:drop`));
  const exactDrop = !!dropPin(job);
  const [me, setMe] = useState(null);
  const [gps, setGps] = useState(""); // a plain-words problem with the phone's location
  const [gpsTry, setGpsTry] = useState(0);
  const [route, setRoute] = useState(null);
  const [routeErr, setRouteErr] = useState("");
  const [routeTry, setRouteTry] = useState(0);
  const [status, setStatus] = useState("");
  const [placing, setPlacing] = useState(""); // "pickup" | "drop" while waiting for a map tap
  const [follow, setFollow] = useState(false);
  const lastRoute = useRef(0);
  const past = ["picked_up", "on_the_way"].includes(job.status); // already collected: only the drop matters now

  // find the addresses that have no pin
  useEffect(() => {
    let live = true;
    (async () => {
      if (!pickup && !past) { setStatus("Finding pickup…"); const p = await geocode(addressQueries({ street: job.pickup?.address, location: job.pickup?.location })); if (live && p) setPickup(p); }
      if (!drop) { setStatus("Finding delivery address…"); const d = await geocode(addressQueries(job.drop)); if (live && d) setDrop(d); }
      if (live) setStatus("");
    })();
    return () => { live = false; };
  }, [job._id]); // eslint-disable-line react-hooks/exhaustive-deps

  // my position (stops when the map is closed)
  useEffect(() => {
    if (!navigator.geolocation || !window.isSecureContext) { setGps(gpsMessage(2, !!window.isSecureContext)); return undefined; }
    setGps("");
    // rounded to ~100 m so small GPS jitter doesn't redraw the route all the time
    const r = (n) => Math.round(n * 1000) / 1000;
    const id = navigator.geolocation.watchPosition(
      (p) => { setGps(""); setMe((prev) => { const next = { lat: r(p.coords.latitude), lng: r(p.coords.longitude), exact: { lat: p.coords.latitude, lng: p.coords.longitude } }; return prev && prev.lat === next.lat && prev.lng === next.lng ? prev : next; }); },
      (err) => setGps(gpsMessage(err.code)),
      { enableHighAccuracy: true, maximumAge: 15000, timeout: 20000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [gpsTry]);

  // map
  useEffect(() => {
    map.current = L.map(el.current, { zoomControl: true, attributionControl: true }).setView([9.88, 76.72], 12); // Thodupuzha
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map.current);
    layers.current = { group: L.layerGroup().addTo(map.current) };
    map.current.on("dragstart", () => setFollow(false)); // the driver took the map: stop following
    return () => { map.current.remove(); map.current = null; };
  }, []);

  // tap to place a pin
  useEffect(() => {
    const m = map.current; if (!m || !placing) return undefined;
    const onClick = (e) => {
      const pt = { lat: e.latlng.lat, lng: e.latlng.lng };
      write(`pj-pin:${job._id}:${placing}`, pt);
      (placing === "pickup" ? setPickup : setDrop)(pt);
      setPlacing("");
    };
    m.on("click", onClick); m.getContainer().style.cursor = "crosshair";
    return () => { m.off("click", onClick); m.getContainer().style.cursor = ""; };
  }, [placing, job._id]);

  // route from me -> (pickup) -> drop. The last good route stays on screen while a new one loads or if it fails.
  const stops = useMemo(() => [me, !past && pickup, drop].filter(Boolean), [me, past, pickup, drop]);
  const names = useMemo(() => stops.slice(1).map((p) => (p === pickup && !past ? "pickup" : "customer")), [stops, pickup, past]);
  useEffect(() => {
    if (stops.length < 2) { setRoute(null); setRouteErr(""); return undefined; }
    let live = true;
    const ctrl = new AbortController();
    const wait = Math.max(0, ROUTE_GAP_MS - (Date.now() - lastRoute.current));
    const timer = setTimeout(async () => {
      lastRoute.current = Date.now();
      const kill = setTimeout(() => ctrl.abort(), 9000);
      try {
        const path = stops.map((p) => `${p.lng},${p.lat}`).join(";");
        const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${path}?overview=full&geometries=geojson`, { signal: ctrl.signal });
        const j = await res.json();
        const r = j.routes?.[0];
        if (!r) throw new Error("no route");
        if (live) { setRoute({ line: r.geometry.coordinates.map(([lng, lat]) => [lat, lng]), distance: r.distance, duration: r.duration, legs: r.legs }); setRouteErr(""); }
      } catch { if (live) setRouteErr("Route service is not reachable, so this is a straight line. Use Navigate for turn-by-turn directions."); }
      finally { clearTimeout(kill); }
    }, wait);
    return () => { live = false; clearTimeout(timer); ctrl.abort(); };
  }, [stops, routeTry]);

  // draw
  useEffect(() => {
    const m = map.current; if (!m) return;
    const g = layers.current.group; g.clearLayers();
    if (pickup && !past) L.marker(pickup, { icon: pinIcon("P", "#f59e0b") }).bindPopup(`<b>Pickup</b><br>${escapeHtml(job.pickup?.name || "Shop")}`).addTo(g);
    if (drop) L.marker(drop, { icon: pinIcon("D", "#16a34a") }).bindPopup(`<b>Deliver to</b><br>${escapeHtml(job.drop?.fullName || "Customer")}${exactDrop ? "<br>Customer's own pin" : ""}`).addTo(g);
    if (me) L.marker(me.exact || me, { icon: meIcon }).bindPopup("You are here").addTo(g);
    if (route && !routeErr) L.polyline(route.line, { color: "#4f46e5", weight: 5, opacity: 0.8 }).addTo(g);
    else if (stops.length > 1) L.polyline(stops.map((p) => [p.lat, p.lng]), { color: "#4f46e5", weight: 3, dashArray: "6 8" }).addTo(g);
  }, [pickup, drop, me, route, routeErr, past, stops, exactDrop, job.pickup?.name, job.drop?.fullName]); // eslint-disable-line react-hooks/exhaustive-deps

  const fit = () => {
    const m = map.current; if (!m) return;
    const pts = [pickup && !past && pickup, drop, me].filter(Boolean);
    if (pts.length) m.fitBounds(L.latLngBounds(pts.map((p) => [p.lat, p.lng])), { padding: [40, 40], maxZoom: 16 });
  };
  // zoom to the pins when they change (not on every GPS tick, so the driver can pan freely)
  useEffect(fit, [pickup, drop, past, !!me]); // eslint-disable-line react-hooks/exhaustive-deps
  // follow mode: keep my dot in view
  useEffect(() => { if (follow && me && map.current) map.current.panTo([me.exact?.lat ?? me.lat, me.exact?.lng ?? me.lng]); }, [follow, me]);

  const target = !past && pickup ? pickup : drop;
  const targetName = !past && pickup ? "pickup" : "customer";
  const away = me?.exact && target ? haversine(me.exact, target) : null;
  const near = me?.exact && isNear(me.exact, target);
  const legs = stops.length > 1 ? legSummary(stops, names, routeErr ? null : route?.legs) : [];
  const missing = [!pickup && !past && "pickup", !drop && "delivery"].filter(Boolean);
  const call = (label, phone) => (phone ? <a className="btn-secondary px-3 py-2 text-xs" href={telLink(phone)}><Phone size={14}/> {label}</a> : null);

  return <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
    <div className="relative">
      <div ref={el} className="h-72 w-full sm:h-96" style={{ zIndex: 0 }}/>
      <div className="absolute right-2 top-2 z-[500] flex flex-col gap-2">
        <button type="button" onClick={fit} title="Show the whole trip" aria-label="Show the whole trip" className="grid h-9 w-9 place-items-center rounded-lg bg-white shadow ring-1 ring-slate-300"><Crosshair size={16}/></button>
        {me && <button type="button" onClick={() => setFollow((v) => !v)} title="Follow my position" aria-label="Follow my position" aria-pressed={follow} className={cx("grid h-9 w-9 place-items-center rounded-lg shadow ring-1", follow ? "bg-blue-600 text-white ring-blue-700" : "bg-white ring-slate-300")}><LocateFixed size={16}/></button>}
      </div>
    </div>
    <div className="space-y-3 bg-white p-3 text-sm">
      {near && <p className="rounded-lg bg-emerald-50 p-2 text-xs font-semibold text-emerald-800" role="status">You are close to the {targetName}.</p>}
      <div className="flex flex-wrap items-center gap-2">
        {!past && call("Call shop", job.pickup?.phone)}
        {call("Call customer", job.drop?.phone)}
        {pickup && !past && <a className="btn-primary px-3 py-2 text-xs" href={gmaps(pickup)} target="_blank" rel="noreferrer"><Navigation size={14}/> Navigate to pickup</a>}
        {drop && <a className={cx("px-3 py-2 text-xs", past || !pickup ? "btn-primary" : "btn-secondary")} href={gmaps(drop)} target="_blank" rel="noreferrer"><Navigation size={14}/> Navigate to customer</a>}
        {target && <a className="btn-secondary px-2 py-2 text-xs" title="OpenStreetMap directions" href={osm(target)} target="_blank" rel="noreferrer"><ExternalLink size={13}/> OSM</a>}
      </div>
      {legs.length > 0 && <ul className="flex flex-wrap gap-2 text-xs font-bold text-indigo-700">{legs.map((l, i) => <li key={i} className="rounded-full bg-indigo-50 px-3 py-1">{l.approx ? "≈ " : ""}{km(l.distance)} · {l.approx ? "about " : ""}{mins(l.duration)} to {l.to}</li>)}</ul>}
      {away != null && <p className="text-xs text-slate-500">{km(away)} from the {targetName} in a straight line.</p>}
      {routeErr && <p className="flex flex-wrap items-center gap-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">{routeErr}<button type="button" onClick={() => setRouteTry((n) => n + 1)} className="inline-flex items-center gap-1 font-bold underline"><RefreshCw size={12}/> Try again</button></p>}
      {gps && <p className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-100 p-2 text-xs text-slate-700">{gps}<button type="button" onClick={() => setGpsTry((n) => n + 1)} className="inline-flex items-center gap-1 font-bold underline"><RefreshCw size={12}/> Try again</button></p>}
      {status && <p className="text-xs text-slate-500">{status}</p>}
      {drop && !exactDrop && !status && <p className="text-xs text-slate-500">The customer did not share a map pin, so this spot comes from the address. Check it before you go.</p>}
      {missing.length > 0 && !status && <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">Couldn't find the {missing.join(" and ")} address on the map. Tap a button below, then tap the map to drop the pin yourself.</p>}
      <div className="flex flex-wrap gap-2 text-xs">
        {!past && <button onClick={() => setPlacing(placing === "pickup" ? "" : "pickup")} className={cx("rounded-full border px-3 py-1.5 font-bold", placing === "pickup" ? "border-amber-500 bg-amber-50 text-amber-700" : "border-slate-200 text-slate-600")}><Crosshair size={12} className="mr-1 inline"/>{placing === "pickup" ? "Tap the map…" : pickup ? "Move pickup pin" : "Place pickup pin"}</button>}
        <button onClick={() => setPlacing(placing === "drop" ? "" : "drop")} className={cx("rounded-full border px-3 py-1.5 font-bold", placing === "drop" ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-200 text-slate-600")}><Crosshair size={12} className="mr-1 inline"/>{placing === "drop" ? "Tap the map…" : drop ? "Move delivery pin" : "Place delivery pin"}</button>
      </div>
    </div></div>;
}
