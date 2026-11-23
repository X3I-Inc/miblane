"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getStripe } from "@/lib/stripe";
import { sendEmail } from "@/lib/email/send";
import { toEmailBooking } from "@/lib/booking-service";
import { refundableAmount, toNumber } from "@/lib/utils";
import type { BookingStatus } from "@prisma/client";

async function guard() {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  return session;
}

async function audit(userId: string, action: string, entityId: string, metadata?: object) {
  await prisma.auditLog.create({
    data: { userId, action, entity: "Booking", entityId, metadata: metadata ?? undefined },
  });
}

/** Close any open Stripe Checkout so a cancelled booking can't still be paid. */
async function expireOpenCheckout(bookingId: string) {
  const open = await prisma.payment.findMany({
    where: { bookingId, status: "PENDING", stripeCheckoutId: { not: null } },
  });
  for (const p of open) {
    try {
      await getStripe().checkout.sessions.expire(p.stripeCheckoutId!);
    } catch (err) {
      // Already expired or completed; never block the cancellation on it.
      console.error("[cancel] could not expire checkout", err);
    }
  }
}

const STATUS = z.enum([
  "PENDING",
  "AWAITING_PAYMENT",
  "CONFIRMED",
  "ASSIGNED",
  "DRIVER_EN_ROUTE",
  "PASSENGER_ON_BOARD",
  "COMPLETED",
  "CANCELLED",
  "REFUNDED",
]);

/** Statuses only cancelBooking / denyPendingBooking may set, because they
 * refund what was paid. Setting them directly would keep the money. */
const REFUND_STATUSES: readonly BookingStatus[] = ["CANCELLED", "REFUNDED"];

export async function updateBookingStatus(id: string, status: string) {
  const session = await guard();
  const parsed = STATUS.parse(status) as BookingStatus;
  if (REFUND_STATUSES.includes(parsed)) {
    throw new Error("Use Cancel Booking, which also refunds the payment.");
  }

  const booking = await prisma.booking.update({
    where: { id },
    data: { status: parsed },
    include: { vehicle: true, driver: true },
  });
  await audit(session.sub, "booking.status", id, { status: parsed });

  if (parsed === "COMPLETED") sendEmail.rideCompleted(toEmailBooking(booking));

  revalidatePath(`/admin/bookings/${id}`);
  revalidatePath("/admin/bookings");
  return { ok: true };
}

/** Approve a PENDING (paid, awaiting review) booking — the "second" email
 * the customer gets, confirming their ride. */
export async function confirmPendingBooking(id: string) {
  const session = await guard();
  const booking = await prisma.booking.findUnique({ where: { id } });
  if (!booking) throw new Error("Booking not found");
  if (booking.status !== "PENDING") {
    throw new Error("Only pending bookings can be confirmed.");
  }

  const updated = await prisma.booking.update({
    where: { id },
    data: { status: "CONFIRMED" },
    include: { vehicle: true },
  });
  await audit(session.sub, "booking.confirm", id);

  sendEmail.bookingConfirmation(toEmailBooking(updated));

  revalidatePath(`/admin/bookings/${id}`);
  revalidatePath("/admin/bookings");
  revalidatePath("/admin");
  return { ok: true };
}

/** Deny a PENDING booking — always refunds the payment already captured,
 * and sends the customer a single combined denial + refund email (the
 * "second" email on this branch, mirroring confirmPendingBooking). */
export async function denyPendingBooking(id: string, reason: string) {
  const session = await guard();
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: { payments: true },
  });
  if (!booking) throw new Error("Booking not found");
  if (booking.status !== "PENDING") {
    throw new Error("Only pending bookings can be denied.");
  }

  const payment = booking.payments.find(
    (p) => p.status === "SUCCEEDED" || p.status === "PARTIALLY_REFUNDED",
  );
  const canRefund =
    payment && (payment.stripePaymentIntentId || payment.stripeChargeId);

  let refundedDollars = 0;

  if (canRefund && payment) {
    const remaining = toNumber(payment.amount) - toNumber(payment.amountRefunded);
    if (remaining > 0.01) {
      const stripe = getStripe();
      const refund = await stripe.refunds.create({
        ...(payment.stripePaymentIntentId
          ? { payment_intent: payment.stripePaymentIntentId }
          : { charge: payment.stripeChargeId! }),
        reason: "requested_by_customer",
      });
      refundedDollars = remaining;

      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          amountRefunded: toNumber(payment.amountRefunded) + remaining,
          status: "REFUNDED",
        },
      });
    }
  }

  const updated = await prisma.booking.update({
    where: { id },
    data: {
      status: "REFUNDED",
      cancelledAt: new Date(),
      cancelReason: reason,
    },
    include: { vehicle: true },
  });

  await audit(session.sub, "booking.deny", id, {
    reason,
    refundedAmount: refundedDollars || undefined,
  });

  sendEmail.bookingDenied(toEmailBooking(updated), refundedDollars);

  revalidatePath(`/admin/bookings/${id}`);
  revalidatePath("/admin/bookings");
  revalidatePath("/admin");
  return { ok: true };
}

