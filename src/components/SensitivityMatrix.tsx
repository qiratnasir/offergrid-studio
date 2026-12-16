import { RotateCcw } from "lucide-react";
import { formatMoney, formatPct, formatSigned } from "../lib/format";
import type { DealSummary } from "../lib/pricingEngine";
import type { LadderStep, MarginHealth } from "../lib/types";
import { HealthPill } from "./ui/Badges";

interface SensitivityMatrixProps {
  ladder: LadderStep[];
  selectedOffset: number;
  onSelect: (offset: number) => void;
  max: DealSummary;
  preview: DealSummary;
}

const STEP_STYLE: Record<MarginHealth, string> = {
  optimal: "border-brand/50 bg-brand-soft",
  tight: "border-amber/50 bg-amber-soft",
  underwater: "border-rose/50 bg-rose-soft",
};

const MARGIN_TEXT: Record<MarginHealth, string> = {
  optimal: "text-brand-ink",
  tight: "text-amber-ink",
  underwater: "text-rose-ink",
};

export function SensitivityMatrix({ ladder, selectedOffset, onSelect, max, preview }: SensitivityMatrixProps) {
  const sym = max.ctx.market.symbol;
  const step = max.ctx.market.ladderStep;
  const breakEven = max.breakEvenLocal;
  const aboveMax = breakEven - max.recommendedLocal;
  const firstUnder = ladder.find((s) => s.localRate > breakEven);
  const selected = ladder.find((s) => s.offset === selectedOffset);

  return (
    <section aria-labelledby="ladder-title" className="rounded-xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="ladder-title" className="text-sm font-semibold">
          Counter-offer negotiation ladder
        </h2>
        <p className="num text-xs text-muted">
          Steps of {formatMoney(step, sym, 0)}/hr around the recommended max
        </p>
      </div>

      <div role="group" aria-label="Counter-offer rates" className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-2">
        {ladder.map((s) => {
          const active = s.offset === selectedOffset;
          const isBreakEvenZone = firstUnder?.offset === s.offset;
          return (
            <div key={s.offset} className="flex shrink-0 items-stretch gap-2">
              {isBreakEvenZone && (
                <div className="flex w-14 flex-col items-center justify-center border-l-2 border-dashed border-rose px-1 text-center">
                  <span className="text-[10px] font-bold uppercase leading-tight text-rose-ink">Break-even</span>
                  <span className="num text-[10px] text-muted">{formatMoney(breakEven, sym, 0)}</span>
                </div>
              )}
              <button
                type="button"
                aria-pressed={active}
                onClick={() => onSelect(s.offset)}
                className={`w-[104px] rounded-lg border p-2.5 text-left transition-shadow ${STEP_STYLE[s.health]} ${
                  active ? "ring-2 ring-ink ring-offset-2 ring-offset-surface" : "hover:shadow-md"
                }`}
              >
                <span className="num block text-[11px] font-semibold text-muted">
                  {s.offset === 0 ? "Max" : s.offset > 0 ? `+${s.offset}` : `−${Math.abs(s.offset)}`}
                </span>
                <span className="num mt-0.5 block text-[15px] font-semibold text-ink">
                  {formatMoney(s.localRate, sym, step >= 10 ? 0 : 2)}
                </span>
                <span className={`num mt-1 block text-[11px] font-semibold ${MARGIN_TEXT[s.health]}`}>
                  {formatMoney(s.marginUsd, "$")}/hr
                </span>
                <span className="num block text-[11px] text-muted">{formatPct(s.marginPct)}</span>
              </button>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-subtle px-4 py-3">
        <div className="min-w-0 text-[13px]">
          <p className="num font-semibold">
            Previewing {formatMoney(preview.offer.baseUsd * preview.ctx.fx, sym)}/hr
            {selected && selected.offset !== 0 && (
              <span className="ml-2 font-medium text-muted">
                ({formatSigned(selected.localRate - max.recommendedLocal, sym)} vs max)
              </span>
            )}
          </p>
          <p className="num mt-0.5 text-xs text-muted">
            Margin {formatMoney(preview.offer.marginUsd, "$")}/hr · {formatPct(preview.offer.marginPct)} · break-even{" "}
            <span className="font-semibold text-ink">{formatMoney(breakEven, sym)}/hr</span>
            {aboveMax > 0 && <> ({formatMoney(aboveMax, sym)} above max)</>}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <HealthPill health={preview.health} />
          {selectedOffset !== 0 && (
            <button
              type="button"
              onClick={() => onSelect(0)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-ink"
            >
              <RotateCcw size={12} aria-hidden /> Back to max
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
