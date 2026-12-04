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
