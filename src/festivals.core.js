// The festival catalogue and the rules that pick today's festival. No drawing here, so it can be tested without a browser.
//
// window: [from, to] as "MM-DD" (every year) | a rule name ("easter", "thanksgiving") | null (only when the admin sets dates)
// approx: the built-in dates move every year (lunar calendars, local events): the admin should set this year's dates
// on:     whether it switches itself on by date until the admin turns it on or off
// prio:   when windows overlap, the higher number wins: 1 a season, 2 a festival, 3 a short exact day (Valentine's, Easter week, Halloween...)
// fx:     the moving effect (see fx.core.js) or "" for none; orn: the decoration drawn under the greeting bar (see SeasonOrnament.jsx)
// hue/sat: the colour of the whole shop for the festival

export const GROUPS = [
  ["kerala", "Kerala"], ["religious", "Religious"], ["cultural", "Cultural and global"], ["seasonal", "Seasonal"],
  ["western", "Western and global holidays"], ["national", "National (India)"], ["food", "Food and drink"],
  ["music", "Music and arts"], ["film", "Film"], ["sports", "Sports"],
];

const F = (id, label, group, hue, sat, greeting, fx, orn, window, o = {}) => ({ id, label, group, hue, sat, greeting, fx, orn, window, approx: !!o.approx, on: o.on !== false, prio: o.prio ?? 2, colors: o.colors || null });

