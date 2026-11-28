import React, { useCallback, useEffect, useState } from "react";
import { Check, Edit3, History, Plus, Search, Trash2, X } from "lucide-react";
import { useMeta } from "../../meta";
import { api } from "../../api";
import { Empty, Loading, Pill } from "../../ui";
import { Field, Modal, SectionHead, Table, day, when } from "./common";

const blank = { code: "", description: "", type: "percent", value: "", maxDiscount: "", minOrder: "", startsAt: "", expiresAt: "", usageLimit: "", perUserLimit: 1, firstOrderOnly: false, isActive: true, categories: [], products: [], allowedEmails: "" };
const dateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : "");
const describe = (c) => (c.type === "freeship" ? "Free delivery" : c.type === "percent" ? `${c.value}% off${c.maxDiscount ? ` (max ₹${c.maxDiscount})` : ""}` : `₹${c.value} off`);
const state = (c) => {
  const now = Date.now();
  if (!c.isActive) return ["gray", "Off"];
  if (c.expiresAt && new Date(c.expiresAt) < now) return ["gray", "Expired"];
  if (c.startsAt && new Date(c.startsAt) > now) return ["amber", "Scheduled"];
  if (c.usageLimit && c.usedCount >= c.usageLimit) return ["gray", "Used up"];
  return ["green", "Live"];
};

