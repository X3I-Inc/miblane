import "server-only";
import { prisma } from "./prisma";
import { generateQuote } from "./quote";
import { generateReference, round2, toNumber } from "./utils";
import { sendEmail } from "./email/send";
import { getVehicleCategoryLabel } from "./constants";
import type { EmailBooking } from "./email/templates";
import type { CreateBookingInput } from "./validation";
import type { Booking, Vehicle } from "@prisma/client";

/** Thrown for expected, client-fixable booking problems (e.g. capacity) —
 * distinct from unexpected server errors so API routes can return 400
 * instead of 500. */
export class BookingValidationError extends Error {}

export function toEmailBooking(
  b: Booking & { vehicle?: Vehicle | null },
): EmailBooking {
  return {
    id: b.id,
    reference: b.reference,
    type: b.type,
    customerName: b.customerName,
    customerEmail: b.customerEmail,
    customerPhone: b.customerPhone,
    pickupAddress: b.pickupAddress,
    dropoffAddress: b.dropoffAddress,
    pickupAt: b.pickupAt,
    vehicleName: b.vehicle ? getVehicleCategoryLabel(b.vehicle) : "Luxury vehicle",
    passengers: b.passengers,
    total: toNumber(b.total),
    amountPaid: toNumber(b.amountPaid),
    flightNumber: b.flightNumber,
    meetAndGreet: b.meetAndGreet,
    luggageAssistance: b.luggageAssistance,
    travelingWithChild: b.travelingWithChild,
    boosterSeatCount: b.boosterSeatCount,
    infantSeatCount: b.infantSeatCount,
  };
}

/**
 * Recompute the authoritative quote server-side and persist a booking in
 * AWAITING_PAYMENT. Returns the booking + the amount to charge now.
 */
export async function createPendingBooking(input: CreateBookingInput) {
  const pickupAt = new Date(input.pickupAt);
  if (Number.isNaN(pickupAt.getTime())) throw new Error("Invalid pickup date");

  const quote = await generateQuote({
    bookingType: input.bookingType,
    vehicleId: input.vehicleId,
    pickup: input.pickup,
    dropoff: input.dropoff,
    pickupAt,
    hours: input.hours,
    isRoundTrip: input.isRoundTrip,
    meetAndGreet: input.meetAndGreet,
    luggageAssistance: input.luggageAssistance,
    travelingWithChild: input.travelingWithChild,
    eventId: input.eventId,
  });

  // The /book UI already disables over-capacity vehicles, but that's
  // cosmetic — this endpoint can be hit directly, so capacity has to be
  // enforced here too, not just trusted from the client.
  if (input.passengers > quote.vehicle.passengers) {
    throw new BookingValidationError(
      `This vehicle seats up to ${quote.vehicle.passengers} passengers — please choose a larger vehicle.`,
    );
  }
  if (input.luggage > quote.vehicle.luggage) {
    throw new BookingValidationError(
      `This vehicle holds up to ${quote.vehicle.luggage} bags — please choose a larger vehicle.`,
    );
  }

  const { breakdown } = quote;
  const chargeNow =
    input.paymentType === "DEPOSIT" ? breakdown.depositAmount : breakdown.total;

  const booking = await prisma.booking.create({
    data: {
      reference: generateReference(),
      type: input.bookingType,
      status: "AWAITING_PAYMENT",

      customerName: input.customerName,
      customerEmail: input.customerEmail.toLowerCase().trim(),
      customerPhone: input.customerPhone,

      pickupAddress: input.pickup.address,
      pickupLat: input.pickup.lat,
      pickupLng: input.pickup.lng,
      dropoffAddress: input.dropoff?.address ?? null,
      dropoffLat: input.dropoff?.lat,
      dropoffLng: input.dropoff?.lng,
      stops: input.stops && input.stops.length ? input.stops : undefined,

      distanceMeters: quote.distanceMeters || null,
      durationSeconds: quote.durationSeconds || null,

      pickupAt,
      hours: input.bookingType === "HOURLY" ? input.hours : null,

      isRoundTrip: input.isRoundTrip,
      returnAt: input.returnAt ? new Date(input.returnAt) : null,
      returnPickup: input.returnPickup,
      returnDropoff: input.returnDropoff,

      flightNumber: input.flightNumber,
      airline: input.airline,
      terminal: input.terminal,
      meetAndGreet: input.meetAndGreet,

      luggageAssistance: input.luggageAssistance,
      travelingWithChild: input.travelingWithChild,
      boosterSeatCount: input.boosterSeatCount,
      infantSeatCount: input.infantSeatCount,

      passengers: input.passengers,
      luggage: input.luggage,
      specialRequests: input.specialRequests,

      currency: breakdown.currency,
      quoteBreakdown: breakdown as object,
      subtotal: breakdown.subtotal,
      gratuity: breakdown.gratuity,
      taxes: breakdown.taxes,
      total: breakdown.total,
      depositAmount: breakdown.depositAmount,
      amountPaid: 0,

      vehicleId: input.vehicleId,
      eventId: input.eventId || null,

      payments: {
        create: {
          type: input.paymentType,
          status: "PENDING",
          amount: chargeNow,
          currency: breakdown.currency,
        },
      },
    },
    include: { payments: true, vehicle: true },
  });

  return { booking, chargeNow: round2(chargeNow), breakdown };
}

