import test from "node:test";
import assert from "node:assert/strict";
import { dropPin, pickupPin, haversine, isNear, km, mins, legSummary, gpsMessage, telLink, straightLine } from "../src/nav.core.js";

test("a job's pins come from where the server stores them", () => {
  assert.deepEqual(dropPin({ drop: { latitude: 9.9, longitude: 76.7 } }), { lat: 9.9, lng: 76.7 });
  assert.equal(dropPin({ drop: { street: "x" } }), null);
  assert.equal(dropPin({ drop: { latitude: 0, longitude: 0 } }), null);
  assert.deepEqual(pickupPin({ pickup: { coordinates: { lat: 9.8, lng: 76.6 } } }), { lat: 9.8, lng: 76.6 });
  assert.equal(pickupPin({ pickup: {} }), null);
});

test("distance, nearness and wording", () => {
  const a = { lat: 9.9, lng: 76.7 }, b = { lat: 9.91, lng: 76.7 };
  const d = haversine(a, b); assert.ok(d > 1100 && d < 1120);
  assert.equal(isNear(a, { lat: 9.9005, lng: 76.7 }), true); assert.equal(isNear(a, b), false); assert.equal(isNear(null, b), false);
  assert.equal(km(1500), "1.5 km"); assert.equal(km(432), "430 m");
  assert.equal(mins(20), "1 min"); assert.equal(mins(540), "9 min"); assert.equal(mins(4500), "1 h 15 min");
});

test("legs use the route when there is one and say so when approximate", () => {
  const stops = [{ lat: 9.9, lng: 76.7 }, { lat: 9.91, lng: 76.7 }, { lat: 9.92, lng: 76.7 }];
  const real = legSummary(stops, ["pickup", "customer"], [{ distance: 2000, duration: 400 }, { distance: 3000, duration: 600 }]);
  assert.deepEqual(real.map((l) => [l.to, l.distance, l.approx]), [["pickup", 2000, false], ["customer", 3000, false]]);
  const fall = legSummary(stops, ["pickup", "customer"], null);
  assert.equal(fall.every((l) => l.approx), true); assert.ok(fall[0].duration > 0);
  assert.ok(straightLine(stops[0], stops[1]).duration > 100);
});

test("gps messages and call links", () => {
  assert.match(gpsMessage(1), /blocked/); assert.match(gpsMessage(3), /too long/); assert.match(gpsMessage(2), /GPS/); assert.match(gpsMessage(1, false), /https/);
  assert.equal(telLink("+919876543210"), "tel:+919876543210"); assert.equal(telLink("9876543210"), "tel:+919876543210"); assert.equal(telLink(""), "");
});

import { jobMode, shareInterval, worthSending } from "../src/nav.core.js";
test("location sharing follows the jobs", () => {
  assert.equal(jobMode([{ status: "on_the_way" }, { status: "assigned" }]), "transit");
  assert.equal(jobMode([{ status: "accepted" }]), "pending");
  assert.equal(jobMode([{ status: "delivered" }]), "none"); assert.equal(jobMode(null), "none");
  assert.equal(shareInterval("transit"), 10_000); assert.equal(shareInterval("pending"), 30_000); assert.equal(shareInterval("none"), null);
  const p = { lat: 9.9, lng: 76.7, at: 1000 };
  assert.equal(worthSending(null, p, 2000), true);
  assert.equal(worthSending(p, { lat: 9.90001, lng: 76.7 }, 5000), false); // ~1 m, 4 s
  assert.equal(worthSending(p, { lat: 9.9005, lng: 76.7 }, 5000), true);   // ~55 m
  assert.equal(worthSending(p, { lat: 9.90001, lng: 76.7 }, 62000), true); // heartbeat after a minute
});
