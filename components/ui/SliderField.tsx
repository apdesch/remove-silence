"use client";

import {  useState } from "react";

import type { FC, KeyboardEvent } from "react";
import type { StepRange } from "@/lib/clampToStep";

import clampToStep from "@/lib/clampToStep";

type SliderFieldProps = StepRange & {
  id: string;
  label: string;
  unit: string;
  value: number;
  hint?: string;
  onChange: (value: number) => void;
};

// Drawn inside the slider, so a panel's scroll area never clips the ring.
const rangeClassName = "w-full rounded-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset focus-visible:outline-none accent-primary";
const inputClassName = "w-16 rounded-md border border-border bg-background px-1.5 py-0.5 text-right font-mono text-xs tabular-nums text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:py-2";

const formatValue = (value: number, step: number) => {
  return value.toFixed(step < 1 ? 1 : 0);
};

const SliderField: FC<SliderFieldProps> = ({
  id,
  label,
  unit,
  value,
  hint,
  onChange,
  ...range
}) => {
  const [draft, setDraft] = useState<string | null>(null);

  const commit = (next: number) => {
    setDraft(null);
    onChange(clampToStep(next, range));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const direction = { ArrowUp: 1, ArrowDown: -1 }[event.key];
    if (direction) {
      event.preventDefault();
      const steps = event.shiftKey ? 10 : 1;
      return commit(value + direction * steps * range.step);
    }
    if (event.key === "Enter") return commit(Number(draft ?? value));
    if (event.key === "Escape") return setDraft(null);
  };

  const handleBlur = () => {
    if (draft === null) return;
    const typed = Number(draft);
    if (draft.trim() === "" || !Number.isFinite(typed)) return setDraft(null);
    commit(typed);
  };

  return (
    <div className="grid gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={`${id}-number`} className="text-sm text-foreground">
          {label}
        </label>
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <input
            id={`${id}-number`}
            inputMode="decimal"
            value={draft ?? formatValue(value, range.step)}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={handleBlur}
            className={inputClassName}
          />
          {unit}
        </span>
      </div>
      <input
        type="range"
        aria-label={label}
        min={range.minimum}
        max={range.maximum}
        step={range.step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className={rangeClassName}
      />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
};

export default SliderField;
