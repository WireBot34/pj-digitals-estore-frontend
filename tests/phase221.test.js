import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { adDatesError, costError, hasCoords, maskTail, maskUpi } from "../src/input.core.js";
import { canPoll, showLoading } from "../src/useList.core.js";
import { isBusyPath, isTyping, reloadDecision } from "../src/pwa.core.js";
import { emptySchedule, fromShop } from "../src/hours.core.js";

const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");

test("payout details are masked on screen (admin still sees them in full to pay)", () => {
  assert.equal(maskTail("123456789012"), "••••••••9012");
  assert.equal(maskUpi("anil.kumar@okhdfc"), "an••••••@okhdfc");
  assert.equal(maskUpi("ab@upi"), "ab•••@upi");
  assert.equal(maskUpi("nohandle"), "••••••le");
  assert.equal(maskUpi(""), "");
  assert.doesNotMatch(maskUpi("anil.kumar@okhdfc"), /kumar/);
  for (const f of ["pages/ShopOwner.jsx", "pages/Delivery.jsx"]) assert.match(src(f), /maskUpi\(/);
  assert.doesNotMatch(src("pages/admin/money.jsx"), /maskUpi|maskTail/); // the admin needs the real numbers
});
test("cost price: empty is fine, text and negatives are not", () => {
  for (const ok of ["", " ", "120", "99.5", "0", "10.25"]) assert.equal(costError(ok), "", ok);
  for (const bad of ["abc", "-5", "1,000", "1e3", "12.345", "NaN", "Infinity", "99999999999"]) assert.notEqual(costError(bad), "", bad);
  assert.equal(costError(undefined), "");
});
test("ad dates: end can't be before start", () => {
  assert.equal(adDatesError("2026-12-01", "2026-12-31"), "");
  assert.equal(adDatesError("2026-12-01", ""), "");
  assert.equal(adDatesError("", ""), "");
  assert.equal(adDatesError("2026-12-01", "2026-12-01"), "");
  assert.match(adDatesError("2026-12-10", "2026-12-01"), /can't end before/);
  assert.match(adDatesError("2026-13-45", ""), /start date/);
  assert.match(adDatesError("", "soon"), /end date/);
  assert.match(src("pages/ShopOwner.jsx"), /adDatesError/); assert.match(src("pages/admin/ops.jsx"), /adDatesError/);
});
test("map pin: empty strings and nulls are not coordinates", () => {
  assert.equal(hasCoords({ latitude: 9.9, longitude: 76.7 }), true);
  assert.equal(hasCoords({ latitude: "9.9", longitude: "76.7" }), true);
  assert.equal(hasCoords({ latitude: 0, longitude: 0 }), true);
  assert.equal(hasCoords({ latitude: "", longitude: "" }), false);
  assert.equal(hasCoords({ latitude: null, longitude: 76 }), false);
  assert.equal(hasCoords({ latitude: 9, longitude: undefined }), false);
  assert.equal(hasCoords({ latitude: "abc", longitude: 1 }), false);
  assert.equal(hasCoords(null), false);
});
test("lists: Loading only on first load or when the filter changes; polling only while visible and online", () => {
  assert.equal(showLoading({ everLoaded: false, keyChanged: false }), true);
  assert.equal(showLoading({ everLoaded: true, keyChanged: true }), true);
  assert.equal(showLoading({ everLoaded: true, keyChanged: false }), false); // reload after an action: no flash
  assert.equal(canPoll({ visible: true, online: true }), true);
  assert.equal(canPoll({ visible: false, online: true }), false);
  assert.equal(canPoll({ visible: true, online: false }), false);
  const u = src("useList.js");
  assert.match(u, /reload: \(\) => load\(\)/); // never passes a click event in as "silent"
  assert.match(src("pages/ShopOwner.jsx"), /poll: 30000/);
});
test("service worker: no reload on first install, none mid-checkout or while typing", () => {
  assert.equal(reloadDecision({ hadController: false, alreadyReloaded: false, pathname: "/", field: null }), "skip");
  assert.equal(reloadDecision({ hadController: true, alreadyReloaded: true, pathname: "/", field: null }), "skip");
  assert.equal(reloadDecision({ hadController: true, alreadyReloaded: false, pathname: "/shop", field: null }), "now");
  assert.equal(reloadDecision({ hadController: true, alreadyReloaded: false, pathname: "/checkout", field: null }), "wait");
  assert.equal(reloadDecision({ hadController: true, alreadyReloaded: false, pathname: "/cart", field: null }), "wait");
  assert.equal(reloadDecision({ hadController: true, alreadyReloaded: false, pathname: "/shop", field: { tagName: "INPUT", type: "text", value: "half typed" } }), "wait");
  assert.equal(isBusyPath("/checkout/x"), true); assert.equal(isBusyPath("/checkouts"), false);
  assert.equal(isTyping({ tagName: "INPUT", type: "text", value: "" }), false);
  assert.equal(isTyping({ tagName: "INPUT", type: "checkbox", value: "on" }), false);
  assert.equal(isTyping({ tagName: "TEXTAREA", value: "note" }), true);
  assert.equal(isTyping(null), false);
  assert.match(src("pwa.jsx"), /hadController/);
});
test("opening hours: a shop that never set hours starts from Monday to Saturday, not closed all week", () => {
  const fresh = fromShop({ enabled: false, weekly: [[], [], [], [], [], [], []] });
  assert.deepEqual(fresh.weekly, emptySchedule().weekly);
  assert.equal(fresh.weekly[1].length, 1);
  assert.equal(fresh.enabled, false);
  const set = fromShop({ enabled: true, weekly: [[], [{ open: "10:00", close: "18:00" }], [], [], [], [], []] });
  assert.equal(set.weekly[2].length, 0); // a configured week is kept as it is
  assert.equal(set.weekly[1][0].open, "10:00");
  const off = fromShop({ enabled: false, weekly: [[], [{ open: "08:00", close: "12:00" }], [], [], [], [], []] });
  assert.equal(off.weekly[1][0].open, "08:00"); // turned off but configured: keep it
  assert.equal(fromShop(null).weekly[1].length, 1);
});
test("hand-built modals now behave like dialogs", () => {
  const ui = src("ui.jsx");
  assert.match(ui, /export function DialogBehavior/);
  assert.match(ui, /setAttribute\("role", "dialog"\)/);
  const count = (f) => (src(f).match(/<DialogBehavior /g) || []).length;
  assert.equal(count("pages/ShopOwner.jsx"), 3); assert.equal(count("pages/SupportPanel.jsx"), 1); assert.equal(count("pages/Admin.jsx"), 1); assert.equal(count("pages/StockManager.jsx"), 2);
  // every backdrop of this kind has the behaviour next to it
  for (const f of ["pages/ShopOwner.jsx", "pages/SupportPanel.jsx", "pages/Admin.jsx", "pages/StockManager.jsx"]) {
    const s = src(f);
    const backdrops = (s.match(/fixed inset-0 z-\[70\]/g) || []).length;
    assert.equal(backdrops, (s.match(/<DialogBehavior /g) || []).length, f);
  }
});
test("form labels are linked to their controls", () => {
  for (const f of ["pages/ShopOwner.jsx", "pages/Partner.jsx", "pages/StockManager.jsx", "pages/Delivery.jsx", "pages/Admin.jsx", "pages/SupportPanel.jsx"]) {
    const s = src(f);
    const loose = [...s.matchAll(/<label className="label">[^<]*<\/label><(input|select|textarea)\b/g)].length;
    assert.equal(loose, 0, `${f}: label directly followed by a control without htmlFor`);
  }
  const common = src("pages/admin/common.jsx");
  assert.match(common, /useId\(\)/); assert.match(common, /htmlFor=\{id\}/);
});
test("bell closes on Escape; account addresses show loading and failed states; Partner dead end has a way out", () => {
  const c = src("pages/Customer.jsx");
  assert.match(c, /e\.key === "Escape"\) \{ setOpen\(false\); button\.current\?\.focus\(\)/);
  assert.match(c, /addrState === "failed"/); assert.match(c, /addrState === "loading"/);
  const p = src("pages/Partner.jsx");
  assert.match(p, /awaitingRole/); assert.match(p, /Check again/);
});
test("wake lock is released even if the screen was left while the request was pending", () => {
  assert.match(src("pages/Delivery.jsx"), /if \(done\) \{ l\.release/);
});
test("address pin: choosing a search result or removing the pin cancels a lookup still in flight", () => {
  const a = src("AddressPicker.jsx");
  assert.match(a, /const choose = \(p\) => \{ \+\+seq\.current;/);
  assert.match(a, /\+\+seq\.current; setBusy\(false\); setNote\(""\); setForm\(\(f\) => \(\{ \.\.\.f, latitude: ""/);
});
