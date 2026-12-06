// Visitor consent for analytics. Pure rules (no browser access), so they are easy to test.
// Rule of thumb: nothing is measured until the visitor says yes, and "no" is as easy to give as "yes".

export const CONSENT_KEY = "pj_consent";
export const CONSENT_VERSION = 1; // raise it when the purposes change: everybody is asked again

/** What the browser remembers: { state: "granted" | "denied" | "unset", at } */
export function parseConsent(raw) {
  try {
    const o = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (o && o.v === CONSENT_VERSION && (o.analytics === true || o.analytics === false)) return { state: o.analytics ? "granted" : "denied", at: Number(o.at) || 0 };
  } catch { /* unreadable: ask again */ }
  return { state: "unset", at: 0 };
}

export const serializeConsent = (granted, now = Date.now()) => JSON.stringify({ v: CONSENT_VERSION, analytics: !!granted, at: now });

/**
 * Browser signals that already say "do not track me" (Global Privacy Control, Do Not Track) count as a no:
 * nothing is measured and the banner is not shown.
 */
export const optedOutByBrowser = ({ gpc = false, dnt = "" } = {}) => gpc === true || dnt === "1" || dnt === "yes";

/** Is measuring allowed right now? */
export function measuring({ enabled, stored, signals } = {}) {
  return enabled === true && !optedOutByBrowser(signals) && parseConsent(stored).state === "granted";
}

/** Should the banner appear? Only when analytics is on, the browser has not opted out, and the visitor has not answered. */
export function shouldAsk({ enabled, stored, signals } = {}) {
  return enabled === true && !optedOutByBrowser(signals) && parseConsent(stored).state === "unset";
}
