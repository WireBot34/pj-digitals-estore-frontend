import React from "react";
import { Field } from "./common";
import { FESTIVALS, GROUPS, describeWindow, isEnabled, needsDates } from "../../festivals.core";

const FX_LABELS = { petals: "flower petals", sparks: "diya sparks", snow: "snow", confetti: "confetti", stars: "twinkling stars", lanterns: "floating lanterns", hearts: "rising hearts", leaves: "falling leaves", blossoms: "blossom petals", powder: "colour powder", bats: "flying bats" };
export const FX_CHOICES = [["auto", "Automatic: each festival's own effect"], ["off", "No moving effects"], ...Object.entries(FX_LABELS).map(([k, l]) => [k, `Always: ${l}`])];
export const THEME_GROUPS = GROUPS.map(([g, label]) => [label, FESTIVALS.filter((f) => f.group === g)]);

function Row({ f, s, setS }) {
  const on = isEnabled(f, s.enabled);
  const v = s.dates?.[f.id] || ["", ""];
  const missing = on && needsDates(f, s.dates) && (f.approx || !f.window);
  const put = (i) => (e) => setS((cur) => { const row = [...(cur.dates?.[f.id] || ["", ""])]; row[i] = e.target.value; return { ...cur, dates: { ...cur.dates, [f.id]: row } }; });
  return <li className="rounded-lg border border-slate-200 bg-white p-3">
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={on} onChange={(e) => setS((cur) => ({ ...cur, enabled: { ...cur.enabled, [f.id]: e.target.checked } }))}/>{f.label}</label>
      {missing && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">{f.window ? "Set this year's dates" : "Needs dates"}</span>}
      <a className="ml-auto text-xs font-semibold text-brand-700 underline" href={`/?theme=${f.id}`} target="_blank" rel="noreferrer">Preview<span className="sr-only"> {f.label}</span></a>
    </div>
    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
      <input type="date" className="input w-auto py-1.5" aria-label={`${f.label} starts`} value={v[0].length === 10 ? v[0] : ""} onChange={put(0)}/><span className="text-slate-500">to</span>
      <input type="date" className="input w-auto py-1.5" aria-label={`${f.label} ends`} value={v[1].length === 10 ? v[1] : ""} onChange={put(1)}/>
      {(v[0] || v[1]) ? <button type="button" className="text-xs font-semibold text-slate-600 underline" onClick={() => setS((cur) => ({ ...cur, dates: { ...cur.dates, [f.id]: ["", ""] } }))}>Use built-in</button> : <span className="text-xs text-slate-500">Built-in: {describeWindow(f)}</span>}
    </div>
    <input maxLength={80} className="input mt-2 w-full py-1.5 text-sm" aria-label={`${f.label} greeting`} placeholder={f.greeting} value={s.greet?.[f.id] || ""} onChange={(e) => setS((cur) => ({ ...cur, greet: { ...cur.greet, [f.id]: e.target.value } }))}/>
  </li>;
}

/** Festival settings for the admin: which festivals switch on by themselves, their dates and greeting words, the effect and decorations. */
export function FestivalsAdmin({ s, setS, set }) {
  const auto = (s.themeOverride || "auto") === "auto";
  const todo = FESTIVALS.filter((f) => isEnabled(f, s.enabled) && f.approx && needsDates(f, s.dates)).length;
  return <>
    <div className="rounded-xl bg-slate-50 p-4 sm:col-span-2">
      <Field label="Festival colour theme" hint="Colour changes for the festival that is on. Customers see a change within a minute.">
        <select className="input w-full" value={s.themeOverride || "auto"} onChange={set("themeOverride")}>
          <option value="auto">Automatic (by date)</option><option value="off">Off: always the normal colours</option>
          {THEME_GROUPS.map(([label, list]) => <optgroup key={label} label={`Always on: ${label}`}>{list.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}</optgroup>)}
        </select></Field>
      {auto && <div className="mt-4">
        <p className="text-sm font-semibold">Festivals</p>
        <p className="text-xs text-slate-500">Tick the festivals that should switch on by themselves. Moving festivals (Diwali, Ramadan, Chinese New Year and similar) start with approximate dates: enter this year's dates. Seasons are off until you tick them. If two festivals overlap, the more specific one wins.</p>
        {todo > 0 && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs font-semibold text-amber-900">{todo} ticked {todo === 1 ? "festival still uses" : "festivals still use"} approximate dates. Open a group and set the exact dates.</p>}
        <div className="mt-3 space-y-2">{THEME_GROUPS.map(([label, list], gi) => <details key={label} open={gi === 0} className="rounded-xl border border-slate-200 bg-white/60 p-3">
          <summary className="cursor-pointer text-sm font-semibold">{label} <span className="font-normal text-slate-500">({list.filter((f) => isEnabled(f, s.enabled)).length} of {list.length} on)</span></summary>
          <ul className="mt-3 space-y-2">{list.map((f) => <Row key={f.id} f={f} s={s} setS={setS}/>)}</ul>
        </details>)}</div>
      </div>}
    </div>
    <div className="rounded-xl bg-slate-50 p-4 sm:col-span-2">
      <p className="text-sm font-semibold">Festival look</p>
      <p className="text-xs text-slate-500">Beyond colour: moving effects and decorations under the greeting banner. They appear on the customer pages (not inside this admin panel). Each festival's Preview link above shows it on your own device without changing the live shop. <a className="font-semibold text-slate-700 underline" href="/?theme=off" target="_blank" rel="noreferrer">Preview normal colours</a></p>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Field label="Moving effect"><select className="input w-full" value={s.festivalFx || "auto"} onChange={set("festivalFx")}>{FX_CHOICES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
        <Field label={`Effect strength: ${Math.round((Number(s.festivalFxIntensity) || 0.8) * 100)}%`} hint="Phones always show fewer, and visitors can switch effects off."><input type="range" min="0.1" max="1" step="0.1" className="w-full" value={Number(s.festivalFxIntensity) || 0.8} onChange={set("festivalFxIntensity")}/></Field>
        <label className="flex items-start gap-3 text-sm font-semibold sm:col-span-2"><input className="mt-1" type="checkbox" checked={s.festivalDecor !== false} onChange={set("festivalDecor")}/><span>Show festival decorations<span className="block text-xs font-normal text-slate-500">Lanterns, lights, flowers, flags or stars under the greeting banner.</span></span></label>
      </div>
      <p className="mt-3 text-xs text-slate-500">Greeting words are the grey text inside each festival's last box above. Leave empty to use the built-in greeting (up to 80 characters, no tags).</p>
    </div>
  </>;
}
