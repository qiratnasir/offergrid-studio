import { formatMoney, formatPct } from "../lib/format";
import type { OfferBreakdown } from "../lib/types";

interface AllocationBarProps {
  offer: OfferBreakdown;
}

interface Segment {
  key: string;
  label: string;
  usd: number;
  barClass: string;
}

/** Where every $1 of the client bill rate goes. Horizontal bar by design: no pie or donut. */
export function AllocationBar({ offer }: AllocationBarProps) {
  const underwater = offer.marginUsd < 0;
  const burdenUsd = offer.taxUsd + offer.ptoUsd + offer.holidayUsd + offer.kitUsd;
  const segments: Segment[] = [
    { key: "pay", label: "Candidate base pay", usd: offer.baseUsd, barClass: "bg-brand" },
    { key: "burden", label: "Statutory burden & kit", usd: burdenUsd, barClass: "bg-amber" },
    { key: "fees", label: "VMS & rebate", usd: offer.vmsUsd + offer.rebateUsd, barClass: "bg-fee" },
    {
      key: "margin",
      label: underwater ? "Net margin (negative)" : "Net margin",
      usd: Math.max(offer.marginUsd, 0),
      barClass: "bg-blue",
    },
  ];

  const gross = offer.grossBillUsd;
  const shownTotal = segments.reduce((sum, s) => sum + s.usd, 0);
  const perDollar = (usd: number) => (gross > 0 ? usd / gross : 0);

  return (
    <section aria-labelledby="alloc-title" className="rounded-xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="alloc-title" className="text-sm font-semibold">
          Bill-rate dollar allocation
        </h2>
        <p className="num text-xs text-muted">Every $1.00 billed · gross {formatMoney(gross, "$")}/hr</p>
      </div>

      <div
        className="mt-4 flex h-9 w-full gap-0.5 overflow-hidden rounded-lg bg-subtle"
        role="img"
        aria-label={segments.map((s) => `${s.label} ${formatPct(perDollar(s.usd) * 100)}`).join(", ")}
      >
        {segments.map(
          (s) =>
            s.usd > 0 && (
              <div
                key={s.key}
                className={`${s.barClass} flex items-center justify-center transition-[flex-grow] duration-300`}
                style={{ flexGrow: s.usd / (shownTotal || 1), flexBasis: 0 }}
              >
                {perDollar(s.usd) >= 0.09 && (
                  <span className="num text-[11px] font-semibold text-white">{formatPct(perDollar(s.usd) * 100, 0)}</span>
                )}
              </div>
            ),
        )}
      </div>

      {underwater && (
        <p className="mt-3 rounded-md border border-rose/40 bg-rose-soft px-3 py-2 text-xs font-medium text-rose-ink">
          This offer loses {formatMoney(-offer.marginUsd, "$")} on every billed hour. Costs exceed the effective bill rate.
        </p>
      )}

      <dl className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {segments.map((s) => (
          <div
            key={s.key}
            className="flex flex-col items-start gap-1 rounded-lg bg-subtle px-3 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
          >
            <dt className="flex min-w-0 items-center gap-2 text-xs font-medium">
              <span className={`h-2.5 w-2.5 shrink-0 rounded-sm ${s.barClass}`} aria-hidden />
              <span className="truncate">{s.label}</span>
            </dt>
            <dd className="num whitespace-nowrap text-right text-xs">
              <span className="font-semibold">{formatMoney(perDollar(s.usd), "$")}</span>
              <span className="text-muted"> · {formatPct(perDollar(s.usd) * 100)} · {formatMoney(s.usd, "$")}/hr</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
