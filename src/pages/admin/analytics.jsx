import React, { useCallback, useEffect, useState } from "react";
import { Download } from "lucide-react";
import { api, download, qs } from "../../api";
import { useMeta } from "../../meta";
import { Empty, Loading } from "../../ui";
import { Bars } from "../../charts";
import { Seg, SectionHead, Stat, Table } from "./common";

const RANGES = [[7, "7 days"], [30, "30 days"], [90, "90 days"]];
const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
const hourLabel = (h) => `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? "am" : "pm"}`;

/** Daily visitors as plain bars (a table of the numbers sits behind it for screen readers). */
function DailyBars({ rows }) {
  const max = Math.max(1, ...rows.map((r) => r.visitors));
  const step = Math.ceil(rows.length / 6);
  return <figure>
    <div className="flex h-32 items-end gap-px sm:gap-0.5" aria-hidden="true">{rows.map((r) => <div key={r.date} title={`${r.date}: ${r.visitors} visitors, ${r.views} page views`} className="flex-1 rounded-t bg-brand-600/80" style={{ height: `${Math.max(2, (r.visitors / max) * 100)}%` }}/>)}</div>
    <div className="mt-1 flex justify-between text-[11px] text-slate-500" aria-hidden="true">{rows.filter((_, i) => i % step === 0).map((r) => <span key={r.date}>{r.date.slice(5)}</span>)}</div>
    <figcaption className="sr-only">Visitors per day: {rows.map((r) => `${r.date} ${r.visitors}`).join(", ")}</figcaption>
  </figure>;
}

function List({ title, rows, empty, cols, cells }) {
  return <div><h3 className="mb-2 mt-8 font-display text-base font-bold">{title}</h3>
    {rows.length === 0 ? <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">{empty}</p>
      : <Table head={cols} min={420}>{rows.map((r, i) => <tr key={i}>{cells(r).map((c, j) => <td key={j} className={`px-5 py-3 ${j === 0 ? "font-semibold" : ""}`}>{c}</td>)}</tr>)}</Table>}
  </div>;
}

export function AnalyticsAdmin({ token, tell, goSettings }) {
  const meta = useMeta();
  const [days, setDays] = useState(30);
  const [d, setD] = useState(null);
  const load = useCallback(async () => {
    setD(null);
    try { setD((await api(`/api/admin/analytics/summary${qs({ days })}`, { token: await token() })).data); }
    catch (e) { tell(e.message, "error"); setD(false); }
  }, [token, tell, days]);
  useEffect(() => { load(); }, [load]);
  const exp = async (type) => { try { await download(`/api/admin/analytics/export.csv${qs({ days, type })}`, await token(), `analytics-${type}.csv`); } catch (e) { tell(e.message, "error"); } };
  const off = meta.analytics?.enabled === false;

  return <div>
    <SectionHead title="Visitor analytics" detail="What visitors who said yes looked at, searched for and bought. It is anonymous: no names, no phone numbers, no addresses, and nothing from the account, orders, cart or checkout pages. Visitors who say no, or whose browser says do not track, are not counted, so real traffic is higher.">
      <Seg options={RANGES} value={days} onChange={setDays}/>
    </SectionHead>
    {off && <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Analytics is switched off, so nothing new is being recorded. Turn it on in Settings.{goSettings && <> <button type="button" onClick={goSettings} className="font-semibold underline">Open Settings</button></>}</div>}
    {d === null ? <Loading/> : d === false ? <Empty title="Could not load analytics" detail="Try again in a moment."/> : d.sessions === 0 ? <Empty title="No data yet" detail="Numbers appear once visitors have said yes to the question on the storefront. Open the shop in a private window, choose Allow and browse around to test it."/> : <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Visitors" value={d.visitors} hint="who agreed to be counted"/>
        <Stat label="Visits" value={d.sessions} hint={`${d.views} page views`}/>
        <Stat label="Orders placed" value={d.orders} hint={d.revenue ? `${inr(d.revenue)} in total` : undefined}/>
        <Stat label="Visits that ended in an order" value={`${d.conversion}%`} tone={d.conversion >= 2 ? "green" : undefined}/>
      </div>

      <h3 className="mb-2 mt-8 font-display text-base font-bold">Visitors each day</h3>
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"><DailyBars rows={d.daily}/></div>

      <h3 className="mb-2 mt-8 font-display text-base font-bold">Where visits drop off</h3>
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <Bars rows={d.funnel.map((s) => ({ label: s.label, value: s.sessions, note: `${s.sessions} · ${s.ofAll}% of visits${s.label === "Visited" ? "" : ` · ${s.ofPrev}% of the step before`}` }))}/>
      </div>

      <List title="What people search for" rows={d.searches} empty="No searches yet." cols={["Search", "Times", "Found nothing"]} cells={(r) => [r.name, r.n, r.empty > 0 ? <span className="font-semibold text-red-700">{r.empty}</span> : 0]}/>
      <List title="Searches that found nothing (products to stock?)" rows={d.noResults} empty="Every search found something." cols={["Search", "Times"]} cells={(r) => [r.name, r.n]}/>
      <List title="Products people look at" rows={d.products} empty="No product views yet." cols={["Product", "Views", "Added to cart", "Cart rate"]} cells={(r) => [r.name, r.views, r.carts, `${r.cartRate}%`]}/>
      <List title="Categories browsed" rows={d.categories} empty="No category browsing yet." cols={["Category", "Page views"]} cells={(r) => [r.name, r.n]}/>
      <List title="Areas browsed" rows={d.locations} empty="No area filters used yet." cols={["Area", "Page views"]} cells={(r) => [r.name, r.n]}/>

      <h3 className="mb-2 mt-8 font-display text-base font-bold">Busiest hours (India time)</h3>
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex h-24 items-end gap-0.5" aria-hidden="true">{d.hours.map((h) => { const max = Math.max(1, ...d.hours.map((x) => x.views)); return <div key={h.hour} title={`${hourLabel(h.hour)}: ${h.views} page views`} className="flex-1 rounded-t bg-slate-400/70" style={{ height: `${Math.max(2, (h.views / max) * 100)}%` }}/>; })}</div>
        <div className="mt-1 flex justify-between text-[11px] text-slate-500" aria-hidden="true"><span>12am</span><span>6am</span><span>12pm</span><span>6pm</span><span>11pm</span></div>
        <p className="sr-only">Busiest hour: {hourLabel(d.hours.reduce((b, h) => (h.views > b.views ? h : b), d.hours[0]).hour)}</p>
      </div>

      <div className="grid gap-x-8 md:grid-cols-2">
        <List title="Devices" rows={d.devices} empty="No data." cols={["Device", "Visits", "Share"]} cells={(r) => [r.name, r.n, `${r.pct}%`]}/>
        <List title="Where visitors came from" rows={d.referrers} empty="No outside referrers yet." cols={["Site", "Visits"]} cells={(r) => [r.name, r.n]}/>
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        <button type="button" onClick={() => exp("searches")} className="btn-secondary"><Download size={15}/> Download searches (CSV)</button>
        <button type="button" onClick={() => exp("events")} className="btn-secondary"><Download size={15}/> Download all events (CSV)</button>
      </div>
    </>}
  </div>;
}
