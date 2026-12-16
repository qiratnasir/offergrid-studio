import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

interface SectionProps {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

/** Collapsible control group for the left drawer. */
export function Section({ title, defaultOpen = true, children }: SectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <section className="border-b border-line last:border-b-0">
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((o) => !o)}
          className="flex w-full items-center justify-between px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-muted hover:text-ink"
        >
          {title}
          <ChevronDown size={16} aria-hidden className={`transition-transform ${open ? "" : "-rotate-90"}`} />
        </button>
      </h2>
      <div id={panelId} hidden={!open} className="space-y-5 px-5 pb-5">
        {children}
      </div>
    </section>
  );
}
