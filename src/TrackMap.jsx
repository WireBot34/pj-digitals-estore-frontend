import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Live map for the customer: where the order is going (your pin), the shop, and the driver as they move.
const dot = (color, label) => L.divIcon({ className: "", html: `<div style="width:30px;height:30px;border-radius:50%;background:${color};border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);display:grid;place-items:center;color:#fff;font:700 12px system-ui">${label}</div>`, iconSize: [30, 30], iconAnchor: [15, 15] });

export default function TrackMap({ driver, destination, shop }) {
  const el = useRef(null);
  const map = useRef(null);
  const layer = useRef({});
  const fitted = useRef(false);

  useEffect(() => {
    const m = L.map(el.current, { zoomControl: true }).setView(destination ? [destination.lat, destination.lng] : driver ? [driver.lat, driver.lng] : [9.88, 76.72], 14);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(m);
    map.current = m;
    setTimeout(() => m.invalidateSize(), 50);
    return () => { m.remove(); map.current = null; layer.current = {}; fitted.current = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = map.current; if (!m) return;
    const put = (key, pt, icon, title) => {
      if (!pt) { layer.current[key]?.remove(); delete layer.current[key]; return; }
      if (layer.current[key]) layer.current[key].setLatLng([pt.lat, pt.lng]);
      else layer.current[key] = L.marker([pt.lat, pt.lng], { icon, title, keyboard: false }).addTo(m);
    };
    put("dest", destination, dot("#16a34a", "You"), "Your delivery spot");
    put("shop", shop, dot("#f59e0b", "S"), shop?.name || "Shop");
    put("drv", driver, dot("#2563eb", "🛵"), "Delivery partner");
    const pts = [destination, driver].filter(Boolean);
    if (!pts.length) return;
    if (!fitted.current && pts.length > 1) { m.fitBounds(L.latLngBounds(pts.map((p) => [p.lat, p.lng])), { padding: [40, 40], maxZoom: 16 }); fitted.current = true; }
    else if (driver && !m.getBounds().contains([driver.lat, driver.lng])) m.panTo([driver.lat, driver.lng]); // driver left the view
  }, [driver, destination, shop]);

  return <div ref={el} className="h-64 w-full overflow-hidden rounded-lg border border-slate-200 sm:h-80" role="img" aria-label="Map showing your delivery partner on the way"/>;
}
