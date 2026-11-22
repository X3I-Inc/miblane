import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/admin/page-header";
import { DriverManager } from "@/components/admin/driver-manager";
import { getDict } from "@/lib/i18n/get-lang";
import { requirePageSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminDriversPage() {
  await requirePageSession();
  const dict = await getDict();
  const drivers = await prisma.driver.findMany({ orderBy: { name: "asc" } });

  return (
    <>
      <PageHeader title={dict.drivers.title} description={dict.drivers.description} />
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
