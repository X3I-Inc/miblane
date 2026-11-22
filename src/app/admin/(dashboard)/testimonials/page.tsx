import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/admin/page-header";
import { TestimonialManager } from "@/components/admin/testimonial-manager";
import { getDict } from "@/lib/i18n/get-lang";
import { requirePageSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminTestimonialsPage() {
  await requirePageSession();
  const dict = await getDict();
  const items = await prisma.testimonial.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <>
      <PageHeader title={dict.testimonials.title} description={dict.testimonials.description} />
      <div className="p-6">
        <TestimonialManager items={items} />
      </div>
    </>
  );
}
