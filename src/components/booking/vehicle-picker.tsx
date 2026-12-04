"use client";

import Link from "next/link";
import { Briefcase, Check, Users } from "lucide-react";
import { VehicleImageGallery } from "./vehicle-gallery";
import {
  capacityShortfall,
  type Party,
  type VehicleGroupCard,
  type VehicleQuote,
} from "@/lib/booking-steps";
import { formatCurrency, cn } from "@/lib/utils";

/** Quick group-size shortcuts for the charter bus grid — mirrors the four
 * bus tiers (Mini/Mid/Large/Full-Size), lets a rider jump straight to
 * "I have ~20 people" instead of tapping the passenger counter 20 times. */
const GROUP_SIZE_TIERS = [
  { label: "1 - 12", min: 1, max: 12 },
  { label: "13 - 28", min: 13, max: 28 },
  { label: "29 - 35", min: 29, max: 35 },
  { label: "36 - 56", min: 36, max: 56 },
] as const;

/** Classes whose photo must be shown whole rather than cropped to the card. */
const WHOLE_PHOTO_CATEGORIES = new Set(["SPRINTER_VAN"]);

const IMAGE_SIZES = "(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw";

const range = (min: number, max: number) => (min === max ? `${min}` : `${min}-${max}`);

/** A selectable card. Cards that can't carry the party can't be chosen. */
function CardShell({
  selected,
  enabled,
  onSelect,
  label,
  children,
}: {
  selected: boolean;
  enabled: boolean;
  onSelect: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role="radio"
      aria-checked={selected}
      aria-disabled={!enabled}
      aria-label={label}
      tabIndex={enabled ? 0 : -1}
      onClick={() => enabled && onSelect()}
      onKeyDown={(e) => {
        if (enabled && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onSelect();
        }
      }}
      className={cn(
        "relative flex flex-col overflow-hidden rounded-2xl border bg-card text-left shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        enabled
          ? cn("cursor-pointer", selected ? "border-gold ring-2 ring-gold/30" : "hover:border-foreground/30")
          : "cursor-not-allowed opacity-60",
      )}
    >
      {children}
    </div>
  );
}

function SelectedMark() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-gold">
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gold text-gold-foreground">
        <Check className="h-3 w-3" />
      </span>
      Selected
    </span>
  );
}

function CapacityNote({ text }: { text: string }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-background/90 px-3 py-1.5 text-center text-xs font-medium text-amber-700">
      {text}
    </div>
  );
}

export function VehiclePicker({
  isBus,
  groups,
  quotes,
  selectedId,
  onSelect,
  party,
  onPassengers,
  updating,
}: {
  isBus: boolean;
  /** Standard fleet, one card per class. */
  groups: VehicleGroupCard[];
  /** Bus fleet, one card per bus. */
  quotes: VehicleQuote[];
  selectedId: string | null;
  onSelect: (vehicleId: string) => void;
  party: Party;
  onPassengers: (n: number) => void;
  /** Prices are being worked out again for a changed trip. */
  updating: boolean;
}) {
  if (isBus) {
    return (
      <>
        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Group size">
          {GROUP_SIZE_TIERS.map((tier) => {
            const active = party.passengers >= tier.min && party.passengers <= tier.max;
            return (
              <button
                key={tier.label}
                type="button"
                aria-pressed={active}
                onClick={() => onPassengers(tier.max)}
                className={cn(
                  "min-h-11 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                  active ? "border-gold bg-gold text-gold-foreground" : "hover:border-foreground/30",
                )}
              >
                {tier.label}
              </button>
            );
          })}
        </div>

        {quotes.length > 0 && quotes.every((q) => capacityShortfall(q.vehicle, party)) && (
          <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">
            {party.passengers} passengers exceeds our largest bus (Full-Size, up to 56). For larger
            groups,{" "}
            <Link href="/contact" className="font-semibold underline">
              contact us
            </Link>{" "}
            to coordinate multiple vehicles.
          </div>
        )}

        <div
          role="radiogroup"
          aria-label="Bus"
          aria-busy={updating}
          className={cn("grid gap-3 sm:grid-cols-2", updating && "opacity-60")}
        >
          {quotes.map((q) => {
            const isSel = q.vehicle.id === selectedId;
            const shortfall = capacityShortfall(q.vehicle, party);
            return (
              <CardShell
                key={q.vehicle.id}
                label={q.vehicle.name}
                selected={isSel}
                enabled={!shortfall}
                onSelect={() => onSelect(q.vehicle.id)}
              >
                <VehicleImageGallery
                  images={q.vehicle.gallery?.length ? q.vehicle.gallery : [q.vehicle.imageUrl]}
                  alt={q.vehicle.name}
                  sizes={IMAGE_SIZES}
                  className="aspect-[5/2] w-full"
                  overlay={shortfall && <CapacityNote text={shortfall} />}
                />
                <div className="flex flex-1 flex-col px-4 pb-3 pt-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="font-serif text-lg font-semibold">{q.vehicle.name}</div>
                    {isSel && <SelectedMark />}
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{q.vehicle.description}</p>
                  <span className="mt-3 flex items-center gap-1 text-sm text-muted-foreground">
                    <Users className="h-4 w-4" /> Up to {q.vehicle.passengers}
                  </span>
                </div>
              </CardShell>
            );
          })}
        </div>
      </>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="Vehicle"
      aria-busy={updating}
      className={cn("grid gap-3 sm:grid-cols-2", updating && "opacity-60")}
    >
      {groups.map((g) => {
        const isSel = g.memberIds.includes(selectedId ?? "");
        return (
          <CardShell
            key={g.category}
            label={g.label}
            selected={isSel}
            enabled={g.fits}
            onSelect={() => onSelect(g.representativeId)}
          >
            <VehicleImageGallery
              images={g.gallery}
              alt={g.label}
              sizes={IMAGE_SIZES}
              // The van fills its photo top to bottom; cropping cuts its roof and wheels.
              fit={WHOLE_PHOTO_CATEGORIES.has(g.category) ? "contain" : "cover"}
              className="aspect-[5/2] w-full"
              overlay={g.shortfall && <CapacityNote text={g.shortfall} />}
            />
            <div className="flex flex-1 flex-col px-4 pb-3 pt-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-serif text-base font-semibold">{g.label}</div>
                  <div className="line-clamp-1 text-xs text-muted-foreground">{g.description}</div>
                </div>
                {isSel && <SelectedMark />}
              </div>
              {/* Capacity and price share a row, to keep the cards short
                  enough for Continue to show below them on a laptop. */}
              <div className="mt-auto flex items-end justify-between gap-3 pt-2">
                <div className="flex shrink-0 items-center gap-x-3 whitespace-nowrap text-xs text-muted-foreground">
                  <span className="flex items-center gap-1" title="Passengers">
                    <Users className="h-3.5 w-3.5" /> {range(g.passengersMin, g.passengersMax)}
                    <span className="sr-only">passengers</span>
                  </span>
                  <span className="flex items-center gap-1" title="Luggage">
                    <Briefcase className="h-3.5 w-3.5" /> {range(g.luggageMin, g.luggageMax)}
                    <span className="sr-only">bags</span>
                  </span>
                </div>
                <div className="min-w-0 text-right">
                  <div className="font-serif text-lg font-semibold leading-tight">{formatCurrency(g.price)}</div>
                  <div className="whitespace-nowrap text-[11px] text-muted-foreground">Tip not included</div>
                </div>
              </div>
            </div>
          </CardShell>
        );
      })}
    </div>
  );
}
