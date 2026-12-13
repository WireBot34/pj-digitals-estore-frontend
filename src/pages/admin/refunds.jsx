import React, { useCallback, useEffect, useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { api } from "../../api";
import { Empty, Img, Loading, Pill } from "../../ui";
import { Field, Modal, SectionHead, Seg, Table, when } from "./common";

const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export function RefundsAdmin({ token, tell }) {
  const [tab, setTab] = useState("pay");
  const decide = async (e) => {
    e.preventDefault();
    const d = deciding;
    const ok = d.kind === "approve"
      ? await call(`/api/admin/returns/${d.r._id}/approve`, "PUT", { amount: d.amount, note: d.note, chargeShop: !!d.chargeShop }, "Return approved. The refund is now in To pay back, and the customer has been told.")
      : await call(`/api/admin/returns/${d.r._id}/reject`, "PUT", { note: d.note }, "Return rejected. The customer has been told why.");
    if (ok) setDeciding(null);
  };
  const [data, setData] = useState(null);
  const [ledger, setLedger] = useState(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(null); // new refund { orderNumber, order?, amount, reason, note }
  const [paying, setPaying] = useState(null); // refund being marked paid { id, reference }
  const [returns, setReturns] = useState({ rows: [], waiting: 0 }); // customers' return requests
  const [retStatus, setRetStatus] = useState("requested");
  const [deciding, setDeciding] = useState(null); // { kind: "approve" | "reject", r, amount, note, chargeShop }
  const [viewer, setViewer] = useState(""); // a customer photo opened large

  const load = useCallback(async () => {
    try {
      const t = await token();
      setData((await api("/api/admin/refunds", { token: t })).data);
      setLedger((await api("/api/admin/ledger", { token: t })).data);
      const rr = await api(`/api/admin/returns?status=${retStatus}`, { token: t });
      setReturns({ rows: rr.data || [], waiting: rr.waiting || 0 });
    } catch (e) { tell(e.message, "error"); setData({ refunds: [], due: [], reasons: [] }); }
  }, [token, tell, retStatus]);
  useEffect(() => { load(); }, [load]);

  const call = async (path, method, body, ok) => {
    setBusy(true);
    try { await api(path, { token: await token(), method, body }); if (ok) tell(ok); await load(); return true; }
    catch (e) { tell(e.message, "error"); return false; }
    finally { setBusy(false); }
  };

  if (!data || !ledger) return <Loading/>;
  const pending = data.refunds.filter((r) => r.status === "pending");
  const history = data.refunds.filter((r) => r.status !== "pending");
  const reasonOf = (c) => data.reasons.find(([k]) => k === c)?.[1] || c;
  const start = (o) => setForm({ order: o._id, orderNumber: o.orderNumber, amount: "", reason: "cancelled", note: "", total: o.totalAmount });
  const create = async (e) => {
    e.preventDefault();
    if (await call("/api/admin/refunds", "POST", { order: form.order, orderNumber: form.order ? undefined : form.orderNumber, amount: form.amount, reason: form.reason, note: form.note, chargeShop: !!form.chargeShop }, "Refund added. Pay it back, then mark it paid.")) setForm(null);
  };
  const markPaid = async (e) => {
    e.preventDefault();
    if (await call(`/api/admin/refunds/${paying.id}/complete`, "PUT", { reference: paying.reference }, "Refund recorded. The customer has been told.")) setPaying(null);
  };

  return <>
    <SectionHead title="Refunds and money book" detail="Refunds are paid back by you (UPI, bank or the payment dashboard); here you record them. Marking a refund paid writes it to the money book and tells the customer.">
      <button onClick={() => setForm({ orderNumber: "", amount: "", reason: "other", note: "" })} className="btn-primary"><Plus size={16}/> Refund an order</button>
    </SectionHead>
    <div className="mb-4"><Seg value={tab} onChange={setTab} options={[["returns", `Return requests${returns.waiting ? ` (${returns.waiting})` : ""}`], ["pay", `To pay back${pending.length + data.due.length ? ` (${pending.length + data.due.length})` : ""}`], ["history", "Done"], ["book", "Money book"]]}/></div>

    {tab === "returns" && <>
      <div className="mb-3"><Seg value={retStatus} onChange={setRetStatus} options={[["requested", "Waiting"], ["approved", "Approved"], ["rejected", "Rejected"], ["cancelled", "Withdrawn"]]}/></div>
      {returns.rows.length === 0 ? <Empty title={retStatus === "requested" ? "No return requests waiting" : "Nothing here"} detail="Customers ask from My orders within the return window after delivery."/> :
        <div className="space-y-3">{returns.rows.map((r) => <article key={r._id} className="rounded-2xl border border-slate-200 bg-white p-4" data-testid="return-card">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div><p className="font-bold">{r.orderNumber} <span className="font-normal text-slate-600">· {r.user?.name || r.user?.email || "Customer"}{r.shop?.name ? ` · ${r.shop.name}` : ""}</span></p><p className="text-xs text-slate-600">{when(r.createdAt)} · {r.reasonLabel}</p></div>
            <Pill tone={r.status === "approved" ? "green" : r.status === "requested" ? "amber" : "gray"}>{r.status}</Pill>
          </div>
          <ul className="mt-2 text-sm">{(r.items || []).map((it) => <li key={it.product}>{it.quantity} × {it.name} <span className="text-slate-600">({inr(it.price)} each)</span></li>)}</ul>
          {r.note && <p className="mt-2 rounded-lg bg-slate-50 p-2 text-sm">{r.note}</p>}
          {r.images?.length > 0 && <div className="mt-2 flex gap-2">{r.images.map((u, i) => <button key={u} type="button" onClick={() => setViewer(u)} aria-label={`Open photo ${i + 1} large`}><Img src={u} alt={`Customer photo ${i + 1}`} className="h-16 w-16 rounded-lg object-cover"/></button>)}</div>}
          <p className="mt-2 text-xs text-slate-600">Items are worth {inr(r.proposed)}{r.status === "requested" ? ` · still refundable on the order: ${inr(r.refundable)}` : ""}{r.refundAmount != null ? ` · approved: ${inr(r.refundAmount)}` : ""}{r.decisionNote ? ` · ${r.decisionNote}` : ""}</p>
          {r.status === "requested" && <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn-primary px-3 py-1.5 text-xs" disabled={busy} onClick={() => setDeciding({ kind: "approve", r, amount: String(r.proposed), note: "", chargeShop: false })}><Check size={14}/> Approve</button>
            <button className="btn-secondary px-3 py-1.5 text-xs" disabled={busy} onClick={() => setDeciding({ kind: "reject", r, note: "" })}><X size={14}/> Reject</button>
          </div>}
        </article>)}</div>}
    </>}

    {tab === "pay" && <>
      {pending.length === 0 && data.due.length === 0 && <Empty title="Nothing to refund" detail="Paid orders that get cancelled will show up here."/>}
      {data.due.length > 0 && <div className="mb-6"><h3 className="mb-2 text-sm font-bold text-slate-700">Paid, then cancelled: refund due</h3>
        <Table head={["Order", "Customer", "Paid", "Cancelled", "Actions"]} min={640}>
          {data.due.map((o) => <tr key={o._id}><td className="px-5 py-3 font-bold">{o.orderNumber}</td><td className="px-5 py-3">{o.user?.name || o.user?.email || "—"}</td><td className="px-5 py-3">{inr(o.totalAmount)}</td><td className="px-5 py-3">{when(o.cancelledAt)}</td>
            <td className="px-5 py-3 text-right"><button className="btn-secondary px-3 py-1.5 text-xs" onClick={() => start(o)}>Start refund</button></td></tr>)}
        </Table></div>}
      {pending.length > 0 && <div><h3 className="mb-2 text-sm font-bold text-slate-700">Waiting to be paid back</h3>
        <Table head={["Order", "Amount", "Reason", "Added", "Actions"]} min={640}>
          {pending.map((r) => <tr key={r._id}><td className="px-5 py-3 font-bold">{r.orderNumber}</td><td className="px-5 py-3 font-bold">{inr(r.amount)}</td><td className="px-5 py-3">{reasonOf(r.reason)}{r.chargeShop ? <span className="ml-1 text-xs font-semibold text-amber-700">· shop pays</span> : null}{r.note ? <span className="block text-xs text-slate-500">{r.note}</span> : null}</td><td className="px-5 py-3">{when(r.createdAt)}</td>
            <td className="px-5 py-3 text-right"><span className="inline-flex gap-2"><button disabled={busy} aria-busy={busy} className="btn-primary px-3 py-1.5 text-xs" onClick={() => setPaying({ id: r._id, reference: "", amount: r.amount, order: r.orderNumber })}>Mark paid</button><button disabled={busy} aria-busy={busy} className="btn-secondary px-3 py-1.5 text-xs" onClick={() => window.confirm("Cancel this pending refund?") && call(`/api/admin/refunds/${r._id}/cancel`, "PUT", undefined, "Refund cancelled.")}>Cancel</button></span></td></tr>)}
        </Table></div>}
    </>}

    {tab === "history" && (history.length === 0 ? <Empty title="No finished refunds yet"/> :
      <Table head={["Order", "Amount", "Status", "Reference", "When"]} min={640}>
        {history.map((r) => <tr key={r._id}><td className="px-5 py-3 font-bold">{r.orderNumber}</td><td className="px-5 py-3">{inr(r.amount)}</td><td className="px-5 py-3"><Pill tone={r.status === "completed" ? "green" : "gray"}>{r.status}</Pill></td><td className="px-5 py-3">{r.reference || "—"}</td><td className="px-5 py-3">{when(r.completedAt || r.updatedAt)}</td></tr>)}
      </Table>)}

    {tab === "book" && <>
      <div className="mb-4 grid grid-cols-3 gap-3 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Money in</p><p className="text-lg font-black text-green-700" data-testid="book-in">{inr(ledger.totals.in)}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Refunded</p><p className="text-lg font-black text-red-700">{inr(ledger.totals.out)}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Net</p><p className="text-lg font-black">{inr(ledger.totals.net)}</p></div>
      </div>
      {ledger.totals.payments === 0 && <p className="mb-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">The money book only has entries from now on. <button className="font-bold underline" disabled={busy} aria-busy={busy} onClick={() => call("/api/admin/ledger/backfill", "POST", undefined, "Past paid orders added to the money book.")}>Add past paid orders</button></p>}
      {ledger.entries.length === 0 ? <Empty title="The money book is empty" detail="Payments and refunds are written here as they happen."/> :
        <Table head={["When", "Order", "Type", "Amount", "Reference"]} min={640}>
          {ledger.entries.map((x) => <tr key={x._id}><td className="px-5 py-3">{when(x.createdAt)}</td><td className="px-5 py-3 font-bold">{x.order?.orderNumber || "—"}</td><td className="px-5 py-3"><Pill tone={x.kind === "payment" ? "green" : "amber"}>{x.kind === "payment" ? `in · ${x.method}` : "refund out"}</Pill></td><td className="px-5 py-3 font-bold">{x.kind === "refund" ? "−" : "+"}{inr(x.amount)}</td><td className="px-5 py-3">{x.reference || "—"}</td></tr>)}
        </Table>}
    </>}

    {form && <Modal title="Refund an order" subtitle="Leave the amount empty to refund everything that is left." close={() => setForm(null)}>
      <form onSubmit={create} className="space-y-4">
        <Field label="Order number"><input className="input w-full" value={form.orderNumber} disabled={!!form.order} onChange={(e) => setForm({ ...form, orderNumber: e.target.value })} placeholder="ORD-…" aria-label="Order number"/></Field>
        <Field label="Amount (₹)"><input className="input w-full" inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder={form.total ? `up to ${form.total}` : "whole amount"} aria-label="Refund amount"/></Field>
        <Field label="Reason"><select className="input w-full" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })}>{data.reasons.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Note (optional)"><input className="input w-full" maxLength={300} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })}/></Field>
        <label className="flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-sm"><input type="checkbox" className="mt-1" checked={!!form.chargeShop} onChange={(e) => setForm({ ...form, chargeShop: e.target.checked })}/><span>The shop was at fault: take its share from its next payout<span className="block text-xs text-slate-500">Only for delivered orders of a shop. The shop gives back the goods part (after our commission), not delivery or tax.</span></span></label>
        <button disabled={busy || !form.orderNumber.trim()} aria-busy={busy} className="btn-primary w-full"><Check size={16}/> Add refund</button>
      </form></Modal>}
    {deciding && <Modal title={deciding.kind === "approve" ? `Approve return for ${deciding.r.orderNumber}` : `Reject return for ${deciding.r.orderNumber}`} subtitle={deciding.kind === "approve" ? "This adds a refund under To pay back. Pay the customer, then mark it paid there." : "The customer sees your reason, so keep it clear and polite."} close={() => setDeciding(null)}>
      <form onSubmit={decide} className="space-y-4">
        {deciding.kind === "approve" && <>
          <Field label="Refund amount (₹)" hint={`Items are worth ${inr(deciding.r.proposed)}. Add the delivery fee yourself when the problem was ours. Most that can still be refunded: ${inr(deciding.r.refundable)}.`}><input className="input w-full" inputMode="decimal" value={deciding.amount} onChange={(e) => setDeciding({ ...deciding, amount: e.target.value })}/></Field>
          <label className="flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-sm"><input type="checkbox" className="mt-1" checked={!!deciding.chargeShop} onChange={(e) => setDeciding({ ...deciding, chargeShop: e.target.checked })}/><span>The shop was at fault: take its share back on its next settlement.</span></label>
        </>}
        <Field label={deciding.kind === "approve" ? "Note to the customer (optional)" : "Why is it rejected?"}><textarea autoFocus className="input w-full" rows={3} maxLength={500} value={deciding.note} onChange={(e) => setDeciding({ ...deciding, note: e.target.value })}/></Field>
        <button disabled={busy || (deciding.kind === "reject" && deciding.note.trim().length < 3) || (deciding.kind === "approve" && !String(deciding.amount).trim())} aria-busy={busy} className="btn-primary w-full">{deciding.kind === "approve" ? <><Check size={16}/> Approve and add refund</> : "Reject request"}</button>
      </form></Modal>}
    {viewer && <Modal title="Customer photo" close={() => setViewer("")} wide><Img src={viewer} alt="Customer photo, large" className="max-h-[70vh] w-full rounded-lg object-contain"/></Modal>}
    {paying && <Modal title={`Mark ${inr(paying.amount)} refund as paid`} subtitle={`Order ${paying.order}. Pay the customer first, then enter the UPI / bank reference.`} close={() => setPaying(null)}>
      <form onSubmit={markPaid} className="space-y-4">
        <Field label="UPI / bank reference"><input autoFocus className="input w-full" value={paying.reference} maxLength={120} onChange={(e) => setPaying({ ...paying, reference: e.target.value })} aria-label="Refund reference"/></Field>
        <button disabled={busy || !paying.reference.trim()} aria-busy={busy} className="btn-primary w-full"><Check size={16}/> Record as paid</button>
      </form></Modal>}
  </>;
}
