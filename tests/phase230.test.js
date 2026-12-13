import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { windowOpen, hoursLeft, remainingQty, requestFor, canAskReturn, returnProblem, statusLine } from "../src/return.core.js";

const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
const NOW = new Date("2026-12-13T12:00:00Z");
const ago = (h) => new Date(NOW.getTime() - h * 3600_000).toISOString();
const order = { _id: "o1", orderStatus: "delivered", deliveredAt: ago(10), items: [{ product: "p1", name: "Rice", quantity: 2, price: 100 }, { product: { _id: "p2", name: "Oil" }, quantity: 1, price: 50 }] };
const rules = { windowHours: 48, maxPhotos: 3, reasons: [{ code: "damaged", label: "Damaged", photo: true }, { code: "missing", label: "Missing", photo: false }] };

test("window: open for the policy hours after delivery, with hours left", () => {
  assert.equal(windowOpen(ago(47), 48, NOW), true);
  assert.equal(windowOpen(ago(49), 48, NOW), false);
  assert.equal(windowOpen(undefined, 48, NOW), false);
  assert.equal(hoursLeft(ago(46.5), 48, NOW), 2);
  assert.equal(hoursLeft(ago(60), 48, NOW), 0);
});

test("remaining quantities subtract approved returns only", () => {
  const approved = [{ order: "o1", status: "approved", items: [{ product: "p1", quantity: 1 }] }, { order: "o1", status: "rejected", items: [{ product: "p2", quantity: 1 }] }];
  assert.deepEqual(remainingQty(order, approved).map((l) => [l.product, l.left]), [["p1", 1], ["p2", 1]]);
});

test("the button shows only for a delivered order inside the window with nothing open", () => {
  assert.equal(canAskReturn(order, rules, [], NOW), true);
  assert.equal(canAskReturn({ ...order, orderStatus: "shipping" }, rules, [], NOW), false);
  assert.equal(canAskReturn({ ...order, deliveredAt: ago(60) }, rules, [], NOW), false);
  assert.equal(canAskReturn(order, null, [], NOW), false);
  assert.equal(canAskReturn(order, rules, [{ order: "o1", status: "requested" }], NOW), false);
  assert.equal(canAskReturn(order, rules, [{ order: "o1", status: "rejected" }], NOW), true); // a rejected one can be followed by a new one
  const all = [{ order: "o1", status: "approved", items: [{ product: "p1", quantity: 2 }, { product: "p2", quantity: 1 }] }];
  assert.equal(canAskReturn(order, rules, all, NOW), false);
});

test("form: one thing to fix at a time", () => {
  assert.match(returnProblem({ picked: {}, reason: "damaged", photos: 1, rules }), /at least one item/);
  assert.match(returnProblem({ picked: { p1: 1 }, reason: "", photos: 1, rules }), /reason/);
  assert.match(returnProblem({ picked: { p1: 1 }, reason: "damaged", photos: 0, rules }), /photo/);
  assert.match(returnProblem({ picked: { p1: 1 }, reason: "missing", note: " ", photos: 0, rules }), /which item/);
  assert.equal(returnProblem({ picked: { p1: 1 }, reason: "damaged", photos: 1, rules }), "");
  assert.equal(returnProblem({ picked: { p1: 1 }, reason: "missing", note: "Oil", photos: 0, rules }), "");
});

test("status lines and which request an order shows", () => {
  const m = (n) => `₹${n}`;
  assert.match(statusLine({ status: "requested" }, m), /requested/);
  assert.match(statusLine({ status: "approved", refundAmount: 50 }, m), /₹50/);
  assert.match(statusLine({ status: "rejected", decisionNote: "Used item" }, m), /Used item/);
  const list = [{ _id: "a", order: "o1", status: "cancelled" }, { _id: "b", order: "o1", status: "rejected" }, { _id: "c", order: "o1", status: "requested" }];
  assert.equal(requestFor(order, list)._id, "c");
  assert.equal(requestFor(order, list.slice(0, 2))._id, "b");
  assert.equal(requestFor(order, [list[0]]), null);
});

test("wiring: orders list, sheet, admin queue and policy all use it", () => {
  const c = src("pages/Customer.jsx");
  assert.match(c, /\/api\/orders\/returns\/mine/);
  assert.match(c, /canAskReturn\(o, returns\.rules, returns\.list\)/);
  assert.match(c, /<ReturnSheet /);
  assert.match(src("ReturnSheet.jsx"), /useDialog\(close\)[\s\S]*role="dialog" aria-modal="true" aria-labelledby/);
  assert.match(src("ReturnSheet.jsx"), /aria-busy=\{busy\}/);
  const a = src("pages/admin/refunds.jsx");
  assert.match(a, /\/api\/admin\/returns\/\$\{d\.r\._id\}\/approve/);
  assert.match(a, /\/reject/);
  assert.match(src("pages/Legal.jsx"), /Return or report a problem/);
});
