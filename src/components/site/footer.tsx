import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "./logo";
import { AIRPORTS, SERVICE_CITIES } from "@/lib/constants";
import { SIGNATURE_EVENTS } from "@/lib/events-data";
import { env } from "@/lib/env";

const firstEventHref = SIGNATURE_EVENTS[0] ? `/events/${SIGNATURE_EVENTS[0].slug}` : "/contact";

export function Footer({
  phone,
  email,
}: {
  phone: string;
  email: string;
}) {
  return (
    <footer className="gradient-obsidian text-white/70">
      <div className="gold-line h-px w-full" />
      <div className="container grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-5">
          <Logo light />
          <p className="text-sm leading-relaxed">
            Ultra-premium chauffeured transportation across the Bay Area.
            Fixed pricing, pre-scheduled rides, and impeccable service for
            executives, travelers, and events.
          </p>
          <div className="space-y-2 text-sm">
            <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="flex items-center gap-2 hover:text-gold">
              <Phone className="h-4 w-4 text-gold" /> {phone}
            </a>
            <a href={`mailto:${email}`} className="flex items-center gap-2 hover:text-gold">
              <Mail className="h-4 w-4 text-gold" /> {email}
            </a>
            <p className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-gold" /> {env.companyAddress}
            </p>
          </div>
        </div>

        <div>
          <h4 className="mb-4 text-xs uppercase tracking-luxe text-white">Services</h4>
          <ul className="space-y-2 text-sm">
            <li><Link href="/services/airport-transfers" className="hover:text-gold">Airport Transfers</Link></li>
            <li><Link href="/services/corporate-travel" className="hover:text-gold">Corporate Travel</Link></li>
            <li><Link href={firstEventHref} className="hover:text-gold">Events Transportation</Link></li>
            <li><Link href="/services/special-tours" className="hover:text-gold">Napa & Sonoma Wine Tours</Link></li>
            <li><Link href="/services/chauffeur-services" className="hover:text-gold">Hourly Chauffeur</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-4 text-xs uppercase tracking-luxe text-white">Airports</h4>
          <ul className="space-y-2 text-sm">
            {AIRPORTS.map((a) => (
              <li key={a.code}>
                <span className="text-gold">{a.code}</span> — {a.name.replace(" International Airport", "")}
              </li>
            ))}
          </ul>
          <h4 className="mb-3 mt-6 text-xs uppercase tracking-luxe text-white">Company</h4>
          <ul className="space-y-2 text-sm">
            <li><Link href="/about" className="hover:text-gold">About</Link></li>
            <li><Link href={firstEventHref} className="hover:text-gold">Bay Area Events</Link></li>
            <li><Link href="/contact" className="hover:text-gold">Contact</Link></li>
            <li><Link href="/admin/login" className="hover:text-gold">Admin</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-4 text-xs uppercase tracking-luxe text-white">Service Area</h4>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
            {SERVICE_CITIES.map((c) => (
              <span key={c} className="text-white/60">{c}</span>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container flex flex-col items-center justify-between gap-3 py-6 text-xs md:flex-row">
          <p>© {new Date().getFullYear()} MiB Lane. All rights reserved. TCP licensed & insured.</p>
          <div className="flex gap-5">
            <Link href="/about" className="hover:text-gold">Safety</Link>
            <Link href="/contact" className="hover:text-gold">Corporate Accounts</Link>
            <Link href="/#book" className="hover:text-gold">Reserve</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
