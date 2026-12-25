// Keep in sync with FREE_SHIPPING_THRESHOLD / SHIPPING_FLAT / TAX_RATE in frontend/src/app/models.ts
const FREE_SHIPPING_THRESHOLD = 50; // orders at or above this subtotal ship free
const SHIPPING_FLAT = 5.99;
const TAX_RATE = 0.08;

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

function calculateTotals(subtotal) {
  const sub = round2(subtotal);
  const shipping = sub === 0 || sub >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FLAT;
  const tax = round2(sub * TAX_RATE);
  return { subtotal: sub, shipping, tax, total: round2(sub + shipping + tax) };
}

module.exports = { FREE_SHIPPING_THRESHOLD, SHIPPING_FLAT, TAX_RATE, round2, calculateTotals };
