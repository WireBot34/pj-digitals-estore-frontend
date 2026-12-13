import React, { useId, useState } from "react";
import { Camera, Minus, Plus, X } from "lucide-react";
import { api, money } from "./api";
import { useDialog } from "./dialog";
import { Img, cx } from "./ui";
import { remainingQty, returnProblem } from "./return.core";

const TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX_BYTES = 12 * 1024 * 1024;

/** Customer form: which items, why, a note and photos. Sends one request; the shop's team decides. */
export function ReturnSheet({ order, requests, rules, token, tell, close, done }) {
  const ref = useDialog(close);
  const uid = useId();
  const lines = remainingQty(order, requests).filter((l) => l.left > 0);
  const [picked, setPicked] = useState(() => (lines.length === 1 ? { [lines[0].product]: 1 } : {}));
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [files, setFiles] = useState([]); // [{ file, url }]
  const [busy, setBusy] = useState(false);
  const max = rules.maxPhotos || 3;
  const problem = returnProblem({ picked, reason, note, photos: files.length, rules });

  const step = (l, d) => setPicked((p) => ({ ...p, [l.product]: Math.min(l.left, Math.max(0, (p[l.product] || 0) + d)) }));
  const addPhotos = (e) => {
    const chosen = [...e.target.files]; e.target.value = "";
    const ok = [];
    for (const f of chosen) {
      if (!TYPES.includes(f.type)) { tell(`${f.name} must be a JPG, PNG, WEBP or AVIF photo.`, "error"); continue; }
      if (f.size > MAX_BYTES) { tell(`${f.name} is larger than 12 MB.`, "error"); continue; }
      ok.push({ file: f, url: URL.createObjectURL(f) });
    }
    const room = max - files.length;
    if (ok.length > room) tell(`You can add up to ${max} photos.`, "error");
    setFiles((cur) => [...cur, ...ok.slice(0, Math.max(0, room))]);
  };
  const dropPhoto = (i) => setFiles((cur) => { URL.revokeObjectURL(cur[i].url); return cur.filter((_, k) => k !== i); });

  const send = async (e) => {
    e.preventDefault();
    if (problem || busy) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("reason", reason);
      fd.append("note", note.trim());
      fd.append("items", JSON.stringify(Object.entries(picked).filter(([, q]) => q > 0).map(([product, quantity]) => ({ product, quantity }))));
      files.forEach((f) => fd.append("images", f.file));
      await api(`/api/orders/${order._id}/return`, { token: await token(), method: "POST", body: fd });
      files.forEach((f) => URL.revokeObjectURL(f.url));
      tell("Return request sent. We will reply soon.");
      done();
    } catch (err) { tell(err.message, "error"); } finally { setBusy(false); }
  };

  return <div className="fixed inset-0 z-[120] grid place-items-end bg-black/45 sm:place-items-center sm:p-4" onClick={() => !busy && close()}>
    <form ref={ref} role="dialog" aria-modal="true" aria-labelledby={`${uid}-t`} onSubmit={send} onClick={(e) => e.stopPropagation()}
      className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-xl" style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom))" }}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0"><h2 id={`${uid}-t`} className="font-display text-lg font-bold">Return or report a problem</h2><p className="mt-0.5 text-xs text-slate-600">Order {order.orderNumber}. Within {rules.windowHours} hours of delivery.</p></div>
        <button type="button" onClick={close} aria-label="Close" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"><X size={18}/></button>
      </div>

      <fieldset className="mt-4"><legend className="text-sm font-semibold">Which items?</legend>
        <div className="mt-2 space-y-2">{lines.map((l) => <div key={l.product} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
          <div className="min-w-0"><p className="truncate text-sm font-medium">{l.name}</p><p className="text-xs text-slate-600">{money(l.price)} each</p></div>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => step(l, -1)} disabled={!(picked[l.product] > 0)} aria-label={`Fewer ${l.name}`} className="grid h-10 w-10 place-items-center rounded-lg border border-slate-300 disabled:opacity-40"><Minus size={16}/></button>
            <span className="w-8 text-center text-sm font-semibold" aria-live="polite">{picked[l.product] || 0}</span>
            <button type="button" onClick={() => step(l, 1)} disabled={(picked[l.product] || 0) >= l.left} aria-label={`More ${l.name}`} className="grid h-10 w-10 place-items-center rounded-lg border border-slate-300 disabled:opacity-40"><Plus size={16}/></button>
          </div></div>)}</div>
      </fieldset>

      <fieldset className="mt-4"><legend className="text-sm font-semibold">What went wrong?</legend>
        <div className="mt-2 space-y-2">{rules.reasons.map((r) => <label key={r.code} className={cx("flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm", reason === r.code ? "border-brand-600 bg-brand-50 ring-1 ring-brand-600" : "border-slate-300")}>
          <input type="radio" name={`${uid}-reason`} checked={reason === r.code} onChange={() => setReason(r.code)}/>{r.label}</label>)}</div>
      </fieldset>

      <label htmlFor={`${uid}-note`} className="mt-4 block text-sm font-semibold">Details <span className="font-normal text-slate-600">{reason === "missing" ? "(which item is missing?)" : "(optional)"}</span></label>
      <textarea id={`${uid}-note`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={3} className="input mt-1 w-full"/>

      <div className="mt-3"><p className="text-sm font-semibold">Photos <span className="font-normal text-slate-600">{rules.reasons.find((r) => r.code === reason)?.photo ? "(needed for this reason)" : "(optional)"}, up to {max}</span></p>
        <div className="mt-2 flex flex-wrap gap-2">
          {files.map((f, i) => <div key={f.url} className="relative h-20 w-20"><Img src={f.url} alt={`Photo ${i + 1}`} className="h-20 w-20 rounded-lg object-cover"/>
            <button type="button" onClick={() => dropPhoto(i)} aria-label={`Remove photo ${i + 1}`} className="absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full bg-slate-900 text-white"><X size={14}/></button></div>)}
          {files.length < max && <label className="grid h-20 w-20 cursor-pointer place-items-center rounded-lg border border-dashed border-slate-400 text-slate-600 hover:bg-slate-50">
            <span className="sr-only">Add a photo</span><Camera size={22} aria-hidden="true"/><input type="file" accept="image/*" multiple className="sr-only" onChange={addPhotos}/></label>}
        </div></div>

      {problem && <p className="mt-4 text-xs font-medium text-slate-700" role="status">{problem}</p>}
      <div className="mt-4 flex gap-2"><button type="button" onClick={close} disabled={busy} className="btn-secondary flex-1">Close</button>
        <button disabled={!!problem || busy} aria-busy={busy} className="btn-primary flex-1">Send request</button></div>
    </form>
  </div>;
}