export const FESTIVALS = [
  // Kerala
  F("thrissur_pooram", "Thrissur Pooram", "kerala", 38, 68, "Happy Thrissur Pooram!", "sparks", "umbrella", ["04-20", "05-12"], { approx: true }),
  F("onam", "Onam", "kerala", 36, 72, "Happy Onam!", "petals", "pookalam", ["08-18", "09-06"], { approx: true }),
  F("vishu", "Vishu", "kerala", 42, 70, "Happy Vishu!", "petals", "konna", ["04-08", "04-15"]),
  // Religious
  F("diwali", "Diwali", "religious", 18, 72, "Happy Diwali!", "sparks", "diya", ["10-28", "11-13"], { approx: true }),
  F("holi", "Holi", "religious", 305, 58, "Happy Holi!", "powder", "dots", ["03-01", "03-25"], { approx: true, colors: ["#e11d74", "#f59e0b", "#16a34a", "#2563eb", "#7c3aed"] }),
  F("christmas", "Christmas", "religious", 355, 58, "Merry Christmas!", "snow", "bulbs", ["12-10", "12-31"]),
  F("easter", "Easter", "religious", 275, 45, "Happy Easter!", "petals", "egg", "easter", { prio: 3, colors: ["#f9a8d4", "#a5b4fc", "#fde68a", "#86efac"] }),
  F("ramadan", "Ramadan", "religious", 165, 55, "Ramadan Mubarak!", "stars", "crescent", ["02-01", "03-31"], { approx: true }),
  F("navratri", "Navratri", "religious", 335, 62, "Happy Navratri!", "petals", "dandiya", ["09-28", "10-25"], { approx: true, colors: ["#ef4444", "#f97316", "#eab308", "#22c55e", "#0ea5e9", "#6366f1", "#a855f7", "#ec4899"] }),
  F("pongal", "Pongal", "religious", 40, 70, "Happy Pongal!", "petals", "pot", ["01-13", "01-17"], { prio: 3 }),
  // Cultural and global
  F("chinese_new_year", "Chinese New Year", "cultural", 0, 68, "Happy Chinese New Year!", "lanterns", "lantern", ["01-20", "02-20"], { approx: true, colors: ["#dc2626", "#f59e0b"] }),
  F("lantern_festival", "Lantern Festival", "cultural", 10, 66, "Happy Lantern Festival!", "lanterns", "lantern", null, { colors: ["#ea580c", "#facc15"] }),
  F("mid_autumn", "Mid-Autumn Festival", "cultural", 32, 62, "Happy Mid-Autumn Festival!", "lanterns", "lantern", ["09-10", "09-30"], { approx: true, colors: ["#f59e0b", "#fde68a"] }),
  F("carnival", "Carnival", "cultural", 290, 60, "Happy Carnival!", "confetti", "bunting", ["02-10", "03-05"], { approx: true, colors: ["#ec4899", "#facc15", "#22c55e", "#3b82f6", "#a855f7"] }),
  F("hoi_an", "Hoi An Full Moon Festival", "cultural", 28, 66, "Happy Full Moon Festival!", "lanterns", "lantern", null, { colors: ["#ef4444", "#f59e0b", "#22c55e", "#3b82f6"] }),
  F("galway_arts", "Galway Arts Festival", "cultural", 150, 50, "Welcome to the arts festival!", "stars", "bunting", ["07-13", "07-26"], { approx: true, colors: ["#16a34a", "#f59e0b", "#0f766e"] }),
  // Seasonal (off until the admin turns them on, so the shop is not always dressed up)
  F("spring", "Spring", "seasonal", 110, 45, "Happy spring!", "blossoms", "flowers", ["03-01", "05-31"], { on: false, prio: 1, colors: ["#f9a8d4", "#fde68a", "#bbf7d0", "#c4b5fd"] }),
  F("summer", "Summer", "seasonal", 40, 75, "Happy summer!", "", "sun", ["06-01", "08-31"], { on: false, prio: 1 }),
  F("autumn", "Autumn", "seasonal", 22, 62, "Happy autumn!", "leaves", "leaves", ["09-01", "11-30"], { on: false, prio: 1, colors: ["#ea580c", "#b45309", "#dc2626", "#ca8a04"] }),
  F("winter", "Winter", "seasonal", 205, 50, "Happy winter!", "snow", "snowflake", ["12-01", "02-28"], { on: false, prio: 1 }),
  F("harvest", "Harvest", "seasonal", 45, 62, "Happy harvest!", "leaves", "leaves", ["09-15", "11-15"], { on: false, prio: 1, colors: ["#ca8a04", "#b45309", "#65a30d"] }),
  F("sakura", "Cherry Blossom (Sakura)", "seasonal", 340, 55, "Enjoy the cherry blossom!", "blossoms", "blossom", ["03-20", "04-15"], { on: false, prio: 1 }),
  F("pumpkin", "Pumpkin season", "seasonal", 25, 80, "Happy pumpkin season!", "leaves", "pumpkin", ["10-01", "10-31"], { on: false, prio: 1, colors: ["#ea580c", "#b45309", "#ca8a04"] }),
  // Western and global holidays
  F("newyear", "New Year", "western", 215, 55, "Happy New Year!", "confetti", "stars", ["01-01", "01-03"], { prio: 3 }),
  F("new_years_eve", "New Year's Eve", "western", 230, 50, "Happy New Year's Eve!", "confetti", "stars", ["12-30", "12-31"], { prio: 3, colors: ["#fde68a", "#ffffff"] }),
  F("valentines", "Valentine's Day", "western", 345, 62, "Happy Valentine's Day!", "hearts", "hearts", ["02-07", "02-14"], { prio: 3 }),
  F("halloween", "Halloween", "western", 28, 85, "Happy Halloween!", "bats", "halloween", ["10-24", "10-31"], { prio: 3 }),
  F("thanksgiving", "Thanksgiving", "western", 24, 62, "Happy Thanksgiving!", "leaves", "leaves", "thanksgiving", { colors: ["#ea580c", "#b45309", "#dc2626", "#ca8a04"] }),
  // National (India)
  F("independence_day", "Independence Day", "national", 28, 85, "Happy Independence Day!", "confetti", "tricolour", ["08-12", "08-15"], { prio: 3, colors: ["#f97316", "#ffffff", "#16a34a"] }),
  F("republic_day", "Republic Day", "national", 28, 85, "Happy Republic Day!", "confetti", "tricolour", ["01-23", "01-26"], { prio: 3, colors: ["#f97316", "#ffffff", "#16a34a"] }),
  // Food and drink
  F("coffee", "Coffee Festival", "food", 25, 45, "Happy Coffee Day!", "", "cup", ["09-29", "10-02"], { prio: 3 }),
  F("chocolate", "Chocolate Festival", "food", 18, 50, "Happy Chocolate Day!", "hearts", "bar", ["07-05", "07-08"], { prio: 3 }),
  F("street_food", "Street Food Festival", "food", 20, 75, "Street food festival is on!", "sparks", "bunting", null, { colors: ["#ef4444", "#f59e0b", "#22c55e", "#3b82f6"] }),
  // Music and arts
  F("music_festival", "Music Festival", "music", 270, 55, "Music festival time!", "stars", "notes", null),
  F("desert_music", "Desert Music Festival", "music", 30, 70, "Desert music festival time!", "powder", "bunting", null, { colors: ["#f97316", "#ec4899", "#facc15", "#14b8a6"] }),
  F("desert_art", "Desert Art Festival", "music", 15, 70, "Art in the desert!", "sparks", "sun", null),
  // Film
  F("indian_film", "Indian Film Festival", "film", 40, 70, "Welcome to the film festival!", "stars", "film", ["11-20", "11-28"], { approx: true }),
  F("film_festival", "Film Festival", "film", 355, 55, "Film festival time!", "stars", "film", null),
  // Sports
  F("football", "Football World Cup", "sports", 140, 60, "Let the football fever begin!", "confetti", "football", null, { colors: ["#22c55e", "#ffffff", "#facc15"] }),
  F("summer_games", "Summer Games", "sports", 210, 60, "Cheer for the games!", "confetti", "torch", null, { colors: ["#2563eb", "#facc15", "#16a34a", "#ef4444"] }),
];

