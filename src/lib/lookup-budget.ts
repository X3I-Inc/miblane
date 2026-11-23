import "server-only";
import { NextResponse } from "next/server";
import { prisma } from "./prisma";
import { env } from "./env";

/**
 * Limits on the requests that cost Google Maps money (/api/place and new trip
 * lookups on /api/quote). The in-memory limiter in rate-limit.ts only counts
 * within one serverless instance, so these counters live in Postgres where
 * every instance shares them.
 */

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

const PER_IP_PER_MINUTE = { quote: 10, place: 15 } as const;
/** A real customer makes a handful of lookups per search. */
const PER_IP_PER_DAY = 150;
/** Ceiling on what one day of lookups can cost, across all visitors. */
const DEFAULT_DAILY_LIMIT = 2000;

export type LookupKind = keyof typeof PER_IP_PER_MINUTE;
export type LookupVerdict = "ok" | "slow-down" | "closed";

function dailyLimit(): number {
  const n = Number(process.env.GOOGLE_DAILY_LOOKUP_LIMIT);
  return Number.isFinite(n) && n >= 0 ? n : DEFAULT_DAILY_LIMIT;
}

/** Atomically counts one hit against `key`; true while within `limit`. */
async function hit(key: string, limit: number, windowMs: number): Promise<boolean> {
  // Both times come from here, so the comparison never depends on the
  // database's timezone setting.
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowMs);
  const rows = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt")
    VALUES (${key}, 1, ${resetAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."resetAt" <= ${now} THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" <= ${now} THEN EXCLUDED."resetAt" ELSE "RateLimit"."resetAt" END
    RETURNING "count"`;
  return Number(rows[0]?.count ?? Infinity) <= limit;
}

/**
 * Counts one paid lookup. "slow-down" when this visitor is over their limit,
 * "closed" when the whole site has used up today's lookups. A visitor who is
 * already blocked doesn't use up the site's budget.
 */
export async function checkLookupBudget(ip: string, kind: LookupKind): Promise<LookupVerdict> {
  try {
    if (!(await hit(`lookup:${kind}:min:${ip}`, PER_IP_PER_MINUTE[kind], MINUTE))) {
      return "slow-down";
    }
    if (!(await hit(`lookup:day:${ip}`, PER_IP_PER_DAY, DAY))) return "slow-down";
    if (!(await hit("lookup:day:all", dailyLimit(), DAY))) {
      console.error("[lookup-budget] daily Google lookup limit reached; quotes are paused");
      return "closed";
    }

    // Drop long-expired counters now and then so the table stays small.
    if (Math.random() < 0.01) {
      await prisma.rateLimit.deleteMany({ where: { resetAt: { lt: new Date(Date.now() - DAY) } } });
    }
    return "ok";
  } catch (err) {
    // Without the shared counters there's no ceiling on spend, so stop paid
    // lookups rather than allow them unmetered.
    console.error("[lookup-budget] rate limit check failed", err);
    return "closed";
  }
}

/** The response for a blocked lookup, or null to go ahead. */
export async function lookupBlocked(ip: string, kind: LookupKind): Promise<NextResponse | null> {
  const verdict = await checkLookupBudget(ip, kind);
  if (verdict === "slow-down") {
    return NextResponse.json({ error: "Too many requests. Please slow down." }, { status: 429 });
  }
  if (verdict === "closed") {
    return NextResponse.json(
      {
        error: `Online quotes are temporarily unavailable. Please call us at ${env.companyPhone} to book.`,
      },
      { status: 503 },
    );
  }
  return null;
}
