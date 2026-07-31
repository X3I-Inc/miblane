"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Briefcase,
  CalendarDays,
  Clock,
  Plane,
  Users,
  ArrowUpDown,
} from "lucide-react";
import { MapsProvider } from "./maps-loader";
import { AddressAutocomplete, type PlaceValue } from "./address-autocomplete";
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

const TABS: { value: BookingType; label: string }[] = [
  { value: "ONE_WAY", label: "One-way" },
  { value: "ROUND_TRIP", label: "Roundtrip" },
  { value: "HOURLY", label: "Hourly" },
];

function splitDT(v: string) {
  const [d = "", t = ""] = v.split("T");
  return { date: d, time: t };
}
function joinDT(date: string, time: string) {
  if (!date && !time) return "";
  return `${date}T${time || "12:00"}`;
}

function CounterBox({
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
          className="flex h-6 w-6 items-center justify-center rounded-full bg-background text-base text-muted-foreground shadow-sm hover:text-foreground"
          aria-label={`Decrease ${label}`}
        >
          −
        </button>
        <span className="text-sm font-bold">{value}</span>
        <button
          type="button"
          onClick={() => onChange(Math.min(max, value + 1))}
          className="flex h-6 w-6 items-center justify-center rounded-full bg-background text-base text-muted-foreground shadow-sm hover:text-foreground"
          aria-label={`Increase ${label}`}
        >
          +
        </button>
      </div>
    </div>
  );
}

function DateTimeField({
  label,
  icon: Icon,
  value,
  onChange,
  type,
  min,
}: {
  label: string;
  icon: typeof CalendarDays;
  value: string;
  onChange: (v: string) => void;
  type: "date" | "time";
  min?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  // Native date/time inputs only open their picker when you click the
  // small browser-drawn icon, not the rest of the field. showPicker()
  // makes the whole tappable area open it, which matters most on touch.
  const openPicker = () => {
    try {
      inputRef.current?.showPicker?.();
    } catch {
      inputRef.current?.focus();
    }
  };

  return (
    <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-secondary/70 px-3.5 py-2.5">
      <Icon className="h-4 w-4 shrink-0 text-gold" />
      <span className="min-w-0 flex-1">
        <span className="block text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </span>
        <input
          ref={inputRef}
          type={type}
          value={value}
          min={min}
          onChange={(e) => onChange(e.target.value)}
          onClick={openPicker}
          className="w-full bg-transparent text-sm font-semibold outline-none"
        />
      </span>
    </label>
  );
}

/** Local (not UTC) yyyy-mm-dd for a Date — matches what <input type="date"> expects. */
function toDateInputValue(d: Date) {
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tz).toISOString().slice(0, 10);
}

