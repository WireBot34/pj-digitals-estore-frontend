// Admin tables of categories / locations once they are long: search, sort, and "show more" instead of one endless list.
import { matchNames } from "../../listpick.core.js";

export const PAGE = 25;
export const NEW_DAYS = 30; // same as the server: how long a row is badged "New"
export const SORTS = [["order", "As arranged"], ["popular", "Most used"], ["new", "Newest"], ["name", "A to Z"]];

export const isNewRow = (row, now = Date.now()) => {
  const t = row?.createdAt ? new Date(row.createdAt).getTime() : 0;
  return Number.isFinite(t) && t > 0 && now - t < NEW_DAYS * 86_400_000;
};

/**
 * Filtered + sorted copy of the rows. `usage(row)` says how much a row is used (for "Most used").
 * Searching shows best matches first. Without a search, pinned rows lead and the chosen sort follows.
 */
export function viewRows(rows, { q = "", sort = "order", usage = () => 0 } = {}) {
  const all = Array.isArray(rows) ? rows : [];
  const needle = String(q || "").trim();
  if (needle) {
    const byName = new Map(all.map((r) => [r.name, r]));
    return matchNames(all.map((r) => r.name), needle).map((n) => byName.get(n));
  }
  const time = (r) => { const t = new Date(r.createdAt || 0).getTime(); return Number.isFinite(t) ? t : 0; };
  const cmp = { popular: (a, b) => usage(b) - usage(a), new: (a, b) => time(b) - time(a), name: (a, b) => String(a.name).localeCompare(String(b.name), "en", { sensitivity: "base" }) }[sort];
  const indexed = all.map((r, i) => [r, i]);
  indexed.sort((a, b) => (b[0].pinned ? 1 : 0) - (a[0].pinned ? 1 : 0) || (cmp ? cmp(a[0], b[0]) : 0) || a[1] - b[1]);
  return indexed.map((x) => x[0]);
}

/** The first `pages` pages of a list, and how many are left. */
export const pageOf = (list, pages = 1, size = PAGE) => ({ shown: list.slice(0, pages * size), more: Math.max(0, list.length - pages * size) });

/** Moving a row up or down only makes sense when the list is in the admin's own order and not filtered. */
export const canArrange = ({ q = "", sort = "order" } = {}) => !String(q).trim() && sort === "order";
