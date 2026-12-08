import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PICK_LIMIT, onlineFirst, pickParams, withPicked } from "../src/entitypick.core.js";

const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");

test("pickParams sends the typed text as search with a small page", () => {
  assert.deepEqual(pickParams({ status: "approved" }, "  zeph "), { status: "approved", search: "zeph", limit: PICK_LIMIT });
  assert.equal(pickParams({}, undefined).search, "");
});
test("onlineFirst puts online drivers first and keeps order otherwise", () => {
  const rows = [{ _id: "a" }, { _id: "b", isAvailable: true }, { _id: "c" }, { _id: "d", isAvailable: true }];
  assert.deepEqual(onlineFirst(rows).map((r) => r._id), ["b", "d", "a", "c"]);
});
test("withPicked keeps a chosen row visible when the search no longer returns it", () => {
  const rows = [{ _id: "1" }];
  assert.deepEqual(withPicked(rows, { _id: "9" }).map((r) => r._id), ["9", "1"]);
  assert.equal(withPicked(rows, { _id: "1" }).length, 1);
  assert.equal(withPicked(rows, null), rows);
});
test("no admin or shop form preloads a fixed first 100 any more", () => {
  for (const f of ["pages/admin/ops.jsx", "pages/Admin.jsx", "pages/ShopOwner.jsx"]) assert.doesNotMatch(src(f), /limit[:=]\s*100/, f);
  assert.match(src("pages/admin/ops.jsx"), /<EntityPicker path="\/api\/admin\/delivery-partners"/);
  assert.match(src("pages/admin/ops.jsx"), /<EntityPicker path="\/api\/admin\/shops"/);
  assert.match(src("pages/Admin.jsx"), /<EntityPicker id="ad-9"/);
  assert.match(src("pages/ShopOwner.jsx"), /<EntityPicker id="so-5"/);
});
test("the admin ad form refuses to save without a shop now that the field is not a required select", () => {
  assert.match(src("pages/admin/ops.jsx"), /if \(!f\.shop\) \{ tell\("Choose a shop for this ad\."/);
});
test("useList reports failed only when there is nothing to show", () => {
  assert.match(src("useList.js"), /failed: !!state\.error && !state\.data\.length/);
});
test("every list in the shop, delivery, support, stock and admin screens offers Try again", () => {
  for (const f of ["pages/ShopOwner.jsx", "pages/Delivery.jsx", "pages/SupportPanel.jsx", "pages/StockManager.jsx", "pages/Admin.jsx", "pages/admin/money.jsx", "pages/admin/ops.jsx", "pages/admin/people.jsx"]) {
    const s = src(f);
    const lists = (s.match(/= useList\(/g) || []).length;
    const gates = (s.match(/failed \? <ErrorState onRetry=/g) || []).length;
    assert.equal(gates, lists, `${f}: ${lists} lists, ${gates} retry states`);
  }
});
test("ShopOwnerWorkspace runs all its hooks before the blocked-card early return", () => {
  const s = src("pages/ShopOwner.jsx");
  const body = s.slice(s.indexOf("export function ShopOwnerWorkspace"));
  const ret = body.indexOf("return <BlockedCard");
  const upto = body.slice(0, ret);
  assert.match(upto, /const \[closing, setClosing\] = useState/);
  assert.doesNotMatch(body.slice(ret, body.indexOf("/* ---")), /\buse(State|Effect|Ref|Memo|Callback)\(/);
});
test("a workspace whose account could not be read shows a retry screen instead of the customer store", () => {
  const s = src("App.jsx");
  assert.match(s, /isSignedIn && meFailed && role !== "admin" && location\.pathname\.startsWith\("\/workspace"\)/);
  assert.match(s, /onRetry=\{retryMe\}/);
});