export function CouponsAdmin({ token, tell }) {
  const [rows, setRows] = useState(null);
  const [form, setForm] = useState(null); // { id?, ...fields }
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState(null);
  const meta = useMeta();
  const showHistory = async (c) => { setHistory({ code: c.code, loading: true }); try { setHistory((await api(`/api/admin/coupons/${c._id}/redemptions`, { token: await token() })).data); } catch (e) { tell(e.message, "error"); setHistory(null); } };

  const load = useCallback(async () => { try { setRows((await api("/api/admin/coupons", { token: await token() })).data || []); } catch (e) { tell(e.message, "error"); setRows([]); } }, [token, tell]);
  useEffect(() => { load(); }, [load]);

  const call = async (path, method, body, ok) => {
    setBusy(true);
    try { await api(path, { token: await token(), method, body }); if (ok) tell(ok); await load(); return true; }
    catch (e) { tell(e.message, "error"); return false; }
    finally { setBusy(false); }
  };
  const save = async (e) => {
    e.preventDefault();
    const { id, ...f } = form;
    const body = { ...f, productIds: (f.products || []).map((p) => p._id), categories: f.categories || [], allowedEmails: f.allowedEmails || "", value: f.type === "freeship" ? 0 : f.value, startsAt: f.startsAt || null, expiresAt: f.expiresAt ? `${f.expiresAt}T23:59:59+05:30` : null };
    delete body.products;
    if (id) delete body.code; // the code can't change once made
    if (await call(id ? `/api/admin/coupons/${id}` : "/api/admin/coupons", id ? "PUT" : "POST", body, id ? "Coupon saved." : "Coupon created.")) setForm(null);
  };
  const edit = (c) => setForm({ id: c._id, code: c.code, description: c.description || "", type: c.type, value: c.value, maxDiscount: c.maxDiscount ?? "", minOrder: c.minOrder || "", startsAt: dateInput(c.startsAt), expiresAt: dateInput(c.expiresAt), categories: c.categories || [], products: c.products || [], allowedEmails: (c.allowedEmails || []).join(", "), usageLimit: c.usageLimit ?? "", perUserLimit: c.perUserLimit ?? 1, firstOrderOnly: !!c.firstOrderOnly, isActive: c.isActive !== false });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  if (!rows) return <Loading/>;
  return <>
    <SectionHead title="Coupons" detail="Discount codes customers type in the cart. You pay for the discount: the shop is still paid the full price of its goods. The server works out every discount, so a code can't be faked.">
      <button onClick={() => setForm({ ...blank })} className="btn-primary"><Plus size={16}/> New coupon</button>
    </SectionHead>
    {rows.length === 0 ? <Empty title="No coupons yet" detail="Create one, for example WELCOME50 for ₹50 off a first order."/> :
      <Table head={["Code", "Discount", "Rules", "Used", "Status", "Actions"]} min={760}>
        {rows.map((c) => { const [tone, label] = state(c); return <tr key={c._id}>
          <td className="px-5 py-3"><b className="font-mono">{c.code}</b>{c.description ? <span className="block text-xs text-slate-500">{c.description}</span> : null}</td>
          <td className="px-5 py-3">{describe(c)}</td>
          <td className="px-5 py-3 text-xs text-slate-600">{[c.minOrder ? `min ₹${c.minOrder}` : "", c.firstOrderOnly ? "first order only" : "", c.products?.length ? `${c.products.length} product${c.products.length === 1 ? "" : "s"}` : "", c.categories?.length ? c.categories.join(", ") : "", c.allowedEmails?.length ? `${c.allowedEmails.length} customer${c.allowedEmails.length === 1 ? "" : "s"} only` : "", `${c.perUserLimit}× per customer`, c.expiresAt ? `until ${day(c.expiresAt)}` : ""].filter(Boolean).join(" · ")}</td>
          <td className="px-5 py-3">{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ""}</td>
          <td className="px-5 py-3"><Pill tone={tone}>{label}</Pill></td>
          <td className="px-5 py-3 text-right"><span className="inline-flex gap-1">
            <button onClick={() => showHistory(c)} className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50" title="Who used it"><History size={15}/></button>
            <button disabled={busy} onClick={() => edit(c)} className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50" title="Edit"><Edit3 size={15}/></button>
            <button disabled={busy || c.usedCount > 0} onClick={() => window.confirm(`Delete ${c.code}?`) && call(`/api/admin/coupons/${c._id}`, "DELETE", undefined, "Coupon deleted.")} className="rounded-lg border border-red-100 p-2 text-red-600 hover:bg-red-50 disabled:opacity-30" title={c.usedCount > 0 ? "Used coupons are kept; switch it off instead" : "Delete"}><Trash2 size={15}/></button>
          </span></td></tr>; })}
      </Table>}
    {form && <Modal title={form.id ? `Edit ${form.code}` : "New coupon"} close={() => setForm(null)} wide>
      <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        <Field label="Code"><input className="input w-full font-mono uppercase" value={form.code} disabled={!!form.id} maxLength={20} onChange={set("code")} placeholder="WELCOME50" aria-label="Coupon code"/></Field>
        <Field label="Shown to customer (optional)"><input className="input w-full" value={form.description} maxLength={120} onChange={set("description")} placeholder="₹50 off your first order"/></Field>
        <Field label="Type"><select className="input w-full" value={form.type} onChange={set("type")}><option value="percent">Percent off</option><option value="flat">Flat ₹ off</option><option value="freeship">Free delivery</option></select></Field>
        {form.type !== "freeship" ? <Field label={form.type === "percent" ? "Percent (1-100)" : "Amount (₹)"}><input className="input w-full" inputMode="decimal" value={form.value} onChange={set("value")} aria-label="Discount value"/></Field> : <p className="self-end pb-2 text-sm text-slate-500">The delivery fee is waived. You still pay the driver.</p>}
        {form.type === "percent" && <Field label="Maximum discount (₹, optional)"><input className="input w-full" inputMode="decimal" value={form.maxDiscount} onChange={set("maxDiscount")}/></Field>}
        <Field label="Minimum cart (₹, optional)"><input className="input w-full" inputMode="decimal" value={form.minOrder} onChange={set("minOrder")}/></Field>
        <Field label="Starts (optional)"><input type="date" className="input w-full" value={form.startsAt} onChange={set("startsAt")}/></Field>
        <Field label="Last day (optional)"><input type="date" className="input w-full" value={form.expiresAt} onChange={set("expiresAt")}/></Field>
        <Field label="Total uses (empty = unlimited)"><input className="input w-full" inputMode="numeric" value={form.usageLimit} onChange={set("usageLimit")}/></Field>
        <Field label="Uses per customer"><input className="input w-full" inputMode="numeric" value={form.perUserLimit} onChange={set("perUserLimit")}/></Field>
        <RulePicker form={form} setForm={setForm} categories={(meta.categories || []).map((c) => (typeof c === "string" ? c : c.name))} token={token}/>
        <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={form.firstOrderOnly} onChange={set("firstOrderOnly")}/> First order only</label>
        <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={form.isActive} onChange={set("isActive")}/> Active</label>
        <button disabled={busy || !form.code.trim() || (form.type !== "freeship" && !String(form.value).trim())} className="btn-primary sm:col-span-2"><Check size={16}/> Save coupon</button>
      </form></Modal>}
    {history && <Modal title={`Uses of ${history.code}`} subtitle={history.loading ? "Loading…" : `${history.totals.uses} use${history.totals.uses === 1 ? "" : "s"} · ₹${history.totals.goodsDiscount.toFixed(2)} off goods${history.totals.shippingDiscount ? ` · ₹${history.totals.shippingDiscount.toFixed(2)} delivery waived` : ""} (paid by the platform)`} close={() => setHistory(null)} wide>
      {!history.loading && (history.rows.length === 0 ? <p className="text-sm text-slate-500">Nobody has used this coupon yet.</p> :
        <Table head={["When", "Customer", "Orders", "Discount"]} min={560}>{history.rows.map((r, i) => <tr key={i}>
          <td className="px-5 py-3 text-xs">{when(r.at)}</td>
          <td className="px-5 py-3">{r.customer ? <>{r.customer.name || "Customer"}<span className="block text-xs text-slate-500">{r.customer.email}</span></> : "—"}</td>
          <td className="px-5 py-3 text-xs">{r.orders.length ? r.orders.map((o) => `${o.orderNumber}${o.orderStatus === "cancelled" ? " (cancelled)" : ""}`).join(", ") : "—"}</td>
          <td className="px-5 py-3">{r.goodsDiscount ? `₹${r.goodsDiscount.toFixed(2)}` : ""}{r.shippingDiscount ? `${r.goodsDiscount ? " + " : ""}₹${r.shippingDiscount.toFixed(2)} delivery` : ""}</td></tr>)}</Table>)}
      {history.truncated && <p className="mt-2 text-xs text-slate-500">Showing the latest 200 uses.</p>}
    </Modal>}
  </>;
}

