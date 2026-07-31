"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { driverSchema } from "@/lib/validation";
import type { DriverStatus } from "@prisma/client";

async function guard() {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  return session;
}

export async function upsertDriver(id: string | null, formData: FormData) {
  await guard();
  const data = driverSchema.parse({
    name: formData.get("name"),
    phone: formData.get("phone"),
    email: formData.get("email") || "",
    licenseNo: formData.get("licenseNo") || "",
    status: formData.get("status") || "ACTIVE",
    notes: formData.get("notes") || "",
  });

  const payload = {
    name: data.name,
    phone: data.phone,
    email: data.email || null,
    licenseNo: data.licenseNo || null,
    status: data.status as DriverStatus,
    notes: data.notes || null,
  };

  if (id) {
    await prisma.driver.update({ where: { id }, data: payload });
  } else {
    await prisma.driver.create({ data: payload });
  }
  revalidatePath("/admin/drivers");
}

export async function setDriverStatus(id: string, status: DriverStatus) {
  await guard();
  await prisma.driver.update({ where: { id }, data: { status } });
  revalidatePath("/admin/drivers");
}
