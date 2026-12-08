import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const css = readFileSync(new URL("../src/index.css", import.meta.url), "utf8");
test("busy buttons get a spinner and ignore clicks", () => {
  assert.match(css, /button\[aria-busy="true"\]\{[^}]*pointer-events:none/);
  assert.match(css, /button\[aria-busy="true"\]::before/);
});
test("press feedback is off for people who asked for reduced motion", () => {
  assert.match(css, /prefers-reduced-motion:no-preference\)\{\.btn-primary:not\(:disabled\):active/);
});
test("inputs have disabled, read-only and invalid looks", () => {
  for (const sel of [".input:disabled", ".input[readonly]", '.input[aria-invalid="true"]']) assert.ok(css.includes(sel), sel);
});
test("buttons that are disabled while saving also say they are busy", () => {
  const ui = readFileSync(new URL("../src/pages/admin/coupons.jsx", import.meta.url), "utf8");
  assert.match(ui, /disabled=\{busy[^}]*\} aria-busy=\{!?!?busy\}/);
});
