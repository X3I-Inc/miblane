import Link from "next/link";
import { ArrowRight, Check, Image as ImageIcon } from "lucide-react";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { PageHero } from "@/components/site/page-hero";
import { Button } from "@/components/ui/button";
import { env } from "@/lib/env";
import { cn } from "@/lib/utils";

export const metadata = {
  title: "Services",
  description:
    "Luxury chauffeur services across the Bay Area — airport transfers, corporate travel, group transportation, intercity rides, wine-country tours, hourly chauffeur, limousine, ski transfers, and executive Sprinter van service.",
};

interface ServiceCta {
  label: "Book Now" | "Get a Quote";
  href: string;
}

interface Service {
  slug: string;
  title: string;
  headline: string;
  description: string;
  benefits: string[];
  cta: ServiceCta;
  /** Descriptive alt text to attach when the real image is added later. */
  imageAlt: string;
}

const SERVICES: Service[] = [
  {
    slug: "airport-transfers",
    title: "Airport Transfers",
    headline: "Arrive relaxed. Depart on time.",
    description:
      "Chauffeured, door-to-door transfers to and from SFO, OAK, and SJC. We monitor your flight in real time and adjust for delays at no extra charge, so your driver is always waiting the moment you're ready — no lines, no stress.",
    benefits: [
      "Real-time flight tracking",
      "Complimentary wait time",
      "In-terminal meet & greet",
      "Fixed, all-inclusive pricing",
    ],
    cta: { label: "Book Now", href: "/#book" },
    imageAlt:
      "Chauffeur greeting a client beside a black luxury SUV at a Bay Area airport",
  },
  {
    slug: "corporate-travel",
    title: "Corporate Travel",
    headline: "Transportation your business can count on.",
    description:
      "Discreet, punctual chauffeur service for executives, clients, and teams. From boardroom meetings to multi-city roadshows, managed accounts and consolidated billing keep every trip effortless and every schedule intact.",
    benefits: [
      "Dedicated account management",
      "Priority dispatch",
      "Consolidated monthly billing",
      "Executive-class vehicles",
    ],
    cta: { label: "Get a Quote", href: "/#book" },
    imageAlt:
      "Executive stepping into a black Mercedes sedan outside a corporate building",
  },
  {
    slug: "group-travel",
    title: "Group Travel",
    headline: "Everyone together, in first-class comfort.",
    description:
      "Coordinated transportation for corporate teams, wedding parties, and private groups. We manage the logistics across multiple vehicles so the entire party travels together and arrives on time, in style.",
    benefits: [
      "Multi-vehicle coordination",
      "Sprinters & luxury vans",
      "Dedicated trip planning",
      "Ideal for events & offsites",
    ],
    cta: { label: "Get a Quote", href: "/#book" },
    imageAlt: "Group boarding a black luxury Sprinter van",
  },
  {
    slug: "innercity-intercity",
    title: "Innercity & Intercity Rides",
    headline: "Across town or across the Bay — seamlessly.",
    description:
      "Whether it's a short point-to-point trip downtown or a longer journey between cities, travel in a chauffeured luxury vehicle with transparent, fixed pricing. Just tell us where — we handle the rest.",
    benefits: [
      "Point-to-point convenience",
      "Comfortable long-distance rides",
      "Fixed, transparent fares",
      "Available around the clock",
    ],
    cta: { label: "Book Now", href: "/#book" },
    imageAlt: "Black luxury sedan driving through a Bay Area city street",
  },
  {
    slug: "special-tours",
    title: "Special Tours",
    headline: "Curated days, chauffeured your way.",
    description:
      "From Napa and Sonoma wine country to bespoke sightseeing itineraries, spend an unhurried day with a knowledgeable chauffeur who handles every detail. You focus on the experience; we take care of the route, timing, and reservations.",
    benefits: [
      "Custom itineraries",
      "Napa & Sonoma wine tours",
      "Full-day flexibility",
      "Local expert chauffeurs",
    ],
    cta: { label: "Get a Quote", href: "/#book" },
    imageAlt: "Black luxury SUV parked at a Napa vineyard at golden hour",
  },
  {
    slug: "chauffeur-services",
    title: "Chauffeur Services",
    headline: "A dedicated driver, entirely at your service.",
    description:
      "Reserve a professional chauffeur by the hour for meetings, shopping, dining, or a full day on call. Enjoy unlimited stops, complete flexibility, and absolute discretion from start to finish.",
    benefits: [
      "Hourly & as-directed",
      "Unlimited stops",
      "Vetted, trained chauffeurs",
      "Total privacy & discretion",
    ],
    cta: { label: "Book Now", href: "/#book" },
    imageAlt:
      "Professional chauffeur opening the rear door of a black luxury car",
  },
  {
    slug: "limo-services",
    title: "Limousine Services",
    headline: "The signature arrival for any occasion.",
    description:
      "Make an entrance for weddings, galas, proms, and milestone celebrations. Our premium fleet and impeccably presented chauffeurs turn the journey itself into part of the event.",
    benefits: [
      "Weddings & special events",
      "Red-carpet arrivals",
      "Premium in-car amenities",
      "Impeccably presented chauffeurs",
    ],
    cta: { label: "Get a Quote", href: "/#book" },
    imageAlt: "Elegant guest arriving in a black luxury vehicle at an event",
  },
  {
    slug: "ski-transfers",
    title: "Ski Transfers",
    headline: "From the city to the slopes, effortlessly.",
    description:
      "Spacious, all-weather transfers to Tahoe and the mountains, with plenty of room for luggage and gear. Settle into a warm, comfortable cabin while we take on the mountain roads.",
    benefits: [
      "Extra gear & luggage space",
      "All-weather vehicles",
      "Resort door-to-door service",
      "Comfortable long-distance travel",
    ],
    cta: { label: "Book Now", href: "/#book" },
    imageAlt: "Black luxury SUV loaded with ski gear at a snowy mountain resort",
  },
  {
    slug: "van-service",
    title: "Van Service",
    headline: "Room for everyone — and everything.",
    description:
      "Luxury Sprinter and van transportation for larger parties, group airport runs, and events. Generous space and premium comfort keep the whole group together in one seamless, elevated ride.",
    benefits: [
      "Seats up to 14 guests",
      "Ample luggage capacity",
      "Executive Sprinter options",
      "Perfect for teams & tours",
    ],
    cta: { label: "Get a Quote", href: "/#book" },
    imageAlt: "Black luxury Mercedes Sprinter van on a downtown street",
  },
];

