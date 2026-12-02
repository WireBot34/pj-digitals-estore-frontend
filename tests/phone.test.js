import test from "node:test";
import assert from "node:assert/strict";
import { joinPhone, parsePhone, splitPhone } from "../src/phone.core.js";

test("same rules as the server", () => {
  for (const v of ["9876543210", "+91 98765 43210", "09876543210", "919876543210"]) assert.equal(parsePhone(v).e164, "+919876543210");
  assert.equal(parsePhone("+971 50 123 4567").e164, "+971501234567");
  assert.equal(parsePhone("12345").valid, false);
  assert.equal(parsePhone("+999 123456789").valid, false);
});

test("the phone field splits and joins values", () => {
  assert.deepEqual(splitPhone("9876543210"), { dial: "91", national: "9876543210" });
  assert.deepEqual(splitPhone("+971501234567"), { dial: "971", national: "501234567" });
  assert.deepEqual(splitPhone("+9715"), { dial: "971", national: "5" }); // half typed
  assert.deepEqual(splitPhone(""), { dial: "91", national: "" });
  assert.equal(joinPhone("91", "98765 43210"), "+919876543210");
  assert.equal(joinPhone("91", ""), "");
});
