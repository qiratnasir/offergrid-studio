import { RotateCcw } from "lucide-react";
import { STRUCTURE_LABELS, getMarket } from "../lib/marketPresets";
import { isExempt } from "../lib/pricingEngine";
import type { ContractStructure, DealInputs } from "../lib/types";
import { ExemptBadge } from "./ui/Badges";
import { NumberInput } from "./ui/NumberInput";
import { Section } from "./ui/Section";
import { SliderField } from "./ui/SliderField";

interface ControlDrawerProps {
  inputs: DealInputs;
  onChange: (patch: Partial<DealInputs>) => void;
  onStructureChange: (structure: ContractStructure) => void;
  onReset: () => void;
  /** Reverse view: the bill rate is an output, so its control is read-only. */
  billLocked?: boolean;
}

const STRUCTURES: ContractStructure[] = ["eor", "b2b", "1099"];

export function ControlDrawer({ inputs, onChange, onStructureChange, onReset, billLocked }: ControlDrawerProps) {
  const market = getMarket(inputs.marketId);
  const exempt = isExempt(inputs.structure);
  const fxMin = Math.max(0.0001, market.fxPerUsd * 0.7);
  const fxMax = market.fxPerUsd * 1.3;
  const fxDecimals = market.fxPerUsd >= 10 ? 2 : 4;

  return (
    <aside
      aria-label="Deal controls"
      className="w-full shrink-0 overflow-hidden rounded-xl border border-line bg-surface lg:sticky lg:top-[176px] lg:max-h-[calc(100vh-192px)] lg:w-[360px] lg:overflow-y-auto"
    >
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <p className="text-sm font-semibold">Controls</p>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-ink"
        >
          <RotateCcw size={12} aria-hidden /> Reset deal
        </button>
      </div>

      <Section title="Deal & FX Setup">
        <div>
          <p id="structure-label" className="mb-1.5 text-[13px] font-medium">
            Contract structure
          </p>
          <div role="radiogroup" aria-labelledby="structure-label" className="grid grid-cols-3 gap-1 rounded-lg bg-subtle p-1">
            {STRUCTURES.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={inputs.structure === s}
                onClick={() => onStructureChange(s)}
                className={`rounded-md px-2 py-1.5 text-xs font-semibold transition-colors ${
                  inputs.structure === s ? "bg-surface text-brand-ink shadow-sm" : "text-muted hover:text-ink"
                }`}
              >
                {STRUCTURE_LABELS[s]}
              </button>
            ))}
          </div>
        </div>

        <SliderField
          id="bill"
          label="Client bill rate (USD/hr)"
          prefix="$"
          value={inputs.billRateUsd}
          onChange={(billRateUsd) => onChange({ billRateUsd })}
          min={10}
          max={300}
          step={0.5}
          typedMax={1000}
          disabled={billLocked}
          note={billLocked ? "Solved from the candidate's ask in the Reverse Bill Calculator" : undefined}
        />
        <SliderField
          id="margin"
          label="Target net margin (USD/hr)"
          prefix="$"
          value={inputs.targetMarginUsd}
          onChange={(targetMarginUsd) => onChange({ targetMarginUsd })}
          min={0}
          max={80}
          step={0.5}
          typedMax={500}
        />
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="fx-range" className="text-[13px] font-medium">
              FX rate ({market.currency} per $1)
            </label>
            <NumberInput
              id="fx-num"
              label="FX rate value"
              value={inputs.fxPerUsd}
              onCommit={(fxPerUsd) => onChange({ fxPerUsd })}
              min={0.0001}
              max={100000}
              decimals={fxDecimals}
            />
          </div>
          <input
            id="fx-range"
            type="range"
            min={fxMin}
            max={fxMax}
            step={market.fxPerUsd >= 10 ? 0.05 : 0.0025}
            value={Math.min(fxMax, Math.max(fxMin, inputs.fxPerUsd))}
            onChange={(e) => onChange({ fxPerUsd: Number(e.target.value) })}
          />
          <p className="flex items-center justify-between text-xs text-muted">
            <span>Indicative default {market.fxPerUsd}. Override with your live rate.</span>
            {inputs.fxPerUsd !== market.fxPerUsd && (
              <button type="button" className="font-semibold text-brand-ink" onClick={() => onChange({ fxPerUsd: market.fxPerUsd })}>
                Reset
              </button>
            )}
          </p>
        </div>
      </Section>

      <Section title="Statutory Burden & Leave">
        {exempt && <ExemptBadge />}
        <SliderField
          id="tax"
          label={`Employer social security / tax`}
          suffix="%"
          value={exempt ? 0 : inputs.employerTaxPct}
          onChange={(employerTaxPct) => onChange({ employerTaxPct })}
          min={0}
          max={60}
          step={0.1}
          decimals={1}
          disabled={exempt}
          note={exempt ? undefined : market.taxNote}
        />
        <SliderField
          id="pto"
          label="PTO accrual"
          suffix="%"
          value={exempt ? 0 : inputs.ptoPct}
          onChange={(ptoPct) => onChange({ ptoPct })}
          min={0}
          max={40}
          step={0.1}
          decimals={1}
          disabled={exempt}
          note={exempt ? undefined : `${market.ptoDays} days a year, as a share of billable time`}
        />
        <SliderField
          id="holiday"
          label="Public holidays"
          suffix="%"
          value={exempt ? 0 : inputs.holidayPct}
          onChange={(holidayPct) => onChange({ holidayPct })}
          min={0}
          max={20}
          step={0.1}
          decimals={1}
          disabled={exempt}
          note={exempt ? undefined : `${market.holidayDays} public holidays a year`}
        />
      </Section>

      <Section title="Commercial Fees & Equipment">
        <SliderField
          id="rebate"
          label="Client rebate"
          suffix="%"
          value={inputs.rebatePct}
          onChange={(rebatePct) => onChange({ rebatePct })}
          min={0}
          max={15}
          step={0.1}
          decimals={1}
        />
        <SliderField
          id="vms"
          label="VMS / MSP fee"
          suffix="%"
          value={inputs.vmsPct}
          onChange={(vmsPct) => onChange({ vmsPct })}
          min={0}
          max={15}
          step={0.1}
          decimals={1}
        />
        <div className="space-y-3">
          <label className="flex cursor-pointer items-center justify-between gap-3 text-[13px] font-medium">
            Monthly laptop &amp; IT provisioning
            <input
              type="checkbox"
              role="switch"
              checked={inputs.kitEnabled}
              onChange={(e) => onChange({ kitEnabled: e.target.checked })}
              className="h-4 w-4 accent-brand"
            />
          </label>
          {inputs.kitEnabled && (
            <SliderField
              id="kit"
              label="Cost per month (USD)"
              prefix="$"
              value={inputs.kitMonthlyUsd}
              onChange={(kitMonthlyUsd) => onChange({ kitMonthlyUsd })}
              min={0}
              max={500}
              step={5}
              decimals={0}
              typedMax={5000}
              note="Amortized over monthly billable hours"
            />
          )}
        </div>
      </Section>
    </aside>
  );
}
