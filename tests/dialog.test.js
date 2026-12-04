import test from "node:test";
import assert from "node:assert/strict";
import { dialogKey, trapTarget } from "../src/dialog.core.js";

const [a, b, c] = ["a", "b", "c"];
test("Tab on the last control wraps to the first, Shift+Tab on the first wraps to the last", () => {
  assert.equal(trapTarget([a, b, c], c, false), a);
  assert.equal(trapTarget([a, b, c], a, true), c);
});
test("Tab in the middle is left to the browser", () => {
  assert.equal(trapTarget([a, b, c], b, false), null);
  assert.equal(trapTarget([a, b, c], b, true), null);
});
test("focus that escaped the dialog is pulled back in", () => {
  assert.equal(trapTarget([a, b, c], "outside", false), a);
  assert.equal(trapTarget([a, b, c], "outside", true), c);
});
test("a dialog with nothing focusable does not crash", () => {
  assert.equal(trapTarget([], null, false), null);
  assert.equal(trapTarget(null, null, true), null);
});
test("one control: Tab and Shift+Tab stay on it", () => {
  assert.equal(trapTarget([a], a, false), a);
  assert.equal(trapTarget([a], a, true), a);
});
test("keys: Escape closes, Tab traps, others ignored", () => {
  assert.equal(dialogKey({ key: "Escape" }), "close");
  assert.equal(dialogKey({ key: "Esc" }), "close");
  assert.equal(dialogKey({ key: "Tab" }), "trap");
  assert.equal(dialogKey({ key: "a" }), "");
  assert.equal(dialogKey(null), "");
});
