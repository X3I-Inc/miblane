import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight, Clock, MapPin, Plane } from "lucide-react";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { ServiceBookingHero } from "@/components/site/service-booking-hero";
import { env } from "@/lib/env";
import { US_AIRPORTS } from "@/lib/constants";
import { DESTINATIONS, destinationMeta, getDestination } from "@/lib/destinations";

export function generateStaticParams() {
  return DESTINATIONS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const d = getDestination(slug);
  if (!d) return { title: "Destination" };
  const { title, description } = destinationMeta(d);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/destinations/${d.slug}` },
    openGraph: { title, description },
  };
}

/** The services a city page points to. Charter buses are the van & bus page. */
const SERVICES = [
  {
    title: "Chauffeur",
    href: "/services/chauffeur-services",
    image: "/chauffeur-overview.jpg",
    alt: "Black Cadillac Escalade parked outside a modern glass office building at dusk",
    text: "A dedicated driver by the hour or point to point, for meetings, dinners and days out.",
  },
  {
    title: "Charter bus",
    href: "/services/van-service",
    image: "/van-overview.jpg",
    alt: "Black Mercedes-Benz Sprinter van on a downtown street at dusk",
    text: "Sprinter vans and coaches for teams, weddings and event groups, priced by quote.",
  },
  {
    title: "Airport",
    href: "/services/airport-transfers",
    image: "/airport-overview.jpg",
    alt: "Black Cadillac Escalade parked beside a private jet on the tarmac",
    text: "Flight-tracked pickups with time to collect your bags, and an optional meet and greet.",
  },
];

/** "Eastern Time": stays right across daylight saving, since the page is static. */
function zoneLabel(zone: string): string {
  return (
    new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "longGeneric" })
      .formatToParts(new Date())
      .find((p) => p.type === "timeZoneName")?.value ?? zone
  );
}

export default async function DestinationPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const d = getDestination(slug);
  if (!d) notFound();

  const airports = d.airports.map((code) => US_AIRPORTS.find((a) => a.code === code)!);
  const others = DESTINATIONS.filter((o) => o.slug !== d.slug);
  const wine = d.slug === "napa";

  return (
    <>
      <Navbar phone={env.companyPhone} />

      <main>
        <ServiceBookingHero
          image={wine ? "/special-tours-hero-bg.jpg" : "/chauffeur-hero-bg.jpg"}
          imageAlt={
            wine
              ? "Black Cadillac Escalade parked at a vineyard during golden hour"
              : "Chauffeur opening the door of a black Cadillac Escalade at night"
          }
          eyebrow="Top destination"
          headline={`Premium Car Service in ${d.name}, ${d.state}`}
          serviceTitle={`${d.name}, ${d.state}`}
          passengers="1–12 passengers"
          near={{ ...d.center, state: d.state }}
          timeZone={d.timeZone}
          airportCodes={d.airports}
          submitLabel="See prices"
        />

        {/* ── Intro ───────────────────────────────────── */}
        <section className="py-14 sm:py-20">
          <div className="container grid gap-10 lg:grid-cols-[3fr_2fr] lg:gap-14">
            <div>
              <p className="text-xs font-semibold uppercase tracking-luxe text-gold">
                {d.name}, {d.stateName}
              </p>
              <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                Your chauffeur in {d.name}
              </h2>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground">
                {d.intro}
              </p>
            </div>
            <ul className="space-y-4 rounded-2xl border bg-card p-6 shadow-card">
              <li className="flex gap-3">
                <Plane className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
                <div>
                  <p className="text-sm font-semibold text-foreground">Airports we serve</p>
                  <ul className="mt-1 space-y-0.5 text-sm text-muted-foreground">
                    {airports.map((a) => (
                      <li key={a.code}>
                        {a.name} ({a.code})
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
              <li className="flex gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
                <div>
                  <p className="text-sm font-semibold text-foreground">Local times</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Pickup times are in {zoneLabel(d.timeZone)}, wherever you book from.
                  </p>
                </div>
              </li>
            </ul>
          </div>
        </section>

        {/* ── Services ────────────────────────────────── */}
        <section className="border-t bg-secondary/30 py-14 sm:py-20">
          <div className="container">
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Ways to ride in {d.name}
            </h2>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {SERVICES.map((s) => (
                <Link
                  key={s.href}
                  href={s.href}
                  className="group overflow-hidden rounded-2xl border bg-card shadow-card transition-all hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="relative aspect-[4/3]">
                    <Image
                      src={s.image}
                      alt={s.alt}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="p-6">
                    <h3 className="flex items-center justify-between font-display text-lg font-bold text-foreground">
                      {s.title}
                      <ArrowUpRight className="h-4 w-4 text-gold transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ── Other destinations ──────────────────────── */}
        <section className="border-t py-14 sm:py-20">
          <div className="container">
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              More top destinations
            </h2>
            <ul className="mt-8 grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((o) => (
                <li key={o.slug}>
                  <Link
                    href={`/destinations/${o.slug}`}
                    className="group flex items-center gap-2 text-sm font-semibold text-foreground/80 hover:text-gold"
                  >
                    <MapPin className="h-4 w-4 text-gold" />
                    {o.name}, {o.state}
                    <ArrowRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <Footer phone={env.companyPhone} email={env.companyEmail} />
    </>
  );
}
