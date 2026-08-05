"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, Bus, Car, Plane, Users, type LucideIcon } from "lucide-react";
import { BookingWidget } from "@/components/booking/booking-widget";
import { paramsToDraft, type BookingType } from "@/lib/booking-draft";
import { useServiceCategory, type ServiceCategory } from "./service-category-context";
import { cn } from "@/lib/utils";

/**
 * The pills (Chauffeur / Airport / Charter Bus) pick a *service category*,
 * shared via ServiceCategoryContext so the sections below the hero (fleet
 * carousel vs. bus showcase) can react to it too. Chauffeur/Charter Bus
 * also drive which slice of the fleet gets quoted on /book (standard cars
 * vs. buses) — everything else about them is cosmetic (hero image,
 * marketing framing). The tabs inside the widget (One-way / Roundtrip /
 * Hourly) pick the *trip type*, independent of category. Airport is the
 * one exception — it has its own dedicated flow with no trip-type tabs at
 * all, so selecting it always forces AIRPORT_TRANSFER.
 */
const PILLS: { label: string; icon: LucideIcon; category: ServiceCategory }[] = [
  { label: "Chauffeur", icon: Car, category: "CHAUFFEUR" },
  { label: "Airport", icon: Plane, category: "AIRPORT" },
  { label: "Charter Bus", icon: Bus, category: "CHARTER_BUS" },
];

export function HeroBooking() {
  const sp = useSearchParams();
  const [initialDraft] = useState(() => paramsToDraft(sp));
  const { category, setCategory } = useServiceCategory();
  const initialCategory = useMemo<ServiceCategory>(() => {
    if (initialDraft.type === "AIRPORT_TRANSFER") return "AIRPORT";
    return initialDraft.vehicleGroup === "BUS" ? "CHARTER_BUS" : "CHAUFFEUR";
  }, [initialDraft]);
  // Seed the shared category from the URL once on mount (can't be done in
  // useState's initializer since the context default is fixed at Provider
  // mount, before this component knows about the URL).
  useEffect(() => {
    setCategory(initialCategory);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [tripType, setTripType] = useState<BookingType>(
    initialDraft.type === "AIRPORT_TRANSFER" ? "ONE_WAY" : initialDraft.type,
  );
  const isAirport = category === "AIRPORT";
  const isCharterBus = category === "CHARTER_BUS";
  const effectiveType: BookingType = isAirport ? "AIRPORT_TRANSFER" : tripType;
  const effectiveVehicleGroup = isCharterBus ? "BUS" : "STANDARD";

  return (
    <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
      {/* Left — pills, headline, booking card */}
      <div className="animate-fade-up">
        {/* Service pills — switch the booking mode in place (no navigation) */}
        <div className="grid grid-cols-3 gap-1 rounded-2xl border bg-card p-1 shadow-sm sm:inline-flex">
          {PILLS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => setCategory(p.category)}
              aria-pressed={p.category === category}
              className={cn(
                "flex items-center justify-center gap-0.5 rounded-full px-1 py-2.5 text-[10.5px] font-semibold transition-colors sm:gap-1.5 sm:px-3.5 sm:text-[13px]",
                p.category === category
                  ? "bg-lavender text-foreground"
                  : "text-muted-foreground hover:bg-accent",
              )}
            >
              <p.icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{p.label}</span>
            </button>
          ))}
        </div>

        <h1 className="mt-5 font-display text-[1.75rem] font-extrabold leading-[1.08] tracking-tight text-foreground sm:text-4xl lg:text-[2.4rem]">
          Book Your Bay Area
          <br />
          Chauffeur Service
        </h1>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Users className="h-4 w-4 text-gold" />{" "}
            {isCharterBus ? "12–56 passengers" : "1–11 passengers"}
          </span>
          <Link
            href="/services/corporate-travel"
            className="flex items-center gap-1 text-sm font-semibold text-gold hover:underline"
          >
            For business <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div id="book" className="mt-4 scroll-mt-24">
          <BookingWidget
            controlledType={effectiveType}
            onTypeChange={setTripType}
            controlledVehicleGroup={effectiveVehicleGroup}
            initialDraft={initialDraft}
          />
        </div>
      </div>

      {/* Right — vehicle photo (crossfades to the jet in Airport mode) */}
      <div className="relative hidden lg:block">
        <div className="relative aspect-[7/6] overflow-hidden rounded-3xl shadow-card">
          <Image
            src="/hero-escalade.jpg"
            alt="Black Cadillac Escalade overlooking the Golden Gate Bridge"
            fill
            priority
            sizes="(max-width: 1024px) 0px, 45vw"
            className={cn(
              "object-cover transition-opacity duration-500",
              !isAirport && !isCharterBus ? "opacity-100" : "opacity-0",
            )}
          />
          <Image
            src="/hero-jet.jpg"
            alt="Black Cadillac Escalade beside a private jet on the tarmac"
            fill
            sizes="(max-width: 1024px) 0px, 45vw"
            className={cn(
              "object-cover transition-opacity duration-500",
              isAirport ? "opacity-100" : "opacity-0",
            )}
          />
          <Image
            src="/hero-minibus.jpg"
            alt="Charter bus in the city"
            fill
            sizes="(max-width: 1024px) 0px, 45vw"
            className={cn(
              "object-cover transition-opacity duration-500",
              isCharterBus ? "opacity-100" : "opacity-0",
            )}
          />
        </div>
        <div className="absolute -bottom-4 -left-4 rounded-2xl border bg-card px-4 py-3 shadow-card">
          <div className="text-xl font-extrabold text-foreground">5.0★</div>
          <div className="text-[11px] text-muted-foreground">Rated by Bay Area execs</div>
        </div>
      </div>
    </div>
  );
}
