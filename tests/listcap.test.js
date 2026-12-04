import test from "node:test";
import assert from "node:assert/strict";
import { areasText, joinNames, topN } from "../src/listcap.core.js";

test("topN shows the first few and counts the rest", () => {
  assert.deepEqual(topN(["a", "b", "c", "d", "e"], 3), { shown: ["a", "b", "c"], hidden: 2 });
  assert.deepEqual(topN(["a", "b"], 5), { shown: ["a", "b"], hidden: 0 });
  assert.deepEqual(topN(["a", "", null, "b"], 5), { shown: ["a", "b"], hidden: 0 });
});
test("topN copes with bad input", () => {
  assert.deepEqual(topN(undefined, 3), { shown: [], hidden: 0 });
  assert.deepEqual(topN("abc", 3), { shown: [], hidden: 0 });
  assert.deepEqual(topN(["a", "b"], -2), { shown: [], hidden: 2 });
  assert.deepEqual(topN(["a", "b"], "x"), { shown: [], hidden: 2 });
});
test("joinNames reads naturally", () => {
  assert.equal(joinNames([]), "");
  assert.equal(joinNames(["A"]), "A");
  assert.equal(joinNames(["A", "B"]), "A and B");
  assert.equal(joinNames(["A", "B", "C"]), "A, B and C");
});
test("areasText keeps sentences short however many areas there are", () => {
  assert.equal(areasText(["Thodupuzha", "Muttom"]), "Thodupuzha and Muttom");
  assert.equal(areasText(["A", "B", "C", "D"]), "A, B, C and D");
  assert.equal(areasText(["A", "B", "C", "D", "E"]), "A, B, C, D and 1 more area");
  assert.equal(areasText(Array.from({ length: 30 }, (_, i) => `P${i}`)), "P0, P1, P2, P3 and 26 more areas");
  assert.equal(areasText([]), "");
});
