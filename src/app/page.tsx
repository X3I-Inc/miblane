import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import {
  ArrowRight,
  Award,
  Briefcase,
  Check,
  Luggage,
  PartyPopper,
  ShieldCheck,
  Sparkles,
  Star,
  Timer,
  Wallet,
} from "lucide-react";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { HeroBooking } from "@/components/home/hero-booking";
import { SectionHeading } from "@/components/home/section-heading";
import { FaqAccordion } from "@/components/home/faq-accordion";
import { VehicleCard } from "@/components/vehicle-card";
import { FleetCarousel } from "@/components/home/fleet-carousel";
import { ServicesCarousel } from "@/components/home/services-carousel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { env } from "@/lib/env";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  getActiveVehicles,
  getPopularRoutes,
  getPublishedFaqs,
  getPublishedTestimonials,
  getUpcomingEvents,
} from "@/lib/queries";

export const revalidate = 300;

/** One representative vehicle per standard class (buses excluded), same
 * 4-class grouping used on /book and the fleet carousel: Sedan, SUV,
 * Sprinter, First Class. */
const FEATURED_FLEET_SLUGS = [
  "mercedes-s-class",
  "cadillac-escalade",
  "mercedes-sprinter",
  "executive-sprinter",
];

const WHY = [
  { icon: ShieldCheck, title: "Licensed & Insured", desc: "Fully TCP-licensed, commercially insured, and background-checked chauffeurs." },
  { icon: Wallet, title: "Fixed, Transparent Pricing", desc: "Your quote is your price. No surge, no surprises — ever." },
  { icon: Timer, title: "Always On Time", desc: "Real-time flight tracking and generous wait times keep you on schedule." },
  { icon: Award, title: "Immaculate Fleet", desc: "Late-model Mercedes, Cadillac & Chevrolet vehicles, detailed before every ride." },
  { icon: Sparkles, title: "Discreet & Professional", desc: "Chauffeurs trained in executive protocol, privacy, and hospitality." },
  { icon: Star, title: "5-Star Service", desc: "Rated exceptional by executives, travelers, and event planners across the Bay." },
];

