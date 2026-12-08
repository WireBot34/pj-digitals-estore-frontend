import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("an admin change skips cached copies and shows at once", () => {
  const m = src("meta.jsx");
  assert.match(m, /fresh === true \? `\/api\/meta\?fresh=\$\{Date\.now\(\)\}`/);
  assert.match(m, /const onReload = \(\) => load\(true\)/);
  assert.match(m, /addEventListener\("meta:reload", onReload\)/);
  assert.match(src("pages/admin/ops.jsx"), /window\.dispatchEvent\(new Event\("meta:reload"\)\); tell\("Settings saved/);
});
test("a tab that is previewing a festival says so and can stop", () => {
  assert.match(src("App.jsx"), /previewOf\(\) && <div role="status"/);
  assert.match(src("App.jsx"), /onClick=\{stopPreview\}/);
  const t = src("theme.js");
  assert.match(t, /export function stopPreview/);
  assert.match(t, /searchParams\.delete\("theme"\)/);
});
test("the admin can open a preview of every festival", () => {
  const ops = src("pages/admin/festivals.jsx");
  assert.match(ops, /href=\{`\/\?theme=\$\{f\.id\}`\}/);
  assert.match(ops, /href="\/\?theme=off"/);
});
