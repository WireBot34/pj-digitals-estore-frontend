import test from "node:test";
import assert from "node:assert/strict";
import { agoText, distText, etaText, pollDelay, stepStates } from "../src/track.core.js";

const steps = [{ key: "a", label: "A" }, { key: "b", label: "B" }, { key: "c", label: "C" }];

test("polling speeds, pauses and backoff", () => {
  assert.equal(pollDelay({ live: true, terminal: false }), 10_000);
  assert.equal(pollDelay({ live: false, terminal: false, key: "preparing" }), 30_000);
  assert.equal(pollDelay({ live: false, terminal: false, key: "awaiting_payment" }), 20_000);
  assert.equal(pollDelay({ terminal: true }), null);
  assert.equal(pollDelay(null), null);
  assert.equal(pollDelay({ live: true, terminal: false }, { hidden: true }), 60_000);
  assert.equal(pollDelay({ live: true, terminal: false }, { failures: 2 }), 40_000);
  assert.equal(pollDelay({ live: true, terminal: false }, { failures: 9 }), 80_000);
  assert.equal(pollDelay({ live: false, terminal: false, key: "x" }, { failures: 9, hidden: true }), 120_000);
});

test("wording", () => {
  const now = Date.parse("2026-11-28T12:00:00Z");
  assert.equal(agoText("2026-11-28T11:59:58Z", now), "just now");
  assert.equal(agoText("2026-11-28T11:59:15Z", now), "45 s ago");
  assert.equal(agoText("2026-11-28T11:56:00Z", now), "4 min ago");
  assert.equal(agoText(null, now), "");
  assert.equal(etaText({ etaMinutes: 7, near: false }), "About 7 min away");
  assert.equal(etaText({ etaMinutes: 1, near: true }), "Arriving now");
  assert.equal(etaText(null), "");
  assert.equal(distText(1500), "1.5 km"); assert.equal(distText(432), "430 m"); assert.equal(distText(null), "");
});

test("progress steps", () => {
  assert.deepEqual(stepStates({ steps, step: 1, key: "b", terminal: false }).map((s) => s.state), ["done", "current", "todo"]);
  assert.deepEqual(stepStates({ steps, step: 2, key: "delivered", terminal: true }).map((s) => s.state), ["done", "done", "done"]);
  assert.deepEqual(stepStates({ steps, step: -1, key: "cancelled", terminal: true }).map((s) => s.state), ["todo", "todo", "todo"]);
  assert.deepEqual(stepStates(null), []);
});
