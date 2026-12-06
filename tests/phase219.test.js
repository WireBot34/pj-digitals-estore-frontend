import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SMALL, filterNames, isSmall, isTruncated, matchNames, moveActive, toggleName, withValue } from "../src/listpick.core.js";
import { canArrange, isNewRow, pageOf, viewRows } from "../src/pages/admin/adminlist.core.js";
import { areasText, topN } from "../src/listcap.core.js";

const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");

test("short lists show everything, long ones switch to search", () => {
  assert.equal(SMALL, 12);
  assert.equal(isSmall(5, 5), true);
  assert.equal(isSmall(12, 12), true);
  assert.equal(isSmall(13, 13), false);
  assert.equal(isSmall(500, 100), false); // the server has more than the app was sent
  assert.equal(isSmall(undefined, 3), true);
});
test("truncated means the server knows more than the app holds", () => {
  assert.equal(isTruncated(500, 100), true);
  assert.equal(isTruncated(100, 100), false);
  assert.equal(isTruncated(undefined, 5), false);
});
test("filterNames matches the server's rule: start, word start, anywhere", () => {
  const l = ["Mobile Accessories", "Smart Home", "Mobile", "Cosmobiles", "Tablet"];
  assert.deepEqual(filterNames(l, "mob"), ["Mobile Accessories", "Mobile", "Cosmobiles"]);
  assert.deepEqual(filterNames(l, "acc"), ["Mobile Accessories"]);
  assert.deepEqual(filterNames(l, ""), l);
  assert.deepEqual(filterNames(l, "zzz"), []);
  assert.deepEqual(filterNames(["Café"], "cafe"), ["Café"]);
});
test("filterNames limits (1 to 50) but matchNames does not", () => {
  const l = Array.from({ length: 200 }, (_, i) => `Place ${i}`);
  assert.equal(filterNames(l, "").length, 12);
  assert.equal(filterNames(l, "", 500).length, 50);
  assert.equal(filterNames(l, "", -1).length, 12);
  assert.equal(matchNames(l, "place").length, 200);
  assert.doesNotThrow(() => filterNames(l, "x".repeat(5000)));
  assert.deepEqual(filterNames(undefined, "a"), []);
});
test("toggleName / withValue", () => {
  assert.deepEqual(toggleName(["a"], "b"), ["a", "b"]);
  assert.deepEqual(toggleName(["a", "b"], "a"), ["b"]);
  assert.deepEqual(toggleName(undefined, "a"), ["a"]);
  assert.deepEqual(withValue(["a"], "z"), ["z", "a"]);
  assert.deepEqual(withValue(["a"], "a"), ["a"]);
  assert.deepEqual(withValue(["a"], ""), ["a"]);
});
test("arrow keys wrap and handle empty lists", () => {
  assert.equal(moveActive(-1, 3, 1), 0);
  assert.equal(moveActive(-1, 3, -1), 2);
  assert.equal(moveActive(2, 3, 1), 0);
  assert.equal(moveActive(0, 3, -1), 2);
  assert.equal(moveActive(0, 0, 1), -1);
});

const rows = [
  { _id: 1, name: "Kochi", createdAt: "2025-01-01", n: 5 },
  { _id: 2, name: "Aluva", createdAt: "2026-12-01", n: 1, pinned: true },
  { _id: 3, name: "Thodupuzha", createdAt: "2025-06-01", n: 90 },
  { _id: 4, name: "Muttom", createdAt: "2026-06-01", n: 40 },
];
const names = (l) => l.map((r) => r.name);
test("admin list: pinned lead; sorts", () => {
  const usage = (r) => r.n;
  assert.deepEqual(names(viewRows(rows, { sort: "order", usage })), ["Aluva", "Kochi", "Thodupuzha", "Muttom"]);
  assert.deepEqual(names(viewRows(rows, { sort: "popular", usage })), ["Aluva", "Thodupuzha", "Muttom", "Kochi"]);
  assert.deepEqual(names(viewRows(rows, { sort: "new", usage })), ["Aluva", "Muttom", "Thodupuzha", "Kochi"]);
  assert.deepEqual(names(viewRows(rows, { sort: "name", usage })), ["Aluva", "Kochi", "Muttom", "Thodupuzha"]);
});
test("admin list: search finds best matches first and is not capped", () => {
  assert.deepEqual(names(viewRows(rows, { q: "mut" })), ["Muttom"]);
  assert.deepEqual(names(viewRows(rows, { q: "zzz" })), []);
  const many = Array.from({ length: 300 }, (_, i) => ({ name: `Town ${i}` }));
  assert.equal(viewRows(many, { q: "town" }).length, 300);
  assert.deepEqual(viewRows(undefined), []);
});
test("admin list: paging and arrow rule", () => {
  const l = Array.from({ length: 60 }, (_, i) => i);
  assert.deepEqual([pageOf(l, 1).shown.length, pageOf(l, 1).more], [25, 35]);
  assert.deepEqual([pageOf(l, 3).shown.length, pageOf(l, 3).more], [60, 0]);
  assert.equal(canArrange({ q: "", sort: "order" }), true);
  assert.equal(canArrange({ q: "a", sort: "order" }), false);
  assert.equal(canArrange({ q: "", sort: "name" }), false);
});
test("isNewRow: 30 day window", () => {
  const now = Date.parse("2026-12-06T00:00:00Z");
  assert.equal(isNewRow({ createdAt: "2026-12-01" }, now), true);
  assert.equal(isNewRow({ createdAt: "2026-10-01" }, now), false);
  assert.equal(isNewRow({}, now), false);
  assert.equal(isNewRow({ createdAt: "junk" }, now), false);
});
test("home sentences count the areas the app was not sent", () => {
  assert.deepEqual(topN(["a", "b"], 2, 50), { shown: ["a", "b"], hidden: 48 });
  assert.equal(areasText(["A", "B", "C", "D"], 4, 40), "A, B, C, D and 36 more areas");
  assert.equal(areasText(["A", "B"], 4, undefined), "A and B");
});
test("every picker site uses the shared components, not a raw list of options", () => {
  for (const f of ["pages/Admin.jsx", "pages/ShopOwner.jsx", "pages/admin/people.jsx", "pages/admin/ops.jsx", "pages/admin/coupons.jsx", "pages/Customer.jsx"]) assert.match(src(f), /NamePicker/, f);
  for (const f of ["pages/Admin.jsx", "pages/ShopOwner.jsx", "pages/admin/people.jsx", "pages/admin/ops.jsx"]) assert.doesNotMatch(src(f), /meta\.locations\.map|meta\.categories\.map/, f);
  const c = src("pages/Customer.jsx");
  assert.doesNotMatch(c, /meta\.locations\.map|meta\.categories\.map|areas\.map/);
  assert.doesNotMatch(c, /meta\.locations\.slice\(8\)/);
});
test("admin screens have search, pin and the order setting", () => {
  for (const f of ["pages/admin/categories.jsx", "pages/admin/locations.jsx"]) {
    const s = src(f);
    assert.match(s, /useListView/); assert.match(s, /togglePin/); assert.match(s, /ListOrderSetting/); assert.match(s, /ShowMore/);
  }
  assert.match(src("pages/admin/listtools.jsx"), /listSort/);
});
test("the combobox is a proper ARIA combobox", () => {
  const s = src("NamePicker.jsx");
  for (const a of ['role="combobox"', "aria-expanded", "aria-controls", 'role="listbox"', 'role="option"', "aria-activedescendant", '"ArrowDown"', '"Escape"']) assert.ok(s.includes(a), a);
});
