// Text that came from a customer or shop must never be placed into HTML as it is (map popups take HTML).
const MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeHtml = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => MAP[c]);
