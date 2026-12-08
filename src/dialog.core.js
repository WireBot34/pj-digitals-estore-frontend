// Keyboard rules for a dialog, as plain functions so they can be tested without a browser.

export const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/** Where Tab should go. `items` are the focusable elements in order, `active` the one focused now. Returns the element to focus, or null to let the browser decide. */
export function trapTarget(items, active, shift) {
  if (!items || !items.length) return null;
  const first = items[0], last = items[items.length - 1];
  const i = items.indexOf(active);
  if (i === -1) return shift ? last : first; // focus is outside the dialog: bring it back in
  if (shift && active === first) return last;
  if (!shift && active === last) return first;
  return null;
}

/** What a key press should do: "close", "trap" (handle Tab) or "" (nothing). */
export function dialogKey(e) {
  if (!e) return "";
  if (e.key === "Escape" || e.key === "Esc") return "close";
  if (e.key === "Tab") return "trap";
  return "";
}
