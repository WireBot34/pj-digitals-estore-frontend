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
  else if (p.kind === "lanterns") {
    const w = p.size, h = p.size * 1.3;
    ctx.shadowColor = p.color; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-w / 2, -h / 2, w, h, w * 0.35) : ctx.rect(-w / 2, -h / 2, w, h); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = "#7c2d12"; ctx.fillRect(-w * 0.28, -h / 2 - 2, w * 0.56, 2.5); ctx.fillRect(-w * 0.28, h / 2 - 0.5, w * 0.56, 2.5);
  }
  else if (p.kind === "hearts") { const s = p.size / 2; ctx.beginPath(); ctx.moveTo(0, s * 0.9); ctx.bezierCurveTo(-s * 2, -s * 0.2, -s * 0.9, -s * 1.5, 0, -s * 0.5); ctx.bezierCurveTo(s * 0.9, -s * 1.5, s * 2, -s * 0.2, 0, s * 0.9); ctx.fill(); }
  else if (p.kind === "leaves") { const s = p.size; ctx.beginPath(); ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, -s * 0.8, s, 0); ctx.quadraticCurveTo(0, s * 0.8, -s, 0); ctx.fill(); ctx.strokeStyle = "rgba(0,0,0,.25)"; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(s * 0.8, 0); ctx.stroke(); }
  else if (p.kind === "blossoms") { for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(0, -p.size * 0.5, p.size * 0.38, p.size * 0.55, 0, 0, Math.PI * 2); ctx.fill(); ctx.rotate(Math.PI * 2 / 5); } }
  else if (p.kind === "powder") { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size); g.addColorStop(0, p.color); g.addColorStop(1, "rgba(255,255,255,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, p.size, 0, Math.PI * 2); ctx.fill(); }
  else if (p.kind === "bats") { const f = Math.sin(p.phase * 4) * 0.7, s = p.size; ctx.beginPath(); ctx.moveTo(0, -s * 0.15); ctx.quadraticCurveTo(-s * 0.6, -s * (0.9 + f), -s * 1.3, -s * 0.2 * (1 + f)); ctx.quadraticCurveTo(-s * 0.7, s * 0.1, -s * 0.35, s * 0.05); ctx.lineTo(0, s * 0.4); ctx.lineTo(s * 0.35, s * 0.05); ctx.quadraticCurveTo(s * 0.7, s * 0.1, s * 1.3, -s * 0.2 * (1 + f)); ctx.quadraticCurveTo(s * 0.6, -s * (0.9 + f), 0, -s * 0.15); ctx.fill(); }
  else if (p.kind === "sparks") { ctx.shadowColor = p.color; ctx.shadowBlur = 8; ctx.beginPath(); ctx.arc(0, 0, p.size, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

/**
 * Runs one effect on a canvas that sits over the page and ignores the pointer. Returns { stop }.
 * It stops by itself when the tab is hidden, and never runs for people who asked for less motion.
 * options: { kind, intensity (0..1) }
 */
/** True when this device asks for less motion or less data: the effect would not run, so the on/off switch is not shown either. */
export const fxHeldBack = () => reduced() || saveData();

export function startFx(canvas, { kind, intensity = 1, colors = null }) {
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
    while (parts.length < target) parts.push(spawn(kind, w, h, Math.random, true, colors));
    parts.length = Math.min(parts.length, target);
  };
  const frame = (t) => {
    if (dead) return;
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
    last = t;
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < parts.length; i++) {
      if (!step(parts[i], dt, w, h)) parts[i] = spawn(kind, w, h, Math.random, false, colors);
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
