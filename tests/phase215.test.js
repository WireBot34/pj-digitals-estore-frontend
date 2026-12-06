import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SEASONS, greetingFor } from "../src/theme.js";
import { FX_BY_SEASON, KINDS, fxFor } from "../src/fx.core.js";

const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("greeting: the admin's words win, trimmed and capped at 80, else the built-in text", () => {
  const diwali = SEASONS.find((s) => s.id === "diwali");
  assert.equal(greetingFor(diwali, null), "Happy Diwali!");
  assert.equal(greetingFor(diwali, { greetings: { diwali: "  Shubh Deepavali from PJ!  " } }), "Shubh Deepavali from PJ!");
  assert.equal(greetingFor(diwali, { greetings: { diwali: "   " } }), "Happy Diwali!");
  assert.equal(greetingFor(diwali, { greetings: { diwali: "x".repeat(200) } }).length, 80);
  assert.equal(greetingFor(diwali, { greetings: { diwali: 5 } }), "Happy Diwali!");
  assert.equal(greetingFor(null, { greetings: {} }), "");
});
test("the admin's effect setting reaches the effect engine", () => {
  const onam = SEASONS.find((s) => s.id === "onam");
  assert.equal(fxFor(onam, "auto"), FX_BY_SEASON.onam);
  assert.equal(fxFor(onam, "off"), null);
  assert.equal(fxFor(onam, "confetti"), "confetti");
});
test("every festival has a decoration, and every admin choice is a real effect", () => {
  const o = src("SeasonOrnament.jsx");
  const families = [...o.matchAll(/^  (\w+): /gm)].map((m) => m[1]);
  for (const s of SEASONS) assert.ok(families.includes(s.orn), `${s.id} uses decoration "${s.orn}"`);
  const fest = src("pages/admin/festivals.jsx");
  const choices = [...fest.matchAll(/^const FX_LABELS = \{(.*)\};$/gm)][0][1].split(",").map((x) => x.split(":")[0].trim());
  for (const c of choices) assert.ok(KINDS.includes(c), c);
  assert.equal(choices.length, KINDS.length); // every effect can be chosen by the admin
});
test("decorations are hidden from screen readers and can be switched off by the admin", () => {
  assert.match(src("SeasonOrnament.jsx"), /aria-hidden="true"/);
  const app = src("App.jsx");
  assert.match(app, /meta\.theme\?\.decor !== false && <SeasonOrnament/);
  assert.match(app, /override=\{meta\.theme\?\.fx\} intensity=\{meta\.theme\?\.intensity\}/);
  assert.match(app, /greetingFor\(season, meta\.theme\)/);
});
test("the admin form saves the new fields", () => {
  const ops = src("pages/admin/ops.jsx");
  for (const k of ["festivalFx:", "festivalFxIntensity:", "festivalDecor:", "festivalGreetings:"]) assert.ok(ops.includes(k), k);
  assert.match(src("pages/admin/festivals.jsx"), /maxLength=\{80\}/);
});
