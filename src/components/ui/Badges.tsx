import { AlertTriangle, CheckCircle2, ShieldOff, XOctagon } from "lucide-react";
import type { MarginHealth } from "../../lib/types";

const HEALTH = {
  optimal: {
    label: "Optimal",
    Icon: CheckCircle2,
    cls: "bg-brand-soft text-brand-ink border-brand/40",
  },
  tight: {
    label: "Tight",
    Icon: AlertTriangle,
    cls: "bg-amber-soft text-amber-ink border-amber/40",
  },
  underwater: {
    label: "Underwater",
    Icon: XOctagon,
    cls: "bg-rose-soft text-rose-ink border-rose/40",
  },
} as const;

/** Status pill: colour is always paired with an icon and a word. */
export function HealthPill({ health }: { health: MarginHealth }) {
  const { label, Icon, cls } = HEALTH[health];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${cls}`}>
      <Icon size={12} aria-hidden />
      {label}
    </span>
  );
}

export function ExemptBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-line bg-subtle px-2 py-0.5 text-[11px] font-semibold text-muted">
      <ShieldOff size={11} aria-hidden />
      Exempt — Independent Contract
    </span>
  );
}
