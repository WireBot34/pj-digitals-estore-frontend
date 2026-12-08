import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
const root = new URL("../src/", import.meta.url);
const walk = (d) => readdirSync(d).flatMap((n) => { const p = new URL(n + (statSync(new URL(n, d)).isDirectory() ? "/" : ""), d); return n.endsWith("/") ? [] : statSync(p).isDirectory() ? walk(p) : [p]; });
test("uploaded-picture screens use Img (lazy + placeholder), not a bare <img>", () => {
  const bare = walk(root).filter((u) => /\.jsx$/.test(u.pathname)).filter((u) => !/\/(ui|pwa)\.jsx$/.test(u.pathname)).filter((u) => /<img /.test(readFileSync(u, "utf8")));
  assert.deepEqual(bare.map((u) => u.pathname.split("/src/")[1]), []);
});
test("Img lazy-loads unless marked high priority, and falls back on error", () => {
  const s = readFileSync(new URL("ui.jsx", root), "utf8");
  assert.match(s, /loading=\{eager \? "eager" : "lazy"\}/);
  assert.match(s, /onError=\{\(e\) => \{ setBad\(true\)/);
  assert.match(s, /fetchpriority === "high"/);
});
