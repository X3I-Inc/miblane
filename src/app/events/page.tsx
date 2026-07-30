import Link from "next/link";
import Image from "next/image";
import { PartyPopper } from "lucide-react";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { PageHero } from "@/components/site/page-hero";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { formatDate, toNumber } from "@/lib/utils";
import { SIGNATURE_EVENTS } from "@/lib/events-data";

export const revalidate = 300;
export const metadata = {
  title: "Bay Area Events",
  description:
    "Luxury group and executive transportation for the Bay Area's biggest events — Dreamforce, Outside Lands, BottleRock, Warriors, 49ers, Giants, and more.",
};

export default async function EventsPage() {
  const events = await prisma.event
    .findMany({
      where: { status: "PUBLISHED", endDate: { gte: new Date() } },
      orderBy: [{ isHighlighted: "desc" }, { startDate: "asc" }],
    })
    .catch(() => []);

  return (
    <>
      <Navbar phone={env.companyPhone} />
      <PageHero
        eyebrow="Events"
        title="Arrive at Every Occasion in Style"
        description="Dedicated chauffeured transportation for conferences, concerts, sporting events, and festivals across the Bay Area and wine country."
      />
      <main className="py-16">
        <div className="container">
          {events.length > 0 && (
            <div className="mb-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((e) => (
                <div key={e.id} className="flex flex-col overflow-hidden rounded-xl border bg-card">
                  <div className="relative aspect-[16/10] bg-secondary">
                    {e.imageUrl ? (
                      <Image src={e.imageUrl} alt={e.name} fill className="object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-primary">
                        <PartyPopper className="h-10 w-10 text-gold" />
                      </div>
                    )}
                    <div className="absolute left-3 top-3 flex gap-2">
                      <Badge variant="gold">{e.category}</Badge>
                      {e.isHighlighted && <Badge>Featured</Badge>}
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <div className="text-xs uppercase tracking-wide text-gold">
                      {formatDate(e.startDate)}
                      {e.endDate.getTime() !== e.startDate.getTime() && ` – ${formatDate(e.endDate)}`}
                    </div>
                    <h3 className="mt-1 font-serif text-xl font-semibold">{e.name}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{e.venue} · {e.city}</p>
                    <p className="mt-3 flex-1 text-sm text-muted-foreground">{e.description}</p>
                    <Button asChild variant="outline" className="mt-5">
                      <Link href={`/book?type=ONE_WAY&event=${e.id}`}>Reserve Transportation</Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Curated signature events */}
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-luxe text-gold">
              Signature events
            </p>
            <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Bay Area events we know inside out
            </h2>
            <p className="mt-4 text-muted-foreground">
              From marquee tech conferences to wine-country festivals, we plan the
              routes, timing, and staging so your group arrives together and on time.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {SIGNATURE_EVENTS.map((ev) => (
              <div
                key={ev.slug}
                id={ev.slug}
                className="flex scroll-mt-28 flex-col rounded-xl border bg-card p-6 transition-all hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="flex items-center gap-2">
                  <Badge variant="gold">{ev.category}</Badge>
                  <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    {ev.timeframe}
                  </span>
                </div>
                <h3 className="mt-4 font-serif text-xl font-semibold text-foreground">
                  {ev.name}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {ev.dates}
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {ev.venue} · {ev.city}
                </p>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">
                  {ev.blurb}
                </p>
                <Button asChild variant="outline" className="mt-5 rounded-xl">
                  <Link href={`/events/${ev.slug}`}>View Details &amp; Reserve</Link>
                </Button>
              </div>
            ))}
          </div>
        </div>
      </main>
      <Footer phone={env.companyPhone} email={env.companyEmail} />
    </>
  );
}
