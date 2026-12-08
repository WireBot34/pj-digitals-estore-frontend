import React, { useEffect, useRef, useState } from "react";
import { colorsFor, fxFor } from "./fx.core";
import { fxHeldBack, startFx } from "./fx";

const KEY = "pj_fx";
const read = () => { try { return localStorage.getItem(KEY) === "off"; } catch { return false; } };

/**
 * The festival effect (petals, snow, sparks, confetti, lanterns, hearts...) drawn over the shop, plus a small switch so a visitor can turn it off.
 * `season` is the active festival from theme.js (or null). `override` and `intensity` come from the admin's settings.
 */
export function FestivalFx({ season, override, intensity = 0.8 }) {
  const kind = fxFor(season, override);
  const colors = colorsFor(season, kind);
  const colorKey = colors ? colors.join(",") : "";
  const canvas = useRef(null);
  const [off, setOff] = useState(read);
  const held = fxHeldBack();
  useEffect(() => {
    if (!kind || off) return undefined;
    const run = startFx(canvas.current, { kind, intensity, colors });
    return () => run.stop();
  }, [kind, off, intensity, colorKey]);
  if (!kind || held) return null; // reduced motion / data saver: nothing runs, so no canvas and no misleading "on" switch
  const toggle = () => { const n = !off; setOff(n); try { localStorage.setItem(KEY, n ? "off" : "on"); } catch { /* private mode: it just will not be remembered */ } };
  return <>
    {!off && <canvas ref={canvas} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[30]"/>}
    <button type="button" onClick={toggle} aria-pressed={!off} className="fixed bottom-20 left-3 z-[31] rounded-full border border-slate-300 bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm md:bottom-4">{off ? "Festival effects: off" : "Festival effects: on"}</button>
  </>;
}
