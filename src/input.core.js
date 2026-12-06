// Checks for values typed by shop owners and drivers. Plain functions, so they can be tested without a browser.

/** The 4-digit delivery code the customer reads out. Returns "" when fine, else a message. */
export function otpError(v) {
  const s = String(v ?? "").trim();
  if (!s) return "Enter the 4-digit code.";
  if (!/^\d{4}$/.test(s)) return "The code is 4 digits, for example 4821.";
  return "";
}

/** A reason that has to say something. */
export function reasonError(v, min = 3) {
  const s = String(v ?? "").trim();
  if (s.length < min) return `Write at least ${min} characters.`;
  return "";
}

/** Stock typed into a box: only a whole number from 0 up. Returns { ok, value, error }. */
export function parseStock(v) {
  const s = String(v ?? "").trim();
  if (s === "") return { ok: false, value: null, error: "Enter a number." };
  if (!/^\d+$/.test(s)) return { ok: false, value: null, error: "Use whole numbers only." };
  const n = Number(s);
  if (!Number.isSafeInteger(n) || n > 1000000) return { ok: false, value: null, error: "That number is too large." };
  return { ok: true, value: n, error: "" };
}

/** A price or cost typed into a box: a number from 0 up, at most 2 decimals. Empty means "not set". */
export function parseMoney(v) {
  const s = String(v ?? "").trim();
  if (s === "") return { ok: true, value: null, error: "" };
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return { ok: false, value: null, error: "Enter an amount like 250 or 250.50." };
  return { ok: true, value: Number(s), error: "" };
}

/** Last four characters only, for bank accounts and UPI ids shown on screen. */
export const maskTail = (v, keep = 4) => { const s = String(v ?? ""); return s.length <= keep ? s : `${"•".repeat(Math.min(8, s.length - keep))}${s.slice(-keep)}`; };

/** "anil.kumar@okhdfc" -> "an•••••@okhdfc": enough to recognise your own UPI id on screen, not enough to copy it from a shoulder. */
export const maskUpi = (v) => {
  const s = String(v ?? "").trim();
  const at = s.indexOf("@");
  if (at < 0) return maskTail(s, 2);
  const name = s.slice(0, at);
  return `${name.slice(0, Math.min(2, name.length))}${"•".repeat(Math.max(3, Math.min(6, name.length - 2)))}${s.slice(at)}`;
};

/** "" when a cost price is fine (empty means "not set"), otherwise what is wrong. */
export const costError = (v) => {
  const s = String(v ?? "").trim();
  if (s === "") return "";
  const n = Number(s);
  if (!Number.isFinite(n) || !/^\d+(\.\d{1,2})?$/.test(s)) return "Cost must be a number like 120 or 99.50";
  return n > 10_000_000 ? "That cost looks too high" : "";
};

/** "" when an ad's dates are fine. Dates are YYYY-MM-DD; the end date may be empty (runs until stopped). */
export const adDatesError = (startsAt, endsAt) => {
  const ok = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(new Date(`${d}T00:00:00Z`).getTime());
  if (startsAt && !ok(startsAt)) return "The start date is not a valid date.";
  if (endsAt && !ok(endsAt)) return "The end date is not a valid date.";
  if (startsAt && endsAt && endsAt < startsAt) return "The ad can't end before it starts.";
  return "";
};

const hasNum = (v) => v !== null && v !== undefined && String(v).trim() !== "" && Number.isFinite(Number(v));
/** Does this delivery or address really have a map pin? "" and null are not coordinates (Number("") is 0, which is a point in the sea). */
export const hasCoords = (d) => Boolean(d) && hasNum(d.latitude) && hasNum(d.longitude);
