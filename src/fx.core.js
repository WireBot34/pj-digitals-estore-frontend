// Festival effects: the rules, with no drawing, so they can be tested without a browser.
// Kinds: snow, petals, sparks, confetti, stars. Particles are plain objects the canvas runner draws.

export const KINDS = ["snow", "petals", "sparks", "confetti", "stars"];

// How each kind moves and looks. density = particles per 100,000 px² of screen, before the cap.
export const PRESETS = {
  snow:     { density: 26, size: [1.8, 4.5],  vy: [18, 45],   vx: [-12, 12], colors: ["#b9d2f3", "#ffffff", "#9fbfea"], spin: 0 },
  petals:   { density: 14, size: [6, 11],    vy: [22, 52],   vx: [-26, 26], colors: ["#f6b21b", "#ffcf4a", "#f08a24"], spin: 2.2 },
  sparks:   { density: 16, size: [1.8, 3.6], vy: [-60, -18], vx: [-14, 14], colors: ["#ffd166", "#ff9f1c", "#fff1b8"], spin: 0, life: [1.4, 3.2] },
  confetti: { density: 18, size: [4, 8],    vy: [40, 95],   vx: [-30, 30], colors: ["#ef476f", "#ffd166", "#06d6a0", "#118ab2", "#8338ec"], spin: 5 },
  stars:    { density: 12, size: [1.2, 3],  vy: [-4, 4],    vx: [-4, 4],   colors: ["#ffffff", "#ffe9a8"], spin: 0, life: [1.5, 4], twinkle: true },
};

/** Which effect a festival gets when the admin has not chosen one. */
export const FX_BY_SEASON = { vishu: "petals", onam: "petals", diwali: "sparks", christmas: "snow", newyear: "confetti" };

export const MAX_PARTICLES = 110;

/** The effect to run: the admin's choice wins ("off" turns it off), else the festival's own, else none. */
export function fxFor(season, override) {
  if (override === "off") return null;
  const k = override && KINDS.includes(override) ? override : season?.fx && KINDS.includes(season.fx) ? season.fx : season ? FX_BY_SEASON[season.id] : null;
  return k && KINDS.includes(k) ? k : null;
}

/** Whether to draw at all. Less motion, a hidden tab and a data saver all mean no. */
export const shouldRunFx = ({ reduced, hidden, saveData, off }) => !(reduced || hidden || saveData || off);

/** How many particles for a screen, capped, and fewer on weak phones. intensity 0..1 comes from the admin. */
export function particleBudget({ width, height, kind, intensity = 1, weak = false }) {
  const p = PRESETS[kind]; if (!p) return 0;
  const k = Math.max(0, Math.min(1, Number.isFinite(Number(intensity)) ? Number(intensity) : 1));
  const raw = (width * height / 100000) * p.density * k * (weak ? 0.6 : 1);
  return Math.max(0, Math.min(MAX_PARTICLES, Math.round(raw)));
}

const between = ([a, b], r) => a + (b - a) * r;

/** A new particle. `rnd` is Math.random, or a fixed function in tests. `fromStart` scatters particles over the screen when the effect begins. */
export function spawn(kind, width, height, rnd = Math.random, fromStart = false) {
  const p = PRESETS[kind];
  const rising = p.vy[1] < 0 || (p.vy[0] < 0 && p.vy[1] <= 0);
  const x = rnd() * width;
  const y = fromStart || kind === "stars" ? rnd() * height : rising ? height + 10 : -10;
  return {
    kind, x, y,
    vx: between(p.vx, rnd()), vy: between(p.vy, rnd()),
    size: between(p.size, rnd()),
    color: p.colors[Math.floor(rnd() * p.colors.length) % p.colors.length],
    angle: rnd() * Math.PI * 2, spin: (rnd() - 0.5) * 2 * p.spin,
    phase: rnd() * Math.PI * 2,
    age: 0, life: p.life ? between(p.life, rnd()) : Infinity,
  };
}

/** Moves a particle on by dt seconds. Returns false when it has left the screen or died, so the runner can replace it. */
export function step(p, dt, width, height) {
  p.age += dt;
  p.phase += dt * 3;
  p.x += (p.vx + Math.sin(p.phase) * (p.kind === "snow" || p.kind === "petals" ? 10 : 2)) * dt;
  p.y += p.vy * dt;
  p.angle += p.spin * dt;
  if (p.age > p.life) return false;
  return p.y < height + 20 && p.y > -30 && p.x > -30 && p.x < width + 30;
}

/** 0..1 opacity: fades in and out over a particle's life; stars twinkle. */
export function alphaOf(p) {
  if (!Number.isFinite(p.life)) return 1;
  const t = Math.min(1, p.age / p.life);
  const edge = Math.min(t / 0.2, (1 - t) / 0.3, 1);
  const tw = PRESETS[p.kind]?.twinkle ? 0.55 + 0.45 * Math.sin(p.phase * 2) : 1;
  return Math.max(0, edge) * tw;
}
