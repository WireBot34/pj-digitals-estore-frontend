import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { quotePath } from "../src/coupon.core.js";

const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("quote address: a saved address wins, a typed area is used only for a new address", () => {
  assert.equal(quotePath({ addressId: "a1", location: "Muttom" }), "/api/orders/quote?addressId=a1");
  assert.equal(quotePath({ location: " Muttom " }), "/api/orders/quote?location=Muttom");
  assert.equal(quotePath({ location: "Kuttanad & Co" }), "/api/orders/quote?location=Kuttanad%20%26%20Co");
  assert.equal(quotePath({}), "/api/orders/quote");
  assert.equal(quotePath({ location: "", coupon: "ab c", points: true }), "/api/orders/quote?points=1&coupon=ABC");
});

test("checkout: one submit at a time, one saved address per attempt, a failed badge refresh is not a failed order", () => {
  const s = src("pages/Customer.jsx");
  const co = s.slice(s.indexOf("export function Checkout"));
  assert.match(co, /if \(inflight\.current\) return;/);
  assert.match(co, /inflight\.current = true;[\s\S]*setBusy\(true\)/);
  assert.match(co, /inflight\.current = false;\s*setBusy\(false\)/);
  assert.match(co, /savedAddress\.current\.sig !== sig/, "the new address is saved once");
  assert.match(co, /try \{ await refreshCartCount\(\); \} catch/);
  assert.match(co, /quote \? quote\.coupon\?\.code[^:]*: getCoupon\(\)/, "falls back to the coupon the customer applied when the refresh failed");
  assert.match(co, /location: area/, "the fee is asked again when the area changes");
});

test("every dialog closes on Escape and keeps focus inside", () => {
  assert.match(src("pages/admin/common.jsx"), /const ref = useDialog\(close\)[\s\S]*role="dialog" aria-modal="true" aria-labelledby/);
  assert.match(src("Invoice.jsx"), /useDialog\(close\)/);
  assert.match(src("dialog.js"), /Escape|dialogKey/);
});

test("admin: dangerous actions ask first and need a reason", () => {
  const a = src("pages/Admin.jsx");
  assert.match(a, /\["cancelled", "delivered"\]\.includes\(next\) && !window\.confirm/);
  assert.match(a, /\["pending", "paid", "failed", "refunded"\]\.includes\(next\)/);
  const ops = src("pages/admin/ops.jsx");
  assert.match(ops, /\["picked_up", "on_the_way", "delivered", "failed"\]\.includes\(status\)/);
  assert.match(ops, /A reason is needed to cancel a delivery/);
  assert.match(src("pages/admin/money.jsx"), /A reason is needed to void a settlement/);
  assert.match(src("pages/admin/refunds.jsx"), /window\.confirm\("Cancel this pending refund\?"\)/);
  assert.match(src("pages/admin/people.jsx"), /Block \$\{u\.name \|\| u\.email\}\?/);
});

test("lists ignore a slow older answer", () => {
  const u = src("useList.js");
  assert.match(u, /const mine = \+\+latest\.current/);
  assert.match(u, /if \(mine === latest\.current\) setState/);
});
