import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/admin/page-header";
import { PricingManager } from "@/components/admin/pricing-manager";
import { toNumber } from "@/lib/utils";
import { getDict } from "@/lib/i18n/get-lang";
import { requirePageSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminPricingPage() {
  await requirePageSession();
  const dict = await getDict();
  const rules = await prisma.pricingRule.findMany({
    orderBy: [{ type: "asc" }, { priority: "desc" }],
  });

  return (
    <>
      <PageHeader
        title={dict.pricing.title}
        description={dict.pricing.description}
      />
      <div className="space-y-6 p-6">
        <PricingManager
          rules={rules.map((r) => ({
            id: r.id,
            type: r.type,
            label: r.label,
            value: toNumber(r.value),
            vehicleClass: r.vehicleClass,
            isActive: r.isActive,
          }))}
        />
        <p className="text-sm text-muted-foreground">
          {dict.pricing.fleetNote}
          <a href="/admin/fleet" className="text-gold"> {dict.pricing.fleetLink}</a>
        </p>
      </div>
    </>
  );
}
