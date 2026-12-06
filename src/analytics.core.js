// What the storefront may report once a visitor has agreed. Pure rules; the server applies the same ones again.
// Keep EVENT_SPECS in step with server/utils/analytics.ts (a test checks that they match).

export const EVENT_SPECS = {
  page_view: ["path", "category", "location", "ref"],
  search: ["q", "results", "category"],
  product_view: ["id", "name", "category", "price"],
  add_to_cart: ["id", "name", "category", "price", "qty"],
  begin_checkout: ["items", "value"],
  purchase: ["value", "items", "method"],
};
export const PRIVATE_PREFIXES = ["/admin", "/workspace", "/account", "/orders", "/notifications", "/support", "/partner", "/cart", "/checkout", "/order-success"];
export const SESSION_IDLE_MS = 30 * 60_000;
export const FLUSH_MS = 5000;
export const MAX_QUEUE = 20;

// control characters and line separators out of text
const CONTROL = new RegExp("[\\u0000-\\u001f\\u007f\\u2028\\u2029]", "g");
const tidy = (v, max) => String(v ?? "").replace(CONTROL, " ").replace(/\s+/g, " ").trim().slice(0, max);

/** A search phrase with emails, phone numbers, long digit runs and links taken out. */
export function scrubQuery(raw, max = 60) {
  let s = tidy(raw, 200).toLowerCase();
  s = s.replace(/https?:\/\/\S+/g, " ").replace(/\S+@\S+/g, " ").replace(/\+?\d[\d\s\-().]{5,}\d/g, " ").replace(/\d{6,}/g, " ");
  return s.replace(/\s+/g, " ").trim().slice(0, max);
}

/** Path without query/hash, ids replaced. "" for pages that must never be reported (account, orders, checkout, admin...). */
export function pagePath(raw) {
  let p = tidy(raw, 200).split(/[?#]/)[0];
  if (!p.startsWith("/")) return "";
  p = p.replace(/\/[0-9a-f]{24}(?=\/|$)/gi, "/:id").replace(/\/+$/, "") || "/";
  return PRIVATE_PREFIXES.some((x) => p === x || p.startsWith(`${x}/`)) ? "" : p.slice(0, 120);
}

export const refererHost = (referrer, ownHost = "") => {
  try {
    const h = new URL(String(referrer)).hostname.replace(/^www\./, "").toLowerCase();
    return h && h !== String(ownHost).replace(/^www\./, "").toLowerCase() ? h.slice(0, 60) : "";
  } catch { return ""; }
};

export const deviceOf = (width) => (width < 640 ? "mobile" : width < 1024 ? "tablet" : "desktop");

/** One event ready to queue, or null if it is not allowed (unknown name, private page, nothing left to say). */
export function makeEvent(name, props = {}, now = Date.now()) {
  const keys = EVENT_SPECS[name];
  if (!keys) return null;
  const p = {};
  for (const k of keys) {
    const v = props?.[k];
    if (v === undefined || v === null || v === "") continue;
    if (k === "path") { const x = pagePath(v); if (x) p.path = x; }
    else if (k === "q") { const x = scrubQuery(v); if (x) p.q = x; }
    else if (["results", "qty", "items"].includes(k)) { const n = Number(v); if (Number.isFinite(n) && n >= 0) p[k] = Math.floor(n); }
    else if (["price", "value"].includes(k)) { const n = Number(v); if (Number.isFinite(n) && n >= 0) p[k] = Math.round(n * 100) / 100; }
    else { const x = tidy(v, k === "name" ? 80 : k === "id" ? 24 : 60); if (x) p[k] = x; }
  }
  if (name === "page_view" && !p.path) return null;
  if (name === "search" && !p.q) return null;
  if ((name === "product_view" || name === "add_to_cart") && !p.id) return null;
  return { n: name, t: now, p };
}

/** Keeps the same visit going until 30 quiet minutes pass. Returns { id, last, fresh } (fresh = a new visit began). */
export function nextSession(prev, now, makeId) {
  if (prev && prev.id && now - Number(prev.last) < SESSION_IDLE_MS) return { id: prev.id, last: now, fresh: false };
  return { id: makeId(), last: now, fresh: true };
}

/** A random visitor/session id: 32 hex characters. `bytes` is a function returning random 0-255 numbers (crypto in the browser). */
export const randomId = (bytes) => Array.from({ length: 16 }, () => (bytes() & 255).toString(16).padStart(2, "0")).join("");

export const TYPING_MS = 2500; // searches this close together are one search being typed
export const REPEAT_MS = 60_000; // the same search again within a minute (sorting, next page) is not a new search

/**
 * Adds an event to the queue. A search typed in pieces ("c", "ch", "cha"...) keeps only the last piece,
 * and the same search repeated (sort, filter, next page) is ignored. Returns the new queue and the last search seen.
 */
export function pushEvent(queue, e, lastSearch = null) {
  if (e.n !== "search") return { queue: [...queue, e], lastSearch };
  if (lastSearch && lastSearch.q === e.p.q && e.t - lastSearch.t < REPEAT_MS) return { queue, lastSearch };
  const at = queue.length - 1;
  const prev = at >= 0 && queue[at].n === "search" && e.t - queue[at].t < TYPING_MS ? at : -1;
  const next = prev >= 0 ? [...queue.slice(0, prev), ...queue.slice(prev + 1), e] : [...queue, e];
  return { queue: next, lastSearch: { q: e.p.q, t: e.t } };
}
