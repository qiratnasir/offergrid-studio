import { X } from "lucide-react";
import { formatMoney } from "../lib/format";
import { MAX_SNAPSHOTS } from "../lib/storage";
import { getMarket } from "../lib/marketPresets";
import { summarize } from "../lib/pricingEngine";
import type { DealInputs, Snapshot } from "../lib/types";

interface SnapshotTrayProps {
  snapshots: Snapshot[];
  onLoad: (inputs: DealInputs) => void;
  onRemove: (id: string) => void;
  onCompare: () => void;
}

/** Compact strip of saved role snapshots shown under the planner. */
export function SnapshotTray({ snapshots, onLoad, onRemove, onCompare }: SnapshotTrayProps) {
  return (
    <section aria-labelledby="tray-title" className="rounded-xl border border-line bg-surface p-5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="tray-title" className="text-sm font-semibold">
          Saved scenarios <span className="num ml-1 text-xs font-medium text-muted">{`${snapshots.length}/${MAX_SNAPSHOTS}`}</span>
        </h2>
        {snapshots.length >= 2 && (
          <button type="button" onClick={onCompare} className="text-xs font-semibold text-brand-ink hover:underline">
            Compare side by side
          </button>
        )}
      </div>

      {snapshots.length === 0 ? (
        <p className="mt-3 text-[13px] text-muted">
          No snapshots yet. Use <span className="font-semibold text-ink">Save Snapshot</span> to keep a role and compare it with others.
        </p>
      ) : (
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {snapshots.map((s) => {
            const sum = summarize(s.inputs);
            const market = getMarket(s.inputs.marketId);
            return (
              <li key={s.id} className="relative">
                <button
                  type="button"
                  onClick={() => onLoad(s.inputs)}
                  className="w-full rounded-lg border border-line bg-subtle px-3 py-2.5 pr-9 text-left hover:border-brand"
                >
                  <span className="block truncate text-[13px] font-semibold">{s.name}</span>
                  <span className="num block truncate text-xs text-muted">
                    {market.flag} {formatMoney(sum.recommendedLocal, market.symbol)}/hr · {formatMoney(sum.offer.marginUsd, "$")}/hr margin
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onRemove(s.id)}
                  aria-label={`Delete snapshot ${s.name}`}
                  className="absolute right-1.5 top-1.5 rounded p-1 text-muted hover:bg-surface hover:text-rose-ink"
                >
                  <X size={14} aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
