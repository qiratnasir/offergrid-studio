export type MarketId = "DE" | "UK" | "US" | "CA" | "MX" | "IN" | "BR";
export type CurrencyCode = "EUR" | "GBP" | "USD" | "CAD" | "MXN" | "INR" | "BRL";
export type ContractStructure = "eor" | "b2b" | "1099";
export type ViewId = "planner" | "reverse" | "compare";
export type MarginHealth = "optimal" | "tight" | "underwater";

export interface MarketPreset {
  id: MarketId;
  flag: string;
  name: string;
  currency: CurrencyCode;
  symbol: string;
  /** Indicative local units per 1 USD. Always overridable in the UI. */
  fxPerUsd: number;
  /** Employer social security / payroll tax as % of base pay. */
  employerTaxPct: number;
  taxLabel: string;
  taxNote: string;
  ptoDays: number;
  holidayDays: number;
  /** Standard paid contract hours per year. */
  annualHours: number;
  /** Increment (local currency units) between rungs of the counter-offer ladder. */
  ladderStep: number;
}

/** Every editable figure of a deal. Percentages are 0-100. */
export interface DealInputs {
  marketId: MarketId;
  structure: ContractStructure;
  billRateUsd: number;
  targetMarginUsd: number;
  fxPerUsd: number;
  employerTaxPct: number;
  ptoPct: number;
  holidayPct: number;
  rebatePct: number;
  vmsPct: number;
  kitEnabled: boolean;
  kitMonthlyUsd: number;
}

export interface OfferBreakdown {
  baseUsd: number;
  taxUsd: number;
  ptoUsd: number;
  holidayUsd: number;
  kitUsd: number;
  allInCostUsd: number;
  grossBillUsd: number;
  vmsUsd: number;
  rebateUsd: number;
  effectiveBillUsd: number;
  marginUsd: number;
  /** Net margin as a share of the gross client bill rate, 0-100. */
  marginPct: number;
}

export interface LadderStep {
  offset: number;
  localRate: number;
  marginUsd: number;
  marginPct: number;
  health: MarginHealth;
}

export interface Snapshot {
  id: string;
  name: string;
  savedAt: string;
  inputs: DealInputs;
}
