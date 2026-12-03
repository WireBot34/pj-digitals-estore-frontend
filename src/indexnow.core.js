// The IndexNow status reply, made safe to draw. Accepts { success, data } or the bare object.
export function normalizeIndexNow(reply) {
  const d = reply && typeof reply === "object" && reply.data && typeof reply.data === "object" ? reply.data : reply;
  if (!d || typeof d !== "object" || Array.isArray(d)) return null;
  const n = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const s = (v) => (typeof v === "string" ? v : "");
  const iso = (v) => { const t = typeof v === "string" ? Date.parse(v) : NaN; return Number.isFinite(t) ? t : null; };
  const last = d.last && typeof d.last === "object" ? { at: iso(d.last.at), status: n(d.last.status), urls: n(d.last.urls), note: s(d.last.note) } : null;
  return {
    enabled: !!d.enabled, keyInvalid: !!d.keyInvalid, keyFileUrl: s(d.keyFileUrl),
    pending: n(d.pending), sentTotal: n(d.sentTotal), last,
    lastError: s(d.lastError), lastErrorAt: iso(d.lastErrorAt), retryAt: iso(d.retryAt), allAgainAt: iso(d.allAgainAt),
  };
}

// One plain sentence for the top of the card.
export function indexNowHeadline(d, now = Date.now()) {
  if (!d) return "";
  if (d.keyInvalid) return "The key on the server is not valid. Use 8 to 128 letters, digits or dashes.";
  if (!d.enabled) return "Off. Add INDEXNOW_KEY on the server to turn it on.";
  if (d.lastError && d.retryAt && d.retryAt > now) return "Trouble reaching the search engines. It will try again by itself.";
  if (d.lastError && !d.last) return "The last attempt did not go through.";
  if (d.pending > 0) return `${d.pending} changed page${d.pending === 1 ? "" : "s"} will be sent shortly.`;
  if (d.last) return "On. Changed pages are sent automatically.";
  return "On. Nothing has changed since the server started, so nothing has been sent yet.";
}

// "in 12 minutes" / "5 minutes ago" for a timestamp (ms), relative to now.
export function minutesFrom(t, now = Date.now()) {
  if (!Number.isFinite(t)) return "";
  const m = Math.round(Math.abs(t - now) / 60000);
  const w = m < 1 ? "less than a minute" : m === 1 ? "1 minute" : m < 120 ? `${m} minutes` : `${Math.round(m / 60)} hours`;
  return t > now ? `in ${w}` : `${w} ago`;
}
