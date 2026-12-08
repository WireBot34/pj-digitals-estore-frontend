import React, { Suspense, lazy, useRef, useState } from "react";
import { MapPin, Search } from "lucide-react";
import { api } from "./api";
import { exactName } from "./listpick.core";
import { PHONE_COUNTRIES, joinPhone, parsePhone, splitPhone } from "./phone.core";

const AddressMap = lazy(() => import("./AddressMap")); // Leaflet only loads when a map is opened

const hasPin = (a) => a && a.latitude !== "" && a.longitude !== "" && a.latitude != null && a.longitude != null && Number.isFinite(Number(a.latitude)) && Number.isFinite(Number(a.longitude));

/** Mobile number with a country code. `value` and `onChange` use +<code><number>. */
export function PhoneField({ id, value, onChange, invalid, describedBy }) {
  const { dial, national } = splitPhone(value);
  return <div className="mt-1 flex gap-2">
    <select aria-label="Country code" className="input w-28 shrink-0" value={dial} onChange={(e) => onChange(joinPhone(e.target.value, national))}>
      {PHONE_COUNTRIES.map((c) => <option key={c.code} value={c.dial}>{c.flag} +{c.dial}</option>)}
    </select>
    <input id={id} className={`input min-w-0 flex-1 ${invalid ? "border-red-500" : ""}`} inputMode="tel" autoComplete="tel-national" placeholder="Mobile number" value={national} aria-invalid={invalid ? "true" : undefined} aria-describedby={describedBy}
      onChange={(e) => onChange(joinPhone(dial, e.target.value))}/>
  </div>;
}

/** Add a number to an address that was saved without one. */
export function FixPhone({ address, token, tell, onSaved }) {
  const [v, setV] = useState("");
  const [busy, setBusy] = useState(false);
  const ok = parsePhone(v).valid;
  const save = async () => {
    setBusy(true);
    try { await api(`/api/address/${address._id}`, { token: await token(), method: "PUT", body: { phone: parsePhone(v).e164 } }); tell("Mobile number saved."); onSaved(); }
    catch (e) { tell(e.message, "error"); } finally { setBusy(false); }
  };
  return <div className="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
    <p className="font-medium">This address needs a mobile number so the delivery partner can call you.</p>
    <div className="mt-2 flex flex-wrap items-start gap-2"><div className="min-w-[14rem] flex-1"><PhoneField value={v} onChange={setV}/></div><button type="button" disabled={!ok || busy} onClick={save} className="btn-primary mt-1 px-4 py-2 disabled:opacity-50">{busy ? "Saving..." : "Save number"}</button></div>
  </div>;
}

const NAMES = ["street", "city", "state", "zipCode"];

