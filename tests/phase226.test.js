import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { exactName } from "../src/listpick.core.js";
test("exactName matches ignoring case and spacing, never partially", () => {
  assert.equal(exactName(["Kochi", "Thrissur"], " thrissur "), "Thrissur");
  assert.equal(exactName(["Kochi"], "Koch"), "");
  assert.equal(exactName([], "Kochi"), "");
  assert.equal(exactName(["Kochi"], ""), "");
});
test("the pin picker asks the server when the area is not in the first 100 locations", () => {
  const s = readFileSync(new URL("../src/AddressPicker.jsx", import.meta.url), "utf8");
  assert.match(s, /api\(`\/api\/locations\?q=\$\{encodeURIComponent\(area\)\}&limit=5`\)/);
  assert.doesNotMatch(s, /locations\.includes\(p\.serviceArea\)/);
});
