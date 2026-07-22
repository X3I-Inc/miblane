"use server";

import { redirect } from "next/navigation";
import { authenticate, createSession, destroySession } from "@/lib/auth";
import { adminLoginSchema } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";

export interface LoginState {
  error?: string;
}

export async function loginAction(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = adminLoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: "Enter a valid email and password." };

  const rl = rateLimit(`login:${parsed.data.email}`, 5, 5 * 60_000);
  if (!rl.success) return { error: "Too many attempts. Try again shortly." };

  const session = await authenticate(parsed.data.email, parsed.data.password);
  if (!session) return { error: "Invalid credentials." };

  await createSession(session);
  await prisma.auditLog.create({
    data: {
      userId: session.sub,
      action: "admin.login",
      entity: "User",
      entityId: session.sub,
    },
  });

  const next = (formData.get("next") as string) || "/admin";
  redirect(next.startsWith("/admin") ? next : "/admin");
}

export async function logoutAction() {
  await destroySession();
  redirect("/admin/login");
}
