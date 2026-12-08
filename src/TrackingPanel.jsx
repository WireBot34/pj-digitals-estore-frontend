import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { Check, Phone } from "lucide-react";
import { api } from "./api";
import { Pill, cx, prettify } from "./ui";
import { agoText, distText, etaText, pollDelay, stepStates } from "./track.core";

const TrackMap = lazy(() => import("./TrackMap")); // Leaflet loads only when a driver is actually on the way

const when = (d) => new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** Live tracking for one of the customer's own orders. Polls while something can change, pauses in a hidden tab, backs off on errors. */
export function TrackingPanel({ orderId, token, shop }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [lost, setLost] = useState(false); // last refresh failed; showing the previous answer
  const [, tick] = useState(0);
  const failures = useRef(0);
  const timer = useRef(null);

  const load = useCallback(async () => {
    try {
      const r = await api(`/api/orders/${orderId}/tracking`, { token: await token() });
      failures.current = 0; setLost(false); setError(""); setData(r.data);
      return r.data;
    } catch (e) {
      failures.current += 1;
      if (failures.current >= 2) setLost(true);
      setData((d) => { if (!d) setError(e.message); return d; });
      return undefined;
    }
  }, [orderId, token]);

  // keep asking, at the speed the stage calls for; stop when it is finished
  useEffect(() => {
    let alive = true;
    let stage = null;
    const loop = async () => {
      const d = await load();
      if (!alive) return;
      if (d) stage = d.stage;
      const wait = pollDelay(stage, { hidden: document.hidden, failures: failures.current });
      if (wait == null && stage) return; // finished
      timer.current = setTimeout(loop, wait ?? 15_000);
    };
    loop();
    const onVisible = () => { if (!document.hidden) { clearTimeout(timer.current); loop(); } }; // coming back to the tab: refresh at once
    const onOnline = () => { clearTimeout(timer.current); loop(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    return () => { alive = false; clearTimeout(timer.current); document.removeEventListener("visibilitychange", onVisible); window.removeEventListener("online", onOnline); };
  }, [load]);

  // re-word "updated 12 s ago" every few seconds without asking the server
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 5000); return () => clearInterval(id); }, []);

  if (error && !data) return <p className="mt-3 text-xs text-red-700">{error}</p>;
  if (!data) return <p className="mt-3 text-xs text-slate-500">Loading tracking...</p>;

  const { stage, delivery: d } = data;
  const pos = d?.driverLocation;
  const steps = stepStates(stage);
  const failed = stage.key === "failed", cancelled = stage.key === "cancelled";
  const showMap = !!pos && !stage.terminal;

  return <div className="mt-4 rounded-lg bg-slate-100 p-4 text-sm" aria-live="polite">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="font-semibold">{stage.label}</p>
      {stage.live && <Pill tone="blue">Live</Pill>}
    </div>
    {lost && <p className="mt-2 rounded bg-amber-50 p-2 text-xs text-amber-800" role="status">Reconnecting... showing the last update.</p>}

    {failed && <p className="mt-2 rounded bg-red-50 p-2 text-xs text-red-700">{d?.failureReason ? `Reason: ${d.failureReason}. ` : ""}Please contact the shop or support to arrange a new delivery.</p>}
    {!cancelled && !failed && <ol className="mt-3 space-y-1.5">{steps.map((s) => <li key={s.key} className="flex items-center gap-2 text-xs">
      <span className={cx("grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-bold", s.state === "done" ? "bg-emerald-600 text-white" : s.state === "current" ? "bg-brand-600 text-white ring-4 ring-brand-600/20" : "bg-slate-300 text-slate-500")}>{s.state === "done" ? <Check size={12}/> : ""}</span>
      <span className={cx(s.state === "todo" ? "text-slate-500" : "font-semibold text-slate-900")}>{s.label}</span></li>)}</ol>}

    {stage.live && pos && <div className="mt-3 rounded-lg bg-white p-3 ring-1 ring-slate-200">
      <p className="font-semibold">{etaText(pos)}{pos.distanceMetres != null && !pos.near ? ` · ${distText(pos.distanceMetres)} away` : ""}</p>
      <p className="mt-0.5 text-xs text-slate-500">{pos.fresh ? `Location updated ${agoText(pos.updatedAt)}` : `Last seen ${agoText(pos.updatedAt)}. The driver's phone has not reported recently.`}</p>
      {pos.fresh && <p className="mt-0.5 text-[11px] text-slate-500">Time is an estimate.</p>}
    </div>}
    {stage.live && !pos && <p className="mt-3 text-xs text-slate-600">Your delivery partner is on the way. Live location is not available right now.</p>}

    {showMap && <div className="mt-3"><Suspense fallback={<p className="text-xs text-slate-500">Loading map...</p>}><TrackMap driver={pos} destination={data.destination} shop={data.shopLocation}/></Suspense></div>}

    {d?.driver && <p className="mt-3 break-words text-slate-600">{d.driver.fullName}{d.driver.vehicleNumber ? ` · ${d.driver.vehicleNumber}` : ""}</p>}
    {d?.timeline?.length > 0 && <details className="mt-3"><summary className="cursor-pointer text-xs font-semibold text-slate-600">Delivery history</summary>
      <ol className="mt-2 space-y-2 border-l-2 border-slate-300 pl-3">{d.timeline.map((t, i) => <li key={i} className="text-xs text-slate-600"><span className="font-semibold text-slate-900">{prettify(t.status)}</span> · {when(t.at)}</li>)}</ol></details>}
    {!d && !cancelled && <p className="mt-3 text-xs text-slate-600">A delivery partner has not been assigned yet.</p>}

    {(!stage.terminal || failed) && <div className="mt-3 flex flex-wrap gap-2">
      {d?.driver?.phone && <a href={`tel:${d.driver.phone}`} className="btn-secondary px-3 py-1.5 text-xs"><Phone size={14}/> Call delivery partner</a>}
      {shop?.phone && <a href={`tel:${shop.phone}`} className="btn-secondary px-3 py-1.5 text-xs"><Phone size={14}/> Call shop</a>}
    </div>}
  </div>;
}
