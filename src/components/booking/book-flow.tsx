"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Loader2,
  Lock,
  MapPin,
  Plane,
  Send,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { draftToParams, paramsToDraft, type BookingDraft } from "@/lib/booking-draft";
import {
  BOOKING_TYPE_LABELS,
  COUNTRY_CODES,
  GRATUITY_PRESETS,
  MAX_GRATUITY_PCT,
  MIN_GRATUITY_PCT,
} from "@/lib/constants";
import { formatCurrency, cn, round2 } from "@/lib/utils";
import {
  LOCAL_TIMES_NOTE,
  customerTime,
  getTripTimes,
  type TripTimeZones,
} from "@/lib/trip-time";
import {
  bookingStep,
  capacityShortfall,
  continueBlocker,
  formatRoute,
  groupStandardQuotes,
  stepParams,
  type VehicleQuote,
} from "@/lib/booking-steps";
import {
  missingTripDetail,
  quotableDraft,
  tripTimeError,
  unpickedPlace,
  type PlaceRole,
} from "@/lib/trip-form";
import { getResolvedPlace, usePlaceTimeZone } from "./use-place-time-zone";
import { MapsProvider, suggestionsWork } from "./maps-loader";
import type { PlaceValue } from "./address-autocomplete";
import { TripPlanner } from "./trip-planner";
import type { TripExtras } from "./trip-extras";
import { VehiclePicker } from "./vehicle-picker";

interface QuoteResponse {
  /** The trip as the server signed it. Checkout books exactly this. */
  quote: string;
  expiresInMs: number;
  pickup: { address: string };
  dropoff?: { address: string };
  pickupAt: string;
  returnAt?: string;
  timeZones: TripTimeZones;
  distanceMiles: number;
  durationMinutes: number;
  routeSource: string;
  isAirport: boolean;
  quotes: VehicleQuote[];
}

class ApiError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message);
  }
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(json.error || "Something went wrong", json.code);
  return json;
}

/** Why a price is being fetched again, to tell the customer. */
type RefreshReason = "QUOTE_EXPIRED" | "PRICE_CHANGED";

const REFRESH_TEXT: Record<RefreshReason, string> = {
  QUOTE_EXPIRED: "Your quote expired, so we refreshed it.",
  PRICE_CHANGED: "Our rates changed while you were booking.",
};

/** Refresh slightly early, so a quote doesn't expire on its way to checkout. */
const EXPIRY_MARGIN_MS = 10_000;

/** Until the customer picks a tip, prices are shown without one. */
const UNCHOSEN_TIP_PCT = 0;

/** sessionStorage fallback so a trip survives even if the URL loses its
 * query params on the way back from Stripe (bfcache eviction, redirect
 * quirks, etc). The URL stays the source of truth whenever it's present. */
const DRAFT_STORAGE_KEY = "miblane:lastBookingParams";

/** A trip's own params as they'd be quoted, so two URLs for the same trip compare equal. */
function tripParams(query: string): string {
  return draftToParams(quotableDraft(paramsToDraft(new URLSearchParams(query)))).toString();
}

/** Extras worded for the ride summary. */
function chosenExtras(extras: TripExtras): string[] {
  const chosen: string[] = [];
  if (extras.meetAndGreet) chosen.push("In-terminal meet & greet");
  if (extras.luggageAssistance) chosen.push("Meet & Greet");
  if (extras.travelingWithChild) {
    const seats = [
      extras.boosterSeatCount && `${extras.boosterSeatCount} booster`,
      extras.infantSeatCount && `${extras.infantSeatCount} infant/child`,
    ].filter(Boolean);
    chosen.push(seats.length ? `Child seat (${seats.join(", ")})` : "Child seat");
  }
  return chosen;
}

