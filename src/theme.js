/**
 * Seasonal colour themes, picked from the date. No server needed.
 * Dates are MM-DD. Festivals that move every year (Onam, Diwali, Eid...) are listed with
 * approximate windows: edit them once a year. Preview any theme with  ?theme=onam  in the address bar
 * (use ?theme=off to switch back).
 */

// lightness steps shared by every scale: 50 100 200 ... 900 950
const STEPS = [[50, 96], [100, 91], [200, 83], [300, 71], [400, 57], [500, 44], [600, 36], [700, 29], [800, 23], [900, 19], [950, 11]];

function hslToRgb(h, s, l) {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [Math.round(255 * f(0)), Math.round(255 * f(8)), Math.round(255 * f(4))];
}

const luminance = ([r, g, b]) => {
  const c = [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const whiteContrast = (rgb) => 1.05 / (luminance(rgb) + 0.05);

/**
 * Builds a full 50..950 scale from one hue, as space separated "r g b" strings.
 * Yellows and oranges look light at the same lightness as greens, so the dark half of the scale
 * is pushed down until white text on the 600 shade (buttons) reaches a contrast of 4.6.
 */
export const scaleFor = (hue, sat = 55) => {
  let shift = 0;
  while (shift < 24 && whiteContrast(hslToRgb(hue, sat, 36 - shift)) < 4.6) shift += 1;
  return Object.fromEntries(STEPS.map(([step, light]) => [step, hslToRgb(hue, step >= 700 ? sat - 8 : sat, step >= 500 ? Math.max(6, light - shift) : light).join(" ")]));
};

import { FESTIVALS, festivalNow } from "./festivals.core.js";

/** Every festival the shop knows (the catalogue lives in festivals.core.js). */
export const SEASONS = FESTIVALS;

/**
 * The season that applies today, or null for the normal green. Order of priority:
 *   1. ?theme=  in the address bar (a private preview for this tab)
 *   2. the admin's choice from the server: "off", or one festival forced on
 *   3. automatic by date: among the festivals the admin has not switched off, the one whose dates include today
 *      (a named festival beats a season; between festivals the higher priority wins)
 * server = { override: "auto" | "off" | festivalId, dates: { id: [from, to] }, enabled: { id: true | false } }
 */
export function currentSeason(now = new Date(), forced = null, server = null) {
  const pick = (id) => (id === "off" ? null : SEASONS.find((s) => s.id === id) || null);
  if (forced) return pick(forced);
  const mode = server?.override || "auto";
  if (mode !== "auto") return pick(mode);
  return festivalNow(now, { dates: server?.dates, enabled: server?.enabled });
}

/** The banner text: the admin's own words for this festival if they wrote any, else the built-in greeting. */
export function greetingFor(season, server) {
  if (!season) return "";
  const own = server?.greetings?.[season.id];
  return typeof own === "string" && own.trim() ? own.trim().slice(0, 80) : season.greeting;
}

const DEFAULT_SCALE = null; // the default green lives in index.css

/** Reads ?theme=, remembers it for the tab, applies the CSS variables and returns the season. */
/** "#2f7d4f" -> { hue, sat } for scaleFor, or null if it isn't a 6-digit hex or is grey. */
export function hueSatOf(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return null;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (d < 0.04) return null;
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = Math.round(((h * 60) + 360) % 360);
  const l = (max + min) / 2;
  const s = d / (1 - Math.abs(2 * l - 1));
  return { hue: h, sat: Math.max(30, Math.min(75, Math.round(s * 100))) };
}

/** The festival this browser tab is previewing (from ?theme= in the address), or "". */
export function previewOf() { try { return sessionStorage.getItem("pj_theme") || ""; } catch { return ""; } }

/** Ends the preview: forgets it and goes to the same page without ?theme=, so the live setting shows again. */
export function stopPreview() {
  try { sessionStorage.removeItem("pj_theme"); } catch { /* storage can be blocked */ }
  const u = new URL(window.location.href); u.searchParams.delete("theme");
  window.location.replace(u.pathname + (u.search || "") + u.hash);
}

export function applyTheme(server = null, primary = "") {
  let forced = null;
  try {
    const q = new URLSearchParams(window.location.search).get("theme");
    if (q) sessionStorage.setItem("pj_theme", q);
    forced = sessionStorage.getItem("pj_theme");
  } catch { /* storage can be blocked */ }
  const season = currentSeason(new Date(), forced, server);
  const root = document.documentElement;
  const own = !season && hueSatOf(primary); // brand.json colour, unless a festival theme is on
  const scale = season ? scaleFor(season.hue, season.sat) : own ? scaleFor(own.hue, own.sat) : DEFAULT_SCALE;
  STEPS.forEach(([step]) => {
    if (scale) root.style.setProperty(`--brand-${step}`, scale[step]);
    else root.style.removeProperty(`--brand-${step}`);
  });
  return season;
}
