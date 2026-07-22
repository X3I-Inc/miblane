import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email/send";
import { toEmailBooking } from "@/lib/booking-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true;
  return req.headers.get("authorization") === `Bearer ${secret}`;
}

/**
 * Send a reminder for confirmed rides happening in the next 24–25h window.
 * A `reminderSentAt` setting guard prevents duplicates within the hour.
 */
export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const windowStart = new Date(now.getTime() + 23 * 60 * 60 * 1000);
  const windowEnd = new Date(now.getTime() + 25 * 60 * 60 * 1000);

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

  return NextResponse.json({ reminded: sent, scanned: bookings.length });
}