export const IDS = FESTIVALS.map((f) => f.id);
export const byId = (id) => FESTIVALS.find((f) => f.id === id) || null;

// ---------------------------------------------------------------- dates
const pad = (n) => String(n).padStart(2, "0");
const ymd = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const mmdd = (d) => `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fullDate = (d) => `${d.getFullYear()}-${mmdd(d)}`;
const within = (day, from, to) => (from <= to ? day >= from && day <= to : day >= from || day <= to);

/** Easter Sunday (Western) for a year: [month 1-12, day]. */
export function easterOf(year) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return [month, day];
}

/** US Thanksgiving: the fourth Thursday of November. */
export function thanksgivingOf(year) {
  const first = new Date(year, 10, 1).getDay(); // 0 = Sunday
  return 1 + ((4 - first + 7) % 7) + 21;
}

const shift = (y, m, d, days) => { const t = new Date(y, m - 1, d + days); return fullDate(t); };

/** The [from, to] a festival covers in `year`: the admin's own dates if given, else the built-in rule. null = it has none. */
export function windowFor(f, year, adminDates) {
  const own = adminDates?.[f.id];
  if (Array.isArray(own) && own[0] && own[1]) return [own[0], own[1]];
  if (f.window === "easter") { const [m, d] = easterOf(year); return [shift(year, m, d, -6), shift(year, m, d, 1)]; }
  if (f.window === "thanksgiving") { const d = thanksgivingOf(year); return [ymd(year, 11, d - 6), ymd(year, 11, d + 1)]; }
  return Array.isArray(f.window) ? f.window : null;
}

/** Is `now` inside a window? Accepts "MM-DD" (every year) or "YYYY-MM-DD" (that year only). */
export function inWindow(now, from, to) {
  return from.length === 10 && to.length === 10 ? fullDate(now) >= from && fullDate(now) <= to : within(mmdd(now), from.slice(-5), to.slice(-5));
}

/** Is a festival allowed to switch on by date? The admin's yes/no wins; otherwise its built-in default. */
export const isEnabled = (f, enabled) => (enabled && typeof enabled[f.id] === "boolean" ? enabled[f.id] : f.on);

/** The festival for today: among the enabled festivals whose window contains today, the highest priority (ties: the order of the catalogue). */
export function festivalNow(now, { dates, enabled } = {}) {
  let best = null;
  for (const f of FESTIVALS) {
    if (!isEnabled(f, enabled)) continue;
    const w = windowFor(f, now.getFullYear(), dates);
    if (!w || !inWindow(now, w[0], w[1])) continue;
    if (!best || f.prio > best.prio) best = f;
  }
  return best;
}

/** Festivals that need this year's dates: moving festivals the admin has not given dates for (shown as a reminder). */
export const needsDates = (f, dates) => !!(f.approx && !(Array.isArray(dates?.[f.id]) && dates[f.id][0] && dates[f.id][1]));

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const nice = (d) => `${Number(d.slice(3))} ${MONTHS[Number(d.slice(0, 2)) - 1]}`;

/** The built-in dates in words, for the admin page. */
export function describeWindow(f) {
  if (f.window === "easter") return "Easter week, worked out each year";
  if (f.window === "thanksgiving") return "Thanksgiving week, worked out each year";
  if (Array.isArray(f.window)) return `${nice(f.window[0])} to ${nice(f.window[1])}${f.approx ? " (approximate)" : ""}`;
  return "no built-in dates: set dates to switch it on";
}

/** The switches the settings form saves: only the ones that differ from a festival's built-in default, so later default changes still apply. */
export const enabledToSave = (enabled) => JSON.stringify(Object.fromEntries(Object.entries(enabled || {}).filter(([id, v]) => { const f = byId(id); return f && typeof v === "boolean" && v !== f.on; })));
