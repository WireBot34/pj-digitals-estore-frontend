// Rules for the small animations, as plain functions.

/** The text a typing placeholder shows at `tick` (one tick is a few dozen milliseconds): types a phrase, holds, deletes, then the next phrase. */
export function typewriter(phrases, tick, { hold = 28 } = {}) {
  const list = (phrases || []).map(String).filter(Boolean);
  if (!list.length) return "";
  const lens = list.map((s) => s.length * 2 + hold);       // type + delete + hold
  const total = lens.reduce((a, b) => a + b, 0);
  let t = ((Math.floor(tick) % total) + total) % total;
  for (let i = 0; i < list.length; i++) {
    if (t < lens[i]) {
      const n = list[i].length;
      if (t < n) return list[i].slice(0, t);                 // typing
      if (t < n + hold) return list[i];                      // holding
      return list[i].slice(0, Math.max(0, n - (t - n - hold))); // deleting
    }
    t -= lens[i];
  }
  return "";
}

/** True when a counter went up (a pop is for adding, not for removing). */
export const wentUp = (before, after) => Number.isFinite(before) && Number.isFinite(after) && after > before;
