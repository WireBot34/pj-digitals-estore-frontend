// Pure helpers for the searchable shop / driver / product pickers.
export const PICK_LIMIT = 12;

/** Query-string params for one search: the typed text, a small page, and any fixed filters (e.g. status: "approved"). */
export const pickParams = (fixed, q, limit = PICK_LIMIT) => ({ ...fixed, search: String(q || "").trim(), limit });

/** Online drivers first, otherwise keep the server's order. */
export const onlineFirst = (rows) => [...rows].sort((a, b) => Number(!!b.isAvailable) - Number(!!a.isAvailable));

/** The picked row may not be in the current results (it was found by an earlier search): keep it visible at the top. */
export const withPicked = (rows, picked) => (picked && picked._id && !rows.some((r) => r._id === picked._id) ? [picked, ...rows] : rows);
