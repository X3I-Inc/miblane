"use client";

import type { Dispatch, SetStateAction } from "react";
import Link from "next/link";
import { ArrowUpDown, Briefcase, Clock, Users } from "lucide-react";
import { AddressAutocomplete, type PlaceValue } from "./address-autocomplete";
import { DateField, TimeField } from "./date-time-field";
import { CounterBox } from "./counter-box";
import { TripExtrasPanel, type TripExtras } from "./trip-extras";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AIRLINES, AIRPORTS } from "@/lib/constants";
import type { BookingDraft, BookingType } from "@/lib/booking-draft";
import { TRIP_TYPE_HINTS } from "@/lib/booking-steps";
import { joinDT, returnAfterPickupMove, splitDT, type PlaceRole } from "@/lib/trip-form";
import { LOCAL_TIMES_NOTE, fromWallTime, timeZoneName, wallTimeIn } from "@/lib/trip-time";
import { cn } from "@/lib/utils";

const TABS: { value: BookingType; label: string }[] = [
  { value: "ONE_WAY", label: "One-way" },
  { value: "ROUND_TRIP", label: "Roundtrip" },
  { value: "HOURLY", label: "Hourly" },
];

const fieldLabel = "block text-[10px] font-medium uppercase tracking-wide text-muted-foreground";