export default async function HomePage() {
  const [vehicles, routes, testimonials, faqs, events] = await Promise.all([
    getActiveVehicles().catch(() => []),
    getPopularRoutes().catch(() => []),
    getPublishedTestimonials().catch(() => []),
    getPublishedFaqs().catch(() => []),
    getUpcomingEvents(4).catch(() => []),
  ]);

  return (
    <>
      <Navbar phone={env.companyPhone} />

      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="overflow-hidden pb-10 pt-5 sm:pt-7">
        <div className="container">
          <Suspense fallback={null}>
            <HeroBooking />
          </Suspense>
        </div>
      </section>

      {/* ── Fleet carousel ───────────────────────────────── */}
      <FleetCarousel />

      {/* ── Ready to Ride callout ────────────────────────── */}
      <section className="pb-14 sm:pb-20">
        <div className="container">
          <div className="grid items-stretch gap-6 rounded-3xl bg-card p-6 shadow-card md:grid-cols-[0.85fr_1.15fr] md:gap-8 md:p-8">
            <div className="flex flex-col justify-center px-2 py-4 md:px-8 md:py-6">
              <h2 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                Ready to Ride in Luxury?
              </h2>
              <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">
                Experience premium transportation with our fleet of executive
                sedans, SUVs, vans, and coaches.
              </p>
              <Button asChild variant="gold" size="lg" className="mt-8 w-fit rounded-xl px-10">
                <Link href="/#book">Book Now</Link>
              </Button>
            </div>
            <div className="relative min-h-[240px] w-full overflow-hidden rounded-2xl">
              <Image
                src="/cta-interior.jpg"
                alt="Executive chauffeur vehicle interior"
                fill
                sizes="(max-width: 768px) 100vw, 55vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ── Our Services carousel ────────────────────────── */}
      <ServicesCarousel />

      {/* ── Fleet Showcase ───────────────────────────────── */}
      {vehicles.length > 0 && (
        <section className="bg-secondary/40 py-14 sm:py-20">
          <div className="container">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <SectionHeading
                eyebrow="The Fleet"
                title="A Fleet Worthy of the Occasion"
                description="Meticulously maintained, late-model luxury vehicles for every group size and every arrival."
              />
            </div>
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURED_FLEET_SLUGS.map((slug) => vehicles.find((v) => v.slug === slug))
                .filter((v): v is (typeof vehicles)[number] => !!v)
                .map((v) => (
                  <VehicleCard key={v.id} vehicle={v} />
                ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Popular Routes ───────────────────────────────── */}
      {routes.length > 0 && (
        <section className="py-14 sm:py-20">
          <div className="container">
            <SectionHeading
              center
              eyebrow="Popular Routes"
              title="Bay Area Favorites"
              description="Fixed, all-inclusive pricing on our most requested transfers."
            />
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {routes.map((r) => (
                <Link
                  key={r.id}
                  href="/#book"
                  className="group flex flex-col rounded-xl border p-6 transition-all hover:border-gold hover:shadow-lg"
                >
                  <div className="text-sm text-muted-foreground">{r.fromLabel}</div>
                  <div className="my-1 text-gold">↓</div>
                  <div className="font-serif text-lg font-semibold">{r.toLabel}</div>
                  <div className="mt-3 text-xs text-muted-foreground">
                    ~{r.estMiles} mi · ~{r.estMinutes} min
                  </div>
                  <div className="mt-4 border-t pt-3 text-sm">
                    <span className="text-muted-foreground">From </span>
                    <span className="font-semibold">{formatCurrency(r.fromPrice)}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Upcoming Events ──────────────────────────────── */}
      {events.length > 0 && (
        <section className="py-14 sm:py-20">
          <div className="container">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <SectionHeading
                eyebrow="Bay Area Events"
                title="We'll Get You There in Style"
                description="Dedicated event transportation for the region's biggest moments."
              />
              <Button asChild variant="outline">
                <Link href="/events">All Events</Link>
              </Button>
            </div>
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {events.map((e) => (
                <div key={e.id} className="overflow-hidden rounded-xl border">
                  <div className="relative aspect-[4/3] bg-secondary">
                    {e.imageUrl ? (
                      <Image src={e.imageUrl} alt={e.name} fill className="object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-primary text-primary-foreground">
                        <PartyPopper className="h-8 w-8 text-gold" />
                      </div>
                    )}
                    {e.isHighlighted && (
                      <Badge variant="gold" className="absolute left-3 top-3">
                        Featured
                      </Badge>
                    )}
                  </div>
                  <div className="p-5">
                    <div className="text-xs uppercase tracking-wide text-gold">
                      {formatDate(e.startDate)}
                    </div>
                    <h3 className="mt-1 font-serif text-lg font-semibold">{e.name}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {e.venue} · {e.city}
                    </p>
                    <Button asChild variant="link" className="mt-2 h-auto p-0 text-gold">
                      <Link href="/#book">Reserve transportation →</Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Testimonials ─────────────────────────────────── */}
      {testimonials.length > 0 && (
        <section className="bg-secondary/40 py-14 sm:py-20">
          <div className="container">
            <SectionHeading
              center
              eyebrow="Client Experiences"
              title="Trusted by Executives & Travelers"
            />
            <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {testimonials.map((t) => (
                <figure key={t.id} className="flex flex-col rounded-xl border bg-card p-7">
                  <div className="mb-3 flex gap-0.5">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-gold text-gold" />
                    ))}
                  </div>
                  <blockquote className="flex-1 text-sm leading-relaxed text-foreground/90">
                    “{t.quote}”
                  </blockquote>
                  <figcaption className="mt-5 border-t pt-4 text-sm">
                    <div className="font-medium">{t.author}</div>
                    {(t.role || t.company) && (
                      <div className="text-muted-foreground">
                        {[t.role, t.company].filter(Boolean).join(", ")}
                      </div>
                    )}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── FAQ ──────────────────────────────────────────── */}
      {faqs.length > 0 && (
        <section className="py-14 sm:py-20">
          <div className="container grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
            <SectionHeading
              eyebrow="Good to Know"
              title="Frequently Asked Questions"
              description="Everything you need to know before you ride. Still have questions? Our team is available around the clock."
            />
            <FaqAccordion items={faqs} />
          </div>
        </section>
      )}

      {/* ── Partner programs ─────────────────────────────── */}
      <section className="py-14 sm:py-20">
        <div className="container">
          <h2 className="max-w-4xl font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Built for every purpose. Backed by excellence.
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
            Whether you&rsquo;re moving a team, planning an experience, or sharing
            your lifestyle &mdash; our partner programs give you the tools,
            support, and rewards to go further.
          </p>

          <div className="mt-12 grid gap-10 md:grid-cols-3">
            {[
              {
                icon: Briefcase,
                image: "/partner-business.jpg",
                title: "For Businesses",
                desc: "Reliable transportation solutions that keep your business moving.",
                items: [
                  "Streamlined corporate travel",
                  "Employee & team transport",
                  "VIP & executive transfers",
                ],
                cta: "Book a demo",
                href: "/contact",
              },
              {
                icon: Luggage,
                image: "/partner-travel.jpg",
                title: "For Travel Professionals",
                desc: "Power your business with fast bookings, dedicated support, and premium service.",
                items: [
                  "Quick & easy reservations",
                  "Full API access & integrations",
                  "Priority support, always",
                ],
                cta: "Request access",
                href: "/contact",
              },
              {
                icon: Star,
                image: "/partner-creators.jpg",
                title: "For Creators & Influencers",
                desc: "Turn your influence into exclusive experiences — and earn as you go.",
                items: [
                  "Exclusive partner rates",
                  "Earn commission on referrals",
                  "Share, inspire, and grow",
                ],
                cta: "Join the program",
                href: "/contact",
              },
            ].map((p) => (
              <div key={p.title}>
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-secondary">
                  <Image
                    src={p.image}
                    alt={p.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover"
                  />
                </div>
                <div className="mt-6 flex gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gold text-gold-foreground">
                    <p.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-bold tracking-tight">
                      {p.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {p.desc}
                    </p>
                  </div>
                </div>
                <ul className="mt-5 space-y-2.5">
                  {p.items.map((item) => (
                    <li key={item} className="flex items-center gap-2.5 text-sm">
                      <Check className="h-4 w-4 shrink-0 text-gold" />
                      {item}
                    </li>
                  ))}
                </ul>
                <Link
                  href={p.href}
                  className="group mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-gold"
                >
                  {p.cta}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Why Choose Us ────────────────────────────────── */}
      <section className="gradient-obsidian py-20 text-white sm:py-28">
        <div className="container">
          <SectionHeading
            center
            light
            eyebrow="The MiB Lane Standard"
            title="Why Discerning Clients Choose Us"
          />
          <div className="mt-14 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {WHY.map((w) => (
              <div key={w.title} className="flex gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-gold/30 bg-gold/10 text-gold">
                  <w.icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-medium text-white">{w.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-white/60">
                    {w.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────── */}
      <section className="gradient-obsidian py-20 text-center text-white">
        <div className="container max-w-2xl">
          <h2 className="font-serif text-3xl font-semibold sm:text-4xl">
            Your Chauffeur Awaits
          </h2>
          <p className="mt-4 text-white/70">
            Reserve your next ride across the Bay Area in under two minutes.
          </p>
          <Button asChild variant="gold" size="lg" className="mt-8">
            <Link href="/#book">Get an Instant Quote</Link>
          </Button>
        </div>
      </section>

      <Footer phone={env.companyPhone} email={env.companyEmail} />
    </>
  );
}
