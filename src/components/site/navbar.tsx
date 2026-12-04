"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, Menu, Phone, X } from "lucide-react";
import { Logo } from "./logo";
import { Button } from "@/components/ui/button";
import { SIGNATURE_EVENTS } from "@/lib/events-data";
import { DESTINATIONS } from "@/lib/destinations";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href?: string;
  children?: { label: string; href: string }[];
  /** Lay the children out in two columns (long lists). */
  twoColumns?: boolean;
}

export const NAV: NavItem[] = [
  {
    label: "Our services",
    children: [
      { label: "Airport Transfers", href: "/services/airport-transfers" },
      { label: "Corporate Travel", href: "/services/corporate-travel" },
      { label: "Group Travel", href: "/services/group-travel" },
      { label: "Innercity & Intercity", href: "/services/innercity-intercity" },
      { label: "City-to-City Rides", href: "/services/city-to-city" },
      { label: "Special Tours", href: "/services/special-tours" },
      { label: "Chauffeur Services", href: "/services/chauffeur-services" },
      { label: "Ski Transfers", href: "/services/ski-transfers" },
      { label: "Bus Charter & Van Services", href: "/services/van-service" },
    ],
  },
  {
    label: "Events",
    children: SIGNATURE_EVENTS.map((e) => ({
      label: e.name,
      href: `/events/${e.slug}`,
    })),
  },
  {
    label: "Top destinations",
    twoColumns: true,
    children: DESTINATIONS.map((d) => ({
      label: `${d.name}, ${d.state}`,
      href: `/destinations/${d.slug}`,
    })),
  },
  { label: "About", href: "/about" },
  { label: "Support", href: "/contact" },
];

export function Navbar({ phone }: { phone: string }) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/90 backdrop-blur">
      <div className="container flex h-16 items-center justify-between">
        <Logo className="mt-1.5" />

        <nav className="hidden items-center gap-7 lg:flex">
          {NAV.map((item) =>
            item.children ? (
              <div key={item.label} className="group relative">
                <button
                  type="button"
                  className="flex items-center gap-1 text-sm font-semibold text-foreground/80 transition-colors hover:text-gold"
                >
                  {item.label}
                  <ChevronDown className="h-4 w-4 transition-transform group-hover:rotate-180" />
                </button>
                <div
                  className={cn(
                    "invisible absolute left-0 top-full translate-y-1 pt-3 opacity-0 transition-all group-hover:visible group-hover:translate-y-0 group-hover:opacity-100",
                    item.twoColumns ? "w-[28rem]" : "w-72",
                  )}
                >
                  <div
                    className={cn(
                      "max-h-[70vh] overflow-y-auto rounded-xl border bg-card p-1.5 shadow-card",
                      item.twoColumns && "grid grid-cols-2",
                    )}
                  >
                    {item.children.map((c) => (
                      <Link
                        key={c.href}
                        href={c.href}
                        className="block rounded-lg px-3 py-2.5 text-sm font-medium text-foreground/80 hover:bg-accent hover:text-foreground"
                      >
                        {c.label}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <Link
                key={item.href}
                href={item.href!}
                className="text-sm font-semibold text-foreground/80 transition-colors hover:text-gold"
              >
                {item.label}
              </Link>
            ),
          )}
        </nav>

        <div className="hidden items-center gap-4 lg:flex">
          <a
            href={`tel:${phone.replace(/[^+\d]/g, "")}`}
            className="flex items-center gap-2 text-sm font-semibold text-foreground/80 hover:text-gold"
          >
            <Phone className="h-4 w-4 text-gold" />
            {phone}
          </a>
          <Button asChild className="rounded-full px-6">
            <Link href="/#book">Book Now</Link>
          </Button>
        </div>

        <button
          className="-m-2.5 p-2.5 text-foreground lg:hidden"
          onClick={() => {
            setOpen((o) => !o);
            setExpanded(null);
          }}
          aria-label="Toggle menu"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t bg-card lg:hidden">
          <nav className="container flex flex-col gap-1 py-4">
            {NAV.map((item) =>
              item.children ? (
                <div key={item.label}>
                  <button
                    type="button"
                    onClick={() => setExpanded((e) => (e === item.label ? null : item.label))}
                    aria-expanded={expanded === item.label}
                    className="flex w-full items-center justify-between rounded-md px-3 py-3 text-sm font-semibold hover:bg-accent"
                  >
                    {item.label}
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 transition-transform",
                        expanded === item.label && "rotate-180",
                      )}
                    />
                  </button>
                  {expanded === item.label && (
                    <div className={cn("ml-3 border-l pl-3", item.twoColumns && "grid grid-cols-2")}>
                      {item.children.map((c) => (
                        <Link
                          key={c.href}
                          href={c.href}
                          onClick={() => setOpen(false)}
                          className="block rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent"
                        >
                          {c.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  key={item.href}
                  href={item.href!}
                  onClick={() => setOpen(false)}
                  className="block rounded-md px-3 py-3 text-sm font-semibold hover:bg-accent"
                >
                  {item.label}
                </Link>
              ),
            )}
            <Button asChild className="mt-2 rounded-full">
              <Link href="/#book" onClick={() => setOpen(false)}>
                Book Now
              </Link>
            </Button>
          </nav>
        </div>
      )}
    </header>
  );
}
