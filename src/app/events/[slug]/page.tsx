import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  Car,
  Check,
  ChevronRight,
  Clock,
  MapPin,
  Navigation,
  Tag,
  Users,
} from "lucide-react";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { FaqAccordion } from "@/components/home/faq-accordion";
import { ServiceBookingHero } from "@/components/site/service-booking-hero";
import { Button } from "@/components/ui/button";
import { env } from "@/lib/env";
import { SIGNATURE_EVENTS, EVENT_SLUGS, getEvent } from "@/lib/events-data";

export function generateStaticParams() {
  return EVENT_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const e = getEvent(slug);
  if (!e) return { title: "Event" };
  return {
    title: `${e.name} Car Service & Chauffeur`,
    description: `Luxury chauffeured transportation for ${e.name} at ${e.venue}, ${e.city} — ${e.dates}. ${e.blurb}`,
  };
}

const TRANSPORT_OPTIONS = [
  {
    icon: Clock,
    title: "Full-Day Service",
    desc: "A dedicated vehicle and chauffeur for the entire day, with unlimited stops between the event, meetings, meals, and your hotel.",
  },
  {
    icon: Users,
    title: "Group Travel",
    desc: "Sprinters and coaches that keep your whole party together — one coordinated arrival, one schedule, and room for everyone and their gear.",
  },
  {
    icon: Car,
    title: "Hourly Service",
    desc: "Book by the hour and adjust on the fly. Your chauffeur stays on standby, ready whenever you decide to move.",
  },
];

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = getEvent(slug);
  if (!event) notFound();

  const related = SIGNATURE_EVENTS.filter((e) => e.slug !== event.slug).slice(0, 3);

  const details = [
    { icon: CalendarDays, label: "Dates", value: event.dates },
    { icon: MapPin, label: "Venue", value: event.venue },
    { icon: Navigation, label: "Location", value: event.location },
    { icon: Tag, label: "Category", value: event.category },
  ];

  return (
    <>
      <Navbar phone={env.companyPhone} />

      <main>
        {/* ── Hero (booking widget) ─────────────────────── */}
        <ServiceBookingHero
          image={event.heroImage}
          imageAlt={`${event.name} chauffeured transportation`}
          eyebrow={`${event.category} · ${event.city}`}
          headline={event.name}
          serviceTitle={event.name}
          breadcrumbHref="/events"
          breadcrumbLabel="Events"
          defaultType="ONE_WAY"
        />

        {/* ── Event details strip ───────────────────────── */}
        <section className="border-b bg-secondary/30 py-8">
          <div className="container grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {details.map((d) => (
              <div key={d.label} className="flex items-start gap-3">
                <div className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-obsidian text-white">
                  <d.icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-luxe text-muted-foreground">
                    {d.label}
                  </div>
                  <div className="mt-0.5 font-semibold text-foreground">{d.value}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── About + highlights ────────────────────────── */}
        <section className="py-14 sm:py-20">
          <div className="container grid gap-12 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-luxe text-gold">
                About the event
              </p>
              <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                {event.name}
              </h2>
              <div className="mt-5 space-y-4">
                {event.about.map((p, i) => (
                  <p key={i} className="text-base leading-relaxed text-muted-foreground">
                    {p}
                  </p>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border bg-card p-7 shadow-card">
              <h3 className="text-xs font-semibold uppercase tracking-luxe text-muted-foreground">
                {event.highlightsLabel}
              </h3>
              <ul className="mt-4 space-y-3">
                {event.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2.5 text-[15px] text-foreground/90">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                    {h}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ── Gallery ───────────────────────────────────── */}
        {event.gallery && (
          <section className="border-t py-14 sm:py-20">
            <div className="container">
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                {event.gallery.title}
              </h2>
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                {event.gallery.images.map((img) => (
                  <div key={img.src} className="group overflow-hidden rounded-2xl shadow-card">
                    <img
                      src={img.src}
                      alt={img.alt}
                      loading="lazy"
                      className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ── Transportation options ────────────────────── */}
        <section className="border-t bg-secondary/30 py-14 sm:py-20">
          <div className="container">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-luxe text-gold">
                Getting there
              </p>
              <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                Transportation for {event.name}
              </h2>
              <p className="mt-4 text-muted-foreground">
                Skip the parking, the road closures, and the rideshare surge. Choose the
                service that fits your plans — we handle the rest.
              </p>
            </div>
            <div className="mt-10 grid gap-6 sm:grid-cols-3">
              {TRANSPORT_OPTIONS.map((o) => (
                <div key={o.title} className="rounded-xl border bg-card p-6">
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-gold text-gold-foreground">
                    <o.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-semibold text-foreground">{o.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {o.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Showcase band ─────────────────────────────── */}
        {event.showcase && (
          <section className="border-t py-14 sm:py-20">
            <div className="container">
              <div
                role="img"
                aria-label={event.showcase.alt}
                className={`relative isolate flex min-h-[360px] items-end overflow-hidden rounded-3xl bg-obsidian bg-cover shadow-card sm:min-h-[440px] ${
                  event.showcase.imagePosition === "top"
                    ? "bg-top"
                    : event.showcase.imagePosition === "bottom"
                      ? "bg-bottom"
                      : "bg-center"
                }`}
                style={{ backgroundImage: `url(${event.showcase.image})` }}
              >
                <div
                  className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/35 to-black/10"
                  aria-hidden
                />
                <div className="max-w-xl p-7 sm:p-10">
                  <p className="text-xs font-semibold uppercase tracking-luxe text-white/80">
                    {event.showcase.eyebrow}
                  </p>
                  <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                    {event.showcase.title}
                  </h2>
                  <p className="mt-4 text-base leading-relaxed text-white/80">
                    {event.showcase.text}
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ── FAQ ───────────────────────────────────────── */}
        <section className="py-14 sm:py-20">
          <div className="container grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-luxe text-gold">
                Good to know
              </p>
              <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                {event.name} transportation, answered
              </h2>
              <p className="mt-4 text-muted-foreground">
                Planning a group or an executive itinerary? Our team is available around
                the clock.
              </p>
              <Button asChild variant="gold" className="mt-6 rounded-xl">
                <Link href="/#book">Get an Instant Quote</Link>
              </Button>
            </div>
            <FaqAccordion
              items={event.faqs.map((f, i) => ({
                id: `${event.slug}-faq-${i}`,
                question: f.q,
                answer: f.a,
              }))}
            />
          </div>
        </section>

        {/* ── Related events ────────────────────────────── */}
        <section className="border-t bg-secondary/30 py-14 sm:py-16">
          <div className="container">
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground">
              More Bay Area events
            </h2>
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {related.map((r) => (
                <Link
                  key={r.slug}
                  href={`/events/${r.slug}`}
                  className="group flex items-center justify-between rounded-xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-gold hover:shadow-md"
                >
                  <div>
                    <h3 className="font-semibold text-foreground">{r.name}</h3>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {r.timeframe} · {r.city}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-gold transition-transform group-hover:translate-x-1" />
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA ───────────────────────────────────────── */}
        <section className="gradient-obsidian py-16 text-center text-white sm:py-20">
          <div className="container max-w-2xl">
            <h2 className="font-display text-3xl font-extrabold sm:text-4xl">
              Reserve your {event.name} transportation
            </h2>
            <p className="mt-4 text-white/70">
              Get an instant, fixed quote in under two minutes — no account needed.
            </p>
            <Button asChild variant="gold" size="lg" className="mt-8 rounded-xl">
              <Link href="/#book">Get an Instant Quote</Link>
            </Button>
          </div>
        </section>
      </main>

      <Footer phone={env.companyPhone} email={env.companyEmail} />
    </>
  );
}
