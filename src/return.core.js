// Returns: what the customer can ask for and how the answer reads (pure, tested). The server checks everything again.
const HOUR = 3600_000;

/** Is the window (hours after delivery) still open? */
export const windowOpen = (deliveredAt, hours, now = new Date()) => {
  const t = new Date(deliveredAt).getTime();
  return Number.isFinite(t) && now.getTime() - t <= Math.max(0, Number(hours) || 0) * HOUR;
};
export const hoursLeft = (deliveredAt, hours, now = new Date()) =>
  windowOpen(deliveredAt, hours, now) ? Math.max(0, Math.ceil((new Date(deliveredAt).getTime() + hours * HOUR - now.getTime()) / HOUR)) : 0;

const idOf = (p) => String(p?._id ?? p ?? "");

/** How many of each product can still be sent back: bought, minus what an approved request already covers. */
export const remainingQty = (order, requests = []) => {
  const used = {};
  for (const r of requests) if (r.status === "approved" && String(r.order) === String(order._id)) for (const it of r.items || []) used[idOf(it.product)] = (used[idOf(it.product)] || 0) + it.quantity;
  return (order.items || []).map((it) => ({ product: idOf(it.product), name: it.name || it.product?.name || "Item", price: it.price, image: it.image, left: Math.max(0, it.quantity - (used[idOf(it.product)] || 0)) }));
};

/** The open request for an order, or the latest decided one (so the order can show where things stand). */
export const requestFor = (order, requests = []) => {
  const mine = requests.filter((r) => String(r.order) === String(order._id));
  return mine.find((r) => r.status === "requested") || mine.find((r) => r.status !== "cancelled") || null;
};

/** Should the order show "Return or report a problem"? */
export const canAskReturn = (order, rules, requests = [], now = new Date()) => {
  if (!rules || order.orderStatus !== "delivered") return false;
  if (!windowOpen(order.deliveredAt || order.updatedAt, rules.windowHours, now)) return false;
  if (requests.some((r) => String(r.order) === String(order._id) && r.status === "requested")) return false;
  return remainingQty(order, requests).some((l) => l.left > 0);
};

/** "" when the form can be sent, otherwise the one thing to fix. */
export const returnProblem = ({ picked, reason, note, photos, rules }) => {
  const chosen = Object.values(picked || {}).filter((q) => q > 0);
  if (!chosen.length) return "Choose at least one item.";
  const r = (rules?.reasons || []).find((x) => x.code === reason);
  if (!r) return "Choose a reason.";
  if (r.photo && !(photos > 0)) return "Add a clear photo of the problem.";
  if (reason === "missing" && !String(note || "").trim()) return "Tell us which item is missing.";
  return "";
};

/** One line saying where a request stands. */
export const statusLine = (r, rupees = (n) => `₹${n}`) => {
  if (!r) return "";
  if (r.status === "requested") return "Return requested. We will reply soon.";
  if (r.status === "approved") return `Return approved. We are refunding ${rupees(r.refundAmount ?? r.proposed)}.`;
  if (r.status === "rejected") return `Return not approved${r.decisionNote ? `: ${r.decisionNote}` : "."}`;
  return "Return request withdrawn.";
};
