const group = (n: number, digits: number) =>
  n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** Formats an amount with an explicit symbol so every currency reads the same way (C$, MX$, R$ ...). */
export function formatMoney(value: number, symbol: string, digits = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  const rounded = Number(safe.toFixed(digits));
  const sign = rounded < 0 ? "-" : "";
  return `${sign}${symbol}${group(Math.abs(rounded), digits)}`;
}

export function formatPct(value: number, digits = 1): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${Number(safe.toFixed(digits)) === 0 ? (0).toFixed(digits) : safe.toFixed(digits)}%`;
}

export function formatSigned(value: number, symbol: string, digits = 2): string {
  const body = formatMoney(Math.abs(value), symbol, digits);
  if (Number(Math.abs(value).toFixed(digits)) === 0) return body;
  return `${value < 0 ? "-" : "+"}${body}`;
}
