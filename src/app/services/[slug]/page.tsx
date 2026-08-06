import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Award,
  Briefcase,
  CalendarDays,
  Check,
  ChevronRight,
  Clock,
  Gem,
  Grape,
  Image as ImageIcon,
  Lock,
  Luggage,
  MapPin,
  Phone,
  Plane,
  Route,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { FaqAccordion } from "@/components/home/faq-accordion";
import { ServiceBookingHero } from "@/components/site/service-booking-hero";
import { Button } from "@/components/ui/button";
import { env } from "@/lib/env";
import { SERVICES, SERVICE_SLUGS, getService, DEEP_DIVE } from "@/lib/services-content";
import type { ServiceContent } from "@/lib/services-content";

const ICONS: Record<string, LucideIcon> = {
  plane: Plane,
  clock: Clock,
  users: Users,
  wallet: Wallet,
  briefcase: Briefcase,
  lock: Lock,
  luggage: Luggage,
  calendar: CalendarDays,
  sparkles: Sparkles,
  map: MapPin,
  route: Route,
  grape: Grape,
  gem: Gem,
  award: Award,
  shield: ShieldCheck,
  snowflake: Snowflake,
};

/** Which booking mode the hero widget opens in for each photo-hero service. */
const HERO_DEFAULT_TYPE: Record<string, "ONE_WAY" | "AIRPORT_TRANSFER" | "HOURLY"> = {
  "airport-transfers": "AIRPORT_TRANSFER",
  "group-travel": "HOURLY",
  "van-service": "HOURLY",
  "chauffeur-services": "HOURLY",
  "special-tours": "HOURLY",
};

export function generateStaticParams() {
  return SERVICE_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const s = getService(slug);
  if (!s) return { title: "Service" };
  return { title: s.metaTitle, description: s.metaDescription };
}

