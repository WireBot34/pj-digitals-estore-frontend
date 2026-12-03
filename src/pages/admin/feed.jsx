import React, { useCallback, useEffect, useState } from "react";
import { api } from "../../api";
import { Empty, Loading } from "../../ui";
import { SectionHead, Stat, Table } from "./common";
import { normalizeFeed } from "../../feed.core";
import { IndexNowCard } from "./indexnow";

const BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

export function FeedAdmin({ token, tell }) {
  const [d, setD] = useState(null);
  const load = useCallback(async () => {
    setD(null);
    try { setD(normalizeFeed(await api("/api/admin/feed/health", { token: await token() })) || false); } // the server sends the numbers at the top level, not under .data
    catch (e) { tell(e.message, "error"); setD(false); }
  }, [token, tell]);
  useEffect(() => { load(); }, [load]);

  if (d === null) return <Loading/>;
  if (d === false) return <Empty title="Could not check the feed" detail="Try again in a moment." action={<button className="btn-secondary" onClick={load}>Try again</button>}/>;

  const url = `${BASE}/feed/google.xml${d.key ? `?key=${encodeURIComponent(d.key)}` : ""}`;
  const copy = async () => { try { await navigator.clipboard.writeText(url); tell("Feed address copied"); } catch { tell("Select the address and copy it", "error"); } };

  return <div>
    <SectionHead title="Google Shopping feed" detail="Products are sent to Google Merchant Center from the same records the shop uses, so price and stock always match."/>
    <div className="mt-4 grid gap-4 sm:grid-cols-3">
      <Stat label="In the feed" value={d.listed}/>
      <Stat label="Left out" value={d.excluded}/>
      <Stat label="With notes" value={d.problemCount}/>
    </div>

    <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
      <h3 className="font-display text-base font-bold">Feed address</h3>
      <p className="mt-1 text-sm text-slate-500">In Merchant Center choose Products, Feeds, Add feed, then Scheduled fetch, and paste this address. Fetch once a day.</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row"><input readOnly className="input w-full font-mono text-xs" value={url} onFocus={(e) => e.target.select()}/><button className="btn-primary shrink-0" onClick={copy}>Copy</button><a className="btn-secondary shrink-0 text-center" href={url} target="_blank" rel="noreferrer">Open</a></div>
      <p className="mt-3 text-xs text-slate-500">{d.keyRequired ? "Protected by FEED_KEY: only requests with the key can read the feed." : "Open to anyone with the address. Set FEED_KEY on the server to require a key."} {d.shippingIncluded ? "Shipping charge is included." : "Shipping is not included; set it in Merchant Center (or set FEED_SHIPPING=true)."}</p>
      {d.truncated && <p className="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">The catalogue is larger than the feed limit, so the newest products only are listed.</p>}
    </div>

    <IndexNowCard token={token} tell={tell}/>

    <h3 className="mb-2 mt-8 font-display text-base font-bold">Products Google may flag</h3>
    {d.problems.length === 0 ? <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">Every active product is complete. Nothing to fix.</p>
      : <Table head={["Product", "What to fix"]} min={560}>{d.problems.map((p) => <tr key={p.id}><td className="px-5 py-3 font-semibold">{p.name}</td><td className="px-5 py-3">{p.issues.map((i, k) => <p key={k} className={i.level === "excluded" ? "text-red-700" : "text-slate-600"}>{i.level === "excluded" ? "Left out: " : ""}{i.message}</p>)}</td></tr>)}</Table>}
    {d.problemCount > d.problems.length && <p className="mt-2 text-xs text-slate-500">Showing the first {d.problems.length} of {d.problemCount}.</p>}
    <p className="mt-4 text-xs text-slate-500">Changes appear in the feed within 5 minutes. Add a brand, a valid barcode (GTIN) and an MPN on the product form to help Google match products.</p>
  </div>;
}
