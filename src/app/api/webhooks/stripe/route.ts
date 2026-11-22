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

  // An empty secret would let anyone sign their own "paid" event.
  if (!env.stripeWebhookSecret) {
    console.error("[webhook] STRIPE_WEBHOOK_SECRET is not set");
    return NextResponse.json({ error: "Webhook not configured" }, { status: 500 });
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
      case "checkout.session.completed":
      // Delayed payment methods complete as unpaid and succeed later.
      case "checkout.session.async_payment_succeeded": {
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
        let paymentMethodId: string | null = null;
        if (pi) {
          const intent = await stripe.paymentIntents.retrieve(pi, {
            expand: ["latest_charge"],
          });
          const charge = intent.latest_charge as Stripe.Charge | null;
          chargeId = charge?.id ?? null;
          receiptUrl = charge?.receipt_url ?? null;
          paymentMethodId =
            typeof intent.payment_method === "string"
              ? intent.payment_method
              : (intent.payment_method?.id ?? null);
        }

        const customerId =
          typeof session.customer === "string"
            ? session.customer
            : (session.customer?.id ?? null);

        await confirmBookingPaid({
          bookingId,
          paymentIntentId: pi ?? null,
          chargeId,
          checkoutId: session.id,
          receiptUrl,
          amount: CENTS_TO_DOLLARS(session.amount_total ?? 0),
          // Only present for DEPOSIT bookings (customer_creation +
          // setup_future_usage were opted into at checkout) — lets us
          // auto-charge the remaining balance later without the customer
          // re-entering payment details.
          stripeCustomerId: customerId,
          stripePaymentMethodId: paymentMethodId,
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
        // With deposit + balance, the booking is only refunded once both are.
        const stillCaptured = await prisma.payment.count({
          where: {
            bookingId: payment.bookingId,
            id: { not: payment.id },
            status: { in: ["SUCCEEDED", "PARTIALLY_REFUNDED"] },
          },
        });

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
            data: fullyRefunded && !stillCaptured ? { status: "REFUNDED" } : {},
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
