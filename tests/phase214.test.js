import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FX_BY_SEASON, KINDS, MAX_PARTICLES, PRESETS, alphaOf, fxFor, particleBudget, shouldRunFx, spawn, step } from "../src/fx.core.js";
import { typewriter, wentUp } from "../src/motion.core.js";

const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const fixed = (v) => () => v;

test("every festival has an effect, and every effect has a preset", () => {
  for (const k of KINDS) assert.ok(PRESETS[k], k);
  for (const [season, k] of Object.entries(FX_BY_SEASON)) assert.ok(KINDS.includes(k), season);
  const ids = [...src("theme.js").matchAll(/id: "(\w+)"/g)].map((m) => m[1]);
  for (const id of ids) assert.ok(FX_BY_SEASON[id], `season ${id} has no effect`);
});
test("fxFor: admin choice wins, 'off' wins over everything, no festival means none", () => {
  const diwali = { id: "diwali" };
  assert.equal(fxFor(diwali), "sparks");
  assert.equal(fxFor(diwali, "snow"), "snow");
  assert.equal(fxFor(diwali, "off"), null);
  assert.equal(fxFor(null), null);
  assert.equal(fxFor(null, "snow"), "snow", "the admin can force an effect with no festival running");
  assert.equal(fxFor({ id: "x", fx: "petals" }), "petals");
  assert.equal(fxFor({ id: "x", fx: "bogus" }), null);
  assert.equal(fxFor(diwali, "bogus"), "sparks");
});
test("no drawing for reduced motion, a hidden tab, a data saver, or when switched off", () => {
  assert.equal(shouldRunFx({}), true);
  for (const k of ["reduced", "hidden", "saveData", "off"]) assert.equal(shouldRunFx({ [k]: true }), false, k);
});
test("particle count scales with screen and intensity, is capped, and is lower on weak phones", () => {
  const phone = particleBudget({ width: 390, height: 800, kind: "snow" });
  const big = particleBudget({ width: 2560, height: 1440, kind: "snow" });
  assert.ok(phone > 0 && phone < big);
  assert.equal(big, MAX_PARTICLES);
  assert.ok(particleBudget({ width: 390, height: 800, kind: "snow", weak: true }) < phone);
  assert.equal(particleBudget({ width: 390, height: 800, kind: "snow", intensity: 0 }), 0);
  assert.ok(particleBudget({ width: 390, height: 800, kind: "snow", intensity: 5 }) === phone, "intensity is clamped to 1");
  assert.equal(particleBudget({ width: 390, height: 800, kind: "nope" }), 0);
  assert.equal(particleBudget({ width: 390, height: 800, kind: "snow", intensity: "x" }), phone);
});
test("snow falls from above, sparks rise from below, stars stay in place", () => {
  assert.ok(spawn("snow", 400, 800, fixed(0.5)).y < 0);
  assert.ok(spawn("sparks", 400, 800, fixed(0.5)).y > 800);
  const star = spawn("stars", 400, 800, fixed(0.5));
  assert.ok(star.y >= 0 && star.y <= 800);
  const scattered = spawn("snow", 400, 800, fixed(0.5), true);
  assert.ok(scattered.y >= 0 && scattered.y <= 800, "at the start they fill the screen");
});
test("a particle moves, and is reported gone when it leaves the screen or its life ends", () => {
  const p = spawn("snow", 400, 800, fixed(0.5), true);
  const y0 = p.y;
  assert.equal(step(p, 0.1, 400, 800), true);
  assert.ok(p.y > y0);
  p.y = 900; assert.equal(step(p, 0.01, 400, 800), false);
  const s = spawn("sparks", 400, 800, fixed(0.5), true); s.age = s.life; assert.equal(step(s, 0.1, 400, 800), false);
});
test("opacity is always between 0 and 1", () => {
  for (const k of KINDS) {
    const p = spawn(k, 400, 800, Math.random, true);
    for (let i = 0; i < 80; i++) { step(p, 0.05, 400, 800); const a = alphaOf(p); assert.ok(a >= 0 && a <= 1, `${k} ${a}`); }
  }
});
test("typewriter types, holds, deletes, then moves to the next phrase, and loops", () => {
  const w = ["ab", "xyz"];
  const seq = Array.from({ length: 30 }, (_, i) => typewriter(w, i, { hold: 2 }));
  assert.deepEqual(seq.slice(0, 7), ["", "a", "ab", "ab", "ab", "a", ""]);
  assert.equal(seq[7], "x");                      // the next phrase starts typing
  assert.ok(seq.includes("xyz"));
  assert.equal(typewriter(w, 0, { hold: 2 }), typewriter(w, 6 + 8, { hold: 2 }), "loops after one full cycle");
  assert.equal(typewriter([], 5), ""); assert.equal(typewriter(undefined, 5), "");
  assert.equal(typewriter(["a"], -3), typewriter(["a"], 0 + (2 * 1 + 28) - 3));
});
test("pop only when a count goes up", () => {
  assert.equal(wentUp(1, 2), true); assert.equal(wentUp(2, 2), false); assert.equal(wentUp(3, 1), false);
  assert.equal(wentUp(undefined, 2), false); assert.equal(wentUp(0, NaN), false);
});
test("the shop shows the effect, the cart badge pops, the search hint types, add-to-cart ticks", () => {
  const app = src("App.jsx");
  assert.match(app, /<FestivalFx season=\{season\}\/>/);
  assert.equal((app.match(/<CountBadge /g) || []).length, 2);
  const c = src("pages/Customer.jsx");
  assert.match(c, /useTypewriter\(hintWords, !typing && !q\)/);
  assert.match(c, /className="tick"/); assert.match(c, /heart-on/); assert.match(c, /search-field/);
  assert.match(src("ui.jsx"), /className="dots"/);
});
test("the effect can always be turned off, never catches clicks, and is hidden from screen readers", () => {
  const f = src("FestivalFx.jsx");
  assert.match(f, /aria-pressed=\{!off\}/); assert.match(f, /pointer-events-none/); assert.match(f, /aria-hidden="true"/);
});
test("framer-motion is lazy and has a fallback; it is listed as a dependency", () => {
  const m = src("motion.jsx");
  assert.match(m, /await import\("framer-motion"\)/);
  assert.match(m, /catch \{[\s\S]*el\.animate/);
  assert.match(m, /if \(!el \|\| reducedMotion\(\)\) return;/);
  assert.match(readFileSync(new URL("../package.json", import.meta.url), "utf8"), /"framer-motion": "\^11/);
});
