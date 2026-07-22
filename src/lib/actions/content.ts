"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { vehicleSchema } from "@/lib/validation";
import { slugify } from "@/lib/utils";

async function guard() {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  return session;
}

// ── Pricing rules ──────────────────────────────────────────────
export async function updatePricingRule(id: string, value: number, isActive: boolean) {
  await guard();
  await prisma.pricingRule.update({ where: { id }, data: { value, isActive } });
  revalidatePath("/admin/pricing");
}

// ── Vehicles ───────────────────────────────────────────────────
export async function toggleVehicleActive(id: string, value: boolean) {
  await guard();
  await prisma.vehicle.update({ where: { id }, data: { isActive: value } });
  revalidatePath("/admin/fleet");
  revalidatePath("/fleet");
}

export async function upsertVehicle(id: string | null, formData: FormData) {
  await guard();
  const data = vehicleSchema.parse({
    name: formData.get("name"),
    vehicleClass: formData.get("vehicleClass"),
    description: formData.get("description"),
    imageUrl: formData.get("imageUrl"),
    passengers: Number(formData.get("passengers")),
    luggage: Number(formData.get("luggage")),
    amenities: String(formData.get("amenities") || "")
      .split(",").map((s) => s.trim()).filter(Boolean),
    hourlyRate: Number(formData.get("hourlyRate")),
    minHours: Number(formData.get("minHours")),
    baseFare: Number(formData.get("baseFare")),
    perMile: Number(formData.get("perMile")),
    perMinute: Number(formData.get("perMinute")),
    classMultiplier: Number(formData.get("classMultiplier")),
    isActive: formData.get("isActive") === "on",
    sortOrder: Number(formData.get("sortOrder") || 0),
  });

  if (id) {
    await prisma.vehicle.update({ where: { id }, data });
  } else {
    let slug = slugify(data.name);
    if (await prisma.vehicle.findUnique({ where: { slug } })) {
      slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    }
    await prisma.vehicle.create({ data: { ...data, slug } });
  }
  revalidatePath("/admin/fleet");
  revalidatePath("/fleet");
}

// ── Testimonials ───────────────────────────────────────────────
export async function createTestimonial(formData: FormData) {
  await guard();
  await prisma.testimonial.create({
    data: {
      author: String(formData.get("author")),
      role: (formData.get("role") as string) || null,
      company: (formData.get("company") as string) || null,
      quote: String(formData.get("quote")),
      rating: Number(formData.get("rating") || 5),
      isPublished: formData.get("isPublished") === "on",
      sortOrder: Number(formData.get("sortOrder") || 0),
    },
  });
  revalidatePath("/admin/testimonials");
  revalidatePath("/");
}

export async function toggleTestimonial(id: string, value: boolean) {
  await guard();
  await prisma.testimonial.update({ where: { id }, data: { isPublished: value } });
  revalidatePath("/admin/testimonials");
  revalidatePath("/");
}

export async function deleteTestimonial(id: string) {
  await guard();
  await prisma.testimonial.delete({ where: { id } });
  revalidatePath("/admin/testimonials");
  revalidatePath("/");
}

// ── FAQs ───────────────────────────────────────────────────────
export async function createFaq(formData: FormData) {
  await guard();
  await prisma.faq.create({
    data: {
      question: String(formData.get("question")),
      answer: String(formData.get("answer")),
      category: (formData.get("category") as string) || "General",
      isPublished: formData.get("isPublished") === "on",
      sortOrder: Number(formData.get("sortOrder") || 0),
    },
  });
  revalidatePath("/admin/faqs");
  revalidatePath("/");
}

export async function toggleFaq(id: string, value: boolean) {
  await guard();
  await prisma.faq.update({ where: { id }, data: { isPublished: value } });
  revalidatePath("/admin/faqs");
  revalidatePath("/");
}

export async function deleteFaq(id: string) {
  await guard();
  await prisma.faq.delete({ where: { id } });
  revalidatePath("/admin/faqs");
  revalidatePath("/");
}

// ── Leads ──────────────────────────────────────────────────────
export async function updateLeadStatus(id: string, status: string) {
  await guard();
  await prisma.contactLead.update({
    where: { id },
    data: { status: status as never },
  });
  revalidatePath("/admin/leads");
}
