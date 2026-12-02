// Invoice maths and wording (pure, tested). The server stores every figure; this only lays them out.
const r2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const paise = (n) => Math.round(Number(n || 0) * 100);

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
const below100 = (n) => (n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ""}`);
const below1000 = (n) => (n >= 100 ? `${ONES[Math.floor(n / 100)]} Hundred${n % 100 ? ` ${below100(n % 100)}` : ""}` : below100(n));

/** 1234.5 -> "Rupees One Thousand Two Hundred Thirty Four and Fifty Paise Only" (Indian lakh/crore grouping). */
export const amountInWords = (amount) => {
  const total = paise(amount);
  if (!Number.isFinite(total) || total < 0) return "";
  const rupees = Math.floor(total / 100), ps = total % 100;
  const parts = [];
  let n = rupees;
  const crore = Math.floor(n / 1e7); n %= 1e7;
  const lakh = Math.floor(n / 1e5); n %= 1e5;
  const thousand = Math.floor(n / 1000); n %= 1000;
  if (crore) parts.push(`${below1000(crore)} Crore`);
  if (lakh) parts.push(`${below100(lakh)} Lakh`);
  if (thousand) parts.push(`${below100(thousand)} Thousand`);
  if (n) parts.push(below1000(n));
  const r = parts.join(" ") || "Zero";
  return `Rupees ${r}${ps ? ` and ${below100(ps)} Paise` : ""} Only`;
};

/** Every line of money on an order, in the order it is printed. `ok` says whether the lines add up to the total. */
export const breakdown = (o) => {
  const items = o.items || [];
  const goods = r2(items.reduce((s, it) => s + Number(it.price) * Number(it.quantity), 0));
  const subtotal = o.subtotal != null ? r2(o.subtotal) : goods;
  const points = r2(o.pointsDiscount || 0);
  const coupon = r2(Math.max(0, (o.discount || 0) - points));
  const shippingDiscount = r2(o.shippingDiscount || 0);
  const shipping = r2(o.shippingCost || 0);
  const tax = r2(o.tax || 0);
  const total = r2(o.totalAmount);
  const rows = [{ key: "subtotal", label: "Subtotal", amount: subtotal }];
  if (coupon > 0) rows.push({ key: "coupon", label: o.couponCode ? `Coupon ${o.couponCode}` : "Discount", amount: -coupon, good: true });
  if (points > 0) rows.push({ key: "points", label: "Loyalty points", amount: -points, good: true });
  rows.push({ key: "delivery", label: "Delivery fee", amount: r2(shipping + shippingDiscount) });
  if (shippingDiscount > 0) rows.push({ key: "free", label: o.couponCode ? `Free delivery (${o.couponCode})` : "Free delivery", amount: -shippingDiscount, good: true });
  if (tax > 0) rows.push({ key: "tax", label: "GST", amount: tax });
  const ok = paise(subtotal) - paise(coupon) - paise(points) + paise(shipping) + paise(tax) === paise(total);
  return { rows, total, ok, goods, savings: r2(coupon + points + shippingDiscount) };
};

/** Short text for sharing an invoice (Web Share, WhatsApp, copy). */
export const shareText = (o, business) => {
  const what = o.invoiceNumber ? `Invoice ${o.invoiceNumber}` : `Order ${o.orderNumber}`;
  const seller = o.shop && typeof o.shop === "object" && o.shop.name ? o.shop.name : business?.name;
  return `${what} from ${seller || "the store"}: ₹${r2(o.totalAmount).toFixed(2)}${o.invoiceNumber ? ` (order ${o.orderNumber})` : ""}. ${business?.domain ? `Bought on ${business.domain}.` : ""}`.trim();
};

export const paymentLine = (o) => {
  const online = o.paymentMethod === "razorpay";
  if (o.paymentStatus === "refunded") return "Payment refunded";
  if (o.paymentStatus === "paid") return online ? "Paid online" : "Paid in cash on delivery";
  return online ? `Online payment ${o.paymentStatus || "pending"}` : `Cash on delivery: pay ₹${r2(o.totalAmount).toFixed(2)} on delivery`;
};
