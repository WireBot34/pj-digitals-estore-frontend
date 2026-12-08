import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const rd = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
test("reduced motion stops looping animations instead of strobing them", () => {
  assert.match(rd("index.css"), /prefers-reduced-motion:reduce\)\{\*,\*::before,\*::after\{animation-duration:\.01ms!important;animation-iteration-count:1!important/);
});
test("festival effects are hidden entirely when the device asks for less motion or data", () => {
  assert.match(rd("fx.js"), /export const fxHeldBack = \(\) => reduced\(\) \|\| saveData\(\)/);
  assert.match(rd("FestivalFx.jsx"), /if \(!kind \|\| held\) return null/);
});
