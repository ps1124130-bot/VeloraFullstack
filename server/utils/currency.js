/**
 * Currency helpers — all persisted financial figures are stored as integer paise (INR * 100)
 * to avoid floating-point drift across taxes, advance splits, and Razorpay orders.
 */
export const inrToPaise = (inr) => {
  const num = Number(inr);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num * 100);
};

export const paiseToInr = (paise) => {
  const num = Number(paise);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num) / 100;
};

export const formatINR = (paise) => {
  const rupees = paiseToInr(paise);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(rupees);
};

export const calculateBookingPricing = ({
  packagePricePaise = 0,
  customizationsTotalPaise = 0,
  taxPercentage = 18,
  advancePercentage = 30,
  confirmedTotalPaise = null,
}) => {
  const pkg = Math.max(0, Math.round(packagePricePaise));
  const cust = Math.max(0, Math.round(customizationsTotalPaise));
  const subtotalPaise = pkg + cust;
  const taxPaise = Math.round((subtotalPaise * taxPercentage) / 100);
  const estimatedTotalPaise = subtotalPaise + taxPaise;
  const effectiveTotalPaise =
    confirmedTotalPaise !== null && confirmedTotalPaise !== undefined
      ? Math.max(0, Math.round(confirmedTotalPaise))
      : estimatedTotalPaise;
  const requiredAdvancePaise = Math.round((effectiveTotalPaise * advancePercentage) / 100);

  return {
    packagePricePaise: pkg,
    customizationsTotalPaise: cust,
    subtotalPaise,
    taxPercentage,
    taxPaise,
    estimatedTotalPaise,
    confirmedTotalPaise: effectiveTotalPaise,
    advancePercentage,
    requiredAdvancePaise,
  };
};
