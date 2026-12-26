const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-24" -> "24 Dec 2026" without any timezone maths. */
export function formatDate(iso: string): string {
  const [y, mo, d] = iso.split("-");
  const month = MONTHS[Number(mo) - 1];
  if (!y || !month || !d) return iso;
  return `${Number(d)} ${month} ${y}`;
}

export function daysBetween(fromIso: string, toIso: string): number {
  const ms = Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

export function inr(value: number, digits = 2): string {
  return `₹${value.toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

export function formatMarketCap(crore: number): string {
  if (crore >= 100_000) return `₹${(crore / 100_000).toFixed(2)} lakh cr`;
  return `₹${crore.toLocaleString("en-IN")} cr`;
}
