/**
 * Admin-only authentication.
 * Signed JWT session stored in an httpOnly cookie. No customer accounts.
 */

import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import { env } from "./env";

const COOKIE_NAME = "miblane_admin";
const MAX_AGE = 60 * 60 * 8; // 8 hours

export interface SessionPayload {
  sub: string;
  email: string;
  name: string;
  role: string;
}

function secretKey(): Uint8Array {
  return new TextEncoder().encode(env.authSecret);
}

export async function hashPassword(pw: string): Promise<string> {
  return bcrypt.hash(pw, 12);
}

export async function verifyPassword(
  pw: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(pw, hash);
}

async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secretKey());
}

export async function createSession(payload: SessionPayload): Promise<void> {
  const token = await signSession(payload);
  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}

/** Looked up per request, so deactivating an admin takes effect at once. */
const isActiveUser = cache(async (id: string): Promise<boolean> => {
  const user = await prisma.user.findUnique({
    where: { id },
    select: { isActive: true },
  });
  return !!user?.isActive;
});

export async function getSession(): Promise<SessionPayload | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) return null;
  let session: SessionPayload;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    session = {
      sub: String(payload.sub),
      email: String(payload.email),
      name: String(payload.name),
      role: String(payload.role),
    };
  } catch {
    return null;
  }
  return (await isActiveUser(session.sub)) ? session : null;
}

/** For admin pages. The layout's check alone isn't enough: Next renders a
 * page alongside its layout, so the page's data would still be streamed. */
export async function requirePageSession(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  return session;
}

/** Throws by returning null when not authed — callers redirect. */
export async function requireAdmin(): Promise<SessionPayload | null> {
  return getSession();
}

/** Authenticate credentials against the DB. Returns session payload or null. */
export async function authenticate(
  email: string,
  password: string,
): Promise<SessionPayload | null> {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() },
  });
  if (!user || !user.isActive) return null;
  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) return null;

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  return {
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  };
}
