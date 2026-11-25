import "server-only";
import { prisma } from "./prisma";
import { generateQuote } from "./quote";
import { getTimeZones, getTripReview, readTripQuote } from "./trip-quote";
import { getTripTimeZones } from "./trip-time";
import { generateReference, round2, toNumber } from "./utils";
import { sendEmail } from "./email/send";
import { getVehicleCategoryLabel, MIN_ADVANCE_HOURS } from "./constants";
import { PublicError, StaleQuoteError } from "./errors";
import type { EmailBooking } from "./email/templates";
import type { CreateBookingInput } from "./validation";
import { Prisma, type Booking, type Vehicle } from "@prisma/client";

/** Thrown for expected, client-fixable booking problems (e.g. capacity) —
 * distinct from unexpected server errors so API routes can return 400
 * instead of 500. */
export class BookingValidationError extends PublicError {}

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
    returnAt: b.isRoundTrip ? b.returnAt : null,
    timeZones: getTripTimeZones(b.quoteBreakdown),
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
    luggageAssistanceLabel: getLineItemLabel(b.quoteBreakdown, "luggage_assistance"),
    childSeatLabel: getLineItemLabel(b.quoteBreakdown, "child_seat"),
    priceReview: getPriceReview(b.quoteBreakdown),
  };
}

/** The name a line item had when it was sold (the invoice prints the same). */
function getLineItemLabel(breakdown: unknown, key: string): string | undefined {
  const items = (breakdown as { lineItems?: { key: string; label: string }[] } | null)?.lineItems;
  return items?.find((item) => item.key === key)?.label;
}

export function getPriceReview(breakdown: unknown): string | undefined {
  return (breakdown as { priceReview?: string } | null)?.priceReview;
}

/**
 * Price the signed quote server-side and persist a booking in
 * AWAITING_PAYMENT. Returns the booking + the amount to charge now.
 * Makes no Maps lookups and takes nothing about the trip from the browser.
 */
