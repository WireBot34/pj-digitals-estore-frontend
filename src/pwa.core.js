// When a new version of the app has taken over, the page reloads to use it. These rules decide when that is safe.

const BUSY = /^\/(checkout|cart|order-success)(\/|$)/;

/** Pages where a sudden reload would cost the customer something (payment in progress, a form half filled). */
export const isBusyPath = (pathname) => BUSY.test(String(pathname || ""));

/** `field` is document.activeElement (or null): a text field the person has typed into counts as busy. */
export const isTyping = (field) => {
  const tag = String(field?.tagName || "").toLowerCase();
  if (tag === "textarea") return String(field.value || "").length > 0;
  if (tag === "input") return !["checkbox", "radio", "button", "submit", "range"].includes(String(field.type || "text")) && String(field.value || "").length > 0;
  return false;
};

/**
 * Reload for a new version? Never on the very first install (there was nothing old to replace: the worker only
 * claims the page), never twice, and not while checking out or typing: wait until the person is somewhere safe.
 */
export function reloadDecision({ hadController, alreadyReloaded, pathname, field }) {
  if (!hadController || alreadyReloaded) return "skip";
  return isBusyPath(pathname) || isTyping(field) ? "wait" : "now";
}