export function BookingWidget({
  controlledType,
  onTypeChange,
  controlledVehicleGroup,
  initialDraft,
}: {
  controlledType?: BookingType;
  onTypeChange?: (t: BookingType) => void;
  controlledVehicleGroup?: BookingDraft["vehicleGroup"];
  initialDraft?: BookingDraft;
} = {}) {
  const router = useRouter();
  const [draft, setDraft] = useState<BookingDraft>(initialDraft ?? emptyDraft());
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const set = <K extends keyof BookingDraft>(key: K, val: BookingDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: val }));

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

  const setPickup = (p: PlaceValue) =>
    setDraft((d) => ({ ...d, pickupAddress: p.address, pickupLat: p.lat, pickupLng: p.lng }));
  const setDropoff = (p: PlaceValue) =>
    setDraft((d) => ({ ...d, dropoffAddress: p.address, dropoffLat: p.lat, dropoffLng: p.lng }));

  const swap = () =>
    setDraft((d) => ({
      ...d,
      pickupAddress: d.dropoffAddress,
      pickupLat: d.dropoffLat,
      pickupLng: d.dropoffLng,
      dropoffAddress: d.pickupAddress,
      dropoffLat: d.pickupLat,
      dropoffLng: d.pickupLng,
    }));

  const isHourly = draft.type === "HOURLY";
  const isAirport = draft.type === "AIRPORT_TRANSFER";
  const isRoundTrip = draft.type === "ROUND_TRIP";

  const pickup = splitDT(draft.pickupAt);
  const ret = splitDT(draft.returnAt);

  const submit = () => {
    setError(null);
    if (!draft.pickupAddress.trim()) return setError("Please enter a pickup location.");
    if (!isHourly && !draft.dropoffAddress.trim())
      return setError("Please enter a drop-off location.");
    if (!draft.pickupAt || !pickup.date) return setError("Please choose a pickup date and time.");

    const pickupMs = new Date(draft.pickupAt).getTime();
    if (Number.isNaN(pickupMs)) return setError("Please choose a valid pickup date and time.");
    if (pickupMs < Date.now()) return setError("Pickup date/time can't be in the past.");

    if (isRoundTrip) {
      if (!draft.returnAt || !ret.date) return setError("Please choose a return date and time.");
      const returnMs = new Date(draft.returnAt).getTime();
      if (Number.isNaN(returnMs)) return setError("Please choose a valid return date and time.");
      if (returnMs <= pickupMs) return setError("Return date/time must be after pickup.");
    }

    setLoading(true);
    router.push(`/book?${draftToParams(draft).toString()}`);
  };

  const todayStr = toDateInputValue(new Date());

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
                  onClick={() => {
                    set("type", t.value);
                    onTypeChange?.(t.value);
                  }}
                  className={cn(
                    "relative -mb-px pb-2.5 text-[13px] font-semibold transition-colors",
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

        <div className="space-y-2.5 pt-4">
          {/* From / Dropoff grouped with swap */}
          <div className="relative">
            <div className="divide-y rounded-xl bg-secondary/70">
              <div className="px-3.5 py-2.5">
                <span className="block text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  From <span className="text-gold">*</span>
                </span>
                <AddressAutocomplete
                  bare
                  value={{ address: draft.pickupAddress, lat: draft.pickupLat, lng: draft.pickupLng }}
                  onChange={setPickup}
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
                    value={{ address: draft.dropoffAddress, lat: draft.dropoffLat, lng: draft.dropoffLng }}
                    onChange={setDropoff}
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
                className="absolute -right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border bg-card text-foreground shadow-md hover:text-gold"
                aria-label="Swap pickup and drop-off"
              >
                <ArrowUpDown className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Pickup date / time */}
          <div className="grid grid-cols-2 gap-3">
            <DateTimeField
              label="Pickup date"
              icon={CalendarDays}
              type="date"
              value={pickup.date}
              min={todayStr}
              onChange={(d) => set("pickupAt", joinDT(d, pickup.time))}
            />
            <DateTimeField
              label="Pickup time"
              icon={Clock}
              type="time"
              value={pickup.time}
              onChange={(t) => set("pickupAt", joinDT(pickup.date, t))}
            />
          </div>

          {/* Return date / time */}
          {isRoundTrip && (
            <div className="grid grid-cols-2 gap-3">
              <DateTimeField
                label="Return date"
                icon={CalendarDays}
                type="date"
                value={ret.date}
                min={pickup.date || todayStr}
                onChange={(d) => set("returnAt", joinDT(d, ret.time))}
              />
              <DateTimeField
                label="Return time"
                icon={Clock}
                type="time"
                value={ret.time}
                onChange={(t) => set("returnAt", joinDT(ret.date, t))}
              />
            </div>
          )}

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
              <Input className="bg-card" placeholder="Flight # (e.g. UA 837)" value={draft.flightNumber} onChange={(e) => set("flightNumber", e.target.value)} />
              <Select value={draft.terminal} onValueChange={(v) => set("terminal", v)}>
                <SelectTrigger className="bg-card"><SelectValue placeholder="Terminal" /></SelectTrigger>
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

          {error && <p className="text-sm font-medium text-destructive">{error}</p>}

          <Button variant="gold" className="mt-1 h-12 w-full rounded-xl text-sm" onClick={submit} disabled={loading}>
            {loading ? "Getting your quote…" : "Search"}
            <ArrowRight className="h-4 w-4" />
          </Button>

          <p className="pt-0.5 text-center text-[11px] text-muted-foreground">
            Instant fixed quote · No account needed · Free cancellation up to 24h
          </p>
        </div>
      </div>
    </MapsProvider>
  );
}
