"use client";

import { Baby, DollarSign, LuggageIcon, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

/** The paid extras a customer adds to a ride. They reprice the signed quote. */
export interface TripExtras {
  /** In-terminal meet & greet, offered on airport rides. */
  meetAndGreet: boolean;
  /** Shown to customers as "Meet & Greet". */
  luggageAssistance: boolean;
  travelingWithChild: boolean;
  boosterSeatCount: number;
  infantSeatCount: number;
}

function Toggle({
  checked,
  label,
  onClick,
}: {
  checked: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "relative h-6 w-11 shrink-0 rounded-full transition-colors before:absolute before:-inset-2.5",
        checked ? "bg-gold" : "bg-muted",
      )}
    >
      <span
        className={cn(
          "absolute left-0 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform",
          checked ? "translate-x-[22px]" : "translate-x-0.5",
        )}
      />
    </button>
  );
}

export function TripExtrasPanel({
  extras,
  onChange,
  offerInTerminal,
}: {
  extras: TripExtras;
  onChange: (patch: Partial<TripExtras>) => void;
  /** Airport rides can add the in-terminal meet & greet. */
  offerInTerminal: boolean;
}) {
  return (
    <div className="space-y-3">
      {offerInTerminal && (
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={extras.meetAndGreet}
            onChange={(e) =>
              // Both options read as Meet & Greet, so only one can be charged.
              onChange({
                meetAndGreet: e.target.checked,
                luggageAssistance: e.target.checked ? false : extras.luggageAssistance,
              })
            }
            className="h-5 w-5 shrink-0 accent-[hsl(var(--gold))]"
          />
          Add in-terminal meet &amp; greet
        </label>
      )}

      <div className="space-y-3 rounded-xl border p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold/10 text-gold">
              <LuggageIcon className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-medium">Meet &amp; Greet</p>
              <p className="flex items-center gap-0.5 text-xs text-muted-foreground">
                <DollarSign className="h-3 w-3" />40
              </p>
            </div>
          </div>
          <Toggle
            checked={extras.luggageAssistance}
            label="Meet & Greet"
            onClick={() =>
              onChange({
                luggageAssistance: !extras.luggageAssistance,
                meetAndGreet: extras.luggageAssistance ? extras.meetAndGreet : false,
              })
            }
          />
        </div>

        <div className="border-t" />

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold/10 text-gold">
              <Baby className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-medium">Child seat</p>
              <p className="flex items-center gap-0.5 text-xs text-muted-foreground">
                <DollarSign className="h-3 w-3" />40
              </p>
            </div>
          </div>
          <Toggle
            checked={extras.travelingWithChild}
            label="Child seat"
            onClick={() => onChange({ travelingWithChild: !extras.travelingWithChild })}
          />
        </div>

        {extras.travelingWithChild && (
          <div className="space-y-2 pt-1">
            {(
              [
                { key: "boosterSeatCount" as const, label: "Youth booster seat" },
                { key: "infantSeatCount" as const, label: "Infant and child safety seat" },
              ]
            ).map(({ key, label }) => (
              <div key={key} className="flex items-center justify-between gap-3 sm:pl-12">
                <p className="text-sm text-muted-foreground">{label}</p>
                <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => onChange({ [key]: Math.max(0, extras[key] - 1) })}
                    disabled={extras[key] === 0}
                    aria-label={`Fewer: ${label}`}
                    className="flex h-11 w-11 items-center justify-center rounded-full border disabled:opacity-40 sm:h-8 sm:w-8"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-4 text-center text-sm">{extras[key]}</span>
                  <button
                    type="button"
                    onClick={() => onChange({ [key]: Math.min(10, extras[key] + 1) })}
                    aria-label={`More: ${label}`}
                    className="flex h-11 w-11 items-center justify-center rounded-full border sm:h-8 sm:w-8"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
