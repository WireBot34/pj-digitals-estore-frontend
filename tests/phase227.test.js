import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { ALERT_TYPES, dismissedRecently, hasQuietHours, isIos, promptFor, pushState, toggleMuted, typesFor, urlBase64ToUint8Array } from "../src/push.core.js";

// Runs the real public/sw.js in a sandbox with a pretend service-worker environment.
function loadSw() {
  const listeners = {}, shown = [], opened = [], log = { closed: 0 };
  let windows = [];
  const self = {
    location: { origin: "https://nbyme.com" },
    addEventListener: (n, f) => { listeners[n] = f; },
    registration: { showNotification: async (title, o) => { shown.push({ title, ...o }); } },
    clients: { matchAll: async () => windows, openWindow: async (u) => { opened.push(u); }, claim: async () => {} },
    skipWaiting() {},
  };
  vm.runInNewContext(readFileSync(new URL("../public/sw.js", import.meta.url), "utf8"), { self, caches: {}, fetch() {}, URL, Response, console });
  const fire = async (name, event) => { let p; event.waitUntil = (x) => { p = x; }; listeners[name](event); await p; };
  return { shown, opened, log, fire, setWindows: (w) => { windows = w; } };
}

test("a push shows a pop-up with the title, text, grouping tag and target page", async () => {
  const sw = loadSw();
  await sw.fire("push", { data: { json: () => ({ title: "New order ORD-1", body: "2 items", url: "/workspace", tag: "order-1" }) } });
  assert.equal(sw.shown.length, 1);
  assert.deepEqual({ t: sw.shown[0].title, b: sw.shown[0].body, tag: sw.shown[0].tag, url: sw.shown[0].data.url, renotify: sw.shown[0].renotify }, { t: "New order ORD-1", b: "2 items", tag: "order-1", url: "/workspace", renotify: true });
});
test("a push with a link to another site, no link, or unreadable data still shows a safe pop-up", async () => {
  const sw = loadSw();
  await sw.fire("push", { data: { json: () => ({ title: "x", url: "//evil.example.com/" }) } });
  await sw.fire("push", { data: { json: () => ({ title: "y", url: "https://evil.example.com/" }) } });
  await sw.fire("push", { data: { json: () => { throw new Error("not json"); }, text: () => "plain words" } });
  await sw.fire("push", {});
  assert.deepEqual(sw.shown.map((n) => n.data.url), ["/notifications", "/notifications", "/notifications", "/notifications"]);
  assert.equal(sw.shown[2].body, "plain words");
  assert.equal(sw.shown[3].title, "New notification");
});
test("tapping the pop-up focuses the open site and moves it to the page, or opens a window", async () => {
  const sw = loadSw();
  const calls = [];
  sw.setWindows([{ url: "https://other.example/", focus: async () => calls.push("wrong") }, { url: "https://nbyme.com/shop", focus: async () => calls.push("focus"), navigate: async (u) => calls.push("nav " + u) }]);
  const n = { close() { sw.log.closed++; }, data: { url: "/orders" } };
  await sw.fire("notificationclick", { notification: n });
  assert.deepEqual(calls, ["focus", "nav /orders"]);
  assert.equal(sw.log.closed, 1);
  sw.setWindows([]);
  await sw.fire("notificationclick", { notification: n });
  assert.deepEqual(sw.opened, ["/orders"]);
});

test("pushState tells each device what it can do", () => {
  const base = { supported: true, ios: false, standalone: false, serverEnabled: true, permission: "default", subscribed: false };
  assert.equal(pushState(base), "ready");
  assert.equal(pushState({ ...base, permission: "granted", subscribed: true }), "on");
  assert.equal(pushState({ ...base, permission: "granted", subscribed: false }), "ready");
  assert.equal(pushState({ ...base, permission: "denied" }), "denied");
  assert.equal(pushState({ ...base, supported: false }), "unsupported");
  assert.equal(pushState({ ...base, serverEnabled: false }), "server-off");
  assert.equal(pushState({ ...base, ios: true, supported: false }), "needs-install");
  assert.equal(pushState({ ...base, ios: true, standalone: true }), "ready");
});
test("iPhone and iPad are recognised, including iPadOS that calls itself a Mac", () => {
  assert.ok(isIos("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)", 5));
  assert.ok(isIos("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5));
  assert.ok(!isIos("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 0));
  assert.ok(!isIos("Mozilla/5.0 (Linux; Android 14)", 5));
});
test("the server key converts to the bytes the browser wants", () => {
  assert.equal(urlBase64ToUint8Array("BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSfFNGs7xBMNtAtxAPyYFATA3Gk8gGsFE8").length, 65);
  assert.deepEqual([...urlBase64ToUint8Array("AQID")], [1, 2, 3]);
});
test("the banner stays away for two weeks after Not now", () => {
  const now = Date.parse("2026-12-08T00:00:00Z");
  assert.equal(dismissedRecently(now - 13 * 864e5, now), true);
  assert.equal(dismissedRecently(now - 15 * 864e5, now), false);
  assert.equal(dismissedRecently(0, now), false);
  assert.equal(dismissedRecently(NaN, now), false);
});
test("muting is a list of types; shops and drivers get their own list and no quiet hours", () => {
  assert.deepEqual(toggleMuted([], "system", false), ["system"]);
  assert.deepEqual(toggleMuted(["system"], "system", true), []);
  assert.deepEqual(toggleMuted(["system"], "system", false), ["system"]);
  assert.ok(typesFor("shop_owner").includes("shop") && !typesFor("shop_owner").includes("delivery"));
  assert.ok(typesFor("delivery_partner").includes("delivery") && !typesFor("delivery_partner").includes("order"));
  assert.ok(typesFor("whatever").includes("order"));
  for (const r of ["shop_owner", "delivery_partner", "user", "admin"]) for (const t of typesFor(r)) assert.ok(ALERT_TYPES[t], t);
  assert.equal(hasQuietHours("user"), true);
  assert.equal(hasQuietHours("shop_owner"), false);
  assert.match(promptFor("shop_owner")[0], /orders/);
  assert.match(promptFor(undefined)[0], /delivery updates/);
});
