import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    console.error("[cron] CRON_SECRET is not set; this endpoint is open to anyone");
    return true;
  }
  return req.headers.get("authorization") === `Bearer ${secret}`;
}

/** Archive events whose end date has passed. */
export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const now = new Date();
  const result = await prisma.event.updateMany({
    where: { endDate: { lt: now }, status: { not: "ARCHIVED" } },
    data: { status: "ARCHIVED", isHighlighted: false },
  });
  return NextResponse.json({ archived: result.count, at: now.toISOString() });
}