/** Delivery pin: use the phone's location, search a place, or tap/drag the pin on a map. The address fields are filled from the spot. */
export function PinPicker({ form, setForm, locations = [], token }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState(null); // what the map service says is at the pin
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null);
  const seq = useRef(0);
  const pinned = hasPin(form);
  const pin = pinned ? { lat: Number(form.latitude), lng: Number(form.longitude) } : null;

  // The service area from the map service must be one of OUR locations. The page only holds the first 100, so a miss is checked on the server.
  const areaOf = async (area) => {
    const local = exactName(locations, area);
    if (local || !area) return local;
    try { const r = await api(`/api/locations?q=${encodeURIComponent(area)}&limit=5`); return exactName((r.data || []).map((x) => x.name ?? x), area); }
    catch { return ""; }
  };
  const apply = async (p, overwrite) => {
    const fields = { street: p.street, city: p.city, state: p.state, zipCode: p.zipCode, location: await areaOf(p.serviceArea) };
    setForm((f) => {
      const next = { ...f };
      for (const [k, v] of Object.entries(fields)) if (v && (overwrite || !f[k])) next[k] = v;
      return next;
    });
  };

  const lookup = async (lat, lng) => {
    const id = ++seq.current;
    setBusy(true); setNote("");
    try {
      const r = await api(`/api/geo/reverse?lat=${lat}&lng=${lng}`, { token: await token() });
      if (id !== seq.current) return; // a newer drop replaced this one
      setPlace(r.data || null);
      if (r.data) apply(r.data, false);
      else setNote("No address found at this spot. Fill it in by hand.");
    } catch { if (id === seq.current) { setPlace(null); setNote("Could not look up the address. The pin is saved; please fill the address in by hand."); } }
    finally { if (id === seq.current) setBusy(false); }
  };

  const setPoint = (lat, lng) => {
    setForm((f) => ({ ...f, latitude: Number(lat.toFixed(6)), longitude: Number(lng.toFixed(6)) }));
    lookup(lat, lng);
  };

  const locate = () => {
    if (!navigator.geolocation || !window.isSecureContext) { setNote("This browser can't share its location here. Pick the spot on the map instead."); setOpen(true); return; }
    setBusy(true); setNote("Finding you...");
    navigator.geolocation.getCurrentPosition(
      (pos) => { setOpen(true); setPoint(pos.coords.latitude, pos.coords.longitude); },
      (err) => { setBusy(false); setNote(err.code === 1 ? "Location permission is off. Allow it in your browser settings, or pick the spot on the map." : err.code === 3 ? "Finding your location took too long. Try again, or pick the spot on the map." : "Could not get your location. Pick the spot on the map instead."); setOpen(true); },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
    );
  };

  const find = async () => {
    if (query.trim().length < 3) return;
    setBusy(true); setNote(""); setResults(null);
    try { const r = await api(`/api/geo/search?q=${encodeURIComponent(query.trim())}`, { token: await token() }); setResults(r.data || []); if (!r.data?.length) setNote("Nothing found. Try a nearby landmark or town."); }
    catch { setNote("Search is not available right now. Pick the spot on the map instead."); }
    finally { setBusy(false); }
  };
  const choose = (p) => { ++seq.current; setBusy(false); setNote(""); setResults(null); // a map lookup still in flight must not overwrite this choice
    setOpen(true); setForm((f) => ({ ...f, latitude: p.lat, longitude: p.lng })); setPlace(p); apply(p, false); };

  const differs = place && NAMES.some((k) => place[k] && String(form[k] || "").trim().toLowerCase() !== place[k].toLowerCase());

  return <div className="sm:col-span-2 rounded-lg bg-slate-50 p-3 text-sm">
    <p className="font-medium">Delivery pin <span className="font-normal text-slate-500">(helps the delivery partner find your door)</span></p>
    <div className="mt-2 flex flex-wrap gap-2">
      <button type="button" onClick={locate} disabled={busy} aria-busy={busy} className="btn-secondary px-3 py-1.5 text-xs"><MapPin size={14}/> Use my current location</button>
      <button type="button" onClick={() => setOpen((o) => !o)} className="btn-secondary px-3 py-1.5 text-xs">{open ? "Hide map" : pinned ? "Adjust on map" : "Pick on map"}</button>
      {pinned && <button type="button" className="px-2 text-xs underline" onClick={() => { ++seq.current; setBusy(false); setNote(""); setForm((f) => ({ ...f, latitude: "", longitude: "" })); setPlace(null); }}>Remove pin</button>}
    </div>
    {open && <div className="mt-3 space-y-3">
      <div className="flex gap-2"><input className="input min-w-0 flex-1 py-1.5" placeholder="Search a place or landmark" aria-label="Search a place" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); find(); } }}/><button type="button" onClick={find} disabled={busy || query.trim().length < 3} aria-busy={busy} className="btn-secondary px-3 py-1.5 text-xs disabled:opacity-50"><Search size={14}/> Search</button></div>
      {results?.length > 0 && <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">{results.map((p, i) => <li key={i}><button type="button" onClick={() => choose(p)} className="w-full px-3 py-2 text-left text-xs hover:bg-slate-50">{p.display}</button></li>)}</ul>}
      <Suspense fallback={<p className="text-xs text-slate-500">Loading map...</p>}><AddressMap pin={pin} onPick={setPoint}/></Suspense>
      <p className="text-xs text-slate-500">Tap the map or drag the pin to the exact spot.</p>
    </div>}
    {busy && <p className="mt-2 text-xs text-slate-600" role="status">Working...</p>}
    {!busy && pinned && !note && <p className="mt-2 text-xs text-green-700" role="status">Pin saved.</p>}
    {note && <p className="mt-2 text-xs text-slate-700" role="status">{note}</p>}
    {differs && !busy && <div className="mt-2 rounded-lg bg-white p-2 text-xs ring-1 ring-slate-200"><p className="text-slate-600">The pin is near: {place.display}</p><button type="button" className="mt-1 font-semibold text-brand-700 underline" onClick={() => apply(place, true)}>Use this address</button></div>}
  </div>;
}
