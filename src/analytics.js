import { api } from "./api";
import { CONSENT_KEY, measuring, parseConsent, serializeConsent } from "./consent.core";
import { FLUSH_MS, MAX_QUEUE, deviceOf, makeEvent, nextSession, pushEvent, randomId, refererHost } from "./analytics.core";

// The browser side of analytics. Nothing here does anything until the visitor has agreed (see consent.core.js).
// The visitor id is random and only lives in this browser; it is deleted when the visitor says no.

const VID = "pj_vid", SID = "pj_sid";
let enabled = false; // the admin's master switch, from /api/meta
let queue = [];
let timer = null;
let sentReferrer = false;
let lastSearch = null;

const get = (store, k) => { try { return window[store].getItem(k); } catch { return null; } };
const put = (store, k, v) => { try { window[store].setItem(k, v); } catch { /* private mode: the choice just isn't remembered */ } };
const del = (store, k) => { try { window[store].removeItem(k); } catch { /* ignore */ } };
const rand = () => randomId(() => { try { return crypto.getRandomValues(new Uint8Array(1))[0]; } catch { return Math.floor(Math.random() * 256); } });
const signals = () => ({ gpc: typeof navigator !== "undefined" && navigator.globalPrivacyControl === true, dnt: typeof navigator !== "undefined" ? String(navigator.doNotTrack || "") : "" });

export const setAnalyticsEnabled = (on) => { enabled = on === true; if (!enabled) { queue = []; } };
export const consentState = () => parseConsent(get("localStorage", CONSENT_KEY)).state;
export const isMeasuring = () => measuring({ enabled, stored: get("localStorage", CONSENT_KEY), signals: signals() });
export const browserOptedOut = () => { const s = signals(); return s.gpc === true || s.dnt === "1" || s.dnt === "yes"; };

const ids = () => {
  let vid = get("localStorage", VID);
  if (!vid || !/^[0-9a-f]{32}$/.test(vid)) { vid = rand(); put("localStorage", VID, vid); }
  let prev = null;
  try { prev = JSON.parse(get("sessionStorage", SID) || "null"); } catch { prev = null; }
  const s = nextSession(prev, Date.now(), rand);
  put("sessionStorage", SID, JSON.stringify({ id: s.id, last: s.last }));
  return { vid, sid: s.id, fresh: s.fresh };
};

const payload = (events) => { const i = ids(); return { vid: i.vid, sid: i.sid, device: deviceOf(window.innerWidth || 1024), events }; };

export function flush(useBeacon = false) {
  clearTimeout(timer); timer = null;
  if (!queue.length || !isMeasuring()) { queue = []; return; }
  const events = queue.splice(0, queue.length);
  const body = JSON.stringify(payload(events));
  try {
    if (useBeacon && navigator.sendBeacon) { navigator.sendBeacon(`${(import.meta.env.VITE_API_URL || "").replace(/\/+$/, "")}/api/analytics/events`, new Blob([body], { type: "text/plain;charset=UTF-8" })); return; }
    api("/api/analytics/events", { method: "POST", body: JSON.parse(body) }).catch(() => {}); // a failed report is simply lost: analytics must never get in the way
  } catch { /* ignore */ }
}

/** Report something that happened. Does nothing without consent. Never throws. */
export function track(name, props) {
  try {
    if (!isMeasuring()) return;
    const e = makeEvent(name, props);
    if (!e) return;
    ({ queue, lastSearch } = pushEvent(queue, e, lastSearch));
    if (queue.length >= MAX_QUEUE) flush(); else if (!timer) timer = setTimeout(flush, FLUSH_MS);
  } catch { /* ignore */ }
}

/** A page was shown. The referrer (only its host) goes with the first page of a visit. */
export function trackPage(path, search = "") {
  const q = new URLSearchParams(search);
  const props = { path, category: q.get("category"), location: q.get("location") };
  if (!sentReferrer) { sentReferrer = true; props.ref = refererHost(document.referrer, location.hostname); }
  track("page_view", props);
}

/** The visitor's answer. Saying no (or changing to no) deletes the id here and asks the server to delete what it stored. */
export function setConsent(granted) {
  const was = consentState() === "granted";
  const vid = get("localStorage", VID);
  put("localStorage", CONSENT_KEY, serializeConsent(granted));
  if (!granted) {
    queue = [];
    del("localStorage", VID); del("sessionStorage", SID); sentReferrer = false;
    if (was && vid) { try { api("/api/analytics/me", { method: "DELETE", body: { vid } }).catch(() => {}); } catch { /* ignore */ } }
  }
  window.dispatchEvent(new Event("pj:consent"));
}

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => flush(true));
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(true); });
}