export function BookFlow() {
  const router = useRouter();
  const sp = useSearchParams();
  const draft = useMemo(() => paramsToDraft(sp), [sp]);
  const missingTrip = !draft.pickupAddress.trim() || !draft.pickupAt;
  // A link that names a trip but can't be used (one from before times were
  // local, say) is edited. Only a URL that lost its trip restores the saved one.
  const namesTrip = !!draft.pickupAddress.trim();
  const [recovering, setRecovering] = useState(missingTrip && !namesTrip);
  const [editParams, setEditParams] = useState(namesTrip ? sp.toString() : "");


  /**
   * The trip as the customer edits it on step 1. It goes into the URL, and
   * gets priced, once it's complete; the URL stays the source of truth.
   */
  const tripSource = missingTrip ? editParams : sp.toString();
  const [edit, setEdit] = useState<BookingDraft>(() =>
    paramsToDraft(new URLSearchParams(tripSource)),
  );
  const syncedFrom = useRef(tripParams(tripSource));
  useEffect(() => {
    const next = tripParams(tripSource);
    if (next === syncedFrom.current) return;
    syncedFrom.current = next;
    setEdit(paramsToDraft(new URLSearchParams(tripSource)));
  }, [tripSource]);

  const setPassengers = useCallback(
    (n: number) => setEdit((d) => ({ ...d, passengers: n })),
    [],
  );

  // A trip that came in as an airport transfer keeps its tab.
  const [showAirportTab, setShowAirportTab] = useState(false);
  useEffect(() => {
    if (edit.type === "AIRPORT_TRANSFER") setShowAirportTab(true);
  }, [edit.type]);

  /** Typed places that may go as typed: suggestions weren't working for them. */
  const [typedOk, setTypedOk] = useState<string[]>([]);
  /** Which typed place the customer was asked to pick from the suggestions. */
  const [unpickedShown, setUnpickedShown] = useState<PlaceRole | null>(null);
  /** The trip is fixed while suggestions are checked, or an edit would be lost. */
  const [checking, setChecking] = useState(false);
  /** Continue was pressed, so missing details are errors rather than hints. */
  const [triedContinue, setTriedContinue] = useState(false);
  /** Continue pushed checkout onto history, so Back can pop it. */
  const pushedCheckout = useRef(false);

  const isRoundTripEdit = edit.type === "ROUND_TRIP";
  const pickupZone = usePlaceTimeZone(edit.pickupPlaceId, edit.pickupAddress);
  const dropoffZone = usePlaceTimeZone(
    isRoundTripEdit ? edit.dropoffPlaceId : undefined,
    edit.dropoffAddress,
  );
  const missingDetail = missingTripDetail(edit);
  const timeProblem = missingDetail
    ? null
    : tripTimeError(edit, { pickup: pickupZone, dropoff: isRoundTripEdit ? dropoffZone : undefined });
  const unpicked = unpickedPlace(
    edit,
    (text) =>
      typedOk.includes(text) ||
      // The hero widget already let these go as typed.
      (draft.typedPlaces && (text === draft.pickupAddress || text === draft.dropoffAddress)),
  );
  const editReady = !missingDetail && !timeProblem && !unpicked;
  const editTrip = draftToParams(quotableDraft(edit)).toString();
  const tripUpToDate = !missingTrip && editTrip === tripParams(sp.toString());
  const step = bookingStep(sp.get("step"), { hasTrip: !missingTrip });

  useEffect(() => {
    if (step !== 1 || !editReady || tripUpToDate) return;
    // Wait for a pause in editing, so a run of changes costs one lookup.
    const timer = setTimeout(() => {
      syncedFrom.current = editTrip;
      router.replace(`/book?${editTrip}`, { scroll: false });
    }, 500);
    return () => clearTimeout(timer);
  }, [step, editReady, tripUpToDate, editTrip, router]);


  const [data, setData] = useState<QuoteResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  /** Customer must pick a tip: a preset, or "custom" with their own %.
   * Nothing is preselected. A custom tip can be anything from 0% up, never negative. */
  const [tipChoice, setTipChoice] = useState<number | "custom" | null>(null);
  /** Set when Pay is pressed without a valid tip, to point the customer at it. */
  const [tipNudge, setTipNudge] = useState(false);
  const tipSectionRef = useRef<HTMLDivElement>(null);
  const [customTip, setCustomTip] = useState("");
  // Quote once typing pauses, not on every keystroke.
  const [quotedCustomTip, setQuotedCustomTip] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setQuotedCustomTip(customTip), 400);
    return () => clearTimeout(timer);
  }, [customTip]);
  const tipPending = tipChoice === "custom" && customTip !== quotedCustomTip;
  const customTipPct = customTip.trim() === "" ? NaN : Number(customTip) / 100;
  const selectedTipPct: number | null =
    tipChoice === "custom"
      ? Number.isFinite(customTipPct) &&
        customTipPct >= MIN_GRATUITY_PCT &&
        customTipPct <= MAX_GRATUITY_PCT
        ? customTipPct
        : null
      : tipChoice;
  const customTipInvalid =
    tipChoice === "custom" && customTip.trim() !== "" && selectedTipPct === null;
  // Until a tip is chosen (or while a custom one is blank or invalid), price
  // without one. Bus requests have no tip selector, so their estimate keeps
  // the admin's gratuity rule.
  const quotedPct =
    tipChoice === "custom"
      ? quotedCustomTip.trim() === "" ? NaN : Number(quotedCustomTip) / 100
      : (tipChoice ?? UNCHOSEN_TIP_PCT);
  const gratuityPct =
    draft.vehicleGroup === "BUS"
      ? undefined
      : quotedPct >= MIN_GRATUITY_PCT && quotedPct <= MAX_GRATUITY_PCT
        ? quotedPct
        : UNCHOSEN_TIP_PCT;
  /** Only the newest quote response may set the displayed price. */
  const quoteRequestId = useRef(0);
  const [quoteFailed, setQuoteFailed] = useState(false);
  /** Full payment only — no deposit option on checkout. */
  const paymentType = "FULL" as const;
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    customerName: "",
    customerEmail: "",
    phoneCountry: "US",
    customerPhone: "",
    specialRequests: "",
    meetAndGreet: draft.meetAndGreet,
    luggageAssistance: false,
    travelingWithChild: false,
    boosterSeatCount: 0,
    infantSeatCount: 0,
  });

  /** Only these cost a Maps lookup. Tip, add-on and passenger changes reprice the signed quote. */
  const tripKey = useMemo(() => {
    const hourly = draft.type === "HOURLY";
    const place = (text: string, placeId?: string, hint?: { lat: number; lng: number }) => ({
      text,
      placeId,
      hint: placeId ? hint : undefined,
      typed: !placeId && draft.typedPlaces ? true : undefined,
    });
    return JSON.stringify({
      bookingType: draft.type,
      vehicleGroup: draft.vehicleGroup,
      pickup: place(draft.pickupAddress, draft.pickupPlaceId, draft.pickupPin),
      dropoff:
        !hourly && draft.dropoffAddress
          ? place(draft.dropoffAddress, draft.dropoffPlaceId, draft.dropoffPin)
          : undefined,
      pickupAt: draft.pickupAt,
      returnAt: draft.type === "ROUND_TRIP" ? draft.returnAt || undefined : undefined,
      hours: hourly ? draft.hours : undefined,
      eventId: draft.eventId || undefined,
    });
  }, [draft]);

  const optionsKey = JSON.stringify({
    passengers: draft.passengers,
    luggage: draft.luggage,
    meetAndGreet: form.meetAndGreet,
    luggageAssistance: form.luggageAssistance,
    travelingWithChild: form.travelingWithChild,
    gratuityPct,
  });

  /** The current trip's quote, shared while in flight so a quick tip change waits for it. */
  const heldQuote = useRef<{
    key: string;
    ready: Promise<QuoteResponse>;
    expiresAt: number;
  } | null>(null);
  /** What the customer last saw, to tell them if a refresh changes it. */
  const shown = useRef<{ id: string; total: number } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  /** Kept until a price is shown, in case another request overtakes the refresh. */
  const refreshReason = useRef<RefreshReason | null>(null);

  const fetchQuotes = useCallback(
    async (refresh?: RefreshReason) => {
      const requestId = ++quoteRequestId.current;
      const before = shown.current;
      setLoading(true);
      setError(null);
      setNotice(null);
      setQuoteFailed(false);

      const options = JSON.parse(optionsKey);
      if (refresh) refreshReason.current = refresh;
      const lookUp = () => {
        const trip = JSON.parse(tripKey);
        for (const place of [trip.pickup, trip.dropoff]) {
          if (place) place.resolved = getResolvedPlace(place.placeId);
        }
        const ready = postJson<QuoteResponse>("/api/quote", { trip, ...options });
        const held = { key: tripKey, ready, expiresAt: Infinity };
        heldQuote.current = held;
        ready.then(
          (json) => {
            held.expiresAt = Date.now() + json.expiresInMs - EXPIRY_MARGIN_MS;
          },
          () => {
            if (heldQuote.current === held) heldQuote.current = null;
          },
        );
        return ready;
      };

      try {
        let reason = refresh;
        let json: QuoteResponse;
        const held = heldQuote.current;
        if (held?.key !== tripKey || refresh === "QUOTE_EXPIRED") {
          json = await lookUp();
        } else if (held.expiresAt <= Date.now()) {
          reason = refreshReason.current = "QUOTE_EXPIRED";
          json = await lookUp();
        } else {
          const { quote } = await held.ready;
          if (requestId !== quoteRequestId.current) return;
          try {
            json = await postJson<QuoteResponse>("/api/quote", { quote, ...options });
          } catch (e) {
            if (!(e instanceof ApiError && e.code === "QUOTE_EXPIRED")) throw e;
            if (requestId !== quoteRequestId.current) return;
            reason = refreshReason.current = "QUOTE_EXPIRED";
            json = await lookUp();
          }
        }
        if (requestId !== quoteRequestId.current) return;

        reason ??= refreshReason.current ?? undefined;
        refreshReason.current = null;
        if (reason) {
          const after = json.quotes.find((q) => q.vehicle.id === before?.id);
          // Only a refresh on its own keeps the same options, so only then do totals compare.
          const change =
            draft.vehicleGroup === "BUS"
              ? "Please send your request again."
              : !refresh || !before || !after
                ? "Please check the new total before paying."
                : after.breakdown.total === before.total
                  ? "The total is the same."
                  : `The total changed from ${formatCurrency(before.total)} to ${formatCurrency(after.breakdown.total)}. Please check it before paying.`;
          setNotice(`${REFRESH_TEXT[reason]} ${change}`);
        }
        setData(json);
        setSelectedId((cur) => {
          const curStillValid = cur
            ? json.quotes.find(
                (q: VehicleQuote) => q.vehicle.id === cur && q.vehicle.fitsRequest,
              )
            : null;
          if (curStillValid) return cur;
          const firstFitting = json.quotes.find(
            (q: VehicleQuote) => q.vehicle.fitsRequest,
          );
          return firstFitting?.vehicle.id ?? json.quotes[0]?.vehicle.id ?? null;
        });
      } catch (e) {
        if (requestId !== quoteRequestId.current) return;
        setQuoteFailed(true);
        setError(e instanceof Error ? e.message : "Something went wrong");
      } finally {
        if (requestId === quoteRequestId.current) setLoading(false);
      }
    },
    [tripKey, optionsKey, draft.vehicleGroup],
  );

  useEffect(() => {
    if (missingTrip) {
      setLoading(false);
      return;
    }
    fetchQuotes();
  }, [fetchQuotes, missingTrip]);

  // Keep a fallback copy of the last valid trip so it can survive the URL
  // losing its query string (see DRAFT_STORAGE_KEY above).
  useEffect(() => {
    if (missingTrip) return;
    try {
      sessionStorage.setItem(DRAFT_STORAGE_KEY, sp.toString());
    } catch {
      // sessionStorage unavailable (private mode, etc) — fine, just no fallback
    }
  }, [missingTrip, sp]);

  // Back from Stripe can restore this page still saying "Redirecting…".
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setSubmitting(false);
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  // If we land here with no trip in the URL, try to recover it before
  // giving up and showing the "start over" screen.
  useEffect(() => {
    if (!missingTrip) return;
    if (namesTrip) {
      setRecovering(false);
      setEditParams(sp.toString());
      return;
    }
    let stored: string | null = null;
    try {
      stored = sessionStorage.getItem(DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
    // A copy from before times were wall times can't be restored.
    if (stored && paramsToDraft(new URLSearchParams(stored)).pickupAt) {
      router.replace(`/book?${stored}`);
    } else {
      setRecovering(false);
      setEditParams(stored ?? "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missingTrip]);

  const selected = data?.quotes.find((q) => q.vehicle.id === selectedId) ?? null;
  shown.current = selected
    ? { id: selected.vehicle.id, total: selected.breakdown.total }
    : null;

  const quoteExpired = () => (heldQuote.current?.expiresAt ?? 0) <= Date.now();

  /** Fetches and shows the new price. Paying always takes another click. */
  const refreshIfStale = (e: unknown): boolean => {
    const code = e instanceof ApiError ? e.code : undefined;
    if (code !== "QUOTE_EXPIRED" && code !== "PRICE_CHANGED") return false;
    fetchQuotes(code);
    return true;
  };


  const party = { passengers: edit.passengers, luggage: edit.luggage };
  /** Standard vehicles, one card per class; see groupStandardQuotes. */
  const groupedStandard = useMemo(
    () => (data ? groupStandardQuotes(data.quotes, { passengers: edit.passengers, luggage: edit.luggage }) : []),
    [data, edit.passengers, edit.luggage],
  );
  // Keep the choice in its class when the party changes which vehicle in it fits,
  // so the vehicle booked is the one whose price the card shows.
  useEffect(() => {
    if (draft.vehicleGroup === "BUS" || !selectedId) return;
    const group = groupedStandard.find((g) => g.memberIds.includes(selectedId));
    if (group?.fits && group.representativeId !== selectedId) setSelectedId(group.representativeId);
  }, [groupedStandard, selectedId, draft.vehicleGroup]);


  const selectedCountry =
    COUNTRY_CODES.find((c) => c.iso === form.phoneCountry) ?? COUNTRY_CODES[0];
  const fullPhone = form.customerPhone.trim()
    ? `${selectedCountry.dial} ${form.customerPhone.trim()}`
    : "";

  const submit = async () => {
    if (!selected) return;
    setError(null);
    if (selectedTipPct === null) {
      setTipNudge(true);
      tipSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (!form.customerName.trim() || !form.customerEmail.trim() || !fullPhone) {
      setError("Please complete your name, email, and phone.");
      return;
    }
    if (!data) return;
    if (quoteExpired()) {
      fetchQuotes("QUOTE_EXPIRED");
      return;
    }
    setSubmitting(true);
    try {
      const json = await postJson<{ url: string }>("/api/checkout", {
        quote: data.quote,
        vehicleId: selected.vehicle.id,
        expectedTotal: selected.breakdown.total,
        flightNumber: draft.flightNumber || undefined,
        airline: draft.airline || undefined,
        terminal: draft.terminal || undefined,
        meetAndGreet: form.meetAndGreet,
        luggageAssistance: form.luggageAssistance,
        travelingWithChild: form.travelingWithChild,
        boosterSeatCount: form.boosterSeatCount,
        infantSeatCount: form.infantSeatCount,
        passengers: draft.passengers,
        luggage: draft.luggage,
        specialRequests: form.specialRequests || undefined,
        customerName: form.customerName,
        customerEmail: form.customerEmail,
        customerPhone: fullPhone,
        paymentType,
        gratuityPct: selectedTipPct,
      });
      window.location.href = json.url;
    } catch (e) {
      setSubmitting(false);
      if (refreshIfStale(e)) return;
      setError(e instanceof Error ? e.message : "Checkout failed");
    }
  };

  const [quoteSubmitted, setQuoteSubmitted] = useState(false);

  const submitBusQuote = async () => {
    if (!selected) return;
    setError(null);
    if (!form.customerName.trim() || !form.customerEmail.trim() || !fullPhone) {
      setError("Please complete your name, email, and phone.");
      return;
    }
    if (!data) return;
    if (quoteExpired()) {
      fetchQuotes("QUOTE_EXPIRED");
      return;
    }
    setSubmitting(true);
    try {
      await postJson("/api/bus-quote", {
        quote: data.quote,
        vehicleId: selected.vehicle.id,
        meetAndGreet: form.meetAndGreet,
        luggageAssistance: form.luggageAssistance,
        travelingWithChild: form.travelingWithChild,
        passengers: draft.passengers,
        luggage: draft.luggage,
        specialRequests: form.specialRequests || undefined,
        customerName: form.customerName,
        customerEmail: form.customerEmail,
        customerPhone: fullPhone,
      });
      setQuoteSubmitted(true);
    } catch (e) {
      if (refreshIfStale(e)) return;
      setError(e instanceof Error ? e.message : "Quote request failed");
    } finally {
      setSubmitting(false);
    }
  };

  const isBusQuote = draft.vehicleGroup === "BUS";

  const tipChosen = selectedTipPct !== null && !tipPending;
  /** No usable tip yet (none picked, or a custom one that's blank or invalid). */
  const tipMissing = !isBusQuote && !!selected && selectedTipPct === null;
  /** What the trip costs before the tip, so tip + ride price = total. */
  const ridePrice = selected
    ? round2(selected.breakdown.total - selected.breakdown.gratuity)
    : 0;
  // No amount on the button until the tip that goes into it is chosen.
  const chargeNow = selected && (isBusQuote || tipChosen) ? selected.breakdown.total : null;
  const selectedFits = !!selected && !capacityShortfall(selected.vehicle, party);
  const tripProblem =
    missingDetail ??
    timeProblem ??
    (unpicked ? `Please choose the ${unpicked.which} from the suggestions as you type.` : null);
  const blocker = continueBlocker({
    tripProblem,
    tripUpToDate,
    loading,
    quoteFailed,
    selectedFits,
  });

  const onPlacePicked = (p: PlaceValue) => {
    setUnpickedShown(null);
    if (p.detailsFailed) setTypedOk((t) => [...t, p.address]);
  };

  const goToCheckout = async () => {
    setTriedContinue(true);
    setUnpickedShown(null);
    if (missingDetail || timeProblem) return;
    if (unpicked) {
      // Never pick for them: the first suggestion for "OAK" is the city, not the airport.
      setChecking(true);
      const working = await suggestionsWork(unpicked.text);
      setChecking(false);
      if (working) setUnpickedShown(unpicked.which);
      // Suggestions are down, so the place goes as typed and gets priced.
      else setTypedOk((t) => [...t, unpicked.text]);
      return;
    }
    if (blocker) return;
    pushedCheckout.current = true;
    router.push(`/book?${stepParams(new URLSearchParams(sp.toString()), 2)}`);
  };

  const backToTrip = () => {
    if (!quoteFailed) setError(null);
    if (pushedCheckout.current) {
      pushedCheckout.current = false;
      router.back();
    } else {
      router.replace(`/book?${stepParams(new URLSearchParams(sp.toString()), 1)}`);
    }
  };

  const selectedGroup = selected
    ? groupedStandard.find((g) => g.memberIds.includes(selected.vehicle.id))
    : undefined;
  /** Bus requests have no route. */
  const routeText =
    !data || (!editReady && !tripUpToDate) || (draft.type !== "HOURLY" && isBusQuote)
      ? null
      : draft.type !== "HOURLY"
        ? formatRoute(data.distanceMiles, data.durationMinutes)
        : selected && selected.vehicle.minHours > draft.hours
          ? `${selected.vehicle.minHours} hours (minimum for this vehicle)`
          : `${draft.hours} hours`;

  if (missingTrip && recovering) {
    return (
      <div className="flex items-center justify-center gap-2 py-32 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" /> Restoring your trip…
      </div>
    );
  }

  if (step === 2) {
    const extrasList = chosenExtras(form);
    return (
      <div>
        <button
          type="button"
          onClick={backToTrip}
          className="mb-2 inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to trip &amp; vehicle
        </button>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          {/* ── Ride summary ── */}
          <div className="lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-xl border bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant="gold">{BOOKING_TYPE_LABELS[draft.type]}</Badge>
                {routeText && <span className="text-xs text-muted-foreground">{routeText}</span>}
              </div>
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  <div>
                    <div className="text-xs text-muted-foreground">Pickup</div>
                    <div className="font-medium [overflow-wrap:anywhere]">{data?.pickup.address ?? (loading ? "…" : draft.pickupAddress)}</div>
                  </div>
                </div>
                {draft.type !== "HOURLY" && draft.dropoffAddress && (
                  <div className="flex gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                    <div>
                      <div className="text-xs text-muted-foreground">Drop-off</div>
                      <div className="font-medium [overflow-wrap:anywhere]">{data?.dropoff?.address ?? (loading ? "…" : draft.dropoffAddress)}</div>
                    </div>
                  </div>
                )}
                {data && (
                  <div>
                    {getTripTimes(data, data.timeZones).map((t) => {
                      const { time, note } = customerTime(t);
                      return (
                        <div key={t.key} className="mb-2">
                          <div className="text-xs text-muted-foreground">{t.label}</div>
                          <div className="font-medium">{time}</div>
                          <div className="text-[11px] text-muted-foreground">{note}</div>
                        </div>
                      );
                    })}
                    {data.timeZones.pickup && (
                      <p className="text-[11px] text-muted-foreground">{LOCAL_TIMES_NOTE}</p>
                    )}
                  </div>
                )}
                <div className="flex flex-wrap gap-x-6 gap-y-1 text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" /> {draft.passengers}
                    <span className="sr-only">passengers</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <Briefcase className="h-3.5 w-3.5" /> {draft.luggage}
                    <span className="sr-only">bags</span>
                  </span>
                  {draft.flightNumber && (
                    <span className="flex items-center gap-1">
                      <Plane className="h-3.5 w-3.5" /> {draft.flightNumber}
                    </span>
                  )}
                </div>
              </div>

              {selected && (
                <div className="mt-4 flex items-center gap-3 border-t pt-4">
                  <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-secondary">
                    <Image
                      src={selectedGroup?.imageUrl ?? selected.vehicle.imageUrl}
                      alt=""
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-serif text-base font-semibold">
                      {selectedGroup?.label ?? selected.vehicle.name}
                    </div>
                    <div className="truncate text-xs text-muted-foreground">
                      {selectedGroup?.description ?? selected.vehicle.description}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={backToTrip}
                    className="min-h-11 shrink-0 px-1 text-sm font-medium text-gold underline-offset-4 hover:underline"
                  >
                    Change
                  </button>
                </div>
              )}
              {extrasList.length > 0 && (
                <div className="mt-3 text-sm">
                  <div className="text-xs text-muted-foreground">Extras</div>
                  <div className="font-medium">{extrasList.join(" · ")}</div>
                </div>
              )}
            </div>
          </div>

          {/* ── Checkout ── */}
          <div className="lg:sticky lg:top-28 lg:self-start">
        <div className="rounded-xl border bg-card p-4 shadow-sm sm:p-6">
          {isBusQuote && quoteSubmitted ? (
            <div className="py-6 text-center">
              <CheckCircle2 className="mx-auto mb-4 h-12 w-12 text-emerald-600" />
              <h3 className="font-serif text-xl font-semibold">
                Quote request sent
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Thanks, {form.customerName.split(" ")[0] || "there"} — our team
                will confirm final pricing and availability and follow up at{" "}
                <strong>{form.customerEmail}</strong> within a few hours.
              </p>
            </div>
          ) : (
            <>
              <h3 className="font-serif text-xl font-semibold">
                {isBusQuote ? "Get a Quote" : "Your Reservation"}
              </h3>

              {selected ? (
                <>
                  {isBusQuote ? (
                    <p className="mt-4 text-sm text-muted-foreground">
                      Submit your trip details and our team will follow up
                      with a custom quote based on route, timing, and group
                      size — no pricing or payment required to request one.
                    </p>
                  ) : (
                    <div className="mt-4 text-sm">
                      <div
                        ref={tipSectionRef}
                        className={cn(
                          "mb-4 rounded-lg transition-shadow",
                          tipMissing && tipNudge && "ring-2 ring-destructive ring-offset-4 ring-offset-card",
                        )}
                      >
                        <Label className="mb-2 block">
                          Tip for your chauffeur
                        </Label>
                        <div className="grid grid-cols-2 gap-2 min-[360px]:grid-cols-4">
                          {GRATUITY_PRESETS.map((pct) => (
                            <Button
                              key={pct}
                              type="button"
                              variant={tipChoice === pct ? "default" : "outline"}
                              aria-pressed={tipChoice === pct}
                              className="h-11 px-0"
                              onClick={() => setTipChoice(pct)}
                            >
                              {Math.round(pct * 100)}%
                            </Button>
                          ))}
                          <Button
                            type="button"
                            variant={tipChoice === "custom" ? "default" : "outline"}
                            aria-pressed={tipChoice === "custom"}
                            className="h-11 px-0"
                            onClick={() => setTipChoice("custom")}
                          >
                            Custom
                          </Button>
                        </div>
                        {tipChoice === "custom" && (
                          <div className="mt-2">
                            <div className="flex items-center gap-2">
                              <Input
                                type="number"
                                inputMode="decimal"
                                min={MIN_GRATUITY_PCT * 100}
                                max={MAX_GRATUITY_PCT * 100}
                                step="0.5"
                                value={customTip}
                                // A tip can't be negative, so the minus sign (and
                                // exponent/plus forms) can't be typed at all.
                                onKeyDown={(e) => {
                                  if (["-", "+", "e", "E"].includes(e.key)) e.preventDefault();
                                }}
                                onChange={(e) => setCustomTip(e.target.value)}
                                aria-label="Custom tip percentage"
                                aria-invalid={customTipInvalid}
                                className="w-32 text-base lg:text-sm"
                              />
                              <span className="text-sm text-muted-foreground">%</span>
                            </div>
                            {customTipInvalid && (
                              <p className="mt-1 text-xs text-destructive">
                                {customTipPct > MAX_GRATUITY_PCT
                                  ? `Tip can be at most ${MAX_GRATUITY_PCT * 100}%.`
                                  : "Tip can't be negative."}
                              </p>
                            )}
                          </div>
                        )}
                        {/* Shown here because Pay scrolls the customer to this spot. */}
                        {tipMissing && tipNudge && !customTipInvalid && (
                          <p role="alert" className="mt-2 text-xs font-medium text-destructive">
                            Tip not selected. Choose one to continue, or enter 0 under Custom for no tip.
                          </p>
                        )}
                      </div>
                      {/* The ride price on its own until a tip is chosen; then tip and total. */}
                      <div
                        aria-busy={loading}
                        className={cn("space-y-1 transition-opacity", loading && "opacity-50")}
                      >
                        <div
                          className={cn(
                            "flex justify-between",
                            tipChosen ? "text-muted-foreground" : "text-base font-semibold",
                          )}
                        >
                          <span>Ride price</span>
                          <span>{formatCurrency(ridePrice)}</span>
                        </div>
                        {tipChosen && selectedTipPct !== null && (
                          <>
                            <div className="flex justify-between text-muted-foreground">
                              <span>Tip ({Math.round(selectedTipPct * 1000) / 10}%)</span>
                              <span>{formatCurrency(selected.breakdown.gratuity)}</span>
                            </div>
                            <div className="flex justify-between border-t pt-2 text-base font-semibold">
                              <span>Total</span>
                              <span>{formatCurrency(selected.breakdown.total)}</span>
                            </div>
                          </>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {tipChosen
                          ? "Price includes taxes & tip — no hidden fees."
                          : "Choose a tip above to see your total."}
                      </p>
                    </div>
                  )}

                  {/* Contact form */}
              <div className="mt-6 space-y-3">
                <div>
                  <Label htmlFor="name" className="mb-1 block">Full name</Label>
                  <Input
                    id="name"
                    autoComplete="name"
                    className="text-base lg:text-sm"
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                    placeholder="Jane Doe"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="email" className="mb-1 block">Email</Label>
                    <Input
                      id="email"
                      autoComplete="email"
                      className="text-base lg:text-sm"
                      type="email"
                      value={form.customerEmail}
                      onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                      placeholder="you@email.com"
                    />
                  </div>
                  <div>
                    <Label htmlFor="phone" className="mb-1 block">Phone</Label>
                    <div className="flex flex-col gap-2 min-[360px]:flex-row">
                      <Select
                        value={form.phoneCountry}
                        onValueChange={(v) => setForm({ ...form, phoneCountry: v })}
                      >
                        <SelectTrigger className="w-full shrink-0 min-[360px]:w-[104px]">
                          <SelectValue>
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                className={`fi fi-${selectedCountry.iso.toLowerCase()} rounded-[2px]`}
                              />
                              {selectedCountry.dial}
                            </span>
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {COUNTRY_CODES.map((c) => (
                            <SelectItem key={c.iso} value={c.iso}>
                              <span className="inline-flex items-center gap-2">
                                <span className={`fi fi-${c.iso.toLowerCase()} rounded-[2px]`} />
                                {c.name} ({c.dial})
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input
                        id="phone"
                        type="tel"
                        autoComplete="tel-national"
                        className="min-w-0 text-base min-[360px]:flex-1 lg:text-sm"
                        value={form.customerPhone}
                        onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                        placeholder="(415) 555-0100"
                      />
                    </div>
                  </div>
                </div>
                <div>
                  <Label htmlFor="notes" className="mb-1 block">Special requests</Label>
                  <Textarea
                    id="notes"
                    className="text-base lg:text-sm"
                    value={form.specialRequests}
                    onChange={(e) => setForm({ ...form, specialRequests: e.target.value })}
                  />
                </div>
              </div>

              {notice && !loading && (
                <p role="status" className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
                  {notice}
                </p>
              )}
              {quoteFailed && !loading && (
                <Button type="button" variant="outline" className="mt-3 w-full" onClick={() => fetchQuotes()}>
                  {isBusQuote ? "Try again" : "Retry price"}
                </Button>
              )}
              {error && !submitting && (
                <p className="mt-3 text-sm text-destructive">{error}</p>
              )}
              {tipMissing && (
                <p className={cn("mt-3 text-sm", tipNudge ? "text-destructive" : "text-muted-foreground")}>
                  {customTipInvalid
                    ? "Fix the tip amount above to continue."
                    : "Choose a tip above to continue (enter 0 under Custom for no tip)."}
                </p>
              )}

              <Button
                variant="gold"
                size="lg"
                className="mt-5 h-auto min-h-12 w-full whitespace-normal px-3 sm:px-8"
                onClick={isBusQuote ? submitBusQuote : submit}
                disabled={
                  submitting ||
                  loading ||
                  quoteFailed ||
                  (!isBusQuote && tipPending)
                }
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {isBusQuote ? "Sending request…" : "Redirecting…"}
                  </>
                ) : isBusQuote ? (
                  <>
                    <Send className="h-4 w-4" />
                    Request a Quote
                  </>
                ) : loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Updating price…
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" />
                    Pay {chargeNow ? formatCurrency(chargeNow) : ""} & Confirm
                  </>
                )}
              </Button>
              <p className="mt-3 text-center text-xs text-muted-foreground">
                {isBusQuote
                  ? "No payment required now — we'll follow up with final pricing and availability."
                  : "Secured by Stripe · Your booking is confirmed once payment succeeds."}
              </p>
                </>
              ) : (
                <p className="mt-4 text-sm text-muted-foreground">
                  {loading ? "Calculating your fixed price…" : "Select a vehicle to see your fare."}
                </p>
              )}
            </>
          )}
        </div>
          </div>
        </div>
      </div>
    );
  }

  const lostNote = !missingTrip
    ? null
    : editParams
      ? "This trip was saved before we updated booking. Please choose its addresses and times again."
      : "We lost your trip details. This can happen after navigating back from payment. Please enter your trip again — it only takes a moment.";

  return (
    <MapsProvider>
      <div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:gap-8 xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
          <div className="min-w-0">
            {/* Same height as the vehicles heading, so both columns start level. */}
            <h1 className="mb-4 font-serif text-3xl font-semibold leading-tight sm:text-4xl lg:flex lg:h-12 lg:items-center">
              Let&apos;s plan your trip
            </h1>
            {lostNote && <p className="-mt-2 mb-4 text-sm text-muted-foreground">{lostNote}</p>}
            <TripPlanner
              draft={edit}
              setDraft={setEdit}
              pickupZone={pickupZone}
              dropoffZone={dropoffZone}
              showAirportTab={showAirportTab}
              routeText={routeText}
              routeUpdating={loading || !tripUpToDate}
              problem={timeProblem ?? (triedContinue ? missingDetail : null)}
              unpicked={unpickedShown}
              onPlacePicked={onPlacePicked}
              extras={form}
              onExtrasChange={(patch) => setForm((f) => ({ ...f, ...patch }))}
              disabled={checking}
            />
          </div>

          <section aria-labelledby="vehicles-heading" className="min-w-0">
            <h2
              id="vehicles-heading"
              className="mb-4 font-serif text-[1.75rem] font-semibold leading-tight sm:text-[2rem] lg:flex lg:h-12 lg:items-center"
            >
              {isBusQuote ? "Select Your Bus" : "Select Your Vehicle"}
            </h2>

            {!data && !loading && !error && (
              <div className="rounded-2xl border border-dashed bg-card/60 px-6 py-16 text-center text-sm text-muted-foreground">
                Add your pickup, {edit.type === "HOURLY" ? "hours" : "drop-off"} and time to see{" "}
                {isBusQuote ? "our buses" : "our vehicles and fixed prices"}.
              </div>
            )}

            {/* Only on first load: re-pricing must not push the cards down the page. */}
            {loading && !data && (
              <div className="flex items-center gap-2 py-16 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin" />
                {isBusQuote ? "Loading available buses…" : "Calculating your fixed price…"}
              </div>
            )}

            {error && !loading && (
              <div className="mb-4 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
                {error}
                {quoteFailed && (
                  <div className="mt-2 flex flex-wrap gap-x-4 font-semibold">
                    <button type="button" className="min-h-11 underline" onClick={() => fetchQuotes()}>
                      Try again
                    </button>
                    <Link href="/contact" className="inline-flex min-h-11 items-center underline">
                      Request a quote
                    </Link>
                  </div>
                )}
              </div>
            )}

            {data && (
              <VehiclePicker
                isBus={isBusQuote}
                groups={groupedStandard}
                quotes={data.quotes}
                selectedId={selectedId}
                onSelect={setSelectedId}
                party={party}
                onPassengers={setPassengers}
                updating={loading || !tripUpToDate}
              />
            )}

            <div className="mt-5">
              {blocker && (
                <p
                  aria-live="polite"
                  className={cn(
                    "mb-3 text-center text-sm",
                    triedContinue && blocker === tripProblem ? "text-destructive" : "text-muted-foreground",
                  )}
                >
                  {blocker}
                </p>
              )}
              <Button
                variant="gold"
                size="lg"
                className="h-12 w-full rounded-xl"
                onClick={goToCheckout}
                disabled={checking}
              >
                {checking ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Checking your trip…
                  </>
                ) : (
                  <>
                    Continue <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
              <div className="mt-3 text-center">
                <Link
                  href="/"
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
                >
                  <ArrowLeft className="h-4 w-4" /> Home
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </MapsProvider>
  );
}
