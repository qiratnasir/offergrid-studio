import type { ReactNode } from "react";
import { NumberInput } from "./NumberInput";

interface SliderFieldProps {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  disabled?: boolean;
  /** Optional hard limit for typed values; defaults to the slider's own max. */
  typedMax?: number;
  note?: ReactNode;
}

/** A slider and a numeric input bound to the same value. */
export function SliderField({
  id,
  label,
  value,
  onChange,
  min,
  max,
  step,
  decimals = 2,
  prefix,
  suffix,
  disabled,
  typedMax,
  note,
}: SliderFieldProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={`${id}-range`} className="text-[13px] font-medium text-ink">
          {label}
        </label>
        <NumberInput
          id={`${id}-num`}
          label={`${label} value`}
          value={value}
          onCommit={onChange}
          min={min}
          max={typedMax ?? max}
          decimals={decimals}
          prefix={prefix}
          suffix={suffix}
          disabled={disabled}
        />
      </div>
      <input
        id={`${id}-range`}
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {note && <p className="text-xs text-muted">{note}</p>}
    </div>
  );
}
