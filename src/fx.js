import { PRESETS, alphaOf, particleBudget, shouldRunFx, spawn, step } from "./fx.core";

const reduced = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const weakDevice = () => (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
const saveData = () => !!navigator.connection?.saveData;

function draw(ctx, p) {
  ctx.globalAlpha = alphaOf(p);
  ctx.fillStyle = p.color;
  ctx.strokeStyle = p.color;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  if (p.kind === "snow" || p.kind === "stars") { ctx.beginPath(); ctx.arc(0, 0, p.size, 0, Math.PI * 2); ctx.fill(); }
  else if (p.kind === "petals") { ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.5, 0, 0, Math.PI * 2); ctx.fill(); }
  else if (p.kind === "confetti") { ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); }
  else if (p.kind === "sparks") { ctx.shadowColor = p.color; ctx.shadowBlur = 8; ctx.beginPath(); ctx.arc(0, 0, p.size, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

/**
 * Runs one effect on a canvas that sits over the page and ignores the pointer. Returns { stop }.
 * It stops by itself when the tab is hidden, and never runs for people who asked for less motion.
 * options: { kind, intensity (0..1) }
 */
export function startFx(canvas, { kind, intensity = 1 }) {
  if (!canvas || !PRESETS[kind]) return { stop() {} };
  const ctx = canvas.getContext("2d");
  if (!ctx) return { stop() {} };
  let w = 0, h = 0, raf = 0, last = 0, parts = [], target = 0, dead = false;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

  const size = () => {
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    target = particleBudget({ width: w, height: h, kind, intensity, weak: weakDevice() });
    while (parts.length < target) parts.push(spawn(kind, w, h, Math.random, true));
    parts.length = Math.min(parts.length, target);
  };
  const frame = (t) => {
    if (dead) return;
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
    last = t;
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < parts.length; i++) {
      if (!step(parts[i], dt, w, h)) parts[i] = spawn(kind, w, h);
      draw(ctx, parts[i]);
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  };
  const go = () => { cancelAnimationFrame(raf); last = 0; if (shouldRunFx({ reduced: reduced(), hidden: document.hidden, saveData: saveData() })) raf = requestAnimationFrame(frame); else ctx.clearRect(0, 0, w, h); };
  const onVis = () => go();
  size(); go();
  window.addEventListener("resize", size);
  document.addEventListener("visibilitychange", onVis);
  return { stop() { dead = true; cancelAnimationFrame(raf); window.removeEventListener("resize", size); document.removeEventListener("visibilitychange", onVis); ctx.clearRect(0, 0, w, h); } };
}
