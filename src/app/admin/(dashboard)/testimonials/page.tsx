import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/admin/page-header";
import { TestimonialManager } from "@/components/admin/testimonial-manager";

export const dynamic = "force-dynamic";

export default async function AdminTestimonialsPage() {
  const items = await prisma.testimonial.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <>
      <PageHeader title="Testimonials" description="Curate client reviews shown on the homepage." />
      <div className="p-6">
        <TestimonialManager items={items} />
      </div>
    </>
  );
}
