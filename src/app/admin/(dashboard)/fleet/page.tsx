import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/admin/page-header";
import { FleetManager } from "@/components/admin/fleet-manager";
import { toNumber } from "@/lib/utils";
import { getDict } from "@/lib/i18n/get-lang";
import { requirePageSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminFleetPage() {
  await requirePageSession();
  const dict = await getDict();
  const vehicles = await prisma.vehicle.findMany({ orderBy: { sortOrder: "asc" } });

  return (
    <>
      <PageHeader title={dict.fleet.title} description={dict.fleet.description} />
      <div className="p-6">
        <FleetManager
          vehicles={vehicles.map((v) => ({
            id: v.id,
            name: v.name,
            vehicleClass: v.vehicleClass,
            description: v.description,
            imageUrl: v.imageUrl,
            passengers: v.passengers,
            luggage: v.luggage,
            amenities: v.amenities,
            hourlyRate: toNumber(v.hourlyRate),
            minHours: v.minHours,
            baseFare: toNumber(v.baseFare),
            perMile: toNumber(v.perMile),
            perMinute: toNumber(v.perMinute),
            classMultiplier: toNumber(v.classMultiplier),
            isActive: v.isActive,
            sortOrder: v.sortOrder,
          }))}
        />
      </div>
    </>
  );
}
