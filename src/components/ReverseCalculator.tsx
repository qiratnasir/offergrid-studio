import { formatMoney, formatPct, formatSigned } from "../lib/format";
import { getMarket } from "../lib/marketPresets";
import type { DealInputs } from "../lib/types";
import { SliderField } from "./ui/SliderField";

interface ReverseCalculatorProps {
  inputs: DealInputs;
  candidateLocal: number;
  onCandidateChange: (value: number) => void;
  requiredBillUsd: number | null;
}

/** Input panel for the Reverse Bill Calculator: candidate's ask in, required client bill rate out. */
export function ReverseCalculator({ inputs, candidateLocal, onCandidateChange, requiredBillUsd }: ReverseCalculatorProps) {
  const market = getMarket(inputs.marketId);
  const sym = market.symbol;
  const sliderMax = Math.round((market.fxPerUsd * 250) / market.ladderStep) * market.ladderStep;
  const gap = requiredBillUsd == null ? null : requiredBillUsd - inputs.billRateUsd;
  const gapPct = gap == null || inputs.billRateUsd <= 0 ? null : (gap / inputs.billRateUsd) * 100;

  return (
    <section aria-labelledby="reverse-title" className="rounded-xl border border-line bg-surface p-5">
      <h2 id="reverse-title" className="text-sm font-semibold">
        What bill rate does this candidate need?
      </h2>
      <p className="mt-1 text-xs text-muted">
        Enter the candidate&apos;s hourly ask in {market.currency}. OfferGrid solves for the lowest client bill rate that keeps your
        ${inputs.targetMarginUsd.toFixed(2)}/hr target margin after burden, fees and equipment.
      </p>

      <div className="mt-5 max-w-xl">
        <SliderField
          id="ask"
          label={`Candidate hourly ask (${market.currency})`}
          prefix={sym}
          value={candidateLocal}
          onChange={onCandidateChange}
          min={0}
          max={sliderMax}
          step={market.ladderStep >= 10 ? market.ladderStep / 2 : 0.5}
          typedMax={sliderMax * 10}
        />
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg bg-subtle p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Required gross bill rate</p>
          <p className="num mt-1 text-2xl font-semibold">
            {requiredBillUsd == null ? "Not solvable" : `${formatMoney(requiredBillUsd, "$")}/hr`}
          </p>
          {requiredBillUsd == null && (
            <p className="mt-1 text-xs text-rose-ink">VMS fee and rebate together consume 100% of the bill rate.</p>
          )}
        </div>
        <div className="rounded-lg bg-subtle p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Versus your current bill rate</p>
          <p className="num mt-1 text-2xl font-semibold">
            {gap == null ? "n/a" : formatSigned(gap, "$")}
            <span className="text-sm font-medium text-muted">/hr</span>
          </p>
          <p className="num mt-1 text-xs text-muted">
            {gap == null || gapPct == null
              ? ""
              : gap <= 0
                ? `Current ${formatMoney(inputs.billRateUsd, "$")}/hr already covers this ask (${formatPct(Math.abs(gapPct))} headroom).`
                : `Client must pay ${formatPct(gapPct)} more than the current ${formatMoney(inputs.billRateUsd, "$")}/hr.`}
          </p>
        </div>
      </div>
    </section>
  );
}
