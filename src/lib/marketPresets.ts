import type { ContractStructure, DealInputs, MarketId, MarketPreset } from "./types";

/**
 * Planning presets. Employer burden rates are simplified, rounded estimates of
 * statutory employer cost for a typical full-time engineer, and FX rates are
 * indicative only. Confirm both with payroll / finance before quoting.
 * Where a country mandates a 13th-month style accrual (Mexico, Brazil), it is
 * folded into the employer tax rate and named in `taxNote`.
 */
export const MARKETS: readonly MarketPreset[] = [
  {
    id: "DE",
    flag: "🇩🇪",
    name: "Germany",
    currency: "EUR",
    symbol: "€",
    fxPerUsd: 0.87,
    employerTaxPct: 21,
    taxLabel: "DE statutory rate",
    taxNote: "Employer share of pension, health, unemployment and care insurance",
    ptoDays: 30,
    holidayDays: 10,
    annualHours: 2080,
    ladderStep: 1,
  },
  {
    id: "UK",
    flag: "🇬🇧",
    name: "United Kingdom",
    currency: "GBP",
    symbol: "£",
    fxPerUsd: 0.75,
    employerTaxPct: 18,
    taxLabel: "UK statutory rate",
    taxNote: "Employer NIC 15% plus 3% minimum pension contribution",
    ptoDays: 20,
    holidayDays: 8,
    annualHours: 1950,
    ladderStep: 1,
  },
  {
    id: "US",
    flag: "🇺🇸",
    name: "United States",
    currency: "USD",
    symbol: "$",
    fxPerUsd: 1,
    employerTaxPct: 9,
    taxLabel: "US statutory rate",
    taxNote: "FICA 7.65% plus average unemployment and workers' comp",
    ptoDays: 15,
    holidayDays: 10,
    annualHours: 2080,
    ladderStep: 1,
  },
  {
    id: "CA",
    flag: "🇨🇦",
    name: "Canada",
    currency: "CAD",
    symbol: "C$",
    fxPerUsd: 1.38,
    employerTaxPct: 8.5,
    taxLabel: "CA statutory rate",
    taxNote: "CPP, EI and average provincial payroll levies",
    ptoDays: 15,
    holidayDays: 9,
    annualHours: 2080,
    ladderStep: 1,
  },
  {
    id: "MX",
    flag: "🇲🇽",
    name: "Mexico",
    currency: "MXN",
    symbol: "MX$",
    fxPerUsd: 18.3,
    employerTaxPct: 34,
    taxLabel: "MX statutory rate",
    taxNote: "IMSS, SAR, Infonavit, state payroll tax and aguinaldo accrual",
    ptoDays: 12,
    holidayDays: 7,
    annualHours: 2080,
    ladderStep: 10,
  },
  {
    id: "IN",
    flag: "🇮🇳",
    name: "India",
    currency: "INR",
    symbol: "₹",
    fxPerUsd: 88,
    employerTaxPct: 18,
    taxLabel: "IN statutory rate",
    taxNote: "EPF, EDLI and admin charges plus gratuity accrual",
    ptoDays: 18,
    holidayDays: 12,
    annualHours: 2080,
    ladderStep: 50,
  },
  {
    id: "BR",
    flag: "🇧🇷",
    name: "Brazil",
    currency: "BRL",
    symbol: "R$",
    fxPerUsd: 5.4,
    employerTaxPct: 44,
    taxLabel: "BR statutory rate",
    taxNote: "INSS, RAT, third-party levies, FGTS and 13th-salary accrual",
    ptoDays: 30,
    holidayDays: 12,
    annualHours: 2288,
    ladderStep: 5,
  },
];

export const DEFAULT_MARKET_ID: MarketId = "DE";
const WORKDAYS_PER_YEAR = 260;

export const STRUCTURE_LABELS: Record<ContractStructure, string> = {
  eor: "W2 / EOR",
  b2b: "C2C / B2B",
  "1099": "1099",
};

export function getMarket(id: MarketId): MarketPreset {
  const found = MARKETS.find((m) => m.id === id);
  if (!found) throw new Error(`Unknown market: ${id}`);
  return found;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Leave days expressed as a % of base pay, since leave is paid but not billable. */
function leavePct(market: MarketPreset, days: number): number {
  const billableDays = WORKDAYS_PER_YEAR - market.ptoDays - market.holidayDays;
  return round2((days / billableDays) * 100);
}

export const ptoPctFor = (m: MarketPreset): number => leavePct(m, m.ptoDays);
export const holidayPctFor = (m: MarketPreset): number => leavePct(m, m.holidayDays);

/** Hours per year the client can actually be billed, after PTO and public holidays. */
export function billableHoursPerYear(m: MarketPreset): number {
  const billableDays = WORKDAYS_PER_YEAR - m.ptoDays - m.holidayDays;
  return Math.round((m.annualHours * billableDays) / WORKDAYS_PER_YEAR);
}

/** Market-specific fields of a deal, taken from the preset. */
export function marketDefaults(
  id: MarketId,
): Pick<DealInputs, "marketId" | "fxPerUsd" | "employerTaxPct" | "ptoPct" | "holidayPct"> {
  const m = getMarket(id);
  return {
    marketId: id,
    fxPerUsd: m.fxPerUsd,
    employerTaxPct: m.employerTaxPct,
    ptoPct: ptoPctFor(m),
    holidayPct: holidayPctFor(m),
  };
}

export function defaultInputs(id: MarketId = DEFAULT_MARKET_ID): DealInputs {
  return {
    ...marketDefaults(id),
    structure: "eor",
    billRateUsd: 85,
    targetMarginUsd: 14,
    rebatePct: 1,
    vmsPct: 3,
    kitEnabled: true,
    kitMonthlyUsd: 90,
  };
}

/** Switch market but keep the commercial terms of the deal. */
export function applyMarket(inputs: DealInputs, id: MarketId): DealInputs {
  return { ...inputs, ...marketDefaults(id) };
}
