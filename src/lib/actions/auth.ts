"use server";

import { redirect } from "next/navigation";
import {
  authenticate,
  createSession,
  destroySession,
  hashPassword,
} from "@/lib/auth";
import { adminLoginSchema, setPasswordSchema } from "@/lib/validation";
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

  const rl = rateLimit(`login:${parsed.data.email.toLowerCase()}`, 5, 5 * 60_000);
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

export interface SetPasswordState {
  error?: string;
  success?: boolean;
}

/**
 * Single-use, time-limited password-set link. The token is stored as a
 * Setting row (`pwreset:<token>` -> { userId, expiresAt }) instead of a
 * schema column — same pattern already used for cron idempotency flags,
 * so this needs no migration.
 */
export async function setPasswordAction(
  _prev: SetPasswordState,
  formData: FormData,
): Promise<SetPasswordState> {
  const parsed = setPasswordSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Please check your input." };
  }

  const rl = rateLimit(`set-password:${parsed.data.token}`, 10, 15 * 60_000);
  if (!rl.success) return { error: "Too many attempts. Try again shortly." };

  const setting = await prisma.setting.findUnique({
    where: { key: `pwreset:${parsed.data.token}` },
  });
  if (!setting) {
    return { error: "This link is invalid or has already been used." };
  }

  const { userId, expiresAt } = setting.value as {
    userId: string;
    expiresAt: string;
  };
  if (new Date(expiresAt).getTime() < Date.now()) {
    await prisma.setting.delete({ where: { id: setting.id } });
    return { error: "This link has expired. Ask for a new one." };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
    prisma.setting.delete({ where: { id: setting.id } }),
  ]);

  return { success: true };
}
