import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/admin/page-header";
import { DriverManager } from "@/components/admin/driver-manager";

export const dynamic = "force-dynamic";

export default async function AdminDriversPage() {
  const drivers = await prisma.driver.findMany({ orderBy: { name: "asc" } });

  return (
    <>
      <PageHeader title="Drivers" description="Manage chauffeurs available for driver assignment on bookings." />
      <div className="p-6">
        <DriverManager
          drivers={drivers.map((d) => ({
            id: d.id,
            name: d.name,
            phone: d.phone,
            email: d.email,
            licenseNo: d.licenseNo,
            status: d.status,
            notes: d.notes,
          }))}
        />
      </div>
    </>
  );
}