/** Which products / categories / customers the coupon is limited to. All optional: empty means no limit. */
function RulePicker({ form, setForm, categories, token }) {
  const [q, setQ] = useState("");
  const [found, setFound] = useState([]);
  const search = async () => {
    if (q.trim().length < 2) return;
    try { setFound(((await api(`/api/products?search=${encodeURIComponent(q.trim())}&limit=8`)).data || []).filter((p) => !form.products?.some((x) => x._id === p._id))); } catch { setFound([]); }
  };
  const toggleCat = (c) => setForm((f) => ({ ...f, categories: f.categories.includes(c) ? f.categories.filter((x) => x !== c) : [...f.categories, c] }));
  return <fieldset className="sm:col-span-2 rounded-xl border border-slate-200 p-4">
    <legend className="px-1 text-sm font-semibold">Limit it (optional)</legend>
    <p className="text-xs text-slate-500">Leave everything empty and the coupon works on the whole cart for any customer. The discount, and the minimum cart, count only the items it applies to.</p>
    {categories.length > 0 && <div className="mt-3"><p className="text-xs font-semibold text-slate-600">Only these categories</p><div className="mt-1 flex flex-wrap gap-2">{categories.map((c) => <button type="button" key={c} onClick={() => toggleCat(c)} aria-pressed={form.categories.includes(c)} className={`rounded-full border px-3 py-1 text-xs font-semibold ${form.categories.includes(c) ? "border-brand-600 bg-brand-50 text-brand-700" : "border-slate-200 text-slate-600"}`}>{c}</button>)}</div></div>}
    <div className="mt-3"><p className="text-xs font-semibold text-slate-600">Only these products</p>
      <div className="mt-1 flex flex-wrap gap-2">{(form.products || []).map((p) => <span key={p._id} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs">{p.name}<button type="button" aria-label={`Remove ${p.name}`} onClick={() => setForm((f) => ({ ...f, products: f.products.filter((x) => x._id !== p._id) }))}><X size={12}/></button></span>)}</div>
      <div className="mt-2 flex gap-2"><input className="input min-w-0 flex-1 py-1.5 text-sm" placeholder="Search a product by name" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); search(); } }}/><button type="button" onClick={search} className="btn-secondary px-3 py-1.5 text-xs"><Search size={14}/> Search</button></div>
      {found.length > 0 && <ul className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">{found.map((p) => <li key={p._id}><button type="button" className="w-full px-3 py-2 text-left text-xs hover:bg-slate-50" onClick={() => { setForm((f) => ({ ...f, products: [...(f.products || []), { _id: p._id, name: p.name }] })); setFound((x) => x.filter((y) => y._id !== p._id)); }}>{p.name}{p.shop?.name ? ` · ${p.shop.name}` : ""}</button></li>)}</ul>}
    </div>
    <div className="mt-3"><label className="text-xs font-semibold text-slate-600" htmlFor="c-emails">Only these customers (their account emails, separated by commas)</label><textarea id="c-emails" rows="2" className="input mt-1 w-full text-sm" value={form.allowedEmails} onChange={(e) => setForm((f) => ({ ...f, allowedEmails: e.target.value }))} placeholder="asha@example.com, ravi@example.com"/></div>
  </fieldset>;
}
