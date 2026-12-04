"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRight,
  Bus,
  Car,
  ChevronRight,
  Plane,
  Users,
  type LucideIcon,
} from "lucide-react";
import { BookingWidget } from "@/components/booking/booking-widget";
import type { BookingType, VehicleGroup } from "@/lib/booking-draft";
import type { LatLngLiteral } from "@/lib/geo-bias";
import { cn } from "@/lib/utils";

type ServiceCategory = "CHAUFFEUR" | "AIRPORT" | "CHARTER_BUS";

const PILLS: { label: string; icon: LucideIcon; category: ServiceCategory }[] = [
  { label: "Chauffeur", icon: Car, category: "CHAUFFEUR" },
  { label: "Airport", icon: Plane, category: "AIRPORT" },
  { label: "Charter Bus", icon: Bus, category: "CHARTER_BUS" },
];

export function ServiceBookingHero({
  image,
  video,
  imageAlt,
  eyebrow,
  headline,
  serviceTitle,
  defaultType = "ONE_WAY",
  breadcrumbHref = "/",
  breadcrumbLabel = "Home",
  passengers = "1–56 passengers",
  near,
  timeZone,
  airportCodes,
  submitLabel,
}: {
  image?: string;
  video?: string;
  imageAlt: string;
  eyebrow: string;
  headline: string;
  serviceTitle: string;
  defaultType?: BookingType;
  breadcrumbHref?: string;
  breadcrumbLabel?: string;
  passengers?: string;
  /** A destination page's city: suggestions lean to it, and "today" is its date. */
  near?: LatLngLiteral;
  timeZone?: string;
  airportCodes?: readonly string[];
  submitLabel?: string;
}) {
  const [category, setCategory] = useState<ServiceCategory>(
    defaultType === "AIRPORT_TRANSFER" ? "AIRPORT" : "CHAUFFEUR",
  );
  const [tripType, setTripType] = useState<BookingType>(
    defaultType === "AIRPORT_TRANSFER" ? "ONE_WAY" : defaultType,
  );
  const isAirport = category === "AIRPORT";
  const effectiveType: BookingType = isAirport ? "AIRPORT_TRANSFER" : tripType;
  const effectiveVehicleGroup: VehicleGroup =
    category === "CHARTER_BUS" ? "BUS" : "STANDARD";

  return (
    <section
      role="img"
      aria-label={imageAlt}
      className="relative isolate overflow-hidden bg-obsidian bg-cover bg-center"
      style={image ? { backgroundImage: `url(${image})` } : undefined}
    >
      {/* Background video (falls back to the bg image / obsidian while loading) */}
      {video && (
        <video
          className="absolute inset-0 -z-10 h-full w-full object-cover"
          autoPlay
          loop
          muted
          playsInline
          poster={image}
          aria-hidden
        >
          <source src={video} type="video/mp4" />
        </video>
      )}

      {/* Legibility overlay — darker on the left where the content sits */}
      <div
        className="absolute inset-0 -z-10 bg-gradient-to-r from-black/85 via-black/70 to-black/30"
        aria-hidden
      />
      <div
        className="absolute inset-0 -z-10 bg-gradient-to-t from-black/70 via-transparent to-black/30"
        aria-hidden
      />

      <div className="container pb-14 pt-10 sm:pb-20 sm:pt-12">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-8 text-sm text-white/60">
          <ol className="flex items-center gap-1.5">
            <li>
              <Link href={breadcrumbHref} className="hover:text-white">
                {breadcrumbLabel}
              </Link>
            </li>
            <ChevronRight className="h-4 w-4" aria-hidden />
            <li aria-current="page" className="font-medium text-white/90">
              {serviceTitle}
            </li>
          </ol>
        </nav>

        <div className="max-w-xl">
          {/* Service pills */}
          <div className="grid grid-cols-3 gap-1 rounded-2xl border border-white/20 bg-white/10 p-1 backdrop-blur sm:inline-flex">
            {PILLS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setCategory(p.category)}
                aria-pressed={p.category === category}
                className={cn(
                  "flex items-center justify-center gap-0.5 rounded-full px-1 py-1.5 text-[10.5px] font-semibold transition-colors sm:gap-1.5 sm:px-3.5 sm:text-[13px]",
                  p.category === category
                    ? "bg-white text-obsidian"
                    : "text-white/80 hover:bg-white/10",
                )}
              >
                <p.icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{p.label}</span>
              </button>
            ))}
          </div>

          <p className="mt-6 text-xs font-semibold uppercase tracking-luxe text-white/70">
            {eyebrow}
          </p>
          <h1 className="mt-2 font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-[3.25rem]">
            {headline}
          </h1>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-sm font-medium text-white/80">
              <Users className="h-4 w-4" /> {passengers}
            </span>
            <Link
              href="/services/corporate-travel"
              className="flex items-center gap-1 text-sm font-semibold text-white hover:underline"
            >
              For business <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Booking widget card */}
          <div id="book" className="mt-5 scroll-mt-24">
            <BookingWidget
              controlledType={effectiveType}
              onTypeChange={setTripType}
              controlledVehicleGroup={effectiveVehicleGroup}
              near={near}
              timeZone={timeZone}
              airportCodes={airportCodes}
              submitLabel={submitLabel}
            />
          </div>

          <p className="mt-4 text-center text-[13px] text-white/70">
            Instant fixed quote · No account needed · Free cancellation up to 24h
          </p>
        </div>
      </div>
    </section>
  );
}
