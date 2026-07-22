import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { confirmBookingPaid, toEmailBooking } from "@/lib/booking-service";
import { sendEmail } from "@/lib/email/send";
import { CENTS_TO_DOLLARS } from "@/lib/stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const sig = req.headers.get("stripe-signature");
  if (!sig) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const body = await req.text();
  const stripe = getStripe();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, env.stripeWebhookSecret);
  } catch (err) {
    console.error("[webhook] signature verification failed", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const bookingId =
          session.metadata?.bookingId || session.client_reference_id;
        if (!bookingId) break;
        if (session.payment_status !== "paid") break;

        const pi =
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : session.payment_intent?.id;

        let chargeId: string | null = null;
        let receiptUrl: string | null = null;
        if (pi) {
          const intent = await stripe.paymentIntents.retrieve(pi, {
            expand: ["latest_charge"],
          });
          const charge = intent.latest_charge as Stripe.Charge | null;
          chargeId = charge?.id ?? null;
          receiptUrl = charge?.receipt_url ?? null;
        }

        await confirmBookingPaid({
          bookingId,
          paymentIntentId: pi ?? null,
          chargeId,
          checkoutId: session.id,
          receiptUrl,
          amount: CENTS_TO_DOLLARS(session.amount_total ?? 0),
        });
        break;
      }

      case "charge.refunded": {
        const charge = event.data.object as Stripe.Charge;
        const payment = await prisma.payment.findFirst({
          where: { stripeChargeId: charge.id },
          include: { booking: { include: { vehicle: true } } },
        });
        if (!payment) break;

        // If an admin already processed this refund in-app, just reconcile
        // amounts without re-emailing the customer.
        const alreadyHandled =
          payment.status === "REFUNDED" ||
          payment.status === "PARTIALLY_REFUNDED";

        const refunded = CENTS_TO_DOLLARS(charge.amount_refunded);
        const fullyRefunded = charge.amount_refunded >= charge.amount;

        await prisma.$transaction([
          prisma.payment.update({
            where: { id: payment.id },
            data: {
              amountRefunded: refunded,
              status: fullyRefunded ? "REFUNDED" : "PARTIALLY_REFUNDED",
            },
          }),
          prisma.booking.update({
            where: { id: payment.bookingId },
            data: fullyRefunded ? { status: "REFUNDED" } : {},
          }),
        ]);

        if (payment.booking && !alreadyHandled) {
          sendEmail.refund(toEmailBooking(payment.booking), refunded);
        }
        break;
      }

      case "checkout.session.expired": {
        const session = event.data.object as Stripe.Checkout.Session;
        const bookingId =
          session.metadata?.bookingId || session.client_reference_id;
        if (bookingId) {
          await prisma.booking.updateMany({
            where: { id: bookingId, status: "AWAITING_PAYMENT" },
            data: { status: "CANCELLED", cancelReason: "Checkout expired" },
          });
        }
        break;
      }

      default:
        break;
    }
  } catch (err) {
    console.error(`[webhook] handler error for ${event.type}`, err);
    // Return 500 so Stripe retries
    return NextResponse.json({ error: "Handler error" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
