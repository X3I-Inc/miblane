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
          {events.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
          ) : (
            <p className="text-center text-muted-foreground">
              No upcoming events listed right now. Contact us to arrange transportation for any occasion.
            </p>
          )}
        </div>
      </main>
      <Footer phone={env.companyPhone} email={env.companyEmail} />
    </>
  );
}
