"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getStripe, DOLLARS_TO_CENTS } from "@/lib/stripe";
import { sendEmail } from "@/lib/email/send";
import { toEmailBooking } from "@/lib/booking-service";
import { toNumber } from "@/lib/utils";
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

export async function updateBookingStatus(id: string, status: string) {
  const session = await guard();
  const parsed = STATUS.parse(status) as BookingStatus;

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

export async function cancelBooking(id: string, reason: string) {
  const session = await guard();
  const booking = await prisma.booking.update({
    where: { id },
    data: { status: "CANCELLED", cancelledAt: new Date(), cancelReason: reason },
    include: { vehicle: true },
  });
  await audit(session.sub, "booking.cancel", id, { reason });
  sendEmail.cancellation(toEmailBooking(booking));
  revalidatePath(`/admin/bookings/${id}`);
  revalidatePath("/admin/bookings");
  return { ok: true };
}

/**
 * Issue a Stripe refund. `amount` in dollars; omit for full refund of the
 * captured amount. Updates DB immediately (works even without webhooks) and
 * emails the customer.
 */
export async function refundBooking(id: string, amount?: number) {
  const session = await guard();
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: { payments: true, vehicle: true },
  });
  if (!booking) throw new Error("Booking not found");

  const payment = booking.payments.find(
    (p) => p.status === "SUCCEEDED" || p.status === "PARTIALLY_REFUNDED",
  );
  if (!payment?.stripePaymentIntentId && !payment?.stripeChargeId) {
    throw new Error("No captured payment to refund.");
  }

  const stripe = getStripe();
  const refund = await stripe.refunds.create({
    ...(payment.stripePaymentIntentId
      ? { payment_intent: payment.stripePaymentIntentId }
      : { charge: payment.stripeChargeId! }),
    ...(amount ? { amount: DOLLARS_TO_CENTS(amount) } : {}),
    reason: "requested_by_customer",
  });

  const refundedDollars = amount ?? toNumber(payment.amount);
  const totalRefunded = toNumber(payment.amountRefunded) + refundedDollars;
  const fully = totalRefunded >= toNumber(payment.amount) - 0.01;

  await prisma.$transaction([
    prisma.payment.update({
      where: { id: payment.id },
      data: {
        amountRefunded: totalRefunded,
        status: fully ? "REFUNDED" : "PARTIALLY_REFUNDED",
      },
    }),
    prisma.booking.update({
      where: { id },
      data: fully ? { status: "REFUNDED" } : {},
    }),
  ]);

  await audit(session.sub, "booking.refund", id, {
    amount: refundedDollars,
    refundId: refund.id,
  });
  sendEmail.refund(toEmailBooking(booking), refundedDollars);

  revalidatePath(`/admin/bookings/${id}`);
  revalidatePath("/admin/bookings");
  return { ok: true, refundId: refund.id };
}
