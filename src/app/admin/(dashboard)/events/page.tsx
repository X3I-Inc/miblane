import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/admin/page-header";
import { EventManager } from "@/components/admin/event-manager";
import { toNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminEventsPage() {
  const events = await prisma.event.findMany({
    orderBy: [{ startDate: "asc" }],
  });

  return (
    <>
      <PageHeader
        title="Events"
        description="Manage Bay Area events. Past events auto-archive daily."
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
