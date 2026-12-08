import React, { useCallback, useEffect, useState } from "react";
import { api } from "../../api";
import { indexNowHeadline, minutesFrom, normalizeIndexNow } from "../../indexnow.core";

// Shown on the Google feed page. Tells search engines other than Google (Bing, Yandex, Naver and others) when pages change.
export function IndexNowCard({ token, tell }) {
  const [d, setD] = useState(null);      // null = loading, false = could not load
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try { setD(normalizeIndexNow(await api("/api/admin/indexnow", { token: await token() })) || false); }
    catch (e) { tell(e.message, "error"); setD(false); }
  }, [token, tell]);
  useEffect(() => { load(); }, [load]);

  const sendAll = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const r = await api("/api/admin/indexnow/submit-all", { token: await token(), method: "POST" });
      tell(r?.message || "Sent");
    } catch (e) { tell(e.message, "error"); }
    setBusy(false); load();
  };

  const now = Date.now();
  const locked = !!(d && d.allAgainAt && d.allAgainAt > now);
  return <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
    <h3 className="font-display text-base font-bold">Search engines (IndexNow)</h3>
    <p className="mt-1 text-sm text-slate-500">When a product or shop is added, changed or removed, Bing, Yandex, Naver and others are told straight away. Google does not use this: keep your sitemap in Search Console for Google.</p>
    {d === null && <p className="mt-3 text-sm text-slate-500">Checking…</p>}
    {d === false && <p className="mt-3 text-sm text-slate-600">Could not read the status. <button className="font-semibold underline" onClick={load}>Try again</button></p>}
    {d && <>
      <p className={`mt-3 text-sm font-semibold ${d.enabled && !d.lastError ? "text-emerald-700" : "text-slate-800"}`}>{indexNowHeadline(d, now)}</p>
      {d.enabled && <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        <div className="flex justify-between gap-3"><dt className="text-slate-500">Pages sent so far</dt><dd className="font-semibold">{d.sentTotal}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-slate-500">Waiting to send</dt><dd className="font-semibold">{d.pending}</dd></div>
        <div className="flex justify-between gap-3 sm:col-span-2"><dt className="text-slate-500">Last send</dt><dd className="font-semibold">{d.last ? `${d.last.urls} page${d.last.urls === 1 ? "" : "s"}, ${minutesFrom(d.last.at, now)}` : "none yet"}</dd></div>
      </dl>}
      {d.lastError && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{d.lastError}{d.retryAt && d.retryAt > now ? ` Next try ${minutesFrom(d.retryAt, now)}.` : ""}</p>}
      {d.enabled && d.keyFileUrl && <p className="mt-3 break-all text-xs text-slate-500">Key file: <a className="underline" href={d.keyFileUrl} target="_blank" rel="noreferrer">{d.keyFileUrl}</a>. It must open and show only the key.</p>}
      {d.enabled && <div className="mt-4 flex flex-wrap items-center gap-3">
        <button className="btn-primary" disabled={busy || locked} aria-busy={busy} onClick={sendAll}>{busy ? "Sending…" : "Send all pages now"}</button>
        <span className="text-xs text-slate-500">{locked ? `Available again ${minutesFrom(d.allAgainAt, now)}.` : "Use once after setting up, or after a big import. Limit: once an hour."}</span>
      </div>}
    </>}
  </div>;
}
