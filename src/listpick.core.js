// Pure rules for pickers over lists that keep growing (categories, locations). No React here, so they are easy to test.
// Few options: show them all (a plain select, or chips). Many options: search.

export const SMALL = 12; // at or below this many, everything is shown at once

/** Is the whole list small enough to show without search? `total` is how many exist, `shown` how many the app already has. */
export const isSmall = (total, shown) => Math.max(Number(total) || 0, Number(shown) || 0) <= SMALL;

/** The app only has the first part of the list (meta is capped): search has to ask the server. */
export const isTruncated = (total, shown) => (Number(total) || 0) > (Number(shown) || 0);

const fold = (s) => String(s ?? "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

/** Every name matching what was typed: starts-with, then word-starts, then anywhere. Same rule as the server's search. No limit. */
export function matchNames(names, q) {
  const list = Array.isArray(names) ? names.filter((x) => x != null && x !== "") : [];
  const needle = fold(String(q ?? "").slice(0, 60));
  if (!needle) return list;
  const a = [], b = [], c = [];
  for (const name of list) {
    const hay = fold(name);
    if (hay.startsWith(needle)) a.push(name);
    else if (hay.split(/[\s\-/(),]+/).some((w) => w.startsWith(needle))) b.push(name);
    else if (hay.includes(needle)) c.push(name);
  }
  return [...a, ...b, ...c];
}

/** The first `limit` (1 to 50, default 12) matches. */
export function filterNames(names, q, limit = 12) {
  const want = Math.floor(Number(limit));
  return matchNames(names, q).slice(0, want > 0 ? Math.min(50, want) : 12);
}

/** Adds or removes a name; never duplicates. */
export const toggleName = (list, name) => {
  const a = Array.isArray(list) ? list : [];
  return a.includes(name) ? a.filter((x) => x !== name) : [...a, name];
};

/** The list with `value` guaranteed to be in it (a hidden or far-down item that is already chosen must still show). */
export const withValue = (names, value) => {
  const a = Array.isArray(names) ? names : [];
  return value && !a.includes(value) ? [value, ...a] : a;
};

/** Next highlighted row for arrow keys; wraps around. */
export const moveActive = (current, count, delta) => (count <= 0 ? -1 : (((current < 0 ? (delta > 0 ? -1 : 0) : current) + delta) % count + count) % count);

/** The location name in `names` that equals `area` (ignoring case and spacing), or "" when there is none. */
export const exactName = (names, area) => {
  const want = String(area || "").trim().toLowerCase();
  if (!want) return "";
  return (names || []).find((n) => String(n).trim().toLowerCase() === want) || "";
};
