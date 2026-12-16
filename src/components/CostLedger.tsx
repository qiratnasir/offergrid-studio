import { formatMoney, formatPct } from "../lib/format";
import type { DealContext } from "../lib/pricingEngine";
import type { DealInputs, OfferBreakdown } from "../lib/types";

interface CostLedgerProps {
  inputs: DealInputs;
  ctx: DealContext;
  offer: OfferBreakdown;
}

interface Row {
  label: string;
  basis: string;
  usd: number;
  tone?: "total" | "margin" | "deduction";
}

export function CostLedger({ inputs, ctx, offer }: CostLedgerProps) {
  const sym = ctx.market.symbol;
  const exemptNote = "Exempt (independent contract)";

  const rows: Row[] = [
    { label: "Gross client bill rate", basis: "Contracted rate", usd: offer.grossBillUsd, tone: "total" },
    { label: "VMS / MSP fee", basis: `Bill × ${formatPct(inputs.vmsPct)} fee`, usd: -offer.vmsUsd, tone: "deduction" },
    { label: "Client rebate", basis: `Bill × ${formatPct(inputs.rebatePct)} rebate`, usd: -offer.rebateUsd, tone: "deduction" },
    { label: "Effective bill rate", basis: "Gross − VMS − rebate", usd: offer.effectiveBillUsd, tone: "total" },
    { label: "Candidate base pay", basis: "Offer being modeled", usd: -offer.baseUsd },
    {
      label: "Employer statutory tax",
      basis: ctx.exempt ? exemptNote : `Base × ${formatPct(ctx.taxPct)} ${ctx.market.taxLabel}`,
      usd: -offer.taxUsd,
    },
    {
      label: "PTO accrual",
      basis: ctx.exempt ? exemptNote : `Base × ${formatPct(ctx.ptoPct)} PTO accrual`,
      usd: -offer.ptoUsd,
    },
    {
      label: "Public holiday reserve",
      basis: ctx.exempt ? exemptNote : `Base × ${formatPct(ctx.holidayPct)} holiday reserve`,
      usd: -offer.holidayUsd,
    },
    {
      label: "Laptop & IT provisioning",
      basis: inputs.kitEnabled
        ? `$${inputs.kitMonthlyUsd.toLocaleString("en-US")}/mo ÷ ${(ctx.billableHours / 12).toFixed(1)} hrs`
        : "Not provisioned",
      usd: -offer.kitUsd,
    },
    { label: "All-in employer cost", basis: "Base + tax + leave + kit", usd: offer.allInCostUsd, tone: "total" },
    { label: "Net deal margin", basis: "Effective bill − all-in cost", usd: offer.marginUsd, tone: "margin" },
  ];

  return (
    <section aria-labelledby="ledger-title" className="rounded-xl border border-line bg-surface">
      <div className="flex items-baseline justify-between gap-2 px-5 pt-5">
        <h2 id="ledger-title" className="text-sm font-semibold">
          Unit economics audit ledger
        </h2>
        <p className="text-xs text-muted">Per billable hour</p>
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-[13px]">
          <thead>
            <tr className="border-y border-line bg-subtle text-[11px] uppercase tracking-wider text-muted">
              <th scope="col" className="px-5 py-2 font-semibold">Line item</th>
              <th scope="col" className="px-3 py-2 font-semibold">Basis</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">{ctx.market.currency} / hr</th>
              <th scope="col" className="px-5 py-2 text-right font-semibold">USD / hr</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const isTotal = r.tone === "total" || r.tone === "margin";
              const negMargin = r.tone === "margin" && r.usd < 0;
              return (
                <tr
                  key={r.label}
                  className={`border-b border-line last:border-b-0 ${isTotal ? "bg-subtle/60 font-semibold" : ""}`}
                >
                  <th scope="row" className="px-5 py-2.5 font-medium">{r.label}</th>
                  <td className="num px-3 py-2.5 text-xs text-muted">{r.basis}</td>
                  <td className={`num px-3 py-2.5 text-right ${negMargin ? "text-rose-ink" : ""}`}>
                    {formatMoney(r.usd * ctx.fx, sym)}
                  </td>
                  <td className={`num px-5 py-2.5 text-right ${negMargin ? "text-rose-ink" : ""}`}>
                    {formatMoney(r.usd, "$")}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
