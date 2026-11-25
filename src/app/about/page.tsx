import Link from "next/link";
import { ShieldCheck, Award, Users, FileCheck, Sparkles, Clock } from "lucide-react";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { PageHero } from "@/components/site/page-hero";
import { SectionHeading } from "@/components/home/section-heading";
import { Button } from "@/components/ui/button";
import { env } from "@/lib/env";

export const metadata = {
  title: "About",
  description:
    "MiB Lane is a Bay Area luxury chauffeur company built on precision, discretion, and impeccable service. Learn about our mission, chauffeurs, and safety standards.",
};

const VALUES = [
  { icon: ShieldCheck, title: "Safety First", desc: "Rigorous vehicle inspections, defensive-driving certified chauffeurs, and real-time trip monitoring." },
  { icon: Users, title: "Professional Chauffeurs", desc: "Background-checked, drug-tested, and trained in executive protocol, discretion, and hospitality." },
  { icon: FileCheck, title: "Fully Licensed & Insured", desc: "TCP-licensed with commercial liability coverage that exceeds California requirements." },
  { icon: Sparkles, title: "Impeccable Standards", desc: "Every vehicle is detailed before each ride and stocked with premium amenities." },
  { icon: Clock, title: "Punctuality", desc: "Flight tracking, generous wait times, and proactive dispatch keep you on schedule." },
  { icon: Award, title: "Five-Star Service", desc: "Trusted by executives, travelers, and event planners across the Bay Area." },
];

export default function AboutPage() {
  return (
    <>
      <Navbar phone={env.companyPhone} />
      <PageHero
        eyebrow="Our Story"
        title="Luxury Transportation, Perfected for the Bay Area"
        description="MiB Lane was founded on a simple belief: that ground transportation should feel as considered as the destination itself."
      />
      <main>
        <section className="py-16">
          <div className="container grid gap-12 lg:grid-cols-2">
            <div>
              <SectionHeading eyebrow="Our Mission" title="Effortless journeys, every time." />
              <div className="mt-5 space-y-4 text-muted-foreground">
                <p>
                  We serve the executives, travelers, and hosts of the Bay Area
                  who value their time and expect the exceptional. From a red-eye
                  landing at SFO to a full-day wine country experience in Napa,
                  every detail is handled so you can simply arrive.
                </p>
                <p>
                  Our promise is fixed, transparent pricing and pre-scheduled
                  reliability — no surge, no surprises, no compromise. We operate
                  exclusively across the Bay Area so that our knowledge of the
                  region, its traffic, and its venues is second to none.
                </p>
                <p>
                  MiB Lane is more than a ride. It&apos;s a standard of service defined
                  by discretion, precision, and genuine hospitality.
                </p>
              </div>
              <Button asChild variant="gold" className="mt-6">
                <Link href="/#book">Reserve Your Ride</Link>
              </Button>
            </div>
            <div className="rounded-2xl gradient-obsidian p-10 text-white">
              <div className="grid grid-cols-2 gap-8">
                {[
                  ["100%", "Fixed pricing"],
                  ["24/7", "Reservations & support"],
                  ["28", "Bay Area airports served"],
                  ["21+", "Cities covered"],
                ].map(([stat, label]) => (
                  <div key={label}>
                    <div className="font-serif text-4xl font-semibold text-gold">{stat}</div>
                    <div className="mt-1 text-sm text-white/60">{label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="bg-secondary/40 py-16">
          <div className="container">
            <SectionHeading center eyebrow="What Sets Us Apart" title="Safety, Standards & Service" />
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {VALUES.map((v) => (
                <div key={v.title} className="rounded-xl border bg-card p-7">
                  <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <v.icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-serif text-lg font-semibold">{v.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{v.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer phone={env.companyPhone} email={env.companyEmail} />
    </>
  );
}
