// Helpers for live order tracking (pure, tested).

/** How long to wait before asking the server again. Live stages are polled fast, quiet ones slowly, finished ones never. */
export const pollDelay = (stage, { hidden = false, failures = 0 } = {}) => {
  if (!stage || stage.terminal) return null; // delivered / failed / cancelled: stop
  const base = stage.live ? 10_000 : stage.key === "awaiting_payment" ? 20_000 : 30_000;
  const slowed = hidden ? Math.max(base, 60_000) : base; // a hidden tab checks only once a minute
  return Math.min(120_000, slowed * 2 ** Math.min(failures, 3)); // after errors: back off, never hammer
};

/** "just now", "35 s ago", "4 min ago" */
export const agoText = (iso, nowMs = Date.now()) => {
  if (!iso) return "";
  const s = Math.max(0, Math.round((nowMs - new Date(iso).getTime()) / 1000));
  if (s < 10) return "just now";
  if (s < 60) return `${s} s ago`;
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  return `${Math.round(s / 3600)} h ago`;
};

/** Each step as done / current / todo, for the progress list. */
export const stepStates = (stage) => (stage?.steps || []).map((s, i) => ({ ...s, state: stage.step < 0 ? "todo" : i < stage.step ? "done" : i === stage.step ? (stage.terminal && stage.key === "delivered" ? "done" : "current") : "todo" }));

export const etaText = (pos) => {
  if (!pos || pos.etaMinutes == null) return "";
  if (pos.near) return "Arriving now";
  return pos.etaMinutes <= 1 ? "About 1 min away" : `About ${pos.etaMinutes} min away`;
};
export const distText = (m) => (m == null ? "" : m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.max(10, Math.round(m / 10) * 10)} m`);
