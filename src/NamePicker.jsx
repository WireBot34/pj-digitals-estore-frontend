import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Search, X } from "lucide-react";
import { api } from "./api";
import { useMeta } from "./meta";
import { useDialog } from "./dialog";
import { cx } from "./ui";
import { filterNames, isSmall, isTruncated, moveActive, toggleName, withValue } from "./listpick.core";

// Pickers for categories and locations that stay usable when the lists grow to hundreds.
//   <NameSelect kind="locations" value onChange(name)/>   one choice
//   <NameMulti  kind="locations" values onChange(names)/>  several choices
//   <NameBrowser kind="categories" hrefFor close/>         "see all" screen with search (for customers)
// A short list looks exactly as before (select / chips). A long one becomes a search box.

const listOf = (meta, kind) => ({ names: meta[kind] || [], total: meta[`${kind}Total`] ?? (meta[kind] || []).length, fresh: new Set(meta[kind === "categories" ? "newCategories" : "newLocations"] || []) });

/** Matches for what was typed: from the app's own list, or from the server when the list is longer than the app holds. */
export function useNameSearch(kind, q, { limit = 12, sort = "ranked" } = {}) {
  const meta = useMeta();
  const { names, total, fresh } = listOf(meta, kind);
  const remote = isTruncated(total, names.length) || sort === "az";
  const [found, setFound] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!remote) { setFound(null); return undefined; }
    let dead = false;
    setBusy(true);
    const t = setTimeout(() => {
      api(`/api/${kind}?q=${encodeURIComponent(q)}&limit=${limit}&sort=${sort}`)
        .then((r) => { if (!dead) setFound(r.data || []); })
        .catch(() => { if (!dead) setFound(null); })
        .finally(() => { if (!dead) setBusy(false); });
    }, q ? 220 : 0);
    return () => { dead = true; clearTimeout(t); };
  }, [remote, kind, q, limit, sort]);
  const items = found && remote ? found : filterNames(names, q, limit).map((name) => ({ name, isNew: fresh.has(name) }));
  return { items, busy, total, small: isSmall(total, names.length) };
}

const NewBadge = () => <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">New</span>;

/** The search box + list shared by NameSelect and NameMulti. */
function Combo({ kind, id, label, placeholder, inputValue, onInput, onPick, skip = [], emptyLabel, invalid, describedBy, onClear, closeOnPick = true }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(-1);
  const listId = useId();
  const { items: all, busy } = useNameSearch(kind, q, { limit: 12 });
  const items = all.filter((i) => !skip.includes(i.name));
  const rows = emptyLabel !== undefined && !q ? [{ name: "", label: emptyLabel }, ...items] : items;
  useEffect(() => { setActive(-1); }, [q]);
  const pick = (r) => { onPick(r.name); setQ(""); if (closeOnPick) setOpen(false); };
  const onKey = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setOpen(true); setActive((a) => moveActive(a, rows.length, e.key === "ArrowDown" ? 1 : -1)); }
    else if (e.key === "Enter") { if (open && busy) e.preventDefault(); else if (open && rows[active]) { e.preventDefault(); pick(rows[active]); } else if (open && rows.length === 1) { e.preventDefault(); pick(rows[0]); } }
    else if (e.key === "Escape" && open) { e.stopPropagation(); setOpen(false); setQ(""); }
  };
  return <div className="relative">
    <div className="relative">
      <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"/>
      <input id={id} role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list" aria-label={label} aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        aria-invalid={invalid ? "true" : undefined} aria-describedby={describedBy} autoComplete="off" className={cx("input w-full pl-9", invalid && "border-red-500")}
        placeholder={placeholder} value={open ? q : inputValue} onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onBlur={() => { setOpen(false); setQ(""); }} onChange={(e) => { setQ(e.target.value); setOpen(true); onInput?.(e.target.value); }} onKeyDown={onKey}/>
    </div>
    {open && <ul id={listId} role="listbox" aria-busy={busy} aria-label={label} className="absolute inset-x-0 z-30 mt-1 max-h-64 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
      {rows.map((r, i) => <li key={r.name || "__none"} id={`${listId}-${i}`} role="option" aria-selected={i === active} onMouseDown={(e) => { e.preventDefault(); pick(r); }} onMouseEnter={() => setActive(i)}
        className={cx("cursor-pointer px-3 py-2 text-sm", i === active ? "bg-brand-50 text-brand-800" : "text-slate-800", !r.name && "text-slate-600")}>{r.label ?? r.name}{r.isNew && <NewBadge/>}</li>)}
      {rows.length === 0 && <li role="presentation" className="px-3 py-2 text-sm text-slate-600">{busy ? "Searching…" : `Nothing matches "${q}".`}</li>}
    </ul>}
  </div>;
}

