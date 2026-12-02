import test from "node:test";
import assert from "node:assert/strict";
import { normalizeFeed } from "../src/feed.core.js";

const body = { listed: 12, excluded: 2, total: 14, truncated: false, keyRequired: true, shippingIncluded: false, key: "abc", problems: [{ id: "p1", name: "Tea", issues: [{ level: "excluded", message: "No image" }] }], problemCount: 1 };

test("reads the server's top-level reply (the shape that crashed the page)", () => {
  const d = normalizeFeed(body);
  assert.equal(d.listed, 12); assert.equal(d.excluded, 2); assert.equal(d.key, "abc");
  assert.equal(d.problems.length, 1); assert.equal(d.problems[0].issues[0].message, "No image");
});
test("also reads a { success, data } wrapped reply", () => {
  assert.deepEqual(normalizeFeed({ success: true, data: body }), normalizeFeed(body));
});
test("never returns a missing list: an empty or odd reply still draws", () => {
  assert.deepEqual(normalizeFeed({ listed: 3 }).problems, []);
  assert.equal(normalizeFeed({ listed: "x" }).listed, 0);
  assert.deepEqual(normalizeFeed({ problems: [{}] }).problems[0].issues, []);
});
test("nothing usable gives null, so the page shows its error card", () => {
  for (const bad of [undefined, null, "", 5, []]) assert.equal(normalizeFeed(bad), null);
});
test("no key means an empty string, not undefined", () => { assert.equal(normalizeFeed({ ...body, key: undefined }).key, ""); });