/** Step 1's left panel: what kind of ride, where, when, who, and extras. */
export function TripPlanner({
  draft,
  setDraft,
  pickupZone,
  dropoffZone,
  showAirportTab,
  routeText,
  routeUpdating,
  problem,
  unpicked,
  onPlacePicked,
  extras,
  onExtrasChange,
  disabled,
}: {
  draft: BookingDraft;
  setDraft: Dispatch<SetStateAction<BookingDraft>>;
  pickupZone?: string;
  dropoffZone?: string;
  /** The trip came in as an airport transfer, so keep a way back to it. */
  showAirportTab: boolean;
  /** "12.4 mi · 25 min", or the hours booked for hourly rides. */
  routeText: string | null;
  routeUpdating: boolean;
  /** A problem with the trip to show in place. */
  problem: string | null;
  /** A place that was typed but has to be picked from the suggestions. */
  unpicked: PlaceRole | null;
  /** A place changed; `detailsFailed` picks may go as typed. */
  onPlacePicked: (p: PlaceValue) => void;
  extras: TripExtras;
  onExtrasChange: (patch: Partial<TripExtras>) => void;
  /** While suggestions are checked, or an edit would be lost. */
  disabled: boolean;
}) {
  const set = <K extends keyof BookingDraft>(key: K, val: BookingDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: val }));
  /** Moving the pickup past the return carries the return along with it. */
  const setPickupAt = (pickupAt: string) =>
    setDraft((d) => ({
      ...d,
      pickupAt,
      returnAt: returnAfterPickupMove(d.pickupAt, pickupAt, d.returnAt),
    }));
  const setPickup = (p: PlaceValue) => {
    onPlacePicked(p);
    setDraft((d) => ({ ...d, pickupAddress: p.address, pickupPlaceId: p.placeId, pickupPin: p.pin }));
  };
  const setDropoff = (p: PlaceValue) => {
    onPlacePicked(p);
    setDraft((d) => ({ ...d, dropoffAddress: p.address, dropoffPlaceId: p.placeId, dropoffPin: p.pin }));
  };
  const swap = () =>
    setDraft((d) => ({
      ...d,
      pickupAddress: d.dropoffAddress,
      pickupPlaceId: d.dropoffPlaceId,
      pickupPin: d.dropoffPin,
      dropoffAddress: d.pickupAddress,
      dropoffPlaceId: d.pickupPlaceId,
      dropoffPin: d.pickupPin,
    }));

  const isHourly = draft.type === "HOURLY";
  const isAirport = draft.type === "AIRPORT_TRANSFER";
  const isRoundTrip = draft.type === "ROUND_TRIP";
  const tabs = showAirportTab
    ? [...TABS, { value: "AIRPORT_TRANSFER" as const, label: "Airport" }]
    : TABS;

  const pickup = splitDT(draft.pickupAt);
  const ret = splitDT(draft.returnAt);
  const todayAt = (zone?: string) => wallTimeIn(new Date(), zone).slice(0, 10);
  const pickupToday = todayAt(pickupZone);
  /** "Mountain Standard Time", for the date picked or else today. */
  const zoneName = (wall: string, zone: string) =>
    timeZoneName(fromWallTime(wall, zone) ?? new Date(), zone);
  const pickupZoneName = pickupZone ? zoneName(draft.pickupAt, pickupZone) : undefined;
  const returnZoneName =
    isRoundTrip && dropoffZone ? zoneName(draft.returnAt, dropoffZone) : undefined;

  return (
    <div className="rounded-2xl border bg-card p-4 shadow-card sm:p-5">
      <div role="tablist" aria-label="Trip type" className="flex gap-5 border-b">
        {tabs.map((t) => {
          const active = draft.type === t.value;
          return (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={disabled}
              onClick={() => set("type", t.value)}
              className={cn(
                "relative -mb-px min-h-11 pb-2.5 pt-2 text-[13px] font-semibold transition-colors",
                active ? "text-gold" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
              {active && <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-gold" />}
            </button>
          );
        })}
      </div>
      <p className="pt-3 text-xs text-muted-foreground">{TRIP_TYPE_HINTS[draft.type]}</p>

      <fieldset disabled={disabled} className="min-w-0 space-y-2.5 pt-3">
        <div className="relative">
          {/* 16px on touch screens so iOS doesn't zoom into the field. */}
          <div className="divide-y rounded-xl bg-secondary/70 [&_input]:text-base lg:[&_input]:text-sm">
            <div className={cn("px-3.5 py-2.5", !isHourly && "pr-10")}>
              <label htmlFor="trip-from" className={fieldLabel}>
                From <span className="text-gold">*</span>
              </label>
              <AddressAutocomplete
                bare
                id="trip-from"
                value={{ address: draft.pickupAddress, placeId: draft.pickupPlaceId, pin: draft.pickupPin }}
                onChange={setPickup}
                placeholder="Address, hotel, or airport"
              />
            </div>
            {isHourly ? (
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className={cn(fieldLabel, "flex items-center gap-1.5")}>
                  <Clock className="h-3 w-3" /> Hours needed
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="Fewer hours"
                    onClick={() => set("hours", Math.max(3, draft.hours - 1))}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-background text-lg text-muted-foreground shadow-sm"
                  >
                    −
                  </button>
                  <span className="w-6 text-center text-base font-bold">{draft.hours}</span>
                  <button
                    type="button"
                    aria-label="More hours"
                    onClick={() => set("hours", Math.min(24, draft.hours + 1))}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-background text-lg text-muted-foreground shadow-sm"
                  >
                    +
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-2.5 pl-3.5 pr-10">
                <label htmlFor="trip-to" className={fieldLabel}>
                  Drop-off <span className="text-gold">*</span>
                </label>
                <AddressAutocomplete
                  bare
                  id="trip-to"
                  value={{ address: draft.dropoffAddress, placeId: draft.dropoffPlaceId, pin: draft.dropoffPin }}
                  onChange={setDropoff}
                  placeholder="Address, hotel, or airport"
                />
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

        {unpicked && (
          <p role="alert" className="text-sm font-medium text-destructive">
            Please choose the {unpicked} from the suggestions as you type. Can&apos;t find it?{" "}
            <Link href="/contact" className="underline">
              Request a quote
            </Link>
            .
          </p>
        )}

        <div className="flex items-baseline justify-between gap-3 pt-2">
          <h3 className="text-sm font-semibold">Pickup</h3>
          {routeText && (
            <span
              aria-live="polite"
              className={cn("text-xs text-muted-foreground transition-opacity", routeUpdating && "opacity-50")}
            >
              {routeText}
            </span>
          )}
        </div>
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

        {isRoundTrip && (
          <div className="grid grid-cols-2 gap-3">
            <DateField
              label="Return date"
              value={ret.date}
              min={pickup.date || todayAt(dropoffZone)}
              today={todayAt(dropoffZone)}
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

        <div className="grid grid-cols-2 gap-3">
          <CounterBox label="Passengers" icon={Users} value={draft.passengers} min={1} max={60} onChange={(v) => set("passengers", v)} />
          <CounterBox label="Luggage" icon={Briefcase} value={draft.luggage} min={0} max={30} onChange={(v) => set("luggage", v)} />
        </div>

        {isAirport && (
          <div className="grid gap-3 rounded-xl bg-lavender p-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            <Select value={draft.airline} onValueChange={(v) => set("airline", v)}>
              <SelectTrigger className="bg-card" aria-label="Airline"><SelectValue placeholder="Airline" /></SelectTrigger>
              <SelectContent>
                {AIRLINES.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input
              className="bg-card text-base lg:text-sm"
              aria-label="Flight number"
              placeholder="Flight # (e.g. UA 837)"
              maxLength={12}
              value={draft.flightNumber}
              onChange={(e) => set("flightNumber", e.target.value)}
            />
            <Select value={draft.terminal} onValueChange={(v) => set("terminal", v)}>
              <SelectTrigger className="bg-card" aria-label="Terminal"><SelectValue placeholder="Terminal" /></SelectTrigger>
              <SelectContent>
                {AIRPORTS.flatMap((ap) =>
                  ap.terminals.map((t) => (
                    <SelectItem key={`${ap.code}-${t}`} value={`${ap.code} · ${t}`}>{ap.code} · {t}</SelectItem>
                  )),
                )}
              </SelectContent>
            </Select>
          </div>
        )}

        {problem && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {problem}
          </p>
        )}

        <div className="pt-2">
          <h3 className="mb-2 text-sm font-semibold">Extras</h3>
          <TripExtrasPanel
            extras={extras}
            onChange={onExtrasChange}
            offerInTerminal={isAirport || !!draft.flightNumber}
          />
        </div>
      </fieldset>
    </div>
  );
}
