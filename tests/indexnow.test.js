import test from "node:test";
import assert from "node:assert/strict";
import { normalizeIndexNow, indexNowHeadline, minutesFrom } from "../src/indexnow.core.js";

const NOW = Date.parse("2026-12-03T10:00:00Z");
const body = { enabled: true, keyInvalid: false, keyFileUrl: "https://nbyme.com/k.txt", pending: 0, sentTotal: 7, last: { at: "2026-12-03T09:50:00Z", status: 200, urls: 3, note: "ok" }, lastError: "", lastErrorAt: null, retryAt: null, allAgainAt: null };

test("reads the bare and the { success, data } shapes the same way", () => {
  assert.deepEqual(normalizeIndexNow({ success: true, data: body }), normalizeIndexNow(body));
  assert.equal(normalizeIndexNow(body).sentTotal, 7);
  assert.equal(normalizeIndexNow(body).last.status, 200);
});
test("odd or missing values never throw and never give NaN", () => {
  const d = normalizeIndexNow({ pending: "x", last: {}, retryAt: "nonsense", sentTotal: null });
  assert.equal(d.pending, 0); assert.equal(d.sentTotal, 0); assert.equal(d.retryAt, null); assert.equal(d.last.at, null);
  assert.equal(normalizeIndexNow({}).last, null);
  assert.equal(normalizeIndexNow({}).enabled, false);
});
test("nothing usable gives null so the page shows its error", () => {
  for (const v of [null, undefined, "x", 5, [], [1]]) assert.equal(normalizeIndexNow(v), null);
});
test("headline: off, invalid key, waiting, retrying, idle", () => {
  assert.match(indexNowHeadline(normalizeIndexNow({ enabled: false }), NOW), /INDEXNOW_KEY/);
  assert.match(indexNowHeadline(normalizeIndexNow({ enabled: false, keyInvalid: true }), NOW), /not valid/);
  assert.match(indexNowHeadline(normalizeIndexNow({ ...body, pending: 1 }), NOW), /1 changed page will/);
  assert.match(indexNowHeadline(normalizeIndexNow({ ...body, pending: 4 }), NOW), /4 changed pages will/);
  assert.match(indexNowHeadline(normalizeIndexNow({ ...body, lastError: "x", retryAt: "2026-12-03T10:10:00Z" }), NOW), /try again by itself/);
  assert.match(indexNowHeadline(normalizeIndexNow(body), NOW), /sent automatically/);
  assert.match(indexNowHeadline(normalizeIndexNow({ ...body, last: null }), NOW), /nothing has been sent yet/);
  assert.equal(indexNowHeadline(null), "");
});
test("minutesFrom words", () => {
  assert.equal(minutesFrom(NOW + 12 * 60000, NOW), "in 12 minutes");
  assert.equal(minutesFrom(NOW - 5 * 60000, NOW), "5 minutes ago");
  assert.equal(minutesFrom(NOW + 60000, NOW), "in 1 minute");
  assert.equal(minutesFrom(NOW + 30000, NOW), "in 1 minute");
  assert.equal(minutesFrom(NOW - 5 * 3600000, NOW), "5 hours ago");
  assert.equal(minutesFrom(NaN, NOW), "");
});
