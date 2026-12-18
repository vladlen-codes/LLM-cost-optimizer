const usd0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const usd2 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Whole dollars, except small amounts where cents matter. */
export function formatUsd(amount: number): string {
  return Math.abs(amount) < 100 ? usd2.format(amount) : usd0.format(amount);
}
