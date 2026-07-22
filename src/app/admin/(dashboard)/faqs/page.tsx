import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/admin/page-header";
import { FaqManager } from "@/components/admin/faq-manager";

export const dynamic = "force-dynamic";

export default async function AdminFaqsPage() {
  const items = await prisma.faq.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <>
      <PageHeader title="FAQs" description="Manage the questions shown on the homepage and service pages." />
      <div className="p-6">
        <FaqManager items={items} />
      </div>
    </>
  );
}
