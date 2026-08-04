"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Briefcase, ChevronLeft, ChevronRight, Users } from "lucide-react";
import { useServiceCategory } from "./service-category-context";
import { cn } from "@/lib/utils";

interface FleetItem {
  name: string;
  images: string[];
  passengers: string;
  luggage: string;
  description: string;
}

const FLEET: FleetItem[] = [
  {
    name: "Premium sedan",
    images: [
      "/fleet-sedan-1.jpg",
      "/fleet-sedan-2.jpg",
      "/fleet-sedan-3.jpg",
      "/fleet-sedan-4.jpg",
      "/premium-sedan-new-1.jpg",
    ],
    passengers: "3",
    luggage: "3",
    description: "Mercedes-Benz E-Class, Lexus ES, Cadillac CT6, or similar.",
  },
  {
    name: "Premium SUV",
    images: [
      "/fleet-suv-1.jpg",
      "/fleet-suv-2.jpg",
      "/premium-suv-new-3.jpg",
      "/premium-suv-new-2.jpg",
    ],
    passengers: "4-6",
    luggage: "4-7",
    description: "Chevrolet Suburban, GMC Yukon, or similar.",
  },
  {
    name: "First class",
    images: [
      "/fleet-firstclass-1.jpg",
      "/fleet-firstclass-2.jpg",
      "/fleet-firstclass-3.jpg",
      "/sedan-new-1.jpg",
      "/sedan-new-3.jpg",
      "/first-class-2.jpg",
      "/first-class-3.jpg",
    ],
    passengers: "3-6",
    luggage: "3-6",
    description: "Cadillac Escalade, Mercedes-Benz S-Class, or similar.",
  },
  {
    name: "Sprinter van",
    images: ["/sprinter-van-main.jpg", "/fleet-van.jpg"],
    passengers: "11",
    luggage: "12",
    description: "Mercedes-Benz Sprinter, Ford Transit, or similar.",
  },
  {
    name: "Charter bus",
    images: [
      "/buses/charter-main.jpg",
      "/buses/mini.jpg",
      "/buses/mid.jpg",
      "/buses/large.jpg",
      "/buses/full-size.jpg",
    ],
    passengers: "12-56",
    luggage: "20+",
    description: "Executive minibus, mid-size & full-size motor coaches, or similar.",
  },
];

/** Per-card image gallery — swipe (touch) or click arrows / dots. */
function CardGallery({ images, alt }: { images: string[]; alt: string }) {
  const [i, setI] = useState(0);
  const startX = useRef<number | null>(null);
  const n = images.length;
  const go = (d: number) => setI((p) => (p + d + n) % n);

  const navBtn =
    "absolute top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-foreground shadow-md backdrop-blur transition hover:bg-white hover:text-gold";

  return (
    <div
      className="relative aspect-[16/9] w-full overflow-hidden bg-white"
      onTouchStart={(e) => (startX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (startX.current === null) return;
        const dx = e.changedTouches[0].clientX - startX.current;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        startX.current = null;
      }}
    >
      {images.map((src, idx) => (
        <Image
          key={src}
          src={src}
          alt={`${alt} — ${idx + 1}`}
          fill
          sizes="(max-width: 640px) 85vw, 45vw"
          className={cn(
            "object-cover transition-opacity duration-300",
            idx === i ? "opacity-100" : "opacity-0",
          )}
        />
      ))}

      {n > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous photo"
            onClick={() => go(-1)}
            className={cn(navBtn, "left-3")}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Next photo"
            onClick={() => go(1)}
            className={cn(navBtn, "right-3")}
          >
            <ChevronRight className="h-5 w-5" />
          </button>
          <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-1.5">
            {images.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Go to photo ${idx + 1}`}
                onClick={() => setI(idx)}
                className="-m-2.5 p-2.5"
              >
                <span
                  className={cn(
                    "block h-1.5 rounded-full transition-all",
                    idx === i ? "w-5 bg-white" : "w-1.5 bg-white/60 hover:bg-white/90",
                  )}
                />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function FleetCarousel() {
  const { category } = useServiceCategory();
  const trackRef = useRef<HTMLDivElement>(null);

  if (category === "CHARTER_BUS") return null;

  const scrollBy = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>("[data-card]");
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
              Travel in Comfort and Style
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              Whether you need a luxury sedan or a spacious SUV, every ride
              delivers a first-class experience.
            </p>
          </div>
          <div className="hidden shrink-0 gap-2 sm:flex">
            <button type="button" onClick={() => scrollBy(-1)} aria-label="Previous vehicles" className={arrowBtn}>
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button type="button" onClick={() => scrollBy(1)} aria-label="Next vehicles" className={arrowBtn}>
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Category track — two cards per view, swipeable */}
        <div
          ref={trackRef}
          className="no-scrollbar mt-10 flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth pb-2"
        >
          {FLEET.map((v) => (
            <article
              key={v.name}
              data-card
              className="w-[85%] shrink-0 snap-start overflow-hidden rounded-2xl border bg-card shadow-card sm:w-[calc(50%-12px)]"
            >
              <CardGallery images={v.images} alt={v.name} />
              <div className="p-6">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-xl font-bold tracking-tight">
                    {v.name}
                  </h3>
                  <div className="flex shrink-0 items-center gap-3 text-sm font-semibold">
                    <span className="flex items-center gap-1.5">
                      <Users className="h-4 w-4 text-gold" /> {v.passengers}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Briefcase className="h-4 w-4 text-gold" /> {v.luggage}
                    </span>
                  </div>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {v.description}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
