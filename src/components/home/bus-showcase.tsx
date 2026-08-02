"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Armchair,
  BatteryCharging,
  DoorOpen,
  Luggage,
  Music2,
  Tv,
  Users,
  Wifi,
  Wind,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useServiceCategory } from "./service-category-context";
import { cn } from "@/lib/utils";

interface BusItem {
  name: string;
  passengers: number;
  image: string;
  description: string;
}

const BUSES: BusItem[] = [
  {
    name: "Mini Bus",
    passengers: 12,
    image: "/buses/mini.avif",
    description:
      "Ideal for short trips or smaller groups — a smart, efficient choice without sacrificing comfort.",
  },
  {
    name: "Mid-Size Bus",
    passengers: 28,
    image: "/buses/mid.avif",
    description:
      "A perfect blend of space and practicality — great for mid-size teams, tours, or executive outings.",
  },
  {
    name: "Large Bus",
    passengers: 35,
    image: "/buses/large.avif",
    description:
      "Designed for bigger groups who value comfort — more room, more ease, same first-class feel.",
  },
  {
    name: "Full-Size Bus",
    passengers: 56,
    image: "/buses/full-size.avif",
    description:
      "Our top-tier solution for large-scale travel — ultimate space, comfort, and onboard amenities.",
  },
];

const AMENITIES = [
  { icon: Wind, label: "Always the perfect temperature" },
  { icon: Tv, label: "Entertainment onboard" },
  { icon: Luggage, label: "Ample space for all your bags" },
  { icon: Music2, label: "Music to set the mood" },
  { icon: Armchair, label: "Relax with adjustable seating" },
  { icon: DoorOpen, label: "Restroom available for longer trips" },
  { icon: Wifi, label: "Stay connected on the go" },
  { icon: BatteryCharging, label: "Keep your devices charged" },
];

export function BusShowcase() {
  const { category } = useServiceCategory();
  if (category !== "CHARTER_BUS") return null;

  return (
    <section className="py-14 sm:py-20">
      <div className="container">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Choose the Right Bus for Your Journey
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            From compact rides to full-size comfort — explore premium vehicles
            suited to your group&apos;s needs.
          </p>
        </div>

        <div className="mt-12 space-y-5">
          {BUSES.map((bus, i) => {
            const textOnLeft = i % 2 === 0;
            return (
              <div
                key={bus.name}
                className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl sm:aspect-[32/9]"
              >
                <Image
                  src={bus.image}
                  alt={bus.name}
                  fill
                  sizes="100vw"
                  className="object-cover"
                  priority={i === 0}
                />
                <div
                  className={cn(
                    "absolute inset-0",
                    textOnLeft
                      ? "bg-gradient-to-r from-black/85 via-black/40 to-transparent"
                      : "bg-gradient-to-l from-black/85 via-black/40 to-transparent",
                  )}
                />
                <div
                  className={cn(
                    "absolute inset-y-0 flex w-full max-w-sm flex-col justify-center gap-4 p-6 sm:p-10",
                    textOnLeft ? "left-0 items-start text-left" : "right-0 items-start text-left sm:ml-auto",
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <h3 className="font-display text-2xl font-bold text-white sm:text-3xl">
                      {bus.name}
                    </h3>
                    <span className="flex items-center gap-1 text-sm text-white/80">
                      <Users className="h-4 w-4" /> {bus.passengers}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-white/80 sm:text-base">
                    {bus.description}
                  </p>
                  <Button variant="gold" asChild className="mt-1 w-fit rounded-xl">
                    <Link href="/#book">Get a quote</Link>
                  </Button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-5 rounded-2xl border bg-card p-6 sm:grid-cols-4 sm:p-8">
          {AMENITIES.map((a) => (
            <div key={a.label} className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-gold">
                <a.icon className="h-4 w-4" />
              </span>
              <span className="text-sm text-muted-foreground">{a.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
