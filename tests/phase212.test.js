import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { impressionTracker, shouldRotate, stepIndex } from "../src/ads.core.js";

const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("banner rotates only with 2+ ads, no reduced-motion setting, and nothing holding it", () => {
  assert.equal(shouldRotate({ count: 3, reducedMotion: false, paused: false }), true);
  assert.equal(shouldRotate({ count: 1, reducedMotion: false, paused: false }), false);
  assert.equal(shouldRotate({ count: 0, reducedMotion: false, paused: false }), false);
  assert.equal(shouldRotate({ count: 3, reducedMotion: true, paused: false }), false);
  assert.equal(shouldRotate({ count: 3, reducedMotion: false, paused: true }), false);
});
test("stepIndex wraps both ways and survives empty", () => {
  assert.equal(stepIndex(2, 1, 3), 0);
  assert.equal(stepIndex(0, -1, 3), 2);
  assert.equal(stepIndex(1, 1, 3), 2);
  assert.equal(stepIndex(0, 1, 0), 0);
});
test("each ad is counted once, and only when shown", () => {
  const sent = [];
  const track = impressionTracker((id) => sent.push(id));
  assert.equal(track("a"), true); assert.equal(track("a"), false); assert.equal(track("b"), true);
  assert.equal(track(undefined), false); assert.equal(track(""), false);
  assert.deepEqual(sent, ["a", "b"]);
});
test("ads: no longer report every ad at load; hero pauses and has a pause button", () => {
  const a = src("ads.jsx");
  assert.ok(!/ids: ads\.map/.test(a), "no bulk impression of unseen ads");
  assert.match(a, /IntersectionObserver/);
  assert.match(a, /prefers-reduced-motion/);
  assert.match(a, /aria-pressed=\{stopped\}/);
  assert.match(a, /onMouseEnter=\{\(\) => setHeld\(true\)\}/);
});
test("cart: lines wait for their own change, below 1 removes with Undo, a failed refresh keeps the cart", () => {
  const s = src("pages/Customer.jsx");
  const cart = s.slice(s.indexOf("export function Cart("), s.indexOf("/* -------------------------------------------------------------- Checkout"));
  assert.match(cart, /if \(quantity < 1\) return remove\(item\)/);
  assert.match(cart, /if \(busyLines\.has\(k\)\) return;/);
  assert.match(cart, /if \(!haveCart\.current\) setFailed\(true\)/);
  assert.match(cart, /quote && !quote\.canCheckout \?/);
  const line = s.slice(s.indexOf("function CartLine"), s.indexOf("const groupCart"));
  assert.match(line, /disabled=\{busy \|\| gone \|\|/);
  assert.match(line, /min-h-\[44px\]/);
});
test("home and other pages no longer list every area or category", () => {
  const s = src("pages/Customer.jsx");
  assert.match(s, /topN\(meta\.locations, 4, meta\.locationsTotal\)/);
  assert.match(s, /topN\(meta\.categories, 10, meta\.categoriesTotal\)/);
  assert.ok(!/meta\.locations\.join/.test(s) && !/meta\.locations\.join/.test(src("pages/Legal.jsx")));
});
test("faint text is gone: no text-slate-400 left, and + / - buttons are 40px", () => {
  const files = ["pages/Customer.jsx", "pages/Admin.jsx", "ui.jsx", "TrackingPanel.jsx", "pages/admin/money.jsx", "pages/StockManager.jsx"];
  for (const f of files) assert.ok(!/text-slate-400/.test(src(f)), f);
  assert.match(src("index.css"), /\.qty\{@apply grid h-10 w-10/);
});
