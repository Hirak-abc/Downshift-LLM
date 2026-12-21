const usd0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const usd2 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

/** "$1,234" for large amounts, "$12.34" below $100 so small numbers stay meaningful. */
export function formatUsd(v: number): string {
  return Math.abs(v) >= 100 ? usd0.format(v) : usd2.format(v);
}

export function formatCompact(v: number): string {
  return compact.format(v);
}
