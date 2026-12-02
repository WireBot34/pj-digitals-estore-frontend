import test from "node:test";
import assert from "node:assert/strict";
import { money, moneyExact } from "../src/money.core.js";

const plain = (s) => s.replace(/ /g, " ");
test("whole rupees look as before; paise are never rounded away", () => {
  assert.equal(plain(money(120)), "₹120");
  assert.equal(plain(money(1500)), "₹1,500");
  assert.equal(plain(money(326.5)), "₹326.50");
  assert.equal(plain(money(99.07)), "₹99.07");
  assert.equal(plain(money(0.1 + 0.2)), "₹0.30");
  assert.equal(plain(money(undefined)), "₹0");
  assert.equal(plain(money(1234567.5)), "₹12,34,567.50");
});
test("invoices always show two decimals", () => {
  assert.equal(plain(moneyExact(120)), "₹120.00"); assert.equal(plain(moneyExact(326.5)), "₹326.50");
});
