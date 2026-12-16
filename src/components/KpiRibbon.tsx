import type { ReactNode } from "react";
import { formatMoney, formatPct } from "../lib/format";
import type { DealSummary } from "../lib/pricingEngine";
import { HealthPill } from "./ui/Badges";

interface KpiRibbonProps {
  /** Deal at the recommended maximum offer. */
  max: DealSummary;
  /** Deal at the offer currently being previewed (equals `max` unless a counter-offer is selected). */
  preview: DealSummary;
  mode: "planner" | "reverse";
  /** Reverse view only: the bill rate that funds the candidate's ask. */
  requiredBillUsd?: number | null;
  /** Shown under the max offer while a counter-offer is being previewed. */
  previewNote?: string;
}

function Tile({ label, children, sub }: { label: string; children: ReactNode; sub: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col justify-center bg-surface px-4 py-3 lg:h-[104px]">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{label}</p>
      <div className="num mt-1 truncate text-2xl font-semibold leading-tight text-ink">{children}</div>
      <p className="num mt-0.5 truncate text-xs text-muted">{sub}</p>
    </div>
  );
}

const Unit = () => <span className="text-sm font-medium text-muted">/hr</span>;

export function KpiRibbon({ max, preview, mode, requiredBillUsd, previewNote }: KpiRibbonProps) {
  const { ctx, offer } = preview;
  const sym = ctx.market.symbol;
  const feesUsd = offer.vmsUsd + offer.rebateUsd;

  return (
    <div className="border-b border-line bg-line lg:sticky lg:top-14 lg:z-30">
      <div className="mx-auto grid max-w-[1600px] grid-cols-2 gap-px lg:grid-cols-4">
        {mode === "planner" ? (
          <Tile
            label="Max Candidate Offer"
            sub={
              previewNote ??
              `${formatMoney(max.annualSalaryLocal, sym, 0)}/yr · ${formatMoney(max.annualSalaryUsd, "$", 0)} USD`
            }
          >
            {formatMoney(max.recommendedLocal, sym)}
            <Unit />
          </Tile>
        ) : (
          <Tile
            label="Required Bill Rate"
            sub={
              requiredBillUsd == null
                ? "Fees leave nothing to bill"
                : `for ${formatMoney(preview.annualSalaryLocal, sym, 0)}/yr candidate pay`
            }
          >
            {requiredBillUsd == null ? "n/a" : formatMoney(requiredBillUsd, "$")}
            <Unit />
          </Tile>
        )}

        <Tile label="Net Deal Margin" sub={`${formatPct(offer.marginPct)} of gross bill rate`}>
          <span className="inline-flex items-center gap-2">
            {formatMoney(offer.marginUsd, "$")}
            <Unit />
            <HealthPill health={preview.health} />
          </span>
        </Tile>

        <Tile
          label="Effective Bill Rate"
          sub={`after ${formatMoney(feesUsd, "$")} VMS + rebate on ${formatMoney(offer.grossBillUsd, "$")}`}
        >
          {formatMoney(offer.effectiveBillUsd, "$")}
          <Unit />
        </Tile>

        <Tile
          label="All-In Employer Cost"
          sub={`${formatMoney(offer.allInCostUsd * ctx.fx, sym)}/hr local · ×${ctx.burdenFactor.toFixed(2)} burden`}
        >
          {formatMoney(offer.allInCostUsd, "$")}
          <Unit />
        </Tile>
      </div>
    </div>
  );
}
