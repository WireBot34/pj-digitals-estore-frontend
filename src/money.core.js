// Rupee formatting. Whole-rupee amounts stay as they were (₹120); an amount with paise now shows them (₹376.50)
// instead of being rounded, so a bill never shows a different number from the one charged.
const whole = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const exact = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const money = (value) => {
  const n = Number(value || 0);
  return Math.round(n * 100) % 100 === 0 ? whole.format(n) : exact.format(n);
};
/** Always two decimals, for invoices. */
export const moneyExact = (value) => exact.format(Number(value || 0));