function ImagePlaceholder({ service }: { service: Service }) {
  return (
    <div
      role="img"
      aria-label={service.imageAlt}
      data-alt={service.imageAlt}
      className="group/ph flex aspect-[4/3] w-full items-center justify-center rounded-2xl border-2 border-dashed border-border bg-secondary/40 transition-colors duration-300 hover:border-gold/60 hover:bg-secondary/70"
    >
      <div className="px-6 text-center">
        <ImageIcon className="mx-auto h-9 w-9 text-muted-foreground/40 transition-colors group-hover/ph:text-gold/60" />
        <p className="mt-3 text-sm font-semibold text-muted-foreground">
          Service Image Placeholder
        </p>
        <p className="mt-1 text-xs text-muted-foreground/60">
          {service.title} &middot; replace with your photo
        </p>
      </div>
    </div>
  );
}

export default function ServicesPage() {
  return (
    <>
      <Navbar phone={env.companyPhone} />

      <PageHero
        eyebrow="Our Services"
        title="Luxury Transportation, Tailored to Every Journey"
        description="From airport transfers and executive travel to wine-country tours and group charters — explore the full range of chauffeured services we offer across the Bay Area, each handled with precision and discretion."
      />

      <main>
        {SERVICES.map((service, i) => {
          const reversed = i % 2 === 1;
          return (
            <section
              key={service.slug}
              id={service.slug}
              aria-labelledby={`${service.slug}-title`}
              className={cn(
                "scroll-mt-24 py-12 sm:py-16",
                reversed && "bg-secondary/30",
              )}
            >
              <div className="container">
                <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
                  {/* Image placeholder */}
                  <div className={cn(reversed && "lg:order-2")}>
                    <ImagePlaceholder service={service} />
                  </div>

                  {/* Content */}
                  <div className={cn(reversed && "lg:order-1")}>
                    <h2
                      id={`${service.slug}-title`}
                      className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl"
                    >
                      {service.title}
                    </h2>
                    <h3 className="mt-2 text-lg font-semibold text-gold">
                      {service.headline}
                    </h3>
                    <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
                      {service.description}
                    </p>

                    <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
                      {service.benefits.map((benefit) => (
                        <li
                          key={benefit}
                          className="flex items-start gap-2.5 text-sm text-foreground/90"
                        >
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                          {benefit}
                        </li>
                      ))}
                    </ul>

                    <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                      <Button
                        asChild
                        variant={service.cta.label === "Book Now" ? "gold" : "outline"}
                        size="lg"
                        className="group rounded-xl"
                      >
                        <Link href={service.cta.href}>
                          {service.cta.label}
                          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </Link>
                      </Button>
                      <Link
                        href={`/services/${service.slug}`}
                        className="group inline-flex items-center gap-1.5 text-sm font-semibold text-gold hover:underline"
                      >
                        View {service.title}
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          );
        })}

        {/* Closing CTA */}
        <section className="gradient-obsidian py-16 text-center text-white sm:py-20">
          <div className="container max-w-2xl">
            <h2 className="font-display text-3xl font-extrabold sm:text-4xl">
              Not sure which service fits?
            </h2>
            <p className="mt-4 text-white/70">
              Tell us about your trip and we&rsquo;ll recommend the right vehicle
              and service — with instant, fixed pricing.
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
