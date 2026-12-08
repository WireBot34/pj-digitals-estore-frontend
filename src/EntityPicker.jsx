import { useEffect, useId, useRef, useState } from "react";
import { Search } from "lucide-react";
import { api, qs } from "./api";
import { cx } from "./ui";
import { moveActive } from "./listpick.core";
import { pickParams, withPicked } from "./entitypick.core";

/**
 * A searchable picker for things there can be thousands of (shops, delivery partners, products).
 * It asks the server for 12 matches as you type instead of loading a fixed first 100.
 *   path / fixed  the list endpoint and its fixed filters; the typed text goes in as `search`
 *   value / picked  the chosen id, and (optionally) the chosen row so its name shows even before any search ran
 *   label(row)    the text of an option;  sortRows(rows) optional ordering of the results
 *   emptyLabel    adds a first "no selection" option (e.g. "Platform (no shop)")
 */
export function EntityPicker({ path, fixed, token, value, picked, onChange, label, render, sortRows, emptyLabel, selectedText = "Selected", placeholder = "Search by name", id, ariaLabel, invalid }) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [rows, setRows] = useState(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(-1);
  const [chosen, setChosen] = useState(picked || null);
  const fixedKey = JSON.stringify(fixed || {});
  const seq = useRef(0);

  useEffect(() => { if (picked && picked._id === value) setChosen(picked); }, [picked, value]);
  useEffect(() => {
    if (!open) return undefined;
    const mine = ++seq.current;
    setBusy(true); setFailed(false);
    const t = setTimeout(async () => {
      try {
        const r = await api(path + qs(pickParams(fixed, q)), { token: await token() });
        if (mine === seq.current) { const d = r.data || []; setRows(sortRows ? sortRows(d) : d); }
      } catch { if (mine === seq.current) { setFailed(true); setRows([]); } }
      finally { if (mine === seq.current) setBusy(false); }
    }, q ? 250 : 0);
    return () => clearTimeout(t);
  }, [open, q, path, fixedKey, token]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setActive(-1); }, [q]);

  const shown = withPicked(rows || [], q ? null : chosen);
  const options = emptyLabel !== undefined && !q ? [{ _id: "", __none: true }, ...shown] : shown;
  const pick = (r) => { setChosen(r.__none ? null : r); onChange(r._id, r.__none ? null : r); setQ(""); setOpen(false); };
  const text = value ? (chosen ? label(chosen) : selectedText) : (emptyLabel || "");
  const onKey = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setOpen(true); setActive((a) => moveActive(a, options.length, e.key === "ArrowDown" ? 1 : -1)); }
    else if (e.key === "Enter") { if (open && options[active]) { e.preventDefault(); pick(options[active]); } else if (open) e.preventDefault(); }
    else if (e.key === "Escape" && open) { e.stopPropagation(); setOpen(false); setQ(""); }
  };
  return <div className="relative">
    <div className="relative">
      <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"/>
      <input id={id} role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list" aria-label={ariaLabel} aria-invalid={invalid ? "true" : undefined}
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined} autoComplete="off" className={cx("input w-full pl-9", invalid && "border-red-500")}
        placeholder={value ? text : placeholder} value={open ? q : text} onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onBlur={() => { setOpen(false); setQ(""); }}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }} onKeyDown={onKey}/>
    </div>
    {open && <ul id={listId} role="listbox" aria-busy={busy} aria-label={ariaLabel} className="absolute inset-x-0 z-30 mt-1 max-h-64 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
      {options.map((r, i) => <li key={r._id || "__none"} id={`${listId}-${i}`} role="option" aria-selected={r._id === value} onMouseDown={(e) => { e.preventDefault(); pick(r); }} onMouseEnter={() => setActive(i)}
        className={cx("cursor-pointer px-3 py-2 text-sm", i === active ? "bg-brand-50 text-brand-800" : "text-slate-800", r.__none && "text-slate-600")}>{r.__none ? emptyLabel : (render ? render(r) : label(r))}</li>)}
      {!options.length && <li role="presentation" className="px-3 py-2 text-sm text-slate-600">{busy || rows === null ? "Searching…" : failed ? "Could not search. Try again." : q ? `Nothing matches "${q}".` : "Nothing to pick yet."}</li>}
    </ul>}
  </div>;
}
