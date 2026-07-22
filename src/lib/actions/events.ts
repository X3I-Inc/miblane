"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { eventSchema } from "@/lib/validation";
import { slugify } from "@/lib/utils";

async function guard() {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  return session;
}

function parseForm(formData: FormData) {
  return eventSchema.parse({
    name: formData.get("name"),
    description: formData.get("description"),
    venue: formData.get("venue"),
    city: formData.get("city"),
    imageUrl: formData.get("imageUrl") || "",
    category: formData.get("category") || "General",
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate"),
    surcharge: Number(formData.get("surcharge") || 0),
    status: (formData.get("status") as string) || "PUBLISHED",
    isHighlighted: formData.get("isHighlighted") === "on",
  });
}

export async function createEvent(formData: FormData) {
  const session = await guard();
  const data = parseForm(formData);
  let slug = slugify(data.name);
  const exists = await prisma.event.findUnique({ where: { slug } });
  if (exists) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;

  await prisma.event.create({
    data: {
      ...data,
      slug,
      imageUrl: data.imageUrl || null,
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
    },
  });
  await prisma.auditLog.create({
    data: { userId: session.sub, action: "event.create", entity: "Event", metadata: { name: data.name } },
  });
  revalidatePath("/admin/events");
  revalidatePath("/events");
}

export async function updateEvent(id: string, formData: FormData) {
  await guard();
  const data = parseForm(formData);
  await prisma.event.update({
    where: { id },
    data: {
      ...data,
      imageUrl: data.imageUrl || null,
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
    },
  });
  revalidatePath("/admin/events");
  revalidatePath("/events");
}

export async function deleteEvent(id: string) {
  await guard();
  await prisma.event.delete({ where: { id } });
  revalidatePath("/admin/events");
  revalidatePath("/events");
}

export async function toggleEventHighlight(id: string, value: boolean) {
  await guard();
  await prisma.event.update({ where: { id }, data: { isHighlighted: value } });
  revalidatePath("/admin/events");
  revalidatePath("/events");
}

export async function setEventStatus(id: string, status: "DRAFT" | "PUBLISHED" | "ARCHIVED") {
  await guard();
  await prisma.event.update({ where: { id }, data: { status } });
  revalidatePath("/admin/events");
  revalidatePath("/events");
}
