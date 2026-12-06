import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BROWSER_SIGNAL_OVERRIDES_CHOICE, CONSENT_VERSION, measuring, optedOutByBrowser, parseConsent, serializeConsent, shouldAsk } from "../src/consent.core.js";
import { EVENT_SPECS, PRIVATE_PREFIXES, deviceOf, makeEvent, nextSession, pagePath, pushEvent, randomId, refererHost, scrubQuery, SESSION_IDLE_MS } from "../src/analytics.core.js";

const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
const NOW = 1_800_000_000_000;

test("consent: unset until answered; answers are remembered", () => {
  assert.equal(parseConsent(null).state, "unset");
  assert.equal(parseConsent("garbage").state, "unset");
  assert.equal(parseConsent(serializeConsent(true, 5)).state, "granted");
  assert.equal(parseConsent(serializeConsent(false)).state, "denied");
  assert.equal(parseConsent(JSON.stringify({ v: CONSENT_VERSION + 1, analytics: true })).state, "unset"); // purposes changed: ask again
  assert.equal(parseConsent(JSON.stringify({ v: CONSENT_VERSION, analytics: "yes" })).state, "unset");
});
test("measuring needs: switch on, no browser opt-out, and a yes", () => {
  const yes = serializeConsent(true), no = serializeConsent(false);
  assert.equal(measuring({ enabled: true, stored: yes }), true);
  assert.equal(measuring({ enabled: true, stored: no }), false);
  assert.equal(measuring({ enabled: true, stored: null }), false);
  assert.equal(measuring({ enabled: false, stored: yes }), false);
  // a browser signal is a general preference: an explicit Allow click still counts, nothing else does
  assert.equal(BROWSER_SIGNAL_OVERRIDES_CHOICE, false);
  assert.equal(measuring({ enabled: true, stored: yes, signals: { gpc: true } }), true);
  assert.equal(measuring({ enabled: true, stored: null, signals: { gpc: true } }), false);
  assert.equal(measuring({ enabled: true, stored: no, signals: { dnt: "1" } }), false);
  assert.equal(measuring({ enabled: true, stored: yes, signals: { dnt: "0" } }), true);
  assert.equal(measuring(), false);
});
test("the banner shows for every undecided visitor, privacy browsers included", () => {
  assert.equal(shouldAsk({ enabled: true, stored: null }), true);
  assert.equal(shouldAsk({ enabled: true, stored: serializeConsent(false) }), false);
  assert.equal(shouldAsk({ enabled: true, stored: serializeConsent(true) }), false);
  assert.equal(shouldAsk({ enabled: false, stored: null }), false);
  assert.equal(shouldAsk({ enabled: true, stored: null, signals: { gpc: true } }), true); // still asked in Brave and similar
  assert.equal(optedOutByBrowser({ dnt: "yes" }), true);
  assert.equal(optedOutByBrowser({}), false);
});

