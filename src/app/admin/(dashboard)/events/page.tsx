import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/admin/page-header";
import { EventManager } from "@/components/admin/event-manager";
import { toNumber } from "@/lib/utils";
import { getDict } from "@/lib/i18n/get-lang";
import { requirePageSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminEventsPage() {
  await requirePageSession();
  const dict = await getDict();
  const events = await prisma.event.findMany({
    orderBy: [{ startDate: "asc" }],
  });

  return (
    <>
      <PageHeader
        title={dict.events.title}
        description={dict.events.description}
      />
      <div className="p-6">
        <EventManager
          events={events.map((e) => ({
            id: e.id,
            name: e.name,
            description: e.description,
            venue: e.venue,
            city: e.city,
            imageUrl: e.imageUrl,
            category: e.category,
            startDate: e.startDate.toISOString(),
            endDate: e.endDate.toISOString(),
            surcharge: toNumber(e.surcharge),
            status: e.status,
            isHighlighted: e.isHighlighted,
          }))}
        />
      </div>
    </>
  );
}
