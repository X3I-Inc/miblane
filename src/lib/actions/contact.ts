"use server";

import { prisma } from "@/lib/prisma";
import { contactSchema } from "@/lib/validation";
import { sendEmail } from "@/lib/email/send";
import { rateLimit } from "@/lib/rate-limit";
import { COUNTRY_CODES } from "@/lib/constants";

export interface ContactState {
  ok?: boolean;
  error?: string;
}

export async function submitContact(
  _prev: ContactState,
  formData: FormData,
): Promise<ContactState> {
  const rawPhone = (formData.get("phone") as string | null)?.trim();
  const phoneIso = (formData.get("phoneCountry") as string | null)?.trim();
  const dialCode =
    COUNTRY_CODES.find((c) => c.iso === phoneIso)?.dial ?? "+1";

  const parsed = contactSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: rawPhone ? `${dialCode} ${rawPhone}` : undefined,
    company: formData.get("company") || undefined,
    subject: formData.get("subject") || undefined,
    message: formData.get("message"),
    isCorporate: formData.get("isCorporate") === "on",
  });
  if (!parsed.success) {
    return { error: "Please complete all required fields with valid values." };
  }

  const rl = rateLimit(`contact:${parsed.data.email}`, 5, 10 * 60_000);
  if (!rl.success) return { error: "Too many submissions. Please try again later." };

  const data = parsed.data;
  await prisma.contactLead.create({
    data: {
      name: data.name,
      email: data.email.toLowerCase().trim(),
      phone: data.phone,
      company: data.company,
      subject: data.subject,
      message: data.message,
      isCorporate: data.isCorporate,
    },
  });

  sendEmail.contactLead(data);

  return { ok: true };
}
