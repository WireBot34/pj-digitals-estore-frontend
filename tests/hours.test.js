import test from "node:test";
import assert from "node:assert/strict";
import { copyDay, emptySchedule, fromShop, toPayload, toLocalInput, closuresForEditor } from "../src/hours.core.js";

test("copyDay repeats one day everywhere without sharing objects", () => {
  const s = copyDay(emptySchedule(), 1);
  assert.equal(s.weekly.every((d) => d.length === 1 && d[0].open === "09:00"), true);
  s.weekly[2][0].open = "10:00";
  assert.equal(s.weekly[3][0].open, "09:00");
});

test("payload drops blank rows and turns closure times into instants", () => {
  const s = emptySchedule();
  s.weekly[1].push({ open: "", close: "" });
  s.holidays = [{ date: "", reason: "" }, { date: "2026-12-25", reason: "" }];
  s.closures = [{ from: "2026-12-01T10:00", to: "", reason: "x" }, { from: "2026-12-01T10:00", to: "2026-12-01T12:00", reason: "" }];
  const p = toPayload(s);
  assert.equal(p.weekly[1].length, 1);
  assert.equal(p.holidays.length, 1); assert.equal(p.holidays[0].reason, undefined);
  assert.equal(p.closures.length, 1); assert.match(p.closures[0].from, /^\d{4}-\d\d-\d\dT.*Z$/);
});

test("loading a shop with no schedule gives the editable default, switched off", () => {
  const s = fromShop(null);
  assert.equal(s.enabled, false); assert.equal(s.weekly.length, 7); assert.equal(s.weekly[0].length, 0);
  const round = closuresForEditor([{ from: "2026-12-01T04:30:00.000Z", to: "2026-12-01T06:30:00.000Z" }]);
  assert.equal(round[0].from, toLocalInput("2026-12-01T04:30:00.000Z"));
});
