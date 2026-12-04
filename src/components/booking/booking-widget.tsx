"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Clock,
  Plane,
  Users,
  ArrowUpDown,
} from "lucide-react";
import { MapsProvider, suggestionsWork } from "./maps-loader";
import { AddressAutocomplete, type PlaceValue } from "./address-autocomplete";
import { DateField, TimeField } from "./date-time-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AIRLINES, AIRPORTS } from "@/lib/constants";
import {
  draftToParams,
  emptyDraft,
  type BookingDraft,
  type BookingType,
} from "@/lib/booking-draft";
import { cn } from "@/lib/utils";
import { LOCAL_TIMES_NOTE, fromWallTime, timeZoneName, wallTimeIn } from "@/lib/trip-time";
import {
  joinDT,
  missingTripDetail,
  returnAfterPickupMove,
  splitDT,
  tripTimeError,
} from "@/lib/trip-form";
import { CounterBox } from "./counter-box";
import { usePlaceTimeZone } from "./use-place-time-zone";
import type { LatLngLiteral } from "@/lib/geo-bias";

const TABS: { value: BookingType; label: string }[] = [
  { value: "ONE_WAY", label: "One-way" },
  { value: "ROUND_TRIP", label: "Roundtrip" },
  { value: "HOURLY", label: "Hourly" },
];

