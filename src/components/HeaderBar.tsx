import { Bookmark, ChevronDown, Copy, Moon, Sun } from "lucide-react";
import { MARKETS } from "../lib/marketPresets";
import type { MarketId, ViewId } from "../lib/types";

const VIEWS: { id: ViewId; label: string }[] = [
  { id: "planner", label: "Offer Planner" },
  { id: "reverse", label: "Reverse Bill Calculator" },
  { id: "compare", label: "Scenario Compare" },
];

interface HeaderBarProps {
  marketId: MarketId;
  onMarketChange: (id: MarketId) => void;
  view: ViewId;
  onViewChange: (view: ViewId) => void;
  onCopyQuote: () => void;
  onSaveSnapshot: () => void;
  snapshotCount: number;
  theme: "light" | "dark";
  onToggleTheme: () => void;
}

function BrandMark() {
  return (
    <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" className="fill-brand" />
      <rect x="7" y="7" width="8" height="8" rx="2" fill="#fff" />
      <rect x="17" y="7" width="8" height="8" rx="2" fill="#fff" fillOpacity=".55" />
      <rect x="7" y="17" width="8" height="8" rx="2" fill="#fff" fillOpacity=".55" />
      <rect x="17" y="17" width="8" height="8" rx="2" fill="#fff" />
    </svg>
  );
}

function ViewSwitcher({ view, onViewChange, className = "" }: Pick<HeaderBarProps, "view" | "onViewChange"> & { className?: string }) {
  return (
    <div role="tablist" aria-label="Workspace view" className={`rounded-lg border border-line bg-subtle p-0.5 ${className}`}>
      {VIEWS.map((v) => (
        <button
          key={v.id}
          type="button"
          role="tab"
          aria-selected={view === v.id}
          onClick={() => onViewChange(v.id)}
          className={`whitespace-nowrap rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${
            view === v.id ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"
          }`}
        >
          {v.label}
        </button>
      ))}
    </div>
  );
}

export function HeaderBar(props: HeaderBarProps) {
  const { marketId, onMarketChange, view, onViewChange, onCopyQuote, onSaveSnapshot, snapshotCount, theme, onToggleTheme } = props;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-3 px-4">
        <div className="flex min-w-0 items-center gap-3">
          <BrandMark />
          <span className="hidden text-[15px] font-semibold tracking-tight sm:block">OfferGrid</span>
          <div className="relative">
            <label htmlFor="market" className="sr-only">
              Market and currency
            </label>
            <select
              id="market"
              value={marketId}
              onChange={(e) => onMarketChange(e.target.value as MarketId)}
              className="max-w-[180px] appearance-none truncate rounded-full border border-line bg-subtle py-1.5 pl-3 pr-8 text-[13px] font-medium text-ink hover:border-brand sm:max-w-none"
            >
              {MARKETS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.flag} {m.name} · {m.currency} {m.symbol}
                </option>
              ))}
            </select>
            <ChevronDown size={14} aria-hidden className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted" />
          </div>
        </div>

        <ViewSwitcher view={view} onViewChange={onViewChange} className="hidden md:inline-flex" />

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCopyQuote}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-ink px-3 py-1.5 text-[13px] font-semibold text-on-brand hover:opacity-90"
            aria-label="Copy client quote"
          >
            <Copy size={15} aria-hidden />
            <span className="hidden lg:inline">Copy Client Quote</span>
          </button>
          <button
            type="button"
            onClick={onSaveSnapshot}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-[13px] font-semibold hover:border-brand"
            aria-label="Save snapshot"
          >
            <Bookmark size={15} aria-hidden />
            <span className="hidden lg:inline">Save Snapshot</span>
            <span className="num hidden rounded bg-subtle px-1.5 text-[11px] text-muted sm:inline">{snapshotCount}/6</span>
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            className="rounded-lg border border-line p-2 hover:border-brand"
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            {theme === "dark" ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />}
          </button>
        </div>
      </div>
      <div className="flex justify-center overflow-x-auto border-t border-line px-4 py-2 md:hidden">
        <ViewSwitcher view={view} onViewChange={onViewChange} className="inline-flex" />
      </div>
    </header>
  );
}
