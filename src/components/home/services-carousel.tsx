"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { SIGNATURE_EVENTS } from "@/lib/events-data";

interface ServiceItem {
  title: string;
  image: string;
  description: string;
  href: string;
}

const SERVICES: ServiceItem[] = [
  {
    title: "Airport Transfers",
    image: "/service-airport.jpg",
    description: "Flight-tracked pickups and drop-offs at SFO, OAK & SJC.",
    href: "/services/airport-transfers",
  },
  {
    title: "Corporate Travel",
    image: "/service-corporate.jpg",
    description: "Executive transport for meetings, roadshows, and teams.",
    href: "/services/corporate-travel",
  },
  {
    title: "Events & Nights Out",
    image: "/service-events.jpg",
    description: "Concerts, games, and galas — arrive together, in style.",
    href: SIGNATURE_EVENTS[0] ? `/events/${SIGNATURE_EVENTS[0].slug}` : "/contact",
  },
  {
    title: "Wine Country Tours",
    image: "/service-wine.jpg",
    description: "Chauffeured Napa & Sonoma days, planned around you.",
    href: "/services/special-tours",
  },
  {
    title: "Hourly Chauffeur",
    image: "/service-hourly.jpg",
    description: "A dedicated driver by the hour, with unlimited stops.",
    href: "/services/chauffeur-services",
  },
  {
    title: "Group & Van Service",
    image: "/service-van.jpg",
    description: "Sprinters and vans for tours, teams, and airport runs.",
    href: "/services/van-service",
  },
  {
    title: "Ski Transfers",
    image: "/service-ski.jpg",
    description: "Comfortable transfers to ski resorts with extra space.",
    href: "/#book",
  },
];

export function ServicesCarousel() {
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollBy = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>("[data-scard]");
    const amount = card ? card.offsetWidth + 24 : el.clientWidth * 0.8;
    el.scrollBy({ left: dir * amount, behavior: "smooth" });
  };

  const arrowBtn =
    "flex h-11 w-11 items-center justify-center rounded-full border text-muted-foreground transition-colors hover:border-gold hover:text-gold";

  return (
    <section className="py-14 sm:py-20">
      <div className="container">
        {/* Header */}
        <div className="flex items-start justify-between gap-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              Our Services
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              From solo airport runs to full group charters — every trip covered
              with comfort and precision.
            </p>
          </div>
          <div className="hidden shrink-0 gap-2 sm:flex">
            <button type="button" onClick={() => scrollBy(-1)} aria-label="Previous services" className={arrowBtn}>
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button type="button" onClick={() => scrollBy(1)} aria-label="Next services" className={arrowBtn}>
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Swipeable track */}
        <div
          ref={trackRef}
          className="no-scrollbar mt-10 flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth pb-2"
        >
          {SERVICES.map((s) => (
            <Link
              key={s.title}
              href={s.href}
              data-scard
              className="group w-[78%] shrink-0 snap-start sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)]"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-secondary shadow-sm">
                <Image
                  src={s.image}
                  alt={s.title}
                  fill
                  sizes="(max-width: 640px) 78vw, (max-width: 1024px) 45vw, 30vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <h3 className="mt-5 font-display text-xl font-bold tracking-tight">
                {s.title}
              </h3>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
                {s.description}
              </p>
              <span className="mt-4 inline-block text-sm font-semibold text-gold group-hover:underline">
                View
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