test("events: only known names, only allowed props, personal text removed", () => {
  assert.equal(makeEvent("hack", {}), null);
  assert.deepEqual(makeEvent("page_view", { path: "/shop?x=1", category: "Mobile", email: "a@b.c" }, NOW), { n: "page_view", t: NOW, p: { path: "/shop", category: "Mobile" } });
  assert.equal(makeEvent("page_view", { path: "/account" }), null);
  assert.equal(makeEvent("page_view", { path: "/checkout" }), null);
  assert.equal(makeEvent("search", { q: "9876543210" }), null);
  assert.deepEqual(makeEvent("search", { q: "Charger 20W", results: "0" }, NOW).p, { q: "charger 20w", results: 0 });
  assert.equal(makeEvent("add_to_cart", { name: "no id" }), null);
  assert.deepEqual(makeEvent("purchase", { value: "1999.999", items: 2, method: "cod", address: "12 Temple Rd" }, NOW).p, { value: 2000, items: 2, method: "cod" });
  assert.equal(makeEvent("product_view", { id: "x".repeat(100), name: "y".repeat(500) }).p.name.length, 80);
  assert.equal(makeEvent("product_view", { id: "x".repeat(100) }).p.id.length, 24);
});
test("scrubbing matches the server's rules", () => {
  assert.equal(scrubQuery("ring me 98765 43210 now"), "ring me now");
  assert.equal(scrubQuery("anil@example.com charger"), "charger");
  assert.equal(scrubQuery("see https://x.com/a phone"), "see phone");
  assert.equal(pagePath("/product/65f0a1b2c3d4e5f6a7b8c9d0?x=1"), "/product/:id");
  assert.equal(pagePath("/administrator"), "/administrator");
  assert.equal(refererHost("https://www.google.com/search?q=x", "nbyme.com"), "google.com");
  assert.equal(refererHost("https://nbyme.com/", "www.nbyme.com"), "");
});
test("event list is the agreed one (the server has the same list; keep them together)", () => {
  assert.deepEqual(Object.keys(EVENT_SPECS), ["page_view", "search", "product_view", "add_to_cart", "begin_checkout", "purchase"]);
  assert.deepEqual(PRIVATE_PREFIXES, ["/admin", "/workspace", "/account", "/orders", "/notifications", "/support", "/partner", "/cart", "/checkout", "/order-success"]);
});
test("visits: continue until 30 quiet minutes, then start a new one", () => {
  let id = 0; const mk = () => `s${++id}`;
  const a = nextSession(null, NOW, mk);
  assert.deepEqual([a.id, a.fresh], ["s1", true]);
  const b = nextSession(a, NOW + 60_000, mk);
  assert.deepEqual([b.id, b.fresh], ["s1", false]);
  const c = nextSession(b, NOW + 60_000 + SESSION_IDLE_MS + 1, mk);
  assert.deepEqual([c.id, c.fresh], ["s2", true]);
  assert.equal(nextSession({}, NOW, mk).fresh, true);
});
test("ids are 32 hex characters; devices by width", () => {
  assert.match(randomId(() => 171), /^[0-9a-f]{32}$/);
  assert.equal(deviceOf(390), "mobile"); assert.equal(deviceOf(800), "tablet"); assert.equal(deviceOf(1440), "desktop");
});
test("a search typed in pieces counts once; repeats are ignored", () => {
  const ev = (q, t) => ({ n: "search", t, p: { q } });
  let r = pushEvent([], ev("c", NOW));
  r = pushEvent(r.queue, ev("ch", NOW + 400), r.lastSearch);
  r = pushEvent(r.queue, ev("char", NOW + 900), r.lastSearch);
  assert.deepEqual(r.queue.map((e) => e.p.q), ["char"]);
  r = pushEvent(r.queue, ev("char", NOW + 20_000), r.lastSearch); // sorted or paged
  assert.equal(r.queue.length, 1);
  r = pushEvent(r.queue, ev("char", NOW + 90_000), r.lastSearch); // a minute later: really searched again
  assert.equal(r.queue.length, 2);
  const other = pushEvent([{ n: "page_view", t: NOW, p: { path: "/" } }], ev("tv", NOW + 100));
  assert.equal(other.queue.length, 2);
});

test("wiring: tracker and banner on the storefront only; footer link; hooks", () => {
  const app = src("App.jsx");
  const shell = app.slice(app.indexOf("function StoreShell"));
  assert.match(shell, /<AnalyticsTracker\/>/); assert.match(shell, /<ConsentBanner\/>/); assert.match(shell, /PrivacyChoicesLink/);
  assert.doesNotMatch(app.slice(0, app.indexOf("function StoreShell")), /<ConsentBanner\/>/);
  const c = src("pages/Customer.jsx");
  for (const e of ["search", "product_view", "add_to_cart", "begin_checkout", "purchase"]) assert.ok(c.includes(`track("${e}"`), e);
  assert.match(src("pages/Admin.jsx"), /AnalyticsAdmin/);
  assert.match(src("pages/admin/ops.jsx"), /analyticsEnabled/);
  assert.match(src("pages/Legal.jsx"), /Visitor statistics/);
});
test("nothing is recorded before consent, and saying no wipes the id", () => {
  const a = src("analytics.js");
  assert.match(a, /if \(!isMeasuring\(\)\) return;/);
  assert.match(a, /del\("localStorage", VID\)/);
  assert.match(a, /\/api\/analytics\/me/);
  assert.doesNotMatch(a, /navigator\.userAgent|canvas|getImageData|AudioContext|fonts/i); // no fingerprinting
  const b = src("ConsentBanner.jsx");
  assert.match(b, /No thanks/); assert.match(b, /Allow/);
  assert.equal((b.match(/btn-secondary h-11 px-5/g) || []).length, 2); // both answers look the same
});
