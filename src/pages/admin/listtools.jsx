import React, { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { api } from "../../api";
import { PAGE, SORTS, canArrange, pageOf, viewRows } from "./adminlist.core";

/** Search, sort and "show more" state for an admin list. Safe to call before the rows have loaded. */
export function useListView(rows, usage) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("order");
  const [pages, setPages] = useState(1);
  useEffect(() => { setPages(1); }, [q, sort]);
  const list = useMemo(() => viewRows(rows, { q, sort, usage }), [rows, q, sort]); // eslint-disable-line react-hooks/exhaustive-deps
  const { shown, more } = pageOf(list, pages);
  return { q, setQ, sort, setSort, shown, more, total: list.length, showMore: () => setPages((p) => p + 1), canArrange: canArrange({ q, sort }), filtering: !!q.trim() };
}

export function ListBar({ view, noun }) {
  return <div className="mb-4 flex flex-wrap items-center gap-2">
    <div className="relative min-w-0 flex-1 sm:max-w-xs"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"/>
      <input value={view.q} onChange={(e) => view.setQ(e.target.value)} placeholder={`Search ${noun}`} aria-label={`Search ${noun}`} className="input w-full pl-9"/></div>
    <select value={view.sort} onChange={(e) => view.setSort(e.target.value)} aria-label="Sort the list" className="input w-auto">{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
    <p className="text-xs text-slate-500" role="status">{view.filtering ? `${view.total} found` : `${view.total} in total`}{!view.canArrange && " · arrows are off while searching or sorting"}</p>
  </div>;
}

export function ShowMore({ view }) {
  return view.more > 0 ? <button type="button" onClick={view.showMore} className="btn-secondary mt-3 w-full">Show {Math.min(PAGE, view.more)} more ({view.more} left)</button> : null;
}

/** How the storefront orders what comes after the pinned rows. One setting for categories and locations. */
export function ListOrderSetting({ token, tell, after }) {
  const [v, setV] = useState(null);
  useEffect(() => { let live = true; (async () => { try { const d = (await api("/api/admin/settings", { token: await token() })).data; if (live) setV(d.listSort || "manual"); } catch { if (live) setV("manual"); } })(); return () => { live = false; }; }, [token]);
  if (v === null) return null;
  const save = async (next) => {
    const prev = v; setV(next);
    try { await api("/api/admin/settings", { token: await token(), method: "PUT", body: { listSort: next } }); window.dispatchEvent(new Event("meta:reload")); tell("Saved. Customers see the new order within a minute."); after?.(); }
    catch (e) { setV(prev); tell(e.message, "error"); }
  };
  return <div className="mb-4 rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
    <label className="text-sm font-semibold" htmlFor="list-sort">Order on the storefront</label>
    <select id="list-sort" className="input mt-1 w-full sm:max-w-sm" value={v} onChange={(e) => save(e.target.value)}>
      <option value="manual">The order I arranged</option><option value="popular">Most used first</option><option value="new">Newest first</option></select>
    <p className="mt-1 text-xs text-slate-500">Pinned items always come first. The same choice applies to categories and locations. Homepage and pickers show only the first few and a search for the rest.</p>
  </div>;
}
