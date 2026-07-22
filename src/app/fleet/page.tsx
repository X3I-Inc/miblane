import Link from "next/link";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { PageHero } from "@/components/site/page-hero";
import { VehicleCard } from "@/components/vehicle-card";
import { Button } from "@/components/ui/button";
import { getActiveVehicles } from "@/lib/queries";
import { env } from "@/lib/env";

export const revalidate = 300;
export const metadata = {
  title: "Our Fleet",
  description:
    "Explore the MiB Lane fleet — Mercedes S-Class, Cadillac Escalade, Chevrolet Suburban, and luxury Sprinters for every Bay Area journey.",
};

export default async function FleetPage() {
  const vehicles = await getActiveVehicles().catch(() => []);

  return (
    <>
      <Navbar phone={env.companyPhone} />
      <PageHero
        eyebrow="The Fleet"
        title="Immaculate Vehicles for Every Occasion"
        description="From executive sedans to full-size Sprinters, each vehicle is late-model, meticulously maintained, and detailed before every ride."
      />
      <main className="py-16">
        <div className="container">
          {vehicles.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {vehicles.map((v) => (
                <VehicleCard key={v.id} vehicle={v} />
              ))}
            </div>
          ) : (
            <p className="text-center text-muted-foreground">
              Fleet is being updated. Please check back shortly.
            </p>
          )}

          <div className="mt-16 rounded-2xl gradient-obsidian p-10 text-center text-white">
            <h2 className="font-serif text-3xl font-semibold">Not sure which vehicle?</h2>
            <p className="mx-auto mt-3 max-w-xl text-white/70">
              Start a booking and we'll show live, all-inclusive pricing for every
              vehicle that fits your party and luggage.
            </p>
            <Button asChild variant="gold" size="lg" className="mt-6">
              <Link href="/#book">Get an Instant Quote</Link>
            </Button>
          </div>
        </div>
      </main>
      <Footer phone={env.companyPhone} email={env.companyEmail} />
    </>
  );
}
