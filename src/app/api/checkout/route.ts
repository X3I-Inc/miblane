import { NextResponse } from "next/server";
import { createBookingSchema } from "@/lib/validation";
import { createPendingBooking } from "@/lib/booking-service";
import { PublicError, StaleQuoteError } from "@/lib/errors";
import { getStripe, DOLLARS_TO_CENTS } from "@/lib/stripe";
import { env } from "@/lib/env";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { customerTime, getTripTimeZones, getTripTimes } from "@/lib/trip-time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const ip = getClientIp(req.headers);
  const rl = rateLimit(`checkout:${ip}`, 8, 60_000);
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

  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Please review your details.",
        issues: parsed.error.flatten(),
      },
      { status: 422 },
    );
  }

  try {
    const { booking, chargeNow } = await createPendingBooking(parsed.data);

    const times = getTripTimes(booking, getTripTimeZones(booking.quoteBreakdown))
      .map((t) => {
        const { time, note } = customerTime(t);
        return `${t.label}: ${time} (${note})`;
      })
      .join(" · ");
    const stripe = getStripe();
    const isDeposit = parsed.data.paymentType === "DEPOSIT";
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: booking.customerEmail,
      // Deposit bookings need a saved Customer + payment method so the
      // remaining balance can be auto-charged off-session later, on the
      // day of the trip — a Checkout Session in "payment" mode doesn't
      // create one by default.
      ...(isDeposit ? { customer_creation: "always" as const } : {}),
      client_reference_id: booking.id,
      metadata: {
        bookingId: booking.id,
        reference: booking.reference,
        paymentType: parsed.data.paymentType,
      },
      payment_intent_data: {
        metadata: { bookingId: booking.id, reference: booking.reference },
        description: `MiB Lane ${booking.reference} — ${booking.type.replace(/_/g, " ")}`,
        ...(isDeposit ? { setup_future_usage: "off_session" as const } : {}),
      },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: booking.currency,
            unit_amount: DOLLARS_TO_CENTS(chargeNow),
            product_data: {
              name:
                parsed.data.paymentType === "DEPOSIT"
                  ? `MiB Lane Reservation Deposit — ${booking.reference}`
                  : `MiB Lane Chauffeur Service — ${booking.reference}`,
              description: `${booking.vehicle?.name ?? "Luxury vehicle"} · ${times}`,
            },
          },
        },
      ],
      success_url: `${env.appUrl}/booking/${booking.reference}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${env.appUrl}/book?canceled=1`,
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
    });

    // Store checkout id on the payment for reconciliation
    await import("@/lib/prisma").then(({ prisma }) =>
      prisma.payment.updateMany({
        where: { bookingId: booking.id, status: "PENDING" },
        data: { stripeCheckoutId: session.id },
      }),
    );

    return NextResponse.json({ url: session.url, reference: booking.reference });
  } catch (err) {
    if (err instanceof StaleQuoteError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 409 });
    }
    if (err instanceof PublicError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("[checkout] error", err);
    return NextResponse.json(
      { error: "Unable to start checkout. Please try again or contact us." },
      { status: 500 },
    );
  }
}
