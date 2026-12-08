import { useEffect, useRef } from "react";
import { FOCUSABLE, dialogKey, trapTarget } from "./dialog.core";

/**
 * Makes a modal behave like a real dialog: Escape closes it, Tab stays inside it, focus moves in when it opens
 * and goes back to what opened it when it closes, and the page behind does not scroll.
 * Put the returned ref on the dialog's outer element.
 */
export function useDialog(close) {
  const ref = useRef(null);
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    const node = ref.current;
    const opener = typeof document !== "undefined" ? document.activeElement : null;
    const items = () => (node ? [...node.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null || el === document.activeElement) : []);
    if (node && !node.contains(document.activeElement)) { // an autofocus field inside wins; otherwise the first control
      const first = items()[0];
      if (first) first.focus(); else { node.setAttribute("tabindex", "-1"); node.focus(); }
    }
    const onKey = (e) => {
      const what = dialogKey(e);
      if (what === "close") { e.stopPropagation(); closeRef.current?.(); }
      else if (what === "trap") { const t = trapTarget(items(), document.activeElement, e.shiftKey); if (t) { e.preventDefault(); t.focus(); } }
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      if (opener && typeof opener.focus === "function" && document.contains(opener)) opener.focus();
    };
  }, []);
  return ref;
}
