import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/admin/page-header";
import { FaqManager } from "@/components/admin/faq-manager";
import { getDict } from "@/lib/i18n/get-lang";
import { requirePageSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminFaqsPage() {
  await requirePageSession();
  const dict = await getDict();
  const items = await prisma.faq.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <>
      <PageHeader title={dict.faqs.title} description={dict.faqs.description} />
      <div className="p-6">
        <FaqManager items={items} />
      </div>
    </>
  );
}