export function BookingWidget({
  controlledType,
  onTypeChange,
  controlledVehicleGroup,
  initialDraft,
  near,
  timeZone,
  airportCodes,
  submitLabel = "Search",
}: {
  controlledType?: BookingType;
  onTypeChange?: (t: BookingType) => void;
  controlledVehicleGroup?: BookingDraft["vehicleGroup"];
  initialDraft?: BookingDraft;
  /** A destination page's city, for address suggestions to lean towards. */
  near?: LatLngLiteral;
  /** That city's zone, for "today" until a pickup is picked. */
  timeZone?: string;
  /** The airports the terminal picker offers; all of ours when unset. */
  airportCodes?: readonly string[];
  submitLabel?: string;
} = {}) {
  const router = useRouter();
  const [draft, setDraft] = useState<BookingDraft>(initialDraft ?? emptyDraft());
  const [error, setError] = useState<string | null>(null);
  /** Which address was typed but not picked. */
  const [unpicked, setUnpicked] = useState<"pickup" | "drop-off" | null>(null);
  /** Picked suggestions Google gave no details for. Those may go as typed. */
  const [failedPicks, setFailedPicks] = useState<string[]>([]);
  /** The trip is fixed while suggestions are checked, or an edit would be lost. */
  const [checking, setChecking] = useState(false);
  const [loading, setLoading] = useState(false);

  const set = <K extends keyof BookingDraft>(key: K, val: BookingDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: val }));
  /** Moving the pickup past the return carries the return along with it. */
  const setPickupAt = (pickupAt: string) =>
    setDraft((d) => ({
      ...d,
      pickupAt,
      returnAt: returnAfterPickupMove(d.pickupAt, pickupAt, d.returnAt),
    }));

  // Let the hero service pills drive the active booking type in place.
  useEffect(() => {
    if (controlledType && controlledType !== draft.type) {
      setDraft((d) => ({ ...d, type: controlledType }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controlledType]);

  // Same, for the standard-fleet vs. charter-bus pill.
  useEffect(() => {
    if (controlledVehicleGroup && controlledVehicleGroup !== draft.vehicleGroup) {
      setDraft((d) => ({ ...d, vehicleGroup: controlledVehicleGroup }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controlledVehicleGroup]);

  const setPickup = (p: PlaceValue) => {
    setUnpicked(null);
    if (p.detailsFailed) setFailedPicks((picks) => [...picks, p.address]);
    setDraft((d) => ({ ...d, pickupAddress: p.address, pickupPlaceId: p.placeId, pickupPin: p.pin }));
  };
  const setDropoff = (p: PlaceValue) => {
    setUnpicked(null);
    if (p.detailsFailed) setFailedPicks((picks) => [...picks, p.address]);
    setDraft((d) => ({ ...d, dropoffAddress: p.address, dropoffPlaceId: p.placeId, dropoffPin: p.pin }));
  };

  const swap = () => {
    setUnpicked(null);
    setDraft((d) => ({
      ...d,
      pickupAddress: d.dropoffAddress,
      pickupPlaceId: d.dropoffPlaceId,
      pickupPin: d.dropoffPin,
      dropoffAddress: d.pickupAddress,
      dropoffPlaceId: d.pickupPlaceId,
      dropoffPin: d.pickupPin,
    }));
  };

  const terminalAirports = airportCodes
    ? AIRPORTS.filter((ap) => airportCodes.includes(ap.code))
    : AIRPORTS;

  const isHourly = draft.type === "HOURLY";
  const isAirport = draft.type === "AIRPORT_TRANSFER";
  const isRoundTrip = draft.type === "ROUND_TRIP";

  const pickup = splitDT(draft.pickupAt);
  const ret = splitDT(draft.returnAt);
  const pickupZone = usePlaceTimeZone(draft.pickupPlaceId, draft.pickupAddress);
  const dropoffZone = usePlaceTimeZone(
    isRoundTrip ? draft.dropoffPlaceId : undefined,
    draft.dropoffAddress,
  );

  const submit = async () => {
    setError(null);
    setUnpicked(null);
    const problem =
      missingTripDetail(draft) ??
      tripTimeError(draft, { pickup: pickupZone, dropoff: isRoundTrip ? dropoffZone : undefined });
    if (problem) return setError(problem);

    setLoading(true);
    const toPick = (
      [
        ["pickup", draft.pickupAddress, draft.pickupPlaceId],
        ["drop-off", isHourly ? "" : draft.dropoffAddress, draft.dropoffPlaceId],
      ] as const
    ).filter(([, text, placeId]) => text && !placeId);
    const typedPlaces = toPick.length > 0;

    const notPicked = toPick.find(([, text]) => !failedPicks.includes(text));
    if (notPicked) {
      // Never pick for them: the first suggestion for "OAK" is the city, not the airport.
      setChecking(true);
      const working = await suggestionsWork(notPicked[1]);
      setChecking(false);
      if (working) {
        setLoading(false);
        setUnpicked(notPicked[0]);
        return;
      }
    }
    router.push(`/book?${draftToParams({ ...draft, typedPlaces }).toString()}`);
  };

  const todayAt = (zone?: string) => wallTimeIn(new Date(), zone).slice(0, 10);
  const pickupToday = todayAt(pickupZone ?? timeZone);
  /** "Mountain Standard Time", for the date picked or else today. */
  const zoneName = (wall: string, zone: string) =>
    timeZoneName(fromWallTime(wall, zone) ?? new Date(), zone);
  const pickupZoneName = pickupZone ? zoneName(draft.pickupAt, pickupZone) : undefined;
  const returnZoneName =
    isRoundTrip && dropoffZone ? zoneName(draft.returnAt, dropoffZone) : undefined;

  return (
    <MapsProvider>
      <div className="w-full rounded-2xl border bg-card p-4 shadow-card sm:p-5">
        {/* Tabs — hidden in Airport mode (that mode is chosen via the pill) */}
        {isAirport ? (
          <div className="flex items-center gap-2 border-b pb-2.5 text-[13px] font-semibold text-gold">
            <Plane className="h-4 w-4" /> Airport Transfer
          </div>
        ) : (
          <div className="flex gap-5 border-b">
            {TABS.map((t) => {
              const active = draft.type === t.value;
              return (
                <button
                  key={t.value}
                  type="button"
                  disabled={checking}
                  onClick={() => {
                    set("type", t.value);
                    onTypeChange?.(t.value);
                  }}
                  className={cn(
                    "relative -mb-px pb-2.5 pt-2 text-[13px] font-semibold transition-colors",
                    active ? "text-gold" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-gold" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        <fieldset disabled={checking} className="min-w-0 space-y-2.5 pt-4">
          {/* From / Dropoff grouped with swap */}
          <div className="relative">
            <div className="divide-y rounded-xl bg-secondary/70">
              <div className="px-3.5 py-2.5">
                <span className="block text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  From <span className="text-gold">*</span>
                </span>
                <AddressAutocomplete
                  bare
                  value={{ address: draft.pickupAddress, placeId: draft.pickupPlaceId, pin: draft.pickupPin }}
                  onChange={setPickup}
                  near={near}
                  placeholder="Address, hotel, or airport"
                />
              </div>

              {!isHourly ? (
                <div className="px-3.5 py-2.5">
                  <span className="block text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    Dropoff <span className="text-gold">*</span>
                  </span>
                  <AddressAutocomplete
                    bare
                    value={{ address: draft.dropoffAddress, placeId: draft.dropoffPlaceId, pin: draft.dropoffPin }}
                    onChange={setDropoff}
                    near={near}
                    placeholder="Address, hotel, or airport"
                  />
                </div>
              ) : (
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    <Clock className="h-3 w-3" /> Hours needed
                  </span>
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => set("hours", Math.max(3, draft.hours - 1))} className="flex h-7 w-7 items-center justify-center rounded-full bg-background text-lg text-muted-foreground shadow-sm">−</button>
                    <span className="w-6 text-center text-base font-bold">{draft.hours}</span>
                    <button type="button" onClick={() => set("hours", Math.min(24, draft.hours + 1))} className="flex h-7 w-7 items-center justify-center rounded-full bg-background text-lg text-muted-foreground shadow-sm">+</button>
                  </div>
                </div>
              )}
            </div>

            {!isHourly && (
              <button
                type="button"
                onClick={swap}
                className="absolute -right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border bg-card text-foreground shadow-md hover:text-gold"
                aria-label="Swap pickup and drop-off"
              >
                <ArrowUpDown className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Pickup date / time */}
          <div className="grid grid-cols-2 gap-3">
            <DateField
              label="Pickup date"
              value={pickup.date}
              min={pickupToday}
              today={pickupToday}
              onChange={(d) => setPickupAt(joinDT(d, pickup.time))}
            />
            <TimeField
              label="Pickup time"
              value={pickup.time}
              onChange={(t) => setPickupAt(joinDT(pickup.date, t))}
            />
          </div>

          {/* Return date / time */}
          {isRoundTrip && (
            <div className="grid grid-cols-2 gap-3">
              <DateField
                label="Return date"
                value={ret.date}
                min={pickup.date || todayAt(dropoffZone ?? timeZone)}
                today={todayAt(dropoffZone ?? timeZone)}
                onChange={(d) => set("returnAt", joinDT(d, ret.time))}
              />
              <TimeField
                label="Return time"
                value={ret.time}
                onChange={(t) => set("returnAt", joinDT(ret.date, t))}
              />
            </div>
          )}

          <p className="px-1 text-[11px] leading-snug text-muted-foreground" aria-live="polite">
            {pickupZoneName && pickupZoneName === returnZoneName ? (
              // Same zone at both ends: say it once.
              <>Pickup and return times are {pickupZoneName}.</>
            ) : (
              <>
                {pickupZoneName && <>Pickup time is {pickupZoneName}. </>}
                {returnZoneName && <>Return time is {returnZoneName}, at the drop-off. </>}
                {LOCAL_TIMES_NOTE}
              </>
            )}
          </p>

          {/* Passengers / luggage */}
          <div className="grid grid-cols-2 gap-3">
            <CounterBox label="Passengers" icon={Users} value={draft.passengers} min={1} max={60} onChange={(v) => set("passengers", v)} />
            <CounterBox label="Luggage" icon={Briefcase} value={draft.luggage} min={0} max={30} onChange={(v) => set("luggage", v)} />
          </div>

          {/* Airport fields */}
          {isAirport && (
            <div className="grid gap-3 rounded-xl bg-lavender p-3 sm:grid-cols-3">
              <Select value={draft.airline} onValueChange={(v) => set("airline", v)}>
                <SelectTrigger className="bg-card"><SelectValue placeholder="Airline" /></SelectTrigger>
                <SelectContent>
                  {AIRLINES.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                </SelectContent>
              </Select>
              <Input className="bg-card" placeholder="Flight # (e.g. UA 837)" maxLength={12} value={draft.flightNumber} onChange={(e) => set("flightNumber", e.target.value)} />
              {terminalAirports.length > 0 ? (
                <Select value={draft.terminal} onValueChange={(v) => set("terminal", v)}>
                  <SelectTrigger className="bg-card"><SelectValue placeholder="Terminal" /></SelectTrigger>
                  <SelectContent>
                    {terminalAirports.flatMap((ap) =>
                      ap.terminals.map((t) => (
                        <SelectItem key={`${ap.code}-${t}`} value={`${ap.code} · ${t}`}>{ap.code} · {t}</SelectItem>
                      )),
                    )}
                  </SelectContent>
                </Select>
              ) : (
                // We keep no terminal list for this city's airports.
                <Input className="bg-card" placeholder="Terminal (optional)" maxLength={60} value={draft.terminal} onChange={(e) => set("terminal", e.target.value)} />
              )}
            </div>
          )}

          {unpicked && (
            <p role="alert" className="text-sm font-medium text-destructive">
              Please choose the {unpicked} from the suggestions as you type. Can&apos;t find it?{" "}
              <Link href="/contact" className="underline">
                Request a quote
              </Link>
              .
            </p>
          )}
          {error && <p className="text-sm font-medium text-destructive">{error}</p>}

          <Button variant="gold" className="mt-1 h-12 w-full rounded-xl text-sm" onClick={submit} disabled={loading}>
            {loading ? "Getting your quote…" : submitLabel}
            <ArrowRight className="h-4 w-4" />
          </Button>

          <p className="pt-0.5 text-center text-[11px] text-muted-foreground">
            Instant fixed quote · No account needed · Free cancellation up to 24h
          </p>
        </fieldset>
      </div>
    </MapsProvider>
  );
}
