import test from "node:test";
import assert from "node:assert/strict";
import { amountInWords, breakdown, paymentLine, shareText } from "../src/invoice.core.js";

test("amounts in words use lakh and crore", () => {
  assert.equal(amountInWords(0), "Rupees Zero Only");
  assert.equal(amountInWords(1), "Rupees One Only");
  assert.equal(amountInWords(1234.5), "Rupees One Thousand Two Hundred Thirty Four and Fifty Paise Only");
  assert.equal(amountInWords(100000), "Rupees One Lakh Only");
  assert.equal(amountInWords(12345678), "Rupees One Crore Twenty Three Lakh Forty Five Thousand Six Hundred Seventy Eight Only");
  assert.equal(amountInWords(99.07), "Rupees Ninety Nine and Seven Paise Only");
  assert.equal(amountInWords(19.99), "Rupees Nineteen and Ninety Nine Paise Only");
  assert.equal(amountInWords(-5), "");
});

test("every money line is shown and adds up", () => {
  const o = { items: [{ price: 500, quantity: 2 }], subtotal: 1000, discount: 150, pointsDiscount: 50, couponCode: "SAVE10", shippingCost: 0, shippingDiscount: 40, tax: 0, totalAmount: 850 };
  const b = breakdown(o);
  assert.deepEqual(b.rows.map((r) => [r.key, r.amount]), [["subtotal", 1000], ["coupon", -100], ["points", -50], ["delivery", 40], ["free", -40]]);
  assert.equal(b.ok, true); assert.equal(b.savings, 190); assert.equal(b.total, 850);
  const gst = breakdown({ items: [], subtotal: 1000, discount: 200, shippingCost: 30, tax: 144, totalAmount: 974 });
  assert.equal(gst.ok, true); assert.ok(gst.rows.some((r) => r.key === "tax" && r.amount === 144));
});

test("a mismatch is detected rather than hidden, and old orders still print", () => {
  assert.equal(breakdown({ items: [{ price: 10, quantity: 1 }], subtotal: 10, totalAmount: 11 }).ok, false);
  const old = breakdown({ items: [{ price: 100, quantity: 3 }], shippingCost: 20, totalAmount: 320 }); // no subtotal/discount fields
  assert.equal(old.ok, true); assert.equal(old.rows[0].amount, 300);
  assert.equal(breakdown({ items: [{ price: 0.1, quantity: 3 }], totalAmount: 0.3 }).ok, true); // float noise (0.30000000000000004)
});

test("sharing and payment wording", () => {
  const o = { invoiceNumber: "INV/26-27/00012", orderNumber: "ORD-1", totalAmount: 850, shop: { name: "Anand Stores" } };
  assert.match(shareText(o, { name: "PJ", domain: "nbyme.com" }), /^Invoice INV\/26-27\/00012 from Anand Stores: ₹850\.00 \(order ORD-1\)\. Bought on nbyme\.com\.$/);
  assert.equal(paymentLine({ paymentStatus: "paid", paymentMethod: "cod" }), "Paid in cash on delivery");
  assert.equal(paymentLine({ paymentStatus: "paid", paymentMethod: "razorpay" }), "Paid online");
  assert.equal(paymentLine({ paymentStatus: "pending", paymentMethod: "cod", totalAmount: 99 }), "Cash on delivery: pay ₹99.00 on delivery");
  assert.equal(paymentLine({ paymentStatus: "refunded", paymentMethod: "razorpay" }), "Payment refunded");
});
