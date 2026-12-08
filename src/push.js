import { api } from "./api";
import { isIos, pushState, urlBase64ToUint8Array } from "./push.core";

const FLAG = "pj_push"; // remembers that this person turned alerts on here, so a lost subscription can be renewed quietly
const flag = (v) => { try { if (v === undefined) return localStorage.getItem(FLAG) === "on"; v ? localStorage.setItem(FLAG, "on") : localStorage.removeItem(FLAG); } catch { /* private mode */ } return false; };

export const pushSupported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const standalone = () => typeof window !== "undefined" && (window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true);

/** The service worker, or an error if there is none (it only exists in the built site, not in dev). */
const registration = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(new Error("Alerts work in the installed or published site, not in this preview.")), 4000))]);

/** What this device can do right now: one of the pushState() values. */
export async function readPushState() {
  const ios = isIos(navigator.userAgent, navigator.maxTouchPoints);
  const supported = pushSupported();
  let serverEnabled, subscribed = false;
  if (supported) {
    try { serverEnabled = (await api("/api/push/key")).data?.enabled; } catch { serverEnabled = undefined; }
    try { subscribed = !!(await (await registration()).pushManager.getSubscription()); } catch { subscribed = false; }
  }
  return pushState({ supported, ios, standalone: standalone(), serverEnabled, permission: supported ? Notification.permission : "default", subscribed });
}

/** Must be called from a tap: the permission question can only be asked then. Throws a readable message on failure. */
export async function enablePush(token) {
  if (!pushSupported()) throw new Error("This browser cannot show alerts.");
  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw new Error(permission === "denied" ? "Alerts are blocked for this site. Allow notifications in your browser settings." : "Alerts were not turned on.");
  const { data } = await api("/api/push/key");
  if (!data?.enabled) throw new Error("Alerts are not available right now.");
  const reg = await registration();
  const existing = await reg.pushManager.getSubscription();
  const sub = existing || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(data.key) });
  try {
    await api("/api/push/subscribe", { token: await token(), method: "POST", body: { subscription: sub.toJSON() } });
  } catch (e) { if (!existing) await sub.unsubscribe().catch(() => {}); throw e; }
  flag(true);
}

export async function disablePush(token) {
  flag(false);
  try {
    const sub = await (await registration()).pushManager.getSubscription();
    if (!sub) return;
    await api("/api/push/unsubscribe", { token: await token(), method: "POST", body: { endpoint: sub.endpoint } }).catch(() => {});
    await sub.unsubscribe();
  } catch { /* nothing to turn off */ }
}

/**
 * Signed in: re-attach this device to the current account (a shared phone changes hands), and quietly renew a subscription the browser dropped.
 * Signed out: stop this browser receiving the last person's alerts.
 */
export async function syncPush({ signedIn, token }) {
  if (!pushSupported()) return;
  try {
    const reg = await registration();
    const sub = await reg.pushManager.getSubscription();
    if (!signedIn) { if (sub) { await sub.unsubscribe(); } return; }
    if (Notification.permission !== "granted") return;
    if (sub) { await api("/api/push/subscribe", { token: await token(), method: "POST", body: { subscription: sub.toJSON() } }); return; }
    if (flag()) await enablePush(token);
  } catch { /* best effort */ }
}