export async function createPendingBooking(input: CreateBookingInput) {
  const { trip } = readTripQuote(input.quote);
  // Buses are quote-only, and their quotes have no route to price.
  if (trip.vehicleGroup === "BUS") {
    throw new BookingValidationError(
      "Charter buses are booked by quote — please send a quote request instead.",
    );
  }

  const pickupAt = new Date(trip.pickupAt);
  // A quote can outlive the booking cutoff by up to its half hour.
  if (pickupAt.getTime() < Date.now() + MIN_ADVANCE_HOURS * 60 * 60 * 1000) {
    throw new BookingValidationError(
      `Bookings must be made at least ${MIN_ADVANCE_HOURS} hours in advance`,
    );
  }

  const { vehicle, breakdown } = await generateQuote(trip, input.vehicleId, {
    meetAndGreet: input.meetAndGreet,
    luggageAssistance: input.luggageAssistance,
    travelingWithChild: input.travelingWithChild,
    gratuityPct: input.gratuityPct,
  });

  // The /book UI already disables over-capacity vehicles, but that's
  // cosmetic — this endpoint can be hit directly, so capacity has to be
  // enforced here too, not just trusted from the client.
  if (input.passengers > vehicle.passengers) {
    throw new BookingValidationError(
      `This vehicle seats up to ${vehicle.passengers} passengers — please choose a larger vehicle.`,
    );
  }
  if (input.luggage > vehicle.luggage) {
    throw new BookingValidationError(
      `This vehicle holds up to ${vehicle.luggage} bags — please choose a larger vehicle.`,
    );
  }

  // Rates can change while a quote is open, and nobody pays a total they weren't shown.
  if (round2(input.expectedTotal) !== breakdown.total) {
    throw new StaleQuoteError(
      "PRICE_CHANGED",
      "The price changed. Please check the new total before paying.",
    );
  }

  const chargeNow =
    input.paymentType === "DEPOSIT" ? breakdown.depositAmount : breakdown.total;

  // The return leg is priced from bookingType, so store it from the same field.
  const isRoundTrip = trip.bookingType === "ROUND_TRIP";

  const booking = await prisma.booking.create({
    data: {
      reference: generateReference(),
      type: trip.bookingType,
      status: "AWAITING_PAYMENT",

      customerName: input.customerName,
      customerEmail: input.customerEmail.toLowerCase().trim(),
      customerPhone: input.customerPhone,

      pickupAddress: trip.pickup.address,
      pickupLat: trip.pickup.location?.lat,
      pickupLng: trip.pickup.location?.lng,
      dropoffAddress: trip.dropoff?.address ?? null,
      dropoffLat: trip.dropoff?.location?.lat,
      dropoffLng: trip.dropoff?.location?.lng,

      distanceMeters: trip.distanceMeters || null,
      durationSeconds: trip.durationSeconds || null,

      pickupAt,
      // As billed: a vehicle's minimum can exceed the hours picked.
      hours: trip.hours ? Math.max(trip.hours, vehicle.minHours) : null,

      isRoundTrip,
      returnAt: isRoundTrip && trip.returnAt ? new Date(trip.returnAt) : null,

      flightNumber: input.flightNumber,
      airline: input.airline,
      terminal: input.terminal,
      meetAndGreet: input.meetAndGreet,

      luggageAssistance: input.luggageAssistance,
      travelingWithChild: input.travelingWithChild,
      boosterSeatCount: input.travelingWithChild ? input.boosterSeatCount : 0,
      infantSeatCount: input.travelingWithChild ? input.infantSeatCount : 0,

      passengers: input.passengers,
      luggage: input.luggage,
      specialRequests: input.specialRequests,

      currency: breakdown.currency,
      quoteBreakdown: {
        ...breakdown,
        priceReview: getTripReview(trip),
        timeZones: getTimeZones(trip),
      } as object,
      subtotal: breakdown.subtotal,
      gratuity: breakdown.gratuity,
      taxes: breakdown.taxes,
      total: breakdown.total,
      depositAmount: breakdown.depositAmount,
      amountPaid: 0,

      vehicleId: input.vehicleId,
      eventId: trip.eventId ?? null,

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

/**
 * The next invoice number, e.g. INV-2026-0042. Must run inside the
 * transaction that creates the invoice: the counter row stays locked until
 * it commits, so payments confirmed at the same moment queue up and each get
 * their own number, and a rolled-back payment gives its number back. It also
 * never goes below the highest number already issued, so an invoice numbered
 * some other way can't jam it.
 */
async function nextInvoiceNumber(tx: Prisma.TransactionClient): Promise<string> {
  const year = new Date().getFullYear();
  const pattern = `^INV-${year}-[0-9]+$`;
  const rows = await tx.$queryRaw<{ last: number }[]>`
    WITH issued AS (
      SELECT COALESCE(MAX(CAST(split_part("number", '-', 3) AS INTEGER)), 0) AS n
      FROM "Invoice"
      WHERE "number" ~ ${pattern}
    )
    INSERT INTO "InvoiceCounter" ("year", "last")
    SELECT ${year}, n + 1 FROM issued
    ON CONFLICT ("year") DO UPDATE
      SET "last" = GREATEST("InvoiceCounter"."last", (SELECT n FROM issued)) + 1
    RETURNING "last"`;
  const last = Number(rows[0]?.last);
  if (!Number.isInteger(last) || last < 1) throw new Error("Could not allocate an invoice number");
  return `INV-${year}-${String(last).padStart(4, "0")}`;
}

function isUniqueViolation(err: unknown, field: string): boolean {
  if (!(err instanceof Prisma.PrismaClientKnownRequestError) || err.code !== "P2002") return false;
  const target = (err.meta as { target?: unknown } | undefined)?.target;
  return Array.isArray(target) ? target.includes(field) : String(target ?? "").includes(field);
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
  // A customer can finish paying after the booking was cancelled or staff
  // changed its status. That money must be recorded, so it goes to admin
  // review (confirm, or deny & refund) like any other payment.
  const firstPayment =
    toNumber(booking.amountPaid) === 0 &&
    booking.payments.length > 0 &&
    booking.payments.every((p) => p.status === "PENDING");
  if (booking.status !== "AWAITING_PAYMENT" && !firstPayment) {
    return booking;
  }

  // Only the Checkout Session we created for this booking can pay for it.
  const expectedSession = booking.payments.find((p) => p.stripeCheckoutId)?.stripeCheckoutId;
  if (expectedSession && params.checkoutId && expectedSession !== params.checkoutId) {
    console.error(`[payment] session ${params.checkoutId} does not belong to booking ${booking.id}`);
    return booking;
  }

  const payment =
    booking.payments.find((p) => p.status !== "SUCCEEDED") ??
    booking.payments[0];

  const newAmountPaid = round2(toNumber(booking.amountPaid) + params.amount);

  let updated;
  try {
    updated = await prisma.$transaction(async (tx) => {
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
        const number = await nextInvoiceNumber(tx);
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
  } catch (err) {
    // The webhook and the customer's return to the confirmation page often
    // confirm the same payment at the same moment. Whichever commits first
    // wins; the other trips over its invoice and has nothing left to do.
    if (isUniqueViolation(err, "bookingId")) {
      return (await prisma.booking.findUnique({
        where: { id: booking.id },
        include: { vehicle: true },
      }))!;
    }
    throw err;
  }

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
    }, {
      // Overlapping cron runs get the same charge back instead of a second one.
      // The last decline is part of the key so a later run can retry it.
      idempotencyKey: [
        "balance",
        booking.id,
        booking.stripePaymentMethodId,
        DOLLARS_TO_CENTS(remaining),
        booking.balanceChargeFailedAt?.getTime() ?? 0,
      ].join(":"),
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
    // Losing a race to an overlapping run isn't a failed charge.
    const { type, statusCode } = (err ?? {}) as { type?: string; statusCode?: number };
    if (type === "StripeIdempotencyError" && statusCode === 409) {
      console.warn(`[balance-charge] already in progress for booking ${booking.id}`);
      return;
    }
    const latest = await prisma.booking.findUnique({
      where: { id: booking.id },
      select: { balanceChargedAt: true },
    });
    if (latest?.balanceChargedAt) return;

    console.error(`[balance-charge] failed for booking ${booking.id}`, err);
    // Only a definite decline may start a new idempotency key. After a timeout
    // the card may have been charged, so the next run must reuse the key.
    if (type === "StripeCardError") {
      await prisma.booking.update({
        where: { id: booking.id },
        data: { balanceChargeFailedAt: new Date() },
      });
    }
    sendEmail.balanceChargeFailed(
      toEmailBooking(booking),
      err instanceof Error ? err.message : "Unknown Stripe error",
    );
  }
}
