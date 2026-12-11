import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../src/pages/Customer.jsx", import.meta.url), "utf8");

test("home hero grid is one shrinkable column on phones", () => {
  assert.match(src, /mx-auto grid max-w-7xl grid-cols-1 items-center/);
  assert.match(src, /cx\("min-w-0", tiles\.length === 3/);
});
test("home search field can shrink inside its flex row", () => {
  assert.match(src, /search-field relative min-w-0 flex-1/);
  assert.match(src, /className="input h-12 w-full pl-10"/);
});
