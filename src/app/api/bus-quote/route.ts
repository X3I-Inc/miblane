import { NextResponse } from "next/server";
import { busQuoteRequestSchema } from "@/lib/validation";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email/send";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Charter bus is a lead, not an instant checkout — no Stripe session, no
 * payment. We log a ContactLead and email both sides; a human confirms
 * final pricing and availability before any money changes hands.
 */
export async function POST(req: Request) {
  const ip = getClientIp(req.headers);
  const rl = rateLimit(`bus-quote:${ip}`, 8, 60_000);
  if (!rl.success) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait a moment." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = busQuoteRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Please review your details.",
        issues: parsed.error.flatten(),
      },
      { status: 422 },
    );
  }

  const d = parsed.data;

  try {
    const vehicle = await prisma.vehicle.findUnique({ where: { id: d.vehicleId } });
    if (!vehicle) {
      return NextResponse.json({ error: "Selected bus is unavailable." }, { status: 422 });
    }

    const pickupAt = new Date(d.pickupAt);
    const returnAt = d.returnAt ? new Date(d.returnAt) : null;

    const messageLines = [
      `Bus: ${vehicle.name}`,
      `Service: ${d.bookingType.replace(/_/g, " ")}`,
      `Pickup: ${d.pickup.address}`,
      d.dropoff?.address ? `Drop-off: ${d.dropoff.address}` : null,
      `Date/time: ${pickupAt.toLocaleString("en-US")}`,
      d.hours ? `Duration: ${d.hours} hours` : null,
      d.isRoundTrip && returnAt ? `Return: ${returnAt.toLocaleString("en-US")}` : null,
      `Passengers: ${d.passengers}`,
      `Luggage: ${d.luggage}`,
      d.estimatedTotal != null ? `Estimated fare (unverified, sent by browser): $${d.estimatedTotal.toFixed(2)}` : null,
      d.specialRequests ? `Special requests: ${d.specialRequests}` : null,
    ].filter(Boolean);

    await prisma.contactLead.create({
      data: {
        name: d.customerName,
        email: d.customerEmail.toLowerCase().trim(),
        phone: d.customerPhone,
        subject: `Charter bus quote — ${vehicle.name}`,
        message: messageLines.join("\n"),
        isCorporate: false,
      },
    });

    const emailData = {
      customerName: d.customerName,
      customerEmail: d.customerEmail,
      customerPhone: d.customerPhone,
      vehicleName: vehicle.name,
      bookingType: d.bookingType,
      pickupAddress: d.pickup.address,
      dropoffAddress: d.dropoff?.address,
      pickupAt,
      hours: d.hours,
      isRoundTrip: d.isRoundTrip,
      returnAt,
      passengers: d.passengers,
      luggage: d.luggage,
      specialRequests: d.specialRequests,
      estimatedTotal: d.estimatedTotal,
    };
    sendEmail.busQuoteAdmin(emailData);
    sendEmail.busQuoteCustomer(emailData);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[bus-quote] error", err);
    return NextResponse.json(
      { error: "Unable to submit quote request. Please try again or contact us." },
      { status: 500 },
    );
  }
}
