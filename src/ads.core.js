// Small rules for the ad banner, kept apart so they can be tested without a browser.

/** The banner turns by itself only when there is more than one ad, the visitor has not asked for less motion, and nothing is holding it still. */
export const shouldRotate = ({ count, reducedMotion, paused }) => count > 1 && !reducedMotion && !paused;

/** Wrap-around step through `count` slides. */
export const stepIndex = (i, delta, count) => (count > 0 ? (((i + delta) % count) + count) % count : 0);

/** Tracks which ads were actually shown, so each is counted once per page view. */
export function impressionTracker(send) {
  const seen = new Set();
  return (id) => { if (!id || seen.has(id)) return false; seen.add(id); send(id); return true; };
}
