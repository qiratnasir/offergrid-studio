import { useState } from "react";

interface NumberInputProps {
  id: string;
  label: string;
  value: number;
  onCommit: (value: number) => void;
  min: number;
  max: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  disabled?: boolean;
  widthClass?: string;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/**
 * Text field that commits valid numbers on every keystroke (zero-latency recalculation)
 * while letting the user clear or half-type a value without it snapping back.
 */
export function NumberInput({
  id,
  label,
  value,
  onCommit,
  min,
  max,
  decimals = 2,
  prefix,
  suffix,
  disabled,
  widthClass = "w-28",
}: NumberInputProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? value.toFixed(decimals);

  return (
    <div
      className={`flex items-center gap-1 rounded-md border border-line bg-surface px-2 py-1 text-sm focus-within:border-brand ${
        disabled ? "opacity-60" : ""
      } ${widthClass}`}
    >
      {prefix && <span className="text-muted">{prefix}</span>}
      <input
        id={id}
        aria-label={label}
        type="text"
        inputMode="decimal"
        disabled={disabled}
        value={shown}
        onFocus={(e) => {
          setDraft(String(Number(value.toFixed(decimals))));
          e.currentTarget.select();
        }}
        onChange={(e) => {
          const text = e.target.value;
          setDraft(text);
          const n = parseFloat(text);
          if (Number.isFinite(n)) onCommit(clamp(n, min, max));
        }}
        onBlur={() => setDraft(null)}
        className="num min-w-0 flex-1 bg-transparent text-right text-ink outline-none"
      />
      {suffix && <span className="text-muted">{suffix}</span>}
    </div>
  );
}
