import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { maskTail, otpError, parseMoney, parseStock, reasonError } from "../src/input.core.js";
import { escapeHtml } from "../src/html.core.js";

const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("escapeHtml neutralises markup from a customer name", () => {
  assert.equal(escapeHtml('<img src=x onerror=alert(1)>'), "&lt;img src=x onerror=alert(1)&gt;");
  assert.equal(escapeHtml(`a"b'c&d`), "a&quot;b&#39;c&amp;d");
  assert.equal(escapeHtml(null), ""); assert.equal(escapeHtml(5), "5");
});
test("the driver's map escapes names before putting them in a popup", () => {
  const j = src("JobMap.jsx");
  assert.match(j, /escapeHtml\(job\.pickup\?\.name \|\| "Shop"\)/);
  assert.match(j, /escapeHtml\(job\.drop\?\.fullName \|\| "Customer"\)/);
  assert.ok(!/\$\{job\.pickup\?\.name \|\| "Shop"\}/.test(j) && !/\$\{job\.drop\?\.fullName \|\| "Customer"\}/.test(j));
});
test("delivery code must be exactly 4 digits", () => {
  assert.equal(otpError("4821"), ""); assert.equal(otpError(" 4821 "), "");
  for (const bad of ["", "   ", "482", "48211", "48a1", "4 821"]) assert.notEqual(otpError(bad), "", bad);
});
test("a reason must say something", () => {
  assert.equal(reasonError("Customer not home"), ""); assert.notEqual(reasonError("  a "), ""); assert.notEqual(reasonError(""), "");
});
test("stock: whole numbers from 0 only", () => {
  assert.deepEqual(parseStock("12"), { ok: true, value: 12, error: "" });
  assert.equal(parseStock("0").value, 0);
  for (const bad of ["", " ", "abc", "-3", "1.5", "1e3", "99999999999"]) assert.equal(parseStock(bad).ok, false, bad);
});
test("money: empty is fine, otherwise a plain amount", () => {
  assert.deepEqual(parseMoney(""), { ok: true, value: null, error: "" });
  assert.equal(parseMoney("250.5").value, 250.5);
  for (const bad of ["abc", "-1", "1.234", "1,000"]) assert.equal(parseMoney(bad).ok, false, bad);
});
test("bank details show the last 4 only", () => {
  assert.equal(maskTail("123456789012"), "••••••••9012");
  assert.equal(maskTail("1234"), "1234"); assert.equal(maskTail(null), "");
});

test("fonts do not block the first paint and cover Malayalam", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /media="print" onload="this\.media='all'"/);
  assert.match(html, /Noto\+Sans\+Malayalam/);
  assert.match(html, /<noscript><link rel="stylesheet"/);
  assert.match(src("index.css"), /"Hanken Grotesk","Noto Sans Malayalam"/);
  assert.match(readFileSync(new URL("../tailwind.config.js", import.meta.url), "utf8"), /Noto Sans Malayalam/);
});
test("drivers and shop owners use in-app sheets, not browser prompts", () => {
  const d = src("pages/Delivery.jsx");
  assert.ok(!/window\.prompt/.test(d), "no prompt left in the delivery page");
  assert.match(d, /validate=\{otpError\}/); assert.match(d, /kind: "cash"/);
  const so = src("pages/ShopOwner.jsx");
  assert.ok(!/window\.prompt/.test(so));
  assert.match(so, /parseStock\(val\)/);
  assert.match(src("pages/StockManager.jsx"), /suggest\.length === 1\) \{ addProduct\(suggest\[0\]\); \}/);
  assert.match(src("pages/WorkspaceFrame.jsx"), /flex min-w-0 flex-wrap items-center justify-end/);
});