async function nextInvoiceNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.invoice.count({
    where: { number: { startsWith: `INV-${year}-` } },
  });
  return `INV-${year}-${String(count + 1).padStart(4, "0")}`;
}

/**
 * Idempotently mark a booking paid: update payment, confirm booking,
 * create invoice, and fire all confirmation emails.
 */
export async function confirmBookingPaid(params: {
  bookingId: string;
  paymentIntentId?: string | null;
  chargeId?: string | null;
  checkoutId?: string | null;
  receiptUrl?: string | null;
  amount: number;
  stripeCustomerId?: string | null;
  stripePaymentMethodId?: string | null;
}) {
  const booking = await prisma.booking.findUnique({
    where: { id: params.bookingId },
    include: { payments: true, vehicle: true, invoice: true },
  });
  if (!booking) throw new Error(`Booking ${params.bookingId} not found`);

  // Idempotency — only process the transition out of AWAITING_PAYMENT once.
  // PENDING means payment already succeeded and is awaiting admin
  // confirmation; a webhook retry at that point must be a no-op, not a
  // re-send of the payment-received email.
  if (booking.status !== "AWAITING_PAYMENT") {
    return booking;
  }

  const payment =
    booking.payments.find((p) => p.status !== "SUCCEEDED") ??
    booking.payments[0];

  const newAmountPaid = round2(toNumber(booking.amountPaid) + params.amount);

  const updated = await prisma.$transaction(async (tx) => {
    if (payment) {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: "SUCCEEDED",
          stripePaymentIntentId: params.paymentIntentId ?? undefined,
          stripeChargeId: params.chargeId ?? undefined,
          stripeCheckoutId: params.checkoutId ?? undefined,
          receiptUrl: params.receiptUrl ?? undefined,
        },
      });
    }

    // Paid, but not yet CONFIRMED — an admin has to approve or deny it
    // first (via the dashboard or the buttons in adminNewBooking's email).
    const b = await tx.booking.update({
      where: { id: booking.id },
      data: {
        status: "PENDING",
        amountPaid: newAmountPaid,
        stripeCustomerId: params.stripeCustomerId ?? undefined,
        stripePaymentMethodId: params.stripePaymentMethodId ?? undefined,
      },
      include: { vehicle: true },
    });

    const isFullyPaid = newAmountPaid >= toNumber(booking.total);

    if (!booking.invoice) {
      const number = await nextInvoiceNumber();
      await tx.invoice.create({
        data: {
          number,
          bookingId: booking.id,
          status: isFullyPaid ? "PAID" : "ISSUED",
          currency: booking.currency,
          subtotal: booking.subtotal,
          gratuity: booking.gratuity,
          taxes: booking.taxes,
          total: booking.total,
          lineItems: booking.quoteBreakdown as object,
          paidAt: isFullyPaid ? new Date() : null,
        },
      });
    } else if (isFullyPaid && booking.invoice.status !== "PAID") {
      await tx.invoice.update({
        where: { id: booking.invoice.id },
        data: { status: "PAID", paidAt: new Date() },
      });
    }

    await tx.auditLog.create({
      data: {
        action: "booking.paid",
        entity: "Booking",
        entityId: booking.id,
        metadata: { amount: params.amount, reference: booking.reference },
      },
    });

    return b;
  });

  const invoice = await prisma.invoice.findUnique({
    where: { bookingId: booking.id },
  });

  const emailData = toEmailBooking(updated);
  if (invoice) sendEmail.paymentReceivedPending(emailData, invoice.number);
  sendEmail.adminNewBooking(emailData);

  return updated;
}

