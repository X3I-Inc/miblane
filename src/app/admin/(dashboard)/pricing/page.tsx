import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/admin/page-header";
import { PricingManager } from "@/components/admin/pricing-manager";
import { toNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminPricingPage() {
  const rules = await prisma.pricingRule.findMany({
    orderBy: [{ type: "asc" }, { priority: "desc" }],
  });

  return (
    <>
      <PageHeader
        title="Pricing Rules"
        description="Adjust fees, multipliers, gratuity, taxes, and peak windows. Changes apply to all new quotes instantly."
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
          Per-vehicle base fares and per-mile/per-minute rates are managed on the
          <a href="/admin/fleet" className="text-gold"> Fleet</a> page.
        </p>
      </div>
    </>
  );
}
