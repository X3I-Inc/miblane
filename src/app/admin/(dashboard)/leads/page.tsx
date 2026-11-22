import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { LeadStatusSelect } from "@/components/admin/lead-row";
import { formatDateTime } from "@/lib/utils";
import { getDict } from "@/lib/i18n/get-lang";
import { requirePageSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminLeadsPage() {
  await requirePageSession();
  const dict = await getDict();
  const leads = await prisma.contactLead.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <>
      <PageHeader
        title={dict.leads.title}
        description={dict.leads.description}
      />
      <div className="p-6">
        <div className="space-y-4">
          {leads.map((l) => (
            <div key={l.id} className="rounded-xl border bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{l.name}</span>
                    {l.isCorporate && <Badge variant="gold">{dict.leads.corporate}</Badge>}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    <a href={`mailto:${l.email}`} className="text-gold">{l.email}</a>
                    {l.phone && <> · {l.phone}</>}
                    {l.company && <> · {l.company}</>}
                  </div>
                  <div className="mt-0.5 text-xs text-muted-foreground">{formatDateTime(l.createdAt)}</div>
                </div>
                <LeadStatusSelect id={l.id} status={l.status} />
              </div>
              {l.subject && <div className="mt-3 text-sm font-medium">{l.subject}</div>}
              <p className="mt-1 whitespace-pre-line break-words text-sm text-muted-foreground">{dict.bookingDetail.priceReviewText(l.message).replace("Address check needed:", dict.bookingDetail.addressCheck)}</p>
            </div>
          ))}
          {leads.length === 0 && <p className="text-sm text-muted-foreground">{dict.leads.noLeads}</p>}
        </div>
      </div>
    </>
  );
}
