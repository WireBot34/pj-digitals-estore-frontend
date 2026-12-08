import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FESTIVALS, GROUPS, IDS, byId, describeWindow, enabledToSave, easterOf, festivalNow, isEnabled, needsDates, thanksgivingOf, windowFor } from "../src/festivals.core.js";
import { currentSeason, scaleFor } from "../src/theme.js";
import { KINDS, PRESETS, colorsFor, fxFor, particleBudget, spawn, step } from "../src/fx.core.js";

const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const day = (s) => new Date(`${s}T12:00:00`);
const NOW = (s, o) => festivalNow(day(s), o)?.id ?? null;

test("catalogue: ids are unique and tidy, groups exist, every field is filled in", () => {
  assert.equal(new Set(IDS).size, IDS.length);
  assert.ok(IDS.length >= 40);
  const groups = GROUPS.map(([g]) => g);
  for (const f of FESTIVALS) {
    assert.match(f.id, /^[a-z][a-z_]*$/, f.id);
    assert.ok(groups.includes(f.group), `${f.id} group`);
    assert.ok(f.label && f.greeting.length <= 80, `${f.id} text`);
    assert.ok(f.hue >= 0 && f.hue < 360 && f.sat >= 30 && f.sat <= 90, `${f.id} colour`);
    assert.ok(f.fx === "" || KINDS.includes(f.fx), `${f.id} effect ${f.fx}`);
    assert.ok(Number.isInteger(f.prio) && f.prio >= 1 && f.prio <= 3, `${f.id} priority`);
    if (Array.isArray(f.window)) for (const d of f.window) assert.match(d, /^\d\d-\d\d$/, `${f.id} date`);
    else assert.ok(f.window === null || ["easter", "thanksgiving"].includes(f.window), `${f.id} window`);
    for (const c of f.colors || []) assert.match(c, /^#[0-9a-f]{6}$/i, `${f.id} colour ${c}`);
  }
  for (const [g] of GROUPS) assert.ok(FESTIVALS.some((f) => f.group === g), `group ${g} is empty`);
});
test("every festival the user asked for is in the catalogue", () => {
  for (const id of ["thrissur_pooram", "onam", "diwali", "holi", "christmas", "easter", "ramadan", "navratri", "pongal", "chinese_new_year", "lantern_festival", "mid_autumn", "carnival", "hoi_an", "galway_arts", "spring", "summer", "autumn", "winter", "harvest", "sakura", "pumpkin", "new_years_eve", "valentines", "halloween", "thanksgiving", "independence_day", "republic_day", "coffee", "chocolate", "street_food", "music_festival", "indian_film", "film_festival", "football", "summer_games"]) assert.ok(byId(id), id);
});
test("Easter and Thanksgiving are worked out for any year", () => {
  assert.deepEqual([2024, 2025, 2026, 2027, 2028].map(easterOf), [[3, 31], [4, 20], [4, 5], [3, 28], [4, 16]]);
  assert.deepEqual([2025, 2026, 2027].map(thanksgivingOf), [27, 26, 25]);
  assert.equal(NOW("2026-04-05"), "easter"); assert.equal(NOW("2026-03-31"), "easter"); assert.equal(NOW("2026-04-06"), "easter");
  assert.notEqual(NOW("2026-04-10"), "easter");
  assert.equal(NOW("2027-03-26"), "easter");
  assert.equal(NOW("2026-11-26"), "thanksgiving"); assert.equal(NOW("2026-11-20"), "thanksgiving"); assert.notEqual(NOW("2026-11-30"), "thanksgiving");
});
test("the right festival shows on well-known days", () => {
  assert.equal(NOW("2026-12-25"), "christmas");
  assert.equal(NOW("2026-12-31"), "new_years_eve"); // a short named day beats the longer Christmas window
  assert.equal(NOW("2027-01-01"), "newyear");
  assert.equal(NOW("2026-02-14"), "valentines");
  assert.equal(NOW("2026-08-15"), "independence_day");
  assert.equal(NOW("2026-01-26"), "republic_day");
  assert.equal(NOW("2026-01-15"), "pongal");
  assert.equal(NOW("2026-10-31"), "halloween");
  assert.equal(NOW("2026-10-01"), "coffee");
  assert.equal(NOW("2026-11-08"), "diwali");
  assert.equal(NOW("2026-09-01"), "onam");
  assert.equal(NOW("2026-06-15"), null);
});
test("seasons are off until the admin switches them on", () => {
  for (const id of ["spring", "summer", "autumn", "winter", "harvest", "sakura", "pumpkin"]) assert.equal(byId(id).on, false, id);
  assert.equal(NOW("2026-07-01"), null);
  assert.equal(NOW("2026-07-01", { enabled: { summer: true } }), "summer");
  assert.equal(NOW("2026-12-25", { enabled: { christmas: false } }), null); // winter is still off
  assert.equal(NOW("2026-12-25", { enabled: { christmas: false, winter: true } }), "winter");
  assert.equal(NOW("2026-12-25", { enabled: { christmas: "no" } }), "christmas"); // a non-boolean is ignored
  assert.equal(isEnabled(byId("summer"), { summer: true }), true);
});
test("a festival with no built-in dates only appears when the admin gives dates", () => {
  assert.equal(windowFor(byId("football"), 2026), null);
  assert.equal(NOW("2026-07-01"), null);
  assert.equal(NOW("2026-07-01", { dates: { football: ["2026-06-25", "2026-07-10"] } }), "football");
  assert.equal(NOW("2026-07-11", { dates: { football: ["2026-06-25", "2026-07-10"] } }), null);
  assert.equal(NOW("2026-07-01", { dates: { football: ["2026-06-25", "2026-07-10"] }, enabled: { football: false } }), null);
});
test("dates a moving festival needs are flagged until the admin sets them", () => {
  assert.equal(needsDates(byId("diwali"), {}), true);
  assert.equal(needsDates(byId("diwali"), { diwali: ["2027-10-29", "2027-11-02"] }), false);
  assert.equal(needsDates(byId("christmas"), {}), false);
  assert.equal(needsDates(byId("easter"), {}), false);
  assert.match(describeWindow(byId("diwali")), /28 Oct to 13 Nov \(approximate\)/);
  assert.match(describeWindow(byId("easter")), /Easter week/);
  assert.match(describeWindow(byId("football")), /no built-in dates/);
});
test("when windows overlap, priority decides, then the order of the catalogue", () => {
  const near = { dates: { music_festival: ["2026-12-20", "2026-12-28"] } };
  assert.equal(NOW("2026-12-24", near), "christmas"); // equal priority: catalogue order
  assert.equal(NOW("2026-12-31", { dates: { music_festival: ["2026-12-20", "2026-12-31"] } }), "new_years_eve");
});
test("forcing a festival or ?theme= works for every festival", () => {
  for (const f of FESTIVALS) {
    assert.equal(currentSeason(day("2026-06-15"), null, { override: f.id })?.id, f.id);
    assert.equal(currentSeason(day("2026-06-15"), f.id)?.id, f.id);
  }
  assert.equal(currentSeason(day("2026-06-15"), "nonsense"), null);
});
test("every festival's button colour keeps readable white text", () => {
  const c = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const lum = ([r, g, b]) => 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b);
  for (const f of FESTIVALS) {
    const rgb = scaleFor(f.hue, f.sat)[600].split(" ").map(Number);
    assert.ok(1.05 / (lum(rgb) + 0.05) >= 4.5, `${f.id}`);
  }
});
test("effects: every kind has a preset and spawns, moves and stays inside sane limits", () => {
  assert.equal(KINDS.length, 11);
  let n = 0; const rnd = () => ((n = (n * 9301 + 49297) % 233280) / 233280) || 0.5;
  for (const k of KINDS) {
    assert.ok(PRESETS[k], k);
    const p = spawn(k, 400, 800, rnd, true);
    assert.ok(p.x >= -20 && p.x <= 420 && p.y >= -20 && p.y <= 820, `${k} start`);
    assert.ok(p.size > 0 && /^#/.test(p.color));
    step(p, 0.016, 400, 800);
    assert.ok(particleBudget({ width: 1400, height: 900, kind: k }) <= 110, k);
    assert.ok(particleBudget({ width: 400, height: 800, kind: k }) >= 1, `${k} shows something on a phone`);
  }
  assert.ok(spawn("bats", 400, 800, rnd).x < 0 && PRESETS.bats.vx[0] > 0); // bats come in from the left
  assert.ok(spawn("lanterns", 400, 800, rnd).y > 800 && PRESETS.lanterns.vy[1] < 0); // lanterns rise from the bottom
});
test("a festival's own colours are used for its own effect only", () => {
  const holi = byId("holi");
  assert.deepEqual(colorsFor(holi, "powder"), holi.colors);
  assert.equal(colorsFor(holi, "snow"), null); // the admin forced another effect
  assert.equal(colorsFor(byId("diwali"), "sparks"), null);
  assert.ok(holi.colors.includes(spawn("powder", 300, 600, Math.random, true, holi.colors).color));
  assert.equal(fxFor(byId("football"), "auto"), "confetti");
  assert.equal(fxFor(byId("summer"), "auto"), null); // no effect of its own
});
test("the storefront decorations cover every festival, and the CSS has the movement they use", () => {
  const o = src("SeasonOrnament.jsx"), css = src("index.css");
  const families = [...o.matchAll(/^  (\w+): /gm)].map((m) => m[1]);
  for (const f of FESTIVALS) assert.ok(families.includes(f.orn), `${f.id}: ${f.orn}`);
  for (const k of ["bob", "swing", "beat", "flap", "wave", "roll", "steam", "glow-soft", "flicker", "sway", "twinkle"]) assert.match(css, new RegExp(`\\.${k}\\{|@keyframes ${k}\\b`), k);
  for (const cls of [...o.matchAll(/(?:cls|className)="([\w-]+)"/g)].map((m) => m[1])) assert.match(css, new RegExp(`\\.${cls}\\b`), `.${cls} is used but not styled`);
});
test("admin: only switches that differ from the default are saved, and the form sends them", () => {
  assert.equal(enabledToSave({ summer: true, christmas: true, easter: false, nope: true, onam: "x" }), JSON.stringify({ summer: true, easter: false }));
  assert.equal(enabledToSave({}), "{}"); assert.equal(enabledToSave(undefined), "{}");
  assert.match(src("pages/admin/ops.jsx"), /festivalsEnabled: enabledToSave\(s\.enabled\)/);
  assert.match(src("App.jsx"), /applyTheme\(meta\.theme/);
});
