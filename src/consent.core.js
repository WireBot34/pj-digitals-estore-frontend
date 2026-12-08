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
 * Browsers like Brave and Firefox can send "Global Privacy Control" or "Do Not Track" with every request. That is a general
 * preference, not an answer to our question, so we still ask: the visitor is told about it, and nothing is counted unless
 * they press Allow. Set this to true to make the browser signal win over an Allow click instead.
 */
export const BROWSER_SIGNAL_OVERRIDES_CHOICE = false;

export const optedOutByBrowser = ({ gpc = false, dnt = "" } = {}) => gpc === true || dnt === "1" || dnt === "yes";

/** Is measuring allowed right now? Needs the admin's switch on and an explicit yes. */
export function measuring({ enabled, stored, signals } = {}) {
  if (enabled !== true || parseConsent(stored).state !== "granted") return false;
  return !(BROWSER_SIGNAL_OVERRIDES_CHOICE && optedOutByBrowser(signals));
}

/** Should the banner appear? Whenever analytics is on and the visitor has not answered (a browser signal does not hide it). */
export function shouldAsk({ enabled, stored, signals } = {}) {
  if (enabled !== true || parseConsent(stored).state !== "unset") return false;
  return !(BROWSER_SIGNAL_OVERRIDES_CHOICE && optedOutByBrowser(signals));
}