export function NameSelect({ kind, value, onChange, id, className = "input mt-1 w-full", emptyLabel, placeholder, invalid, describedBy, label }) {
  const meta = useMeta();
  const { names, total } = listOf(meta, kind);
  const word = kind === "categories" ? "category" : "area";
  if (isSmall(total, names.length)) {
    return <select id={id} className={className} value={value || ""} onChange={(e) => onChange(e.target.value)} aria-invalid={invalid ? "true" : undefined} aria-describedby={describedBy}>
      {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
      {withValue(names, value).map((n) => <option key={n} value={n}>{n}</option>)}
    </select>;
  }
  return <Combo kind={kind} id={id} label={label || `Choose ${word}`} placeholder={placeholder || (value ? value : `Search ${total} ${kind}`)} inputValue={value || ""} emptyLabel={emptyLabel} invalid={invalid} describedBy={describedBy} onPick={onChange}/>;
}

export function NameMulti({ kind, values, onChange, id, label }) {
  const meta = useMeta();
  const { names, total } = listOf(meta, kind);
  const chosen = Array.isArray(values) ? values : [];
  const on = "border-indigo-600 bg-indigo-50 text-indigo-700", off = "border-slate-200 text-slate-600";
  if (isSmall(total, names.length)) {
    return <div className="flex flex-wrap gap-2">{names.map((n) => <button type="button" key={n} onClick={() => onChange(toggleName(chosen, n))} aria-pressed={chosen.includes(n)} className={cx("rounded-full border px-3 py-1.5 text-xs font-bold", chosen.includes(n) ? on : off)}>{n}</button>)}</div>;
  }
  return <div>
    {chosen.length > 0 && <div className="mb-2 flex flex-wrap gap-2">{chosen.map((n) => <span key={n} className={cx("inline-flex items-center gap-1 rounded-full border py-1 pl-3 pr-1.5 text-xs font-bold", on)}>{n}<button type="button" onClick={() => onChange(chosen.filter((x) => x !== n))} aria-label={`Remove ${n}`} className="grid h-5 w-5 place-items-center rounded-full hover:bg-indigo-100"><X size={12}/></button></span>)}</div>}
    <Combo kind={kind} id={id} label={label || `Add ${kind === "categories" ? "a category" : "an area"}`} placeholder={`Search ${total} ${kind} to add`} inputValue="" skip={chosen} closeOnPick={false} onPick={(n) => n && onChange(toggleName(chosen, n))}/>
    <p className="mt-1 text-[11px] text-slate-500">{chosen.length ? `${chosen.length} chosen.` : "None chosen."}</p>
  </div>;
}

/** "See all" list for customers: search, suggested order or A to Z. Each row is a link (hrefFor) or calls onPick. */
export function NameBrowser({ kind, title, hrefFor, onPick, close }) {
  const ref = useDialog(close);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("ranked");
  const { items, busy, total } = useNameSearch(kind, q, { limit: 50, sort });
  const tab = (v, text) => <button type="button" aria-pressed={sort === v} onClick={() => setSort(v)} className={cx("rounded-full border px-3 py-1 text-xs font-semibold", sort === v ? "border-ink bg-ink text-white" : "border-slate-300 text-slate-700")}>{text}</button>;
  return <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-[110] grid place-items-end bg-black/45 sm:place-items-center sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
    <div className="flex max-h-[85dvh] w-full max-w-md flex-col rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-xl" style={{ paddingBottom: "calc(1.25rem + var(--safe-bottom))" }}>
      <div className="flex items-center justify-between"><h2 className="font-display text-lg font-bold">{title} <span className="text-sm font-medium text-slate-500">({total})</span></h2><button onClick={close} aria-label="Close" className="-m-2 p-2"><X size={20}/></button></div>
      <div className="relative mt-3"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"/><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${kind}`} aria-label={`Search ${kind}`} className="input w-full pl-9"/></div>
      <div className="mt-3 flex gap-2">{tab("ranked", "Suggested")}{tab("az", "A to Z")}</div>
      <ul className="mt-3 min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto" aria-busy={busy}>
        {items.map((r) => <li key={r.name}>{onPick
          ? <button type="button" onClick={() => { onPick(r.name); close(); }} className="flex w-full items-center px-1 py-3 text-left text-sm font-medium text-slate-800 hover:text-brand-700">{r.name}{r.isNew && <NewBadge/>}</button>
          : <Link to={hrefFor(r.name)} onClick={close} className="flex items-center px-1 py-3 text-sm font-medium text-slate-800 hover:text-brand-700">{r.name}{r.isNew && <NewBadge/>}</Link>}</li>)}
        {items.length === 0 && <li className="px-1 py-6 text-center text-sm text-slate-600">{busy ? "Searching…" : `Nothing matches "${q}".`}</li>}
      </ul>
    </div>
  </div>;
}
