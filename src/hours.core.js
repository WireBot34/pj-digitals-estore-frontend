// Helpers for the opening-hours editor (pure, tested). The server does the real checking.
export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const DISPLAY_ORDER = [1, 2, 3, 4, 5, 6, 0]; // week shown Monday first
export const TIMEZONES = ["Asia/Kolkata", "Asia/Dubai", "Asia/Singapore", "Europe/London", "America/New_York", "America/Los_Angeles", "Australia/Sydney"];

export const emptySchedule = () => ({ enabled: false, timezone: "Asia/Kolkata", weekly: Array.from({ length: 7 }, (_, d) => (d === 0 ? [] : [{ open: "09:00", close: "21:00" }])), holidays: [], closures: [] });

export const fromShop = (s) => {
  const base = emptySchedule();
  if (!s) return base;
  // a shop that never set hours has seven empty days: start from the usual Monday to Saturday pattern so switching hours on is not "closed all week"
  const neverSet = !s.enabled && !(s.weekly || []).some((d) => d && d.length);
  if (neverSet) return { ...base, timezone: s.timezone || base.timezone, holidays: (s.holidays || []).map((x) => ({ ...x, periods: x.periods?.map((p) => ({ ...p })) })), closures: (s.closures || []).map((c) => ({ ...c })) };
  return { enabled: !!s.enabled, timezone: s.timezone || base.timezone, weekly: Array.from({ length: 7 }, (_, d) => (s.weekly?.[d] || []).map((p) => ({ ...p }))), holidays: (s.holidays || []).map((h) => ({ ...h, periods: h.periods?.map((p) => ({ ...p })) })), closures: (s.closures || []).map((c) => ({ ...c })) };
};

/** Same hours on every day (copies one day to the rest). */
export const copyDay = (sched, day) => ({ ...sched, weekly: sched.weekly.map(() => sched.weekly[day].map((p) => ({ ...p }))) });

/** Drops blank rows before saving. */
export const toPayload = (sched) => ({
  ...sched,
  weekly: sched.weekly.map((ps) => ps.filter((p) => p.open && p.close)),
  holidays: sched.holidays.filter((h) => h.date).map((h) => ({ date: h.date, reason: h.reason || undefined, periods: h.periods?.filter((p) => p.open && p.close) })),
  closures: sched.closures.filter((c) => c.from && c.to).map((c) => ({ from: new Date(c.from).toISOString(), to: new Date(c.to).toISOString(), reason: c.reason || undefined })),
});

// ISO instant <-> value of a datetime-local input (the browser's own time zone)
const p2 = (n) => String(n).padStart(2, "0");
export const toLocalInput = (iso) => { if (!iso) return ""; const d = new Date(iso); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`; };
export const closuresForEditor = (list) => list.map((c) => ({ ...c, from: toLocalInput(c.from), to: toLocalInput(c.to) }));
