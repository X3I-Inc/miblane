"use client";

import type { Users } from "lucide-react";

/** A labelled −/+ counter, as used for passengers and luggage. */
export function CounterBox({
  label,
  icon: Icon,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  icon: typeof Users;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="rounded-xl bg-secondary/70 px-3.5 py-2">
      <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
        <Icon className="h-3 w-3" /> {label}
      </div>
      <div className="mt-0.5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, value - 1))}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-background text-base text-muted-foreground shadow-sm hover:text-foreground"
          aria-label={`Decrease ${label}`}
        >
          −
        </button>
        <span className="text-sm font-bold">{value}</span>
        <button
          type="button"
          onClick={() => onChange(Math.min(max, value + 1))}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-background text-base text-muted-foreground shadow-sm hover:text-foreground"
          aria-label={`Increase ${label}`}
        >
          +
        </button>
      </div>
    </div>
  );
}
