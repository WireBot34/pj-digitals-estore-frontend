import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { DAY_NAMES, DISPLAY_ORDER, TIMEZONES, copyDay } from "./hours.core";

// Edits one shop's opening hours. `value` is the editable schedule from hours.core (fromShop); `onChange` gets the next one.
export function HoursEditor({ value, onChange }) {
  const s = value;
  const set = (patch) => onChange({ ...s, ...patch });
  const setDay = (d, periods) => set({ weekly: s.weekly.map((x, i) => (i === d ? periods : x)) });
  const editPeriod = (d, i, k, v) => setDay(d, s.weekly[d].map((p, j) => (j === i ? { ...p, [k]: v } : p)));
  const zones = TIMEZONES.includes(s.timezone) ? TIMEZONES : [s.timezone, ...TIMEZONES];
  const time = "input w-28 py-1.5 text-sm";

  return <div className="sm:col-span-2 rounded-xl border border-slate-200 p-4">
    <label className="flex items-start gap-3"><input type="checkbox" className="mt-1" checked={s.enabled} onChange={(e) => set({ enabled: e.target.checked })}/>
      <span><span className="font-semibold">Open only during set hours</span><span className="block text-sm text-slate-500">Customers can order only when the shop is open. Off means the shop takes orders whenever the open/closed switch is on.</span></span></label>

    {s.enabled && <div className="mt-5 space-y-6">
      <div><label className="label">Time zone</label><select className="input mt-1 w-full sm:w-72" value={s.timezone} onChange={(e) => set({ timezone: e.target.value })}>{zones.map((z) => <option key={z}>{z}</option>)}</select></div>

      <div>
        <h4 className="font-semibold">Weekly hours</h4>
        <p className="text-sm text-slate-500">Add more than one period for a lunch break. A closing time after midnight carries into the next day.</p>
        <div className="mt-3 divide-y divide-slate-100">
          {DISPLAY_ORDER.map((d) => <div key={d} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start">
            <div className="w-28 shrink-0 pt-1.5 text-sm font-semibold">{DAY_NAMES[d]}</div>
            <div className="flex-1 space-y-2">
              {s.weekly[d].length === 0 && <p className="pt-1.5 text-sm text-slate-500">Closed</p>}
              {s.weekly[d].map((p, i) => <div key={i} className="flex flex-wrap items-center gap-2">
                <input type="time" aria-label={`${DAY_NAMES[d]} opens`} className={time} value={p.open} onChange={(e) => editPeriod(d, i, "open", e.target.value)}/>
                <span className="text-sm text-slate-500">to</span>
                <input type="time" aria-label={`${DAY_NAMES[d]} closes`} className={time} value={p.close} onChange={(e) => editPeriod(d, i, "close", e.target.value)}/>
                <button type="button" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-red-600" aria-label="Remove period" onClick={() => setDay(d, s.weekly[d].filter((_, j) => j !== i))}><Trash2 size={16}/></button>
              </div>)}
              <div className="flex flex-wrap gap-3 text-sm font-semibold text-brand-700">
                {s.weekly[d].length < 4 && <button type="button" className="inline-flex items-center gap-1 hover:underline" onClick={() => setDay(d, [...s.weekly[d], { open: s.weekly[d].length ? s.weekly[d][s.weekly[d].length - 1].close : "09:00", close: "21:00" }])}><Plus size={14}/> Add hours</button>}
                {s.weekly[d].length > 0 && <button type="button" className="hover:underline" onClick={() => onChange(copyDay(s, d))}>Use for every day</button>}
              </div>
            </div>
          </div>)}
        </div>
      </div>

      <div>
        <h4 className="font-semibold">Holidays</h4>
        <p className="text-sm text-slate-500">Closed all day, or set special hours for that date.</p>
        <div className="mt-3 space-y-3">
          {s.holidays.map((h, i) => <div key={i} className="rounded-lg bg-slate-50 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <input type="date" aria-label="Holiday date" className="input w-40 py-1.5 text-sm" value={h.date} onChange={(e) => set({ holidays: s.holidays.map((x, j) => (j === i ? { ...x, date: e.target.value } : x)) })}/>
              <input className="input min-w-0 flex-1 py-1.5 text-sm" placeholder="Reason, e.g. Diwali" maxLength={80} value={h.reason || ""} onChange={(e) => set({ holidays: s.holidays.map((x, j) => (j === i ? { ...x, reason: e.target.value } : x)) })}/>
              <button type="button" className="rounded-lg p-2 text-slate-400 hover:bg-white hover:text-red-600" aria-label="Remove holiday" onClick={() => set({ holidays: s.holidays.filter((_, j) => j !== i) })}><Trash2 size={16}/></button>
            </div>
            <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={!!h.periods?.length} onChange={(e) => set({ holidays: s.holidays.map((x, j) => (j === i ? { ...x, periods: e.target.checked ? [{ open: "10:00", close: "14:00" }] : undefined } : x)) })}/> Open with special hours</label>
            {h.periods?.map((p, k) => <div key={k} className="mt-2 flex items-center gap-2">
              <input type="time" aria-label="Opens" className={time} value={p.open} onChange={(e) => set({ holidays: s.holidays.map((x, j) => (j === i ? { ...x, periods: x.periods.map((q, m) => (m === k ? { ...q, open: e.target.value } : q)) } : x)) })}/>
              <span className="text-sm text-slate-500">to</span>
              <input type="time" aria-label="Closes" className={time} value={p.close} onChange={(e) => set({ holidays: s.holidays.map((x, j) => (j === i ? { ...x, periods: x.periods.map((q, m) => (m === k ? { ...q, close: e.target.value } : q)) } : x)) })}/>
            </div>)}
          </div>)}
          <button type="button" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline" onClick={() => set({ holidays: [...s.holidays, { date: "", reason: "" }] })}><Plus size={14}/> Add holiday</button>
        </div>
      </div>

      <div>
        <h4 className="font-semibold">Temporary closures</h4>
        <p className="text-sm text-slate-500">For stock-taking, repairs or a short break. Entered in this device's time.</p>
        <div className="mt-3 space-y-3">
          {s.closures.map((c, i) => <div key={i} className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 p-3">
            <input type="datetime-local" aria-label="Closed from" className="input w-52 py-1.5 text-sm" value={c.from} onChange={(e) => set({ closures: s.closures.map((x, j) => (j === i ? { ...x, from: e.target.value } : x)) })}/>
            <span className="text-sm text-slate-500">until</span>
            <input type="datetime-local" aria-label="Closed until" className="input w-52 py-1.5 text-sm" value={c.to} onChange={(e) => set({ closures: s.closures.map((x, j) => (j === i ? { ...x, to: e.target.value } : x)) })}/>
            <input className="input min-w-0 flex-1 py-1.5 text-sm" placeholder="Reason (optional)" maxLength={80} value={c.reason || ""} onChange={(e) => set({ closures: s.closures.map((x, j) => (j === i ? { ...x, reason: e.target.value } : x)) })}/>
            <button type="button" className="rounded-lg p-2 text-slate-400 hover:bg-white hover:text-red-600" aria-label="Remove closure" onClick={() => set({ closures: s.closures.filter((_, j) => j !== i) })}><Trash2 size={16}/></button>
          </div>)}
          <button type="button" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline" onClick={() => set({ closures: [...s.closures, { from: "", to: "", reason: "" }] })}><Plus size={14}/> Add closure</button>
        </div>
      </div>
    </div>}
  </div>;
}
