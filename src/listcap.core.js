// Long lists (areas we deliver to, categories) grow over time. The home page shows the first few and says how many are left.
// The lists arrive in the admin's priority order, so "first" means "most important".

/** { shown, hidden } for the first `n` items. Bad input gives an empty list. */
export function topN(list, n, total) {
  const a = Array.isArray(list) ? list.filter((x) => x != null && x !== "") : [];
  const k = Math.max(0, Math.floor(Number(n) || 0));
  // `total` is how many exist when the app was only sent the first part of a long list
  return { shown: a.slice(0, k), hidden: Math.max(0, Math.max(a.length, Number(total) || 0) - k) };
}

/** "A", "A and B", "A, B and C" */
export function joinNames(names) {
  const a = (names || []).map(String);
  if (a.length <= 1) return a.join("");
  return `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`;
}

/** "A, B, C and 7 more areas": for sentences that used to list every area. */
export function areasText(locations, n = 4, total) {
  const { shown, hidden } = topN(locations, n, total);
  if (!hidden) return joinNames(shown);
  return `${shown.join(", ")} and ${hidden} more area${hidden === 1 ? "" : "s"}`;
}
