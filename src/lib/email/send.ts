import "server-only";
import { Resend } from "resend";
import { after } from "next/server";
import { env } from "../env";
import type { EmailBooking } from "./templates";
import * as T from "./templates";

let _resend: Resend | null = null;
function client(): Resend | null {
  if (!env.resendKey) return null;
  if (!_resend) _resend = new Resend(env.resendKey);
  return _resend;
}

async function deliver(to: string | string[], subject: string, html: string) {
  const resend = client();
  if (!resend) {
    // No key configured — log instead of throwing so bookings never fail.
    console.warn(`[email] RESEND_API_KEY missing — skipped "${subject}" → ${to}`);
    return { skipped: true };
  }
  try {
    const { data, error } = await resend.emails.send({
      from: env.emailFrom,
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
    });
    if (error) {
      console.error("[email] send error:", error);
      return { error };
    }
    return { id: data?.id };
  } catch (err) {
    console.error("[email] send exception:", err);
    return { error: err };
  }
}

/**
 * Fire-and-forget wrapper so email never blocks the request path. Uses
 * Next's after() so Vercel keeps the function alive until the send
 * actually completes — without it, serverless functions can freeze
 * immediately on response, killing the request before an un-awaited
 * fetch to Resend ever gets sent.
 */
function safe(promise: Promise<unknown>) {
  after(promise.catch((e) => console.error("[email] async failure:", e)));
}

export const sendEmail = {
  bookingConfirmation(b: EmailBooking) {
    const { subject, html } = T.bookingConfirmationEmail(b);
    safe(deliver(b.customerEmail, subject, html));
  },
  paymentReceivedPending(b: EmailBooking, invoiceNumber: string) {
    const { subject, html } = T.paymentReceivedPendingEmail(b, invoiceNumber);
    safe(deliver(b.customerEmail, subject, html));
  },
  bookingDenied(b: EmailBooking, refundAmount: number) {
    const { subject, html } = T.bookingDeniedEmail(b, refundAmount);
    safe(deliver(b.customerEmail, subject, html));
  },
  rideReminder(b: EmailBooking) {
    const { subject, html } = T.rideReminderEmail(b);
    return deliver(b.customerEmail, subject, html);
  },
  driverAssigned(b: EmailBooking, driver: { name: string; phone: string }) {
    const { subject, html } = T.driverAssignedEmail(b, driver);
    safe(deliver(b.customerEmail, subject, html));
  },
  rideCompleted(b: EmailBooking) {
    const { subject, html } = T.rideCompletedEmail(b);
    safe(deliver(b.customerEmail, subject, html));
  },
  cancellation(b: EmailBooking) {
    const { subject, html } = T.cancellationEmail(b);
    safe(deliver(b.customerEmail, subject, html));
  },
  refund(b: EmailBooking, amount: number) {
    const { subject, html } = T.refundEmail(b, amount);
    safe(deliver(b.customerEmail, subject, html));
  },
  adminNewBooking(b: EmailBooking) {
    const { subject, html } = T.adminNotificationEmail(b);
    safe(deliver(env.emailAdmin, subject, html));
  },
  balanceCharged(b: EmailBooking, amount: number) {
    const { subject, html } = T.balanceChargedEmail(b, amount);
    safe(deliver(b.customerEmail, subject, html));
  },
  balanceChargeFailed(b: EmailBooking, reason: string) {
    const { subject, html } = T.balanceChargeFailedAdminEmail(b, reason);
    safe(deliver(env.emailAdmin, subject, html));
  },
  contactLead(lead: Parameters<typeof T.contactLeadEmail>[0]) {
    const { subject, html } = T.contactLeadEmail(lead);
    safe(deliver(env.emailAdmin, subject, html));
  },
  busQuoteAdmin(q: T.BusQuoteEmailData) {
    const { subject, html } = T.busQuoteAdminEmail(q);
    safe(deliver(env.emailAdmin, subject, html));
  },
  busQuoteCustomer(q: T.BusQuoteEmailData) {
    const { subject, html } = T.busQuoteCustomerEmail(q);
    safe(deliver(q.customerEmail, subject, html));
  },
};
