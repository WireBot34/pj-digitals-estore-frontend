import { useEffect, useRef, useState } from "react";
import { typewriter, wentUp } from "./motion.core";

export const reducedMotion = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

let lib = null; // framer-motion, loaded the first time it is needed so it never slows the first page
const POP = [{ transform: "scale(1)" }, { transform: "scale(1.4)" }, { transform: "scale(.92)" }, { transform: "scale(1)" }];

/** A springy pop on an element. Uses framer-motion when it loads, and the browser's own animation when it does not. Does nothing for people who asked for less motion. */
export async function springPop(el) {
  if (!el || reducedMotion()) return;
  try {
    lib = lib || (await import("framer-motion"));
    lib.animate(el, { scale: [1, 1.4, 0.92, 1] }, { duration: 0.5, ease: "easeOut" });
  } catch {
    try { el.animate?.(POP, { duration: 450, easing: "ease-out" }); } catch { /* no animation support: nothing to do */ }
  }
}

/** Put the returned ref on an element: it pops each time `value` goes up (like a cart count). */
export function usePopOnIncrease(value) {
  const ref = useRef(null);
  const prev = useRef(value);
  useEffect(() => { if (wentUp(prev.current, value)) springPop(ref.current); prev.current = value; }, [value]);
  return ref;
}

/** A placeholder that types out phrases while `active`. Returns the text to show. */
export function useTypewriter(phrases, active) {
  const [tick, setTick] = useState(0);
  const key = (phrases || []).join("|");
  useEffect(() => {
    if (!active || reducedMotion()) return undefined;
    const id = setInterval(() => setTick((t) => t + 1), 75);
    return () => clearInterval(id);
  }, [active, key]);
  if (!active || reducedMotion()) return (phrases && phrases[0]) || "";
  return typewriter(phrases, tick) || " ";
}

/** The count in a cart badge: pops when it goes up. */
export function CountBadge({ count, className }) {
  const ref = usePopOnIncrease(count);
  return count > 0 ? <span ref={ref} className={className}>{count}</span> : null;
}
