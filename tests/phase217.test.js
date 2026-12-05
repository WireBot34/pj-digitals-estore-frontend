import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { adminView, isAdminPath, wantsShop } from "../src/adminRoute.core.js";

const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("only /admin is the panel", () => {
  assert.equal(isAdminPath("/admin"), true); assert.equal(isAdminPath("/admin/orders"), true);
  for (const p of ["/", "/shop", "/administrator", "/shop/admin", "", undefined]) assert.equal(isAdminPath(p), false, String(p));
});
test("?theme= and ?store=1 ask for the shop", () => {
  assert.equal(wantsShop("?theme=diwali"), true); assert.equal(wantsShop("?store=1"), true);
  assert.equal(wantsShop("?store=0"), false); assert.equal(wantsShop(""), false); assert.equal(wantsShop(undefined), false);
});
test("admin: lands in the panel once, can then view the shop; preview links and View store never bounce back", () => {
  const a = (o) => adminView({ role: "admin", pathname: "/", search: "", seen: false, ...o });
  assert.deepEqual(a({}), { shell: "admin", redirect: true });                       // first visit to the home page
  assert.deepEqual(a({ seen: true }), { shell: "store", redirect: false });          // later: the shop
  assert.deepEqual(a({ search: "?theme=diwali" }), { shell: "store", redirect: false }); // a preview in a fresh tab
  assert.deepEqual(a({ search: "?store=1" }), { shell: "store", redirect: false });  // the View store button in a fresh tab
  assert.deepEqual(a({ pathname: "/admin", seen: true }), { shell: "admin", redirect: false });
  assert.deepEqual(a({ pathname: "/shop" }), { shell: "store", redirect: false });   // a deep link is never hijacked
});
test("customers and shop owners are not affected", () => {
  for (const role of ["customer", "shop_owner", "delivery_partner", "", undefined]) assert.deepEqual(adminView({ role, pathname: "/", search: "", seen: false }), { shell: "store", redirect: false });
});
test("the app uses it: panel only on /admin, shop link for admins, View store opens the shop", () => {
  const app = src("App.jsx");
  assert.match(app, /adminView\(/);
  assert.match(app, /view\.shell === "admin" \?/);
  assert.match(app, /to="\/admin"/);
  assert.match(src("pages/Admin.jsx"), /href="\/\?store=1"/);
});
test("dark mode: the translucent white on the home page tiles and product cards follows the theme", () => {
  assert.match(src("index.css"), /\.dark \.bg-white\\\/95\{background-color:rgb\(var\(--surface\) \/ \.95\)\}/);
});
