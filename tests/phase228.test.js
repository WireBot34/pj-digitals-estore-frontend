import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { overLimit, sizes } from "../scripts/bundleSize.mjs";

test("bundle report lists JS and CSS by gzip size and flags files over the limit", () => {
  const d = mkdtempSync(join(tmpdir(), "dist-")); mkdirSync(join(d, "assets"));
  writeFileSync(join(d, "assets", "big.js"), Buffer.from(Array.from({ length: 200000 }, (_, i) => (i * 7919) % 251)));
  writeFileSync(join(d, "assets", "a.css"), "body{margin:0}");
  writeFileSync(join(d, "index.html"), "<html></html>");
  const rows = sizes(d);
  assert.deepEqual(rows.map((r) => r.file), ["assets/big.js", "assets/a.css"]);
  assert.equal(overLimit(rows, 1).length, 1);
  assert.equal(overLimit(rows, 600).length, 0);
});
