import { ArrowUpRight, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { formatMoney, formatPct } from "../lib/format";
import { STRUCTURE_LABELS, getMarket } from "../lib/marketPresets";
import { summarize } from "../lib/pricingEngine";
import type { DealInputs, Snapshot } from "../lib/types";
import { HealthPill } from "./ui/Badges";

interface ScenarioCompareProps {
  snapshots: Snapshot[];
  onOpen: (inputs: DealInputs) => void;
  onRemove: (id: string) => void;
}

export function ScenarioCompare({ snapshots, onOpen, onRemove }: ScenarioCompareProps) {
  if (snapshots.length === 0) {
    return (
      <section className="rounded-xl border border-dashed border-line bg-surface px-6 py-16 text-center">
        <h2 className="text-base font-semibold">Nothing to compare yet</h2>
        <p className="mx-auto mt-2 max-w-md text-[13px] text-muted">
          Model a role in the Offer Planner, then press <span className="font-semibold text-ink">Save Snapshot</span>. You can keep up to six and
          compare them side by side here.
        </p>
      </section>
    );
  }

  const cols = snapshots.map((s) => {
    const sum = summarize(s.inputs);
    return { snap: s, sum, market: getMarket(s.inputs.marketId) };
  });
  const bestPct = Math.max(...cols.map((c) => c.sum.offer.marginPct));

  type Row = { label: string; cell: (c: (typeof cols)[number]) => ReactNode };
  const rows: Row[] = [
    { label: "Market", cell: (c) => `${c.market.flag} ${c.market.name}` },
    { label: "Structure", cell: (c) => STRUCTURE_LABELS[c.snap.inputs.structure] },
    { label: "Gross bill rate", cell: (c) => `${formatMoney(c.snap.inputs.billRateUsd, "$")}/hr` },
    { label: "Effective bill rate", cell: (c) => `${formatMoney(c.sum.offer.effectiveBillUsd, "$")}/hr` },
    { label: "Max candidate offer", cell: (c) => `${formatMoney(c.sum.recommendedLocal, c.market.symbol)}/hr` },
    { label: "Offer in USD", cell: (c) => `${formatMoney(c.sum.offer.baseUsd, "$")}/hr` },
    { label: "Annual salary (USD)", cell: (c) => formatMoney(c.sum.annualSalaryUsd, "$", 0) },
    { label: "Burden on base", cell: (c) => formatPct(c.sum.ctx.burdenFactor * 100 - 100) },
    { label: "All-in employer cost", cell: (c) => `${formatMoney(c.sum.offer.allInCostUsd, "$")}/hr` },
    { label: "Net margin", cell: (c) => `${formatMoney(c.sum.offer.marginUsd, "$")}/hr` },
    { label: "Margin % of gross", cell: (c) => formatPct(c.sum.offer.marginPct) },
    { label: "Deal health", cell: (c) => <HealthPill health={c.sum.health} /> },
  ];

  return (
    <section aria-labelledby="compare-title" className="rounded-xl border border-line bg-surface">
      <div className="flex items-baseline justify-between gap-2 px-5 pt-5">
        <h2 id="compare-title" className="text-sm font-semibold">
          Side-by-side comparison
        </h2>
        <p className="text-xs text-muted">Best margin % is highlighted</p>
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-[13px]">
          <thead>
            <tr className="border-y border-line bg-subtle align-top">
              <th scope="col" className="w-44 px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted">
                Role
              </th>
              {cols.map((c) => (
                <th key={c.snap.id} scope="col" className="min-w-[150px] px-3 py-3">
                  <span className="block truncate text-[13px] font-semibold">{c.snap.name}</span>
                  <span className="mt-1.5 flex gap-1">
                    <button
                      type="button"
                      onClick={() => onOpen(c.snap.inputs)}
                      className="inline-flex items-center gap-1 rounded border border-line bg-surface px-1.5 py-0.5 text-[11px] font-semibold hover:border-brand"
                    >
                      <ArrowUpRight size={11} aria-hidden /> Open
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemove(c.snap.id)}
                      aria-label={`Delete snapshot ${c.snap.name}`}
                      className="inline-flex items-center rounded border border-line bg-surface px-1.5 py-0.5 text-muted hover:border-rose hover:text-rose-ink"
                    >
                      <Trash2 size={11} aria-hidden />
                    </button>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-b border-line last:border-b-0">
                <th scope="row" className="px-5 py-2.5 text-xs font-medium text-muted">
                  {row.label}
                </th>
                {cols.map((c) => {
                  const best = row.label === "Margin % of gross" && c.sum.offer.marginPct === bestPct && cols.length > 1;
                  return (
                    <td key={c.snap.id} className={`num px-3 py-2.5 ${best ? "bg-brand-soft font-semibold text-brand-ink" : ""}`}>
                      {row.cell(c)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
