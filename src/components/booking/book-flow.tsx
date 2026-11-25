"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Baby,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  Loader2,
  Lock,
  LuggageIcon,
  MapPin,
  Maximize2,
  Minus,
  Plane,
  Plus,
  Send,
  Users,
  X,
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
import { paramsToDraft } from "@/lib/booking-draft";
import {
  BOOKING_TYPE_LABELS,
  CHAUFFEUR_CATEGORY_BY_SLUG,
  CHAUFFEUR_CATEGORY_LABELS,
  CHAUFFEUR_CATEGORY_ORDER,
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
import { getResolvedPlace } from "./use-place-time-zone";

interface LineItem {
  key: string;
  label: string;
  amount: number;
  meta?: string;
}
interface Breakdown {
  lineItems: LineItem[];
  subtotal: number;
  gratuity: number;
  gratuityPct: number;
  taxes: number;
  total: number;
  depositAmount: number;
  distanceMiles: number;
  durationMinutes: number;
}
interface VehicleQuote {
  vehicle: {
    id: string;
    slug: string;
    name: string;
    vehicleClass: string;
    description: string;
    imageUrl: string;
    gallery: string[];
    passengers: number;
    luggage: number;
    amenities: string[];
    minHours: number;
    fitsRequest: boolean;
  };
  breakdown: Breakdown;
}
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

/** Quick group-size shortcuts for the charter bus grid — mirrors the four
 * bus tiers (Mini/Mid/Large/Full-Size), lets a rider jump straight to
 * "I have ~20 people" instead of tapping the passenger counter 20 times. */
const GROUP_SIZE_TIERS = [
  { label: "1 - 12", min: 1, max: 12 },
  { label: "13 - 28", min: 13, max: 28 },
  { label: "29 - 35", min: 29, max: 35 },
  { label: "36 - 56", min: 36, max: 56 },
] as const;

/** Full-screen lightbox for a gallery — opened via the expand button.
 * Own left/right nav + Escape/backdrop to close. */
function ImageLightbox({
  images,
  alt,
  startAt,
  onClose,
}: {
  images: string[];
  alt: string;
  startAt: number;
  onClose: () => void;
}) {
  const [i, setI] = useState(startAt);
  const n = images.length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") setI((p) => (p - 1 + n) % n);
      if (e.key === "ArrowRight") setI((p) => (p + 1) % n);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [n, onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4"
      onClick={(e) => {
        // The viewer is inside the vehicle card; don't select it on close.
        e.stopPropagation();
        onClose();
      }}
    >
      <button
        type="button"
        aria-label="Close"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
      >
        <X className="h-5 w-5" />
      </button>
      <div className="relative h-full max-h-[85vh] w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
        <Image
          src={images[i]}
          alt={`${alt} — photo ${i + 1}`}
          fill
          sizes="90vw"
          className="object-contain"
        />
        {n > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => setI((p) => (p - 1 + n) % n)}
              className="absolute left-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-foreground shadow-md hover:bg-white"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => setI((p) => (p + 1) % n)}
              className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-foreground shadow-md hover:bg-white"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <div className="absolute -bottom-8 left-1/2 flex -translate-x-1/2 gap-1.5">
              {images.map((_, idx) => (
                <span
                  key={idx}
                  className={cn(
                    "h-1.5 rounded-full transition-all",
                    idx === i ? "w-5 bg-white" : "w-1.5 bg-white/50",
                  )}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** Small swipeable/arrow-navigable photo gallery for a vehicle card —
 * exterior, interior, whatever's in the vehicle's `gallery` array. Falls
 * back to a single static image when there's nothing to page through.
 * Arrow/expand clicks stop propagation so they don't also select the card;
 * the expand button opens a full-screen lightbox for a closer look. */
function VehicleImageGallery({
  images,
  alt,
  className,
  overlay,
}: {
  images: string[];
  alt: string;
  className?: string;
  overlay?: React.ReactNode;
}) {
  const [i, setI] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const n = images.length;
  const go = (e: React.MouseEvent, d: number) => {
    e.stopPropagation();
    e.preventDefault();
    setI((p) => (p + d + n) % n);
  };

  return (
    <div className={cn("relative overflow-hidden bg-secondary", className)}>
      {images.map((src, idx) => (
        <Image
          key={src}
          src={src}
          alt={`${alt} — photo ${idx + 1}`}
          fill
          sizes="150px"
          className={cn(
            "object-cover transition-opacity duration-300",
            idx === i ? "opacity-100" : "pointer-events-none opacity-0",
          )}
        />
      ))}
      <button
        type="button"
        aria-label="Expand photo"
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          setLightboxOpen(true);
        }}
        className="absolute right-1 top-1 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-foreground shadow-sm hover:bg-white"
      >
        <Maximize2 className="h-3 w-3" />
      </button>
      {n > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous photo"
            onClick={(e) => go(e, -1)}
            className="absolute left-1 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-foreground shadow-sm hover:bg-white"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Next photo"
            onClick={(e) => go(e, 1)}
            className="absolute right-1 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-foreground shadow-sm hover:bg-white"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <div className="absolute bottom-1 left-1/2 z-10 flex -translate-x-1/2 gap-1">
            {images.map((_, idx) => (
              <span
                key={idx}
                className={cn(
                  "h-1 rounded-full transition-all",
                  idx === i ? "w-3 bg-white" : "w-1 bg-white/60",
                )}
              />
            ))}
          </div>
        </>
      )}
      {overlay}
      {lightboxOpen && (
        <ImageLightbox
          images={images}
          alt={alt}
          startAt={i}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </div>
  );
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

  const setPassengers = useCallback(
    (n: number) => {
      const params = new URLSearchParams(sp.toString());
      params.set("pax", String(n));
      router.replace(`/book?${params.toString()}`);
    },
    [sp, router],
  );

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

  /** Standard (non-bus) vehicles grouped one card per vehicleClass instead
   * of one per individual vehicle — Premium Sedan, Premium SUV, First
   * Class (Executive Sprinter), Sprinter Van. Each card picks the
   * cheapest fitting vehicle in its class as the "representative" that
   * actually gets booked. */
  const groupedStandard = useMemo(() => {
    if (!data) return [];
    const byCategory = new Map<string, VehicleQuote[]>();
    for (const q of data.quotes) {
      const category =
        CHAUFFEUR_CATEGORY_BY_SLUG[q.vehicle.slug] ?? q.vehicle.vehicleClass;
      const arr = byCategory.get(category) ?? [];
      arr.push(q);
      byCategory.set(category, arr);
    }
    return [...byCategory.entries()]
      .map(([category, members]) => {
        const fitting = members.filter((m) => m.vehicle.fitsRequest);
        const pool = fitting.length ? fitting : members;
        const rep = pool.reduce((a, b) =>
          a.breakdown.total <= b.breakdown.total ? a : b,
        );
        const passengers = members.map((m) => m.vehicle.passengers);
        const luggage = members.map((m) => m.vehicle.luggage);
        return {
          category,
          label: CHAUFFEUR_CATEGORY_LABELS[category] ?? category,
          description: `${members.map((m) => m.vehicle.name).join(", ")}, or similar`,
          imageUrl: rep.vehicle.imageUrl,
          gallery: rep.vehicle.gallery?.length ? rep.vehicle.gallery : [rep.vehicle.imageUrl],
          passengersMin: Math.min(...passengers),
          passengersMax: Math.max(...passengers),
          luggageMin: Math.min(...luggage),
          luggageMax: Math.max(...luggage),
          fits: fitting.length > 0,
          // The ride price alone; the tip is added once chosen.
          price: round2(rep.breakdown.total - rep.breakdown.gratuity),
          representativeId: rep.vehicle.id,
          memberIds: members.map((m) => m.vehicle.id),
        };
      })
      .sort(
        (a, b) =>
          CHAUFFEUR_CATEGORY_ORDER.indexOf(a.category) -
          CHAUFFEUR_CATEGORY_ORDER.indexOf(b.category),
      );
  }, [data]);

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

  if (missingTrip && recovering) {
    return (
      <div className="flex items-center justify-center gap-2 py-32 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" /> Restoring your trip…
      </div>
    );
  }

  if (missingTrip) {
    return (
      <div className="mx-auto max-w-md py-24 text-center">
        <h2 className="font-serif text-2xl font-semibold">
          {editParams ? "Please check your trip details" : "We lost your trip details"}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {editParams
            ? "This trip was saved before we updated booking. Please choose its addresses and times again."
            : "This can happen after navigating back from payment. Please start your booking again — it only takes a moment."}
        </p>
        <Button
          variant="gold"
          size="lg"
          className="mt-6"
          onClick={() => router.push(editParams ? `/?${editParams}#book` : "/#book")}
        >
          {editParams ? "Edit trip details" : "Start a new booking"}
        </Button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      {/* ── Left: trip + vehicle selection ── */}
      <div>
        <Link
          href={`/?${sp.toString()}#book`}
          className="mb-2 inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Edit trip details
        </Link>

        {/* Trip summary */}
        <div className="rounded-xl border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="gold">{BOOKING_TYPE_LABELS[draft.type]}</Badge>
            {/* Bus requests have no route. */}
            {data && (draft.type === "HOURLY" || !isBusQuote) && (
              <span className="text-xs text-muted-foreground">
                {draft.type !== "HOURLY"
                  ? `~${data.distanceMiles} mi · ~${data.durationMinutes} min`
                  : selected && selected.vehicle.minHours > draft.hours
                    ? `${selected.vehicle.minHours} hours (minimum for this vehicle)`
                    : `${draft.hours} hours`}
              </span>
            )}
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
              </span>
              <span className="flex items-center gap-1">
                <Briefcase className="h-3.5 w-3.5" /> {draft.luggage}
              </span>
              {draft.flightNumber && (
                <span className="flex items-center gap-1">
                  <Plane className="h-3.5 w-3.5" /> {draft.flightNumber}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Vehicle selection */}
        <h2 className="mb-4 mt-8 font-serif text-2xl font-semibold">
          {draft.vehicleGroup === "BUS" ? "Select Your Bus" : "Select Your Vehicle"}
        </h2>

        {/* Only on first load: re-pricing must not push the form down the page. */}
        {loading && !data && (
          <div className="flex items-center gap-2 py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            {isBusQuote ? "Loading available buses…" : "Calculating your fixed price…"}
          </div>
        )}

        {error && !loading && (
          <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
            {error}
            {!data && (
              <div className="mt-2 flex flex-wrap gap-x-4 font-semibold">
                <Link href={`/?${sp.toString()}#book`} className="underline">
                  Edit trip details
                </Link>
                <button type="button" className="underline" onClick={() => fetchQuotes()}>
                  Try again
                </button>
                <Link href="/contact" className="underline">
                  Request a quote
                </Link>
              </div>
            )}
          </div>
        )}

        {draft.vehicleGroup === "BUS" ? (
          <>
            {/* Quick group-size shortcut */}
            <div className="mb-4 flex flex-wrap gap-2">
              {GROUP_SIZE_TIERS.map((tier) => {
                const active =
                  draft.passengers >= tier.min && draft.passengers <= tier.max;
                return (
                  <button
                    key={tier.label}
                    type="button"
                    onClick={() => setPassengers(tier.max)}
                    className={cn(
                      "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                      active
                        ? "border-gold bg-gold text-gold-foreground"
                        : "hover:border-foreground/30",
                    )}
                  >
                    {tier.label}
                  </button>
                );
              })}
            </div>

            {!loading &&
              data &&
              !data.quotes.some((q) => q.vehicle.fitsRequest) && (
                <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">
                  {draft.passengers} passengers exceeds our largest bus
                  (Full-Size, up to 56). For larger groups,{" "}
                  <Link href="/contact" className="font-semibold underline">
                    contact us
                  </Link>{" "}
                  to coordinate multiple vehicles.
                </div>
              )}

            <div className="grid gap-4 sm:grid-cols-2">
              {data?.quotes.map((q) => {
                const isSel = q.vehicle.id === selectedId;
                const fits = q.vehicle.fitsRequest;
                return (
                  <div
                    key={q.vehicle.id}
                    role="button"
                    tabIndex={fits ? 0 : -1}
                    aria-disabled={!fits}
                    onClick={() => fits && setSelectedId(q.vehicle.id)}
                    onKeyDown={(e) => {
                      if (fits && (e.key === "Enter" || e.key === " ")) {
                        e.preventDefault();
                        setSelectedId(q.vehicle.id);
                      }
                    }}
                    className={cn(
                      "relative flex flex-col rounded-xl border bg-card p-5 text-left transition-all",
                      fits
                        ? cn("cursor-pointer", isSel ? "border-gold ring-2 ring-gold/30" : "hover:border-foreground/30")
                        : "cursor-not-allowed opacity-60",
                    )}
                  >
                    {isSel && (
                      <span className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-gold text-gold-foreground">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    )}
                    <div className="font-serif text-lg font-semibold">
                      {q.vehicle.name}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {q.vehicle.description}
                    </p>
                    <VehicleImageGallery
                      images={q.vehicle.gallery?.length ? q.vehicle.gallery : [q.vehicle.imageUrl]}
                      alt={q.vehicle.name}
                      className="mt-3 h-32 w-full rounded-lg"
                      overlay={
                        !fits && (
                          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-background/80 px-3 text-center text-xs font-medium text-amber-700">
                            Below requested capacity
                          </div>
                        )
                      }
                    />
                    <div className="mt-3 flex items-end justify-between">
                      <span className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Users className="h-4 w-4" /> {q.vehicle.passengers}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="space-y-4">
            {groupedStandard.map((g) => {
              const isSel = g.memberIds.includes(selectedId ?? "");
              const passengerRange =
                g.passengersMin === g.passengersMax
                  ? `${g.passengersMin}`
                  : `${g.passengersMin}-${g.passengersMax}`;
              const luggageRange =
                g.luggageMin === g.luggageMax
                  ? `${g.luggageMin}`
                  : `${g.luggageMin}-${g.luggageMax}`;
              return (
                <div
                  key={g.category}
                  role="button"
                  tabIndex={g.fits ? 0 : -1}
                  aria-disabled={!g.fits}
                  onClick={() => g.fits && setSelectedId(g.representativeId)}
                  onKeyDown={(e) => {
                    if (g.fits && (e.key === "Enter" || e.key === " ")) {
                      e.preventDefault();
                      setSelectedId(g.representativeId);
                    }
                  }}
                  className={cn(
                    "flex w-full gap-3 rounded-xl border bg-card p-3 text-left transition-all sm:gap-4 sm:p-4",
                    g.fits
                      ? cn("cursor-pointer", isSel ? "border-gold ring-2 ring-gold/30" : "hover:border-foreground/30")
                      : "cursor-not-allowed opacity-50",
                  )}
                >
                  <VehicleImageGallery
                    images={g.gallery}
                    alt={g.label}
                    className="h-24 w-28 shrink-0 rounded-lg sm:w-36"
                  />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                      <div className="min-w-0">
                        <div className="font-serif text-lg font-semibold">
                          {g.label}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {g.description}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 whitespace-nowrap text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Users className="h-3 w-3" /> {passengerRange}
                          </span>
                          <span className="flex items-center gap-1">
                            <Briefcase className="h-3 w-3" /> {luggageRange}
                          </span>
                        </div>
                      </div>
                      <div className="sm:text-right">
                        <div className="font-serif text-xl font-semibold">
                          {formatCurrency(g.price)}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          Ride price · tip not included
                        </div>
                      </div>
                    </div>
                    {!g.fits && (
                      <span className="mt-1 text-[11px] font-medium text-amber-600">
                        Below requested capacity
                      </span>
                    )}
                    {isSel && (
                      <span className="mt-auto inline-flex items-center gap-1 text-xs font-medium text-gold">
                        <Check className="h-3.5 w-3.5" /> Selected
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Right: fare + checkout ── */}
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
                {(draft.type === "AIRPORT_TRANSFER" || draft.flightNumber) && (
                  <label className="flex min-h-11 items-center gap-3 text-sm">
                    <input
                      type="checkbox"
                      checked={form.meetAndGreet}
                      onChange={(e) =>
                        // Both options read as Meet & Greet, so only one can be charged.
                        setForm({
                          ...form,
                          meetAndGreet: e.target.checked,
                          luggageAssistance: e.target.checked ? false : form.luggageAssistance,
                        })
                      }
                      className="h-5 w-5 shrink-0 accent-[hsl(var(--gold))]"
                    />
                    Add in-terminal meet &amp; greet
                  </label>
                )}

                <div className="space-y-3 rounded-lg border p-4">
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
                    <button
                      type="button"
                      role="switch"
                      aria-checked={form.luggageAssistance}
                      aria-label="Meet & Greet"
                      onClick={() =>
                        setForm({
                          ...form,
                          luggageAssistance: !form.luggageAssistance,
                          meetAndGreet: form.luggageAssistance ? form.meetAndGreet : false,
                        })
                      }
                      className={cn(
                        "relative h-6 w-11 shrink-0 rounded-full transition-colors before:absolute before:-inset-2.5",
                        form.luggageAssistance ? "bg-gold" : "bg-muted",
                      )}
                    >
                      <span
                        className={cn(
                          "absolute left-0 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform",
                          form.luggageAssistance ? "translate-x-[22px]" : "translate-x-0.5",
                        )}
                      />
                    </button>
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
                    <button
                      type="button"
                      role="switch"
                      aria-checked={form.travelingWithChild}
                      aria-label="Child seat"
                      onClick={() =>
                        setForm({ ...form, travelingWithChild: !form.travelingWithChild })
                      }
                      className={cn(
                        "relative h-6 w-11 shrink-0 rounded-full transition-colors before:absolute before:-inset-2.5",
                        form.travelingWithChild ? "bg-gold" : "bg-muted",
                      )}
                    >
                      <span
                        className={cn(
                          "absolute left-0 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform",
                          form.travelingWithChild ? "translate-x-[22px]" : "translate-x-0.5",
                        )}
                      />
                    </button>
                  </div>

                  {form.travelingWithChild && (
                    <div className="space-y-2 pt-1">
                      {(
                        [
                          {
                            key: "boosterSeatCount" as const,
                            label: "Youth booster seat",
                          },
                          {
                            key: "infantSeatCount" as const,
                            label: "Infant and child safety seat",
                          },
                        ]
                      ).map(({ key, label }) => (
                        <div key={key} className="flex items-center justify-between gap-3 sm:pl-12">
                          <p className="text-sm text-muted-foreground">{label}</p>
                          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                            <button
                              type="button"
                              onClick={() =>
                                setForm({ ...form, [key]: Math.max(0, form[key] - 1) })
                              }
                              disabled={form[key] === 0}
                              aria-label={`Fewer: ${label}`}
                              className="flex h-11 w-11 sm:h-8 sm:w-8 items-center justify-center rounded-full border disabled:opacity-40"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-4 text-center text-sm">{form[key]}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setForm({ ...form, [key]: Math.min(10, form[key] + 1) })
                              }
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
                  Select a vehicle to see your fare.
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
