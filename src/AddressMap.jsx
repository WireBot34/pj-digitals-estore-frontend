import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Crosshair } from "lucide-react";

// OpenStreetMap tiles, no key. One draggable pin: tap the map or drag the pin to move it.
const KERALA = [10.0, 76.5];
const icon = L.divIcon({
  className: "",
  html: '<div style="width:32px;height:32px;border-radius:50% 50% 50% 0;background:#dc2626;transform:rotate(-45deg);border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)"></div>',
  iconSize: [32, 32], iconAnchor: [16, 32],
});

export default function AddressMap({ pin, onPick }) {
  const el = useRef(null);
  const map = useRef(null);
  const marker = useRef(null);
  const cb = useRef(onPick);
  cb.current = onPick;

  useEffect(() => {
    const m = L.map(el.current, { zoomControl: true, attributionControl: true }).setView(pin ? [pin.lat, pin.lng] : KERALA, pin ? 17 : 8);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(m);
    m.on("click", (e) => cb.current(e.latlng.lat, e.latlng.lng));
    map.current = m;
    setTimeout(() => m.invalidateSize(), 50); // the box may have been hidden while it was laid out
    return () => { m.remove(); map.current = null; marker.current = null; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m || !pin) return;
    if (!marker.current) {
      marker.current = L.marker([pin.lat, pin.lng], { icon, draggable: true, keyboard: true, title: "Delivery spot. Drag to move." }).addTo(m);
      marker.current.on("dragend", () => { const p = marker.current.getLatLng(); cb.current(p.lat, p.lng); });
      m.setView([pin.lat, pin.lng], Math.max(m.getZoom(), 17));
    } else {
      marker.current.setLatLng([pin.lat, pin.lng]);
      if (!m.getBounds().contains([pin.lat, pin.lng])) m.panTo([pin.lat, pin.lng]);
    }
  }, [pin]);

  return <div className="relative">
    <div ref={el} className="h-64 w-full overflow-hidden rounded-lg border border-slate-200 sm:h-80" role="application" aria-label="Map. Tap to place the delivery pin, or drag the pin."/>
    {pin && <button type="button" title="Centre on the pin" aria-label="Centre on the pin" onClick={() => map.current?.setView([pin.lat, pin.lng], 17)} className="absolute right-2 top-2 z-[500] grid h-9 w-9 place-items-center rounded-lg bg-white shadow ring-1 ring-slate-300"><Crosshair size={16}/></button>}
  </div>;
}