/** Labeled dashed image placeholder with descriptive alt for future images. */
function ImagePlaceholder({
  alt,
  label,
  className = "aspect-[4/3]",
}: {
  alt: string;
  label: string;
  className?: string;
}) {
  return (
    <div
      role="img"
      aria-label={alt}
      data-alt={alt}
      className={`group/ph flex w-full items-center justify-center rounded-2xl border-2 border-dashed border-border bg-secondary/40 transition-colors duration-300 hover:border-gold/60 hover:bg-secondary/70 ${className}`}
    >
      <div className="px-6 text-center">
        <ImageIcon className="mx-auto h-9 w-9 text-muted-foreground/40 transition-colors group-hover/ph:text-gold/60" />
        <p className="mt-3 text-sm font-semibold text-muted-foreground">
          Service Image Placeholder
        </p>
        <p className="mt-1 text-xs text-muted-foreground/60">{label}</p>
      </div>
    </div>
  );
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = getService(slug);
  if (!service) notFound();

  const related: ServiceContent[] = SERVICES.filter(
    (s) => s.slug !== service.slug,
  ).slice(0, 3);

  const deepDive = DEEP_DIVE[service.slug];

  return (
    <>
      <Navbar phone={env.companyPhone} />

      <main>
        {/* ── Hero ─────────────────────────────────────── */}
        {service.heroImage || service.heroVideo ? (
          <ServiceBookingHero
            image={service.heroImage}
            video={service.heroVideo}
            imageAlt={service.heroImageAlt}
            eyebrow={service.eyebrow}
            headline={service.heroHeadline}
            serviceTitle={service.title}
            defaultType={HERO_DEFAULT_TYPE[service.slug] ?? "ONE_WAY"}
          />
        ) : (
          <section className="pt-16 pb-14 sm:pb-16">
            <div className="container">
              <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted-foreground">
                <ol className="flex items-center gap-1.5">
                  <li>
                    <Link href="/services" className="hover:text-gold">
                      Services
                    </Link>
                  </li>
                  <ChevronRight className="h-4 w-4" aria-hidden />
                  <li aria-current="page" className="font-medium text-foreground">
                    {service.title}
                  </li>
                </ol>
              </nav>

              <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-luxe text-gold">
                    {service.eyebrow}
                  </p>
                  <h1 className="mt-3 font-display text-3xl font-extrabold leading-[1.08] tracking-tight text-foreground sm:text-5xl">
                    {service.title}
                  </h1>
                  <p className="mt-4 text-xl font-semibold text-foreground/80">
                    {service.heroHeadline}
                  </p>
                  <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
                    {service.heroIntro}
                  </p>
                  <div className="mt-8 flex flex-wrap items-center gap-3">
                    <Button asChild variant="gold" size="lg" className="group rounded-xl">
                      <Link href="/#book">
                        {service.cta}
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </Link>
                    </Button>
                    <Button asChild variant="outline" size="lg" className="rounded-xl">
                      <a href={`tel:${env.companyPhone.replace(/[^+\d]/g, "")}`}>
                        <Phone className="h-4 w-4" /> {env.companyPhone}
                      </a>
                    </Button>
                  </div>
                </div>

                {service.heroSideImage ? (
                  <img
                    src={service.heroSideImage}
                    alt={service.heroImageAlt}
                    className="aspect-[5/4] w-full rounded-2xl object-cover shadow-card"
                  />
                ) : (
                  <ImagePlaceholder
                    alt={service.heroImageAlt}
                    label={`${service.title} · hero image`}
                    className="aspect-[5/4]"
                  />
                )}
              </div>
            </div>
          </section>
        )}

        {/* ── Overview ─────────────────────────────────── */}
        <section className="border-t bg-secondary/30 py-14 sm:py-20">
          <div className="container">
            <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
              {service.overviewImage ? (
                <img
                  src={service.overviewImage}
                  alt={service.overviewImageAlt}
                  style={service.overviewImagePosition ? { objectPosition: service.overviewImagePosition } : undefined}
                  className="aspect-[4/3] w-full rounded-2xl object-cover shadow-card"
                />
              ) : (
                <ImagePlaceholder
                  alt={service.overviewImageAlt}
                  label={`${service.title} · overview image`}
                />
              )}
              <div>
                <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                  Effortless from start to finish
                </h2>
                <div className="mt-5 space-y-4">
                  {service.overview.map((p, i) => (
                    <p key={i} className="text-base leading-relaxed text-muted-foreground">
                      {p}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── In depth ─────────────────────────────────── */}
        {deepDive && (
          <section className="py-14 sm:py-20">
            <div className="container">
              <div className="max-w-2xl">
                <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                  {deepDive.title}
                </h2>
                <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                  {deepDive.lead}
                </p>
              </div>
              <div className="mt-12 grid gap-x-12 gap-y-10 md:grid-cols-2">
                {deepDive.blocks.map((block) => (
                  <div
                    key={block.heading}
                    className="border-l-2 border-gold/30 pl-5"
                  >
                    <h3 className="font-display text-lg font-bold text-foreground">
                      {block.heading}
                    </h3>
                    <p className="mt-2.5 text-[15px] leading-relaxed text-muted-foreground">
                      {block.body}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ── Showcase band ────────────────────────────── */}
        {service.showcase && (
          <section className="border-t py-14 sm:py-20">
            <div className="container">
              <div
                role="img"
                aria-label={service.showcase.alt}
                className="relative isolate flex min-h-[380px] items-end overflow-hidden rounded-3xl bg-obsidian bg-cover bg-center shadow-card sm:min-h-[460px]"
                style={{ backgroundImage: `url(${service.showcase.image})` }}
              >
                <div
                  className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/35 to-black/10"
                  aria-hidden
                />
                <div className="max-w-xl p-7 sm:p-10">
                  <p className="text-xs font-semibold uppercase tracking-luxe text-white/80">
                    {service.showcase.eyebrow}
                  </p>
                  <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                    {service.showcase.title}
                  </h2>
                  <p className="mt-4 text-base leading-relaxed text-white/80">
                    {service.showcase.text}
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ── Benefits ─────────────────────────────────── */}
        <section className="border-t py-14 sm:py-20">
          <div className="container">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-luxe text-gold">
                Why MiB Lane
              </p>
              <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                The MiB Lane difference
              </h2>
            </div>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {service.benefits.map((b) => {
                const Icon = ICONS[b.icon] ?? Sparkles;
                return (
                  <div
                    key={b.title}
                    className="rounded-xl border bg-card p-6 transition-all hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-obsidian text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 font-semibold text-foreground">{b.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      {b.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── What's included + How it works ───────────── */}
        <section className="border-t bg-secondary/30 py-14 sm:py-20">
          <div className="container grid gap-14 lg:grid-cols-2">
            <div>
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                What&rsquo;s included
              </h2>
              <ul className="mt-8 grid gap-3 sm:grid-cols-2">
                {service.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-sm text-foreground/90">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                    {f}
                  </li>
                ))}
              </ul>

              <h3 className="mt-10 text-xs font-semibold uppercase tracking-luxe text-muted-foreground">
                Ideal for
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {service.idealFor.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border bg-card px-3.5 py-1.5 text-sm text-foreground/80"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                How it works
              </h2>
              <ol className="mt-8 space-y-6">
                {service.steps.map((step, i) => (
                  <li key={step.title} className="flex gap-4">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                      {i + 1}
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">{step.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        {step.desc}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* ── Rate table ───────────────────────────────── */}
        {service.rateTable && (
          <section className="py-14 sm:py-20">
            <div className="container">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-luxe text-gold">
                  Fixed pricing
                </p>
                <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                  {service.rateTable.title}
                </h2>
                <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                  {service.rateTable.intro}
                </p>
              </div>

              <div className="mt-10 overflow-x-auto rounded-2xl border shadow-card">
                <table className="w-full min-w-[640px] border-collapse text-left">
                  <thead>
                    <tr className="bg-secondary/60">
                      <th className="px-5 py-4 text-sm font-semibold text-foreground">
                        Route
                      </th>
                      {service.rateTable.columns.map((col) => (
                        <th
                          key={col}
                          className="px-5 py-4 text-sm font-semibold text-foreground"
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {service.rateTable.rows.map((row, i) => (
                      <tr
                        key={row.route}
                        className={i % 2 === 1 ? "bg-secondary/25" : undefined}
                      >
                        <th
                          scope="row"
                          className="px-5 py-4 text-sm font-medium text-foreground"
                        >
                          {row.route}
                        </th>
                        {row.cells.map((cell, j) => (
                          <td
                            key={j}
                            className="px-5 py-4 text-sm font-semibold text-gold"
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {service.rateTable.note && (
                <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                  {service.rateTable.note}
                </p>
              )}
            </div>
          </section>
        )}

        {/* ── Gallery ──────────────────────────────────── */}
        {service.gallery && (
          <section className="border-t py-14 sm:py-20">
            <div className="container">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-luxe text-gold">
                  Gallery
                </p>
                <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                  {service.gallery.title}
                </h2>
              </div>
              <div className="mt-10 grid gap-4 sm:grid-cols-2">
                {service.gallery.images.map((img) => (
                  <div
                    key={img.src}
                    className="group overflow-hidden rounded-2xl shadow-card"
                  >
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

        {/* ── FAQ ──────────────────────────────────────── */}
        <section className="py-14 sm:py-20">
          <div className="container grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-luxe text-gold">
                Good to know
              </p>
              <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                {service.title} questions, answered
              </h2>
              <p className="mt-4 text-muted-foreground">
                Still have a question? Our team is available around the clock.
              </p>
              <Button asChild variant="outline" className="mt-6 rounded-xl">
                <Link href="/contact">Contact us</Link>
              </Button>
            </div>
            <FaqAccordion
              items={service.faqs.map((f, i) => ({
                id: `${service.slug}-faq-${i}`,
                question: f.q,
                answer: f.a,
              }))}
            />
          </div>
        </section>

        {/* ── Related services ─────────────────────────── */}
        <section className="border-t bg-secondary/30 py-14 sm:py-16">
          <div className="container">
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground">
              Explore more services
            </h2>
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {related.map((r) => (
                <Link
                  key={r.slug}
                  href={`/services/${r.slug}`}
                  className="group flex items-center justify-between rounded-xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-gold hover:shadow-md"
                >
                  <div>
                    <h3 className="font-semibold text-foreground">{r.title}</h3>
                    <p className="mt-0.5 text-sm text-muted-foreground">{r.eyebrow}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-gold transition-transform group-hover:translate-x-1" />
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA ──────────────────────────────────────── */}
        <section className="gradient-obsidian py-16 text-center text-white sm:py-20">
          <div className="container max-w-2xl">
            <h2 className="font-display text-3xl font-extrabold sm:text-4xl">
              Ready to book your {service.title.toLowerCase()}?
            </h2>
            <p className="mt-4 text-white/70">
              Get an instant, fixed quote in under two minutes — no account needed.
            </p>
            <Button asChild variant="gold" size="lg" className="mt-8 rounded-xl">
              <Link href="/#book">{service.cta}</Link>
            </Button>
          </div>
        </section>
      </main>

      <Footer phone={env.companyPhone} email={env.companyEmail} />
    </>
  );
}
