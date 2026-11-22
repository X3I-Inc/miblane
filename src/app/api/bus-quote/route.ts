import { NextResponse } from "next/server";
import { busQuoteRequestSchema } from "@/lib/validation";
import { prisma } from "@/lib/prisma";
import { generateQuote } from "@/lib/quote";
import { getTimeZones, getTripReview, readTripQuote } from "@/lib/trip-quote";
import { getTripTimes, staffTime } from "@/lib/trip-time";
import { PublicError, StaleQuoteError } from "@/lib/errors";
import { MIN_ADVANCE_HOURS } from "@/lib/constants";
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
    const { trip } = readTripQuote(d.quote);
    if (trip.vehicleGroup !== "BUS") {
      throw new PublicError("Please search for a charter bus to request a bus quote.");
    }
    const pickupAt = new Date(trip.pickupAt);
    if (pickupAt.getTime() < Date.now() + MIN_ADVANCE_HOURS * 60 * 60 * 1000) {
      throw new PublicError(`Bookings must be made at least ${MIN_ADVANCE_HOURS} hours in advance`);
    }
    const { vehicle, breakdown } = await generateQuote(trip, d.vehicleId, {
      meetAndGreet: d.meetAndGreet,
      luggageAssistance: d.luggageAssistance,
      travelingWithChild: d.travelingWithChild,
    });
    const addOns = breakdown.lineItems
      .filter((item) => ["meet_greet", "luggage_assistance", "child_seat"].includes(item.key))
      .map((item) => item.label)
      .join(", ");

    const hours = trip.hours ? Math.max(trip.hours, vehicle.minHours) : undefined;
    const returnAt = trip.returnAt ? new Date(trip.returnAt) : null;
    const review = getTripReview(trip);
    const timeZones = getTimeZones(trip);
    const [pickupTime, returnTime] = getTripTimes({ pickupAt, returnAt }, timeZones);

    const messageLines = [
      `Bus: ${vehicle.name}`,
      `Service: ${trip.bookingType.replace(/_/g, " ")}`,
      `Pickup: ${trip.pickup.address}`,
      trip.dropoff ? `Drop-off: ${trip.dropoff.address}` : null,
      `Pickup time: ${staffTime(pickupTime)}`,
      hours ? `Duration: ${hours} hours` : null,
      returnTime ? `Return pickup: ${staffTime(returnTime)}` : null,
      `Passengers: ${d.passengers}`,
      `Luggage: ${d.luggage}`,
      addOns ? `Add-ons: ${addOns}` : null,
      `Estimated fare (distance not included): $${breakdown.total.toFixed(2)}`,
      review ? `Address check needed: ${review}` : null,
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
      bookingType: trip.bookingType,
      pickupAddress: trip.pickup.address,
      dropoffAddress: trip.dropoff?.address,
      pickupAt,
      timeZones,
      hours,
      isRoundTrip: trip.bookingType === "ROUND_TRIP",
      returnAt,
      passengers: d.passengers,
      luggage: d.luggage,
      addOns,
      specialRequests: d.specialRequests,
      estimatedTotal: breakdown.total,
      addressReview: review,
    };
    sendEmail.busQuoteAdmin(emailData);
    sendEmail.busQuoteCustomer(emailData);

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof StaleQuoteError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 409 });
    }
    if (err instanceof PublicError) {
      return NextResponse.json({ error: err.message }, { status: 422 });
    }
    console.error("[bus-quote] error", err);
    return NextResponse.json(
      { error: "Unable to submit quote request. Please try again or contact us." },
      { status: 500 },
    );
  }
}
