// Pure rules for device alerts (browser push). The browser parts live in push.js.

export const urlBase64ToUint8Array = (s) => {
  const pad = "=".repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

export const isIos = (ua = "", maxTouchPoints = 0) => /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && maxTouchPoints > 1);

/**
 * What the alerts card should offer on this device.
 *  unsupported   the browser has no push
 *  needs-install iPhone / iPad only deliver to a web app added to the Home Screen
 *  server-off    the server has no keys yet
 *  denied        the person blocked notifications for this site
 *  ready         can be turned on
 *  on            turned on
 */
export function pushState({ supported, ios, standalone, serverEnabled, permission, subscribed }) {
  if (ios && !standalone) return "needs-install";
  if (!supported) return "unsupported";
  if (serverEnabled === false) return "server-off";
  if (permission === "denied") return "denied";
  return subscribed && permission === "granted" ? "on" : "ready";
}

/** Types a person can switch off, in the order shown. Which ones apply depends on who they are. */
export const ALERT_TYPES = {
  order: "New and changed orders",
  delivery: "Delivery progress and jobs",
  payment: "Payments, refunds and payouts",
  shop: "Shop and application news",
  support: "Support replies",
  system: "Announcements and offers",
};
export const TYPES_BY_ROLE = {
  shop_owner: ["order", "payment", "shop", "support", "system"],
  delivery_partner: ["delivery", "payment", "support", "system"],
  admin: ["order", "shop", "support", "system"],
  user: ["order", "delivery", "payment", "support", "system"],
};
export const typesFor = (role) => TYPES_BY_ROLE[role] || TYPES_BY_ROLE.user;

/** Shops, drivers and admins rely on their alerts, so quiet hours are not offered to them (the server ignores them for these roles too). */
export const hasQuietHours = (role) => !["shop_owner", "delivery_partner", "admin"].includes(role);

/** After "Not now" the banner stays away for two weeks. */
export const DISMISS_DAYS = 14;
export const dismissedRecently = (at, now = Date.now(), days = DISMISS_DAYS) => Number.isFinite(Number(at)) && Number(at) > 0 && now - Number(at) < days * 864e5;

/** muted list <-> checkbox state */
export const toggleMuted = (muted, type, receive) => (receive ? muted.filter((t) => t !== type) : muted.includes(type) ? muted : [...muted, type]);

/** The words for the banner, by role. */
export const PROMPT_TEXT = {
  shop_owner: ["Get new orders the moment they arrive", "A pop-up and sound on this device, even when this tab is closed."],
  delivery_partner: ["Get new delivery jobs the moment they are assigned", "A pop-up and sound on this device, even when the app is closed."],
  admin: ["Get alerts for new applications and tickets", "A pop-up on this device when something needs you."],
  user: ["Get delivery updates on this device", "Know when your order is confirmed, out for delivery and arrives."],
};
export const promptFor = (role) => PROMPT_TEXT[role] || PROMPT_TEXT.user;
