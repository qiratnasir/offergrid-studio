import { formatMoney } from "./format";
import { STRUCTURE_LABELS, billableHoursPerYear, getMarket } from "./marketPresets";
import type { DealInputs } from "./types";

/**
 * Client-facing quote text. It deliberately leaves out candidate pay, burden and
 * margin: those figures are internal and must never reach the client.
 */
export function buildClientQuote(inputs: DealInputs, roleName?: string): string {
  const market = getMarket(inputs.marketId);
  const hours = billableHoursPerYear(market);
  const annual = inputs.billRateUsd * hours;
  const monthly = annual / 12;
  const lines = [
    "Client Rate Quote",
    roleName?.trim() ? `Role: ${roleName.trim()}` : null,
    `Location: ${market.name}`,
    `Engagement: ${STRUCTURE_LABELS[inputs.structure]}`,
    `Bill rate: ${formatMoney(inputs.billRateUsd, "$")} USD / hour`,
    `Estimated monthly billing: ${formatMoney(monthly, "$", 0)} USD`,
    `Estimated annual billing: ${formatMoney(annual, "$", 0)} USD (${hours.toLocaleString("en-US")} billable hours)`,
    "",
    "Prepared with OfferGrid. Estimate for planning; final terms are set in the contract.",
  ];
  return lines.filter((l): l is string => l !== null).join("\n");
}