/**
 * Charge the remaining balance for a DEPOSIT booking off-session, using the
 * Customer + PaymentMethod saved from the original deposit checkout. Meant
 * to be called from the day-of-trip cron — never throws, so a failure on
 * one booking doesn't stop the rest of the batch.
 */
export async function chargeRemainingBalance(bookingId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { vehicle: true, invoice: true },
  });
  if (!booking) return;

  // Idempotency — never double-charge.
  if (booking.balanceChargedAt) return;

  const remaining = round2(toNumber(booking.total) - toNumber(booking.amountPaid));
  if (remaining <= 0) return;

  if (!booking.stripeCustomerId || !booking.stripePaymentMethodId) {
    await prisma.booking.update({
      where: { id: booking.id },
      data: { balanceChargeFailedAt: new Date() },
    });
    sendEmail.balanceChargeFailed(
      toEmailBooking(booking),
      "No saved card on file for this booking (deposit was not collected via the off-session flow).",
    );
    return;
  }

  const { getStripe, DOLLARS_TO_CENTS } = await import("./stripe");
  const stripe = getStripe();

  try {
    const intent = await stripe.paymentIntents.create({
      amount: DOLLARS_TO_CENTS(remaining),
      currency: booking.currency,
      customer: booking.stripeCustomerId,
      payment_method: booking.stripePaymentMethodId,
      off_session: true,
      confirm: true,
      description: `MiB Lane ${booking.reference} — remaining balance`,
      metadata: { bookingId: booking.id, reference: booking.reference, paymentType: "BALANCE" },
    });

    if (intent.status !== "succeeded") {
      throw new Error(`Unexpected PaymentIntent status: ${intent.status}`);
    }

    const charge = intent.latest_charge;
    const chargeId = typeof charge === "string" ? charge : (charge?.id ?? null);

    const newAmountPaid = round2(toNumber(booking.amountPaid) + remaining);

    const updated = await prisma.$transaction(async (tx) => {
      await tx.payment.create({
        data: {
          bookingId: booking.id,
          type: "BALANCE",
          status: "SUCCEEDED",
          amount: remaining,
          currency: booking.currency,
          stripePaymentIntentId: intent.id,
          stripeChargeId: chargeId,
        },
      });

      const b = await tx.booking.update({
        where: { id: booking.id },
        data: { amountPaid: newAmountPaid, balanceChargedAt: new Date() },
        include: { vehicle: true },
      });

      if (booking.invoice && booking.invoice.status !== "PAID") {
        await tx.invoice.update({
          where: { id: booking.invoice.id },
          data: { status: "PAID", paidAt: new Date() },
        });
      }

      await tx.auditLog.create({
        data: {
          action: "booking.balance_charged",
          entity: "Booking",
          entityId: booking.id,
          metadata: { amount: remaining, reference: booking.reference },
        },
      });

      return b;
    });

    sendEmail.balanceCharged(toEmailBooking(updated), remaining);
  } catch (err) {
    console.error(`[balance-charge] failed for booking ${booking.id}`, err);
    await prisma.booking.update({
      where: { id: booking.id },
      data: { balanceChargeFailedAt: new Date() },
    });
    sendEmail.balanceChargeFailed(
      toEmailBooking(booking),
      err instanceof Error ? err.message : "Unknown Stripe error",
    );
  }
}
