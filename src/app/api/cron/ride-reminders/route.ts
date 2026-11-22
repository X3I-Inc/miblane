import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email/send";
import { toEmailBooking, chargeRemainingBalance } from "@/lib/booking-service";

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

/**
 * Send a reminder for confirmed rides happening roughly a day out.
 * Window is a full 24h band (not a tight 2h slice) since this cron runs
 * once daily on Vercel's Hobby plan — a narrow window would miss most
 * bookings between runs. The `reminder:<id>` setting flag dedupes in
 * case of overlapping windows or manual re-runs.
 */
export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const windowStart = new Date(now.getTime() + 23 * 60 * 60 * 1000);
  const windowEnd = new Date(now.getTime() + 47 * 60 * 60 * 1000);

  const bookings = await prisma.booking.findMany({
    where: {
      status: { in: ["CONFIRMED", "ASSIGNED"] },
      pickupAt: { gte: windowStart, lte: windowEnd },
    },
    include: { vehicle: true },
  });

  let sent = 0;
  for (const b of bookings) {
    const flag = `reminder:${b.id}`;
    const existing = await prisma.setting.findUnique({ where: { key: flag } });
    if (existing) continue;
    await sendEmail.rideReminder(toEmailBooking(b));
    await prisma.setting.create({
      data: { key: flag, value: { sentAt: now.toISOString() } },
    });
    sent += 1;
  }

  // Auto-charge the remaining balance for deposit bookings whose trip is
  // today — folded into this same cron because the Vercel Hobby plan caps
  // us at 2 scheduled jobs.
  const todayStart = new Date(now);
  todayStart.setUTCHours(0, 0, 0, 0);
  const todayEnd = new Date(now);
  todayEnd.setUTCHours(23, 59, 59, 999);

  const dueForBalance = await prisma.booking.findMany({
    where: {
      status: { in: ["CONFIRMED", "ASSIGNED"] },
      pickupAt: { gte: todayStart, lte: todayEnd },
      balanceChargedAt: null,
      payments: { some: { type: "DEPOSIT", status: "SUCCEEDED" } },
    },
    include: { vehicle: true },
  });

  let charged = 0;
  for (const b of dueForBalance) {
    if (Number(b.amountPaid) >= Number(b.total)) continue;
    await chargeRemainingBalance(b.id);
    charged += 1;
  }

  return NextResponse.json({
    reminded: sent,
    scanned: bookings.length,
    balanceChargesAttempted: charged,
  });
}