export async function assignDriver(id: string, driverId: string | null) {
  const session = await guard();
  const booking = await prisma.booking.update({
    where: { id },
    data: {
      driverId: driverId || null,
      status: driverId ? "ASSIGNED" : undefined,
    },
    include: { vehicle: true, driver: true },
  });
  await audit(session.sub, "booking.assignDriver", id, { driverId });

  if (booking.driver) {
    sendEmail.driverAssigned(toEmailBooking(booking), {
      name: booking.driver.name,
      phone: booking.driver.phone,
    });
  }

  revalidatePath(`/admin/bookings/${id}`);
  return { ok: true };
}

export async function updateBookingNotes(id: string, adminNotes: string) {
  const session = await guard();
  await prisma.booking.update({ where: { id }, data: { adminNotes } });
  await audit(session.sub, "booking.notes", id);
  revalidatePath(`/admin/bookings/${id}`);
  return { ok: true };
}

/**
 * Cancel a booking. If a captured payment exists, automatically refunds it
 * in full as part of the same action — cancelling is the only control an
 * admin needs; there's no separate refund step to remember. Updates DB
 * immediately (works even without webhooks) and emails the customer once,
 * with cancellation + refund details together.
 */
export async function cancelBooking(id: string, reason: string) {
  const session = await guard();
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: { payments: true, vehicle: true },
  });
  if (!booking) throw new Error("Booking not found");
  // A cancelled booking can still hold money (e.g. one cancelled from the
  // status dropdown before it refunded), so it may be cancelled again to
  // refund it — but not re-emailed once there's nothing left to return.
  if (
    REFUND_STATUSES.includes(booking.status) &&
    refundableAmount(booking.payments) <= 0.01
  ) {
    throw new Error("This booking is already cancelled.");
  }

  if (booking.status === "AWAITING_PAYMENT") await expireOpenCheckout(id);

  // A deposit booking has two captured payments (deposit + balance).
  const refundable = booking.payments.filter(
    (p) =>
      (p.status === "SUCCEEDED" || p.status === "PARTIALLY_REFUNDED") &&
      (p.stripePaymentIntentId || p.stripeChargeId),
  );

  let refundedDollars = 0;
  let refundId: string | undefined;

  for (const payment of refundable) {
    const remaining = toNumber(payment.amount) - toNumber(payment.amountRefunded);
    if (remaining > 0.01) {
      const stripe = getStripe();
      const refund = await stripe.refunds.create({
        ...(payment.stripePaymentIntentId
          ? { payment_intent: payment.stripePaymentIntentId }
          : { charge: payment.stripeChargeId! }),
        reason: "requested_by_customer",
      });
      refundId = refund.id;
      refundedDollars += remaining;

      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          amountRefunded: toNumber(payment.amountRefunded) + remaining,
          status: "REFUNDED",
        },
      });
    }
  }

  const updated = await prisma.booking.update({
    where: { id },
    data: {
      status: refundId ? "REFUNDED" : "CANCELLED",
      cancelledAt: new Date(),
      cancelReason: reason,
    },
    include: { vehicle: true },
  });

  await audit(session.sub, "booking.cancel", id, {
    reason,
    refundId,
    refundedAmount: refundedDollars || undefined,
  });

  sendEmail.cancellation(toEmailBooking(updated));
  if (refundId) sendEmail.refund(toEmailBooking(updated), refundedDollars);

  revalidatePath(`/admin/bookings/${id}`);
  revalidatePath("/admin/bookings");
  return { ok: true, refundId };
}
