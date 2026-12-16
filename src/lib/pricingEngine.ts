import { billableHoursPerYear, getMarket } from "./marketPresets";
import type { ContractStructure, DealInputs, LadderStep, MarginHealth, MarketPreset, OfferBreakdown } from "./types";

/** Contractors (C2C / B2B, 1099) carry their own tax and leave, so the employer burden is exempt. */
export const isExempt = (structure: ContractStructure): boolean => structure !== "eor";

const EPS = 1e-6;
const pct = (n: number) => n / 100;
const floorCents = (n: number) => Math.floor(n * 100 + EPS) / 100;
const ceilCents = (n: number) => Math.ceil(n * 100 - EPS) / 100;

export interface DealContext {
  market: MarketPreset;
  fx: number;
  exempt: boolean;
  taxPct: number;
  ptoPct: number;
  holidayPct: number;
  /** 1 + all burden percentages: cost of one dollar of base pay. */
  burdenFactor: number;
  grossBillUsd: number;
  vmsUsd: number;
  rebateUsd: number;
  effectiveBillUsd: number;
  billableHours: number;
  kitPerHourUsd: number;
  targetMarginUsd: number;
}

export function buildContext(inputs: DealInputs): DealContext {
  const market = getMarket(inputs.marketId);
  const exempt = isExempt(inputs.structure);
  const taxPct = exempt ? 0 : inputs.employerTaxPct;
  const ptoPct = exempt ? 0 : inputs.ptoPct;
  const holidayPct = exempt ? 0 : inputs.holidayPct;
  const vmsUsd = inputs.billRateUsd * pct(inputs.vmsPct);
  const rebateUsd = inputs.billRateUsd * pct(inputs.rebatePct);
  const billableHours = billableHoursPerYear(market);
  const kitPerHourUsd = inputs.kitEnabled ? inputs.kitMonthlyUsd / (billableHours / 12) : 0;

  return {
    market,
    fx: inputs.fxPerUsd,
    exempt,
    taxPct,
    ptoPct,
    holidayPct,
    burdenFactor: 1 + pct(taxPct + ptoPct + holidayPct),
    grossBillUsd: inputs.billRateUsd,
    vmsUsd,
    rebateUsd,
    effectiveBillUsd: inputs.billRateUsd - vmsUsd - rebateUsd,
    billableHours,
    kitPerHourUsd,
    targetMarginUsd: inputs.targetMarginUsd,
  };
}

/** Highest base pay (USD/hr) that still leaves the target margin. Never negative. */
export function solveMaxBaseUsd(ctx: DealContext): number {
  const room = ctx.effectiveBillUsd - ctx.targetMarginUsd - ctx.kitPerHourUsd;
  return room > 0 ? room / ctx.burdenFactor : 0;
}

/** Base pay (USD/hr) at which net margin is exactly zero. */
export function solveBreakEvenBaseUsd(ctx: DealContext): number {
  const room = ctx.effectiveBillUsd - ctx.kitPerHourUsd;
  return room > 0 ? room / ctx.burdenFactor : 0;
}

export function evaluateOffer(ctx: DealContext, baseUsd: number): OfferBreakdown {
  const taxUsd = baseUsd * pct(ctx.taxPct);
  const ptoUsd = baseUsd * pct(ctx.ptoPct);
  const holidayUsd = baseUsd * pct(ctx.holidayPct);
  const allInCostUsd = baseUsd + taxUsd + ptoUsd + holidayUsd + ctx.kitPerHourUsd;
  const marginUsd = ctx.effectiveBillUsd - allInCostUsd;
  return {
    baseUsd,
    taxUsd,
    ptoUsd,
    holidayUsd,
    kitUsd: ctx.kitPerHourUsd,
    allInCostUsd,
    grossBillUsd: ctx.grossBillUsd,
    vmsUsd: ctx.vmsUsd,
    rebateUsd: ctx.rebateUsd,
    effectiveBillUsd: ctx.effectiveBillUsd,
    marginUsd,
    marginPct: ctx.grossBillUsd > 0 ? (marginUsd / ctx.grossBillUsd) * 100 : 0,
  };
}

export function classifyMargin(marginUsd: number, targetUsd: number): MarginHealth {
  if (marginUsd < -EPS) return "underwater";
  if (marginUsd + EPS >= targetUsd) return "optimal";
  return "tight";
}

export interface DealSummary {
  ctx: DealContext;
  /** Recommended max offer in local currency, floored to the cent so the target is always met. */
  recommendedLocal: number;
  breakEvenLocal: number;
  offer: OfferBreakdown;
  health: MarginHealth;
  annualSalaryLocal: number;
  annualSalaryUsd: number;
}

/** Summary of the deal at any local hourly offer (defaults to the recommended maximum). */
export function summarize(inputs: DealInputs, offerLocal?: number): DealSummary {
  const ctx = buildContext(inputs);
  const recommendedLocal = floorCents(solveMaxBaseUsd(ctx) * ctx.fx);
  const rate = offerLocal ?? recommendedLocal;
  const offer = evaluateOffer(ctx, rate / ctx.fx);
  return {
    ctx,
    recommendedLocal,
    breakEvenLocal: solveBreakEvenBaseUsd(ctx) * ctx.fx,
    offer,
    health: classifyMargin(offer.marginUsd, ctx.targetMarginUsd),
    annualSalaryLocal: rate * ctx.market.annualHours,
    annualSalaryUsd: (rate / ctx.fx) * ctx.market.annualHours,
  };
}

/** Counter-offer ladder: -4 to +4 steps around the recommended maximum. */
export function buildLadder(inputs: DealInputs, rungs = 4): LadderStep[] {
  const { ctx, recommendedLocal } = summarize(inputs);
  const step = ctx.market.ladderStep;
  const steps: LadderStep[] = [];
  for (let offset = -rungs; offset <= rungs; offset++) {
    const localRate = recommendedLocal + offset * step;
    if (localRate < 0) continue;
    const o = evaluateOffer(ctx, localRate / ctx.fx);
    steps.push({
      offset,
      localRate,
      marginUsd: o.marginUsd,
      marginPct: o.marginPct,
      health: classifyMargin(o.marginUsd, ctx.targetMarginUsd),
    });
  }
  return steps;
}

/**
 * Reverse calculation: smallest gross client bill rate (USD/hr, rounded up to the cent)
 * that funds a candidate's local hourly pay and still leaves the target margin.
 * Returns null when fees and rebates consume the whole bill rate.
 */
export function requiredBillUsd(inputs: DealInputs, candidateLocal: number): number | null {
  const ctx = buildContext(inputs);
  const denominator = 1 - pct(inputs.vmsPct + inputs.rebatePct);
  if (denominator <= EPS) return null;
  const baseUsd = candidateLocal / ctx.fx;
  const cost = baseUsd * ctx.burdenFactor + ctx.kitPerHourUsd + ctx.targetMarginUsd;
  return ceilCents(cost / denominator);
}
