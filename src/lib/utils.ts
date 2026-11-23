import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(
  amount: number | string,
  currency = "USD",
): string {
  const value = typeof amount === "string" ? parseFloat(amount) : amount;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

export const SF_TIME_ZONE = "America/Los_Angeles";

/**
 * Every stored pickupAt/returnAt is a UTC instant. This renders one in the
 * given zone (San Francisco's by default) with an explicit abbreviation
 * (PDT/PST), so admins, invoices, and emails are never ambiguous about
 * which timezone a time is in. For trip times see trip-time.ts.
 */
export function formatDateTime(date: Date | string, timeZone: string = SF_TIME_ZONE): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  // dateStyle/timeStyle can't be combined with timeZoneName (throws
  // "Invalid option : option") — use explicit component options instead.
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone,
    timeZoneName: "short",
  }).format(d);
}

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeZone: SF_TIME_ZONE,
  }).format(d);
}

/** Convert Prisma Decimal / string / number to a JS number safely. */
export function toNumber(v: unknown): number {
  if (typeof v === "number") return v;
  if (typeof v === "string") return parseFloat(v);
  if (v && typeof v === "object" && "toString" in v) {
    return parseFloat((v as { toString(): string }).toString());
  }
  return 0;
}

/** What can still be refunded from a booking's captured payments. */
export function refundableAmount(
  payments: { status: string; amount: unknown; amountRefunded: unknown }[],
): number {
  return round2(
    payments
      .filter((p) => p.status === "SUCCEEDED" || p.status === "PARTIALLY_REFUNDED")
      .reduce((sum, p) => sum + toNumber(p.amount) - toNumber(p.amountRefunded), 0),
  );
}

/** Round to 2 decimals. */
export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** Booking reference e.g. MIB-8F2A9CQ7XK. It is the only thing protecting
 * the confirmation page, so it must be unguessable (50 random bits).
 * Older 6-character references still resolve. */
export function generateReference(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  // 256 is a multiple of 32, so the modulo is unbiased.
  const s = Array.from(bytes, (b) => chars[b % chars.length]).join("");
  return `MIB-${s}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
