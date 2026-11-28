import test from "node:test";
import assert from "node:assert/strict";
import { cleanCode, quotePath } from "../src/coupon.core.js";

test("codes are tidied", () => { assert.equal(cleanCode(" save 10 "), "SAVE10"); assert.equal(cleanCode(null), ""); });
test("quote path carries address and coupon", () => {
  assert.equal(quotePath(), "/api/orders/quote");
  assert.equal(quotePath({ addressId: "a1" }), "/api/orders/quote?addressId=a1");
  assert.equal(quotePath({ coupon: "save10" }), "/api/orders/quote?coupon=SAVE10");
  assert.equal(quotePath({ addressId: "a1", coupon: "x y" }), "/api/orders/quote?addressId=a1&coupon=XY");
});

test("the points flag is added to the quote URL only when on", async () => {
  const { quotePath } = await import("../src/coupon.core.js");
  assert.equal(quotePath({ points: true }), "/api/orders/quote?points=1");
  assert.equal(quotePath({ addressId: "a1", coupon: "x", points: true }), "/api/orders/quote?points=1&addressId=a1&coupon=X");
  assert.equal(quotePath({ points: false }), "/api/orders/quote");
});

test("product addresses match the server's rules", async () => {
  const { productPath, productIdFromParam, slugify, isPrivatePath } = await import("../src/seo.core.js");
  const ID = "64f1a2b3c4d5e6f708192a3b";
  assert.equal(slugify("Café & Tea"), "cafe-and-tea");
  assert.equal(productPath({ _id: ID, name: "Steel Tiffin Box" }), `/product/steel-tiffin-box-${ID}`);
  assert.equal(productPath({ _id: ID, name: "മലയാളം" }), `/product/${ID}`);
  assert.equal(productIdFromParam(`steel-tiffin-box-${ID}`), ID);
  assert.equal(productIdFromParam(`x${ID}`), null);
  assert.equal(isPrivatePath("/orders"), true);
  assert.equal(isPrivatePath("/orders/123"), true);
  assert.equal(isPrivatePath("/shop"), false);
  assert.equal(isPrivatePath("/ordersx"), false);
});
