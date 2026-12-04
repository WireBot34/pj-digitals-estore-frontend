import React, { useState } from "react";
import { useDialog } from "./dialog";
import { Copy, Printer, Share2, X } from "lucide-react";
import { moneyExact as money } from "./money.core";
import { amountInWords, breakdown, paymentLine, shareText } from "./invoice.core";

const when = (d) => new Date(d || Date.now()).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
const day = (d) => new Date(d || Date.now()).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** One order as a printable A4 document. Colours are fixed (not themed) so it prints the same in light and dark mode. */
export function InvoiceDocument({ order: o, business, gst, gstin, id }) {
  const a = o.shippingAddress || {};
  const shop = o.shop && typeof o.shop === "object" ? o.shop : null;
  const b = breakdown(o);
  const invoiced = !!o.invoiceNumber;
  const title = invoiced ? (gst ? "Tax invoice" : "Invoice") : gst ? "Order slip" : "Order slip";
  const lines = [a.street, [a.location, a.city].filter(Boolean).join(", "), [a.state, a.zipCode].filter(Boolean).join(" ")].filter(Boolean);
  return <article id={id} className="inv" aria-label={`${title} ${o.invoiceNumber || o.orderNumber}`}>
    <header className="inv-head">
      <div>
        <p className="inv-brand">{business.name}</p>
        <p className="inv-muted">{business.domain}</p>
        {business.operator && <p className="inv-muted">{business.operator}</p>}
        {business.address && <p className="inv-muted">{business.address}</p>}
        {gst && gstin && <p className="inv-muted">GSTIN {gstin}</p>}
      </div>
      <div className="inv-title">
        <p className="inv-h1">{title}</p>
        {invoiced ? <><p className="inv-strong">{o.invoiceNumber}</p><p className="inv-muted">Issued {day(o.invoiceDate || o.deliveredAt)}</p></> : <p className="inv-muted">Not a tax invoice</p>}
      </div>
    </header>

    <section className="inv-grid">
      <div><p className="inv-label">Sold by</p><p className="inv-strong">{shop?.name || business.name}</p>{shop?.addressLine && <p>{shop.addressLine}</p>}{shop?.location && <p>{shop.location}</p>}{shop?.phone && <p>{shop.phone}</p>}</div>
      <div><p className="inv-label">Delivered to</p><p className="inv-strong">{a.fullName || "Customer"}</p>{a.phone && <p>{a.phone}</p>}{lines.map((l, i) => <p key={i}>{l}</p>)}{a.landmark && <p className="inv-muted">Near {a.landmark}</p>}</div>
      <div><p className="inv-label">Order</p><p className="inv-strong">{o.orderNumber}</p><p>Placed {day(o.createdAt)}</p>{o.deliveredAt && <p>Delivered {day(o.deliveredAt)}</p>}<p>{paymentLine(o)}</p></div>
    </section>

    <table className="inv-table">
      <thead><tr><th className="inv-l">Item</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead>
      <tbody>{(o.items || []).map((it, i) => <tr key={i}><td className="inv-l">{it.name || it.product?.name}{it.size ? <span className="inv-muted"> · {it.size}</span> : null}</td><td>{it.quantity}</td><td>{money(it.price)}</td><td>{money(it.price * it.quantity)}</td></tr>)}</tbody>
    </table>

    <div className="inv-totals">
      <dl>
        {b.rows.map((r) => <div key={r.key} className={r.good ? "inv-good" : ""}><dt>{r.label}</dt><dd>{r.amount < 0 ? "−" : ""}{money(Math.abs(r.amount))}</dd></div>)}
        <div className="inv-grand"><dt>Total</dt><dd>{money(b.total)}</dd></div>
      </dl>
      {b.savings > 0 && <p className="inv-good inv-right">You saved {money(b.savings)}</p>}
    </div>
    <p className="inv-words">{amountInWords(b.total)}</p>
    {!b.ok && <p className="inv-warn">The lines above do not add up to the total (an older order). The total is the amount charged.</p>}

    <footer className="inv-foot">
      {invoiced && !gst && <p>GST is not charged on this invoice (seller not registered under GST).</p>}
      {!invoiced && <p>This is an order slip, not a tax invoice. An invoice is issued once the order is delivered.</p>}
      <p>Questions about this order? {business.phone || "Use the Help page"}{business.email ? ` · ${business.email}` : ""} · {business.domain}/legal/contact</p>
      <p className="inv-muted">Computer-generated; no signature needed. Printed {when()}.</p>
    </footer>
  </article>;
}

/** Preview with Print / Save as PDF and Share. (Saving as PDF is the browser's own print dialog: choose "Save as PDF".) */
export function InvoiceModal({ order, business, gst, gstin, close, onPrint, tell }) {
  const [copied, setCopied] = useState(false);
  const dlg = useDialog(close);
  const text = shareText(order, business);
  const share = async () => {
    try {
      if (navigator.share) { await navigator.share({ title: order.invoiceNumber ? `Invoice ${order.invoiceNumber}` : `Order ${order.orderNumber}`, text }); return; }
    } catch (e) { if (e?.name === "AbortError") return; }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };
  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { tell?.("Could not copy. Select the text and copy it.", "error"); } };
  return <div ref={dlg} className="no-print fixed inset-0 z-[70] overflow-y-auto bg-slate-950/60 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={order.invoiceNumber ? `Invoice ${order.invoiceNumber}` : `Order slip ${order.orderNumber}`}>
    <div className="mx-auto max-w-[820px]">
      <div className="sticky top-0 z-10 mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3 shadow">
        <p className="text-sm font-semibold text-slate-800">{order.invoiceNumber ? `Invoice ${order.invoiceNumber}` : `Order ${order.orderNumber}`}</p>
        <div className="flex flex-wrap gap-2">
          <button onClick={onPrint} className="btn-primary px-3 py-2 text-xs"><Printer size={14}/> Print or save as PDF</button>
          <button onClick={share} className="btn-secondary px-3 py-2 text-xs"><Share2 size={14}/> Share</button>
          <button onClick={copy} className="btn-secondary px-3 py-2 text-xs"><Copy size={14}/> {copied ? "Copied" : "Copy summary"}</button>
          <button onClick={close} className="btn-secondary px-3 py-2 text-xs" aria-label="Close"><X size={14}/> Close</button>
        </div>
      </div>
      <div className="inv-sheet"><InvoiceDocument order={order} business={business} gst={gst} gstin={gstin} id="invoice-preview"/></div>
    </div>
  </div>;
}
