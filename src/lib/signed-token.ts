import "server-only";
import { createHmac, hkdfSync, timingSafeEqual } from "node:crypto";
import { env } from "./env";

/**
 * Tamper-proof values handed to the browser and back. The contents are
 * readable, so never put anything secret in one. Each purpose has its own key
 * derived from AUTH_SECRET, so a token can't pass as another kind, or as an
 * admin session.
 */
type Purpose = "trip-quote.v1" | "place.v1";

/** Well above a real token (long place IDs make them a few KB). */
export const MAX_TOKEN_LENGTH = 12_000;

const keys = new Map<Purpose, Buffer>();

function keyFor(purpose: Purpose): Buffer {
  let key = keys.get(purpose);
  if (!key) {
    const secret = env.authSecret;
    if (!secret) throw new Error("AUTH_SECRET is required to sign tokens");
    key = Buffer.from(hkdfSync("sha256", secret, "miblane", purpose, 32));
    keys.set(purpose, key);
  }
  return key;
}

function mac(purpose: Purpose, body: string): string {
  return createHmac("sha256", keyFor(purpose)).update(body).digest("base64url");
}

export function signToken(purpose: Purpose, data: unknown, expiresAt: number): string {
  const body = Buffer.from(JSON.stringify({ data, expiresAt })).toString("base64url");
  return `${body}.${mac(purpose, body)}`;
}

/** The signed data, or null if the token was altered or has expired. */
export function readToken<T>(
  purpose: Purpose,
  token: string,
): { data: T; expiresAt: number } | null {
  if (token.length > MAX_TOKEN_LENGTH) return null;
  const [body, signature, extra] = token.split(".");
  if (!body || !signature || extra !== undefined) return null;

  // Compared as text: base64url decoding accepts several spellings of the same bytes.
  const given = Buffer.from(signature);
  const expected = Buffer.from(mac(purpose, body));
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;

  const signed = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  return signed.expiresAt > Date.now() ? signed : null;
}
