/**
 * MiB Lane transactional email templates (inline-styled HTML for broad
 * client support). All templates share a luxury black/gold shell.
 */

import { formatCurrency } from "../utils";
import {
  LOCAL_TIMES_NOTE,
  customerTime,
  getTripTimes,
  staffTime,
  type TripTimeZones,
} from "../trip-time";
import { env } from "../env";

interface Money {
  toString(): string;
}

export interface EmailBooking {
  id: string;
  reference: string;
  type: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string | null;
  pickupAddress: string;
  dropoffAddress?: string | null;
  pickupAt: Date;
  returnAt?: Date | null;
  timeZones: TripTimeZones;
  vehicleName: string;
  passengers: number;
  total: Money | number | string;
  amountPaid?: Money | number | string;
  flightNumber?: string | null;
  meetAndGreet?: boolean;
  luggageAssistance?: boolean;
  travelingWithChild?: boolean;
  boosterSeatCount?: number;
  infantSeatCount?: number;
  /** Add-on names as they were sold, so emails match the booking's invoice. */
  luggageAssistanceLabel?: string;
  childSeatLabel?: string;
  /** Staff-only; only the admin notification renders it. */
  priceReview?: string;
}

const GOLD = "#b79b64";
const INK = "#0f0f0f";

/** These templates build HTML via plain string interpolation (not React),
 * so anything that came from a customer-filled form — name, addresses,
 * special requests, contact messages — must be escaped before going into
 * an email an admin (or the customer) will open in an HTML-rendering
 * client. Server-generated values (reference, formatted currency/dates)
 * don't need it, but escaping is a no-op for those anyway. */
function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function shell(title: string, body: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title></head>
<body style="margin:0;background:#f4f4f4;font-family:Helvetica,Arial,sans-serif;color:${INK};">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;">
    <div style="background:${INK};padding:28px 32px;text-align:center;">
      <div style="color:#fff;font-size:22px;letter-spacing:6px;font-weight:600;">MiB&nbsp;LANE</div>
      <div style="color:${GOLD};font-size:10px;letter-spacing:3px;margin-top:6px;text-transform:uppercase;">Luxury Transportation · Bay Area</div>
    </div>
    <div style="height:3px;background:linear-gradient(90deg,transparent,${GOLD},transparent);"></div>
    <div style="padding:32px;">${body}</div>
    <div style="padding:24px 32px;background:#0f0f0f;color:#8a8a8a;font-size:12px;line-height:1.6;">
      <div style="color:#fff;letter-spacing:3px;margin-bottom:8px;">MiB LANE</div>
      ${env.companyPhone} · <a href="mailto:${env.companyEmail}" style="color:${GOLD};text-decoration:none;">${env.companyEmail}</a><br/>
      ${env.companyAddress}<br/>
      Serving SFO · OAK · SJC and the greater Bay Area.<br/>
      <span style="color:#5a5a5a;">© ${new Date().getFullYear()} MiB Lane. All rights reserved.</span>
    </div>
  </div>
</body></html>`;
}

/** A label, its value, and an optional subscript. */
type Row = [string, string, string?];

function timeRows(
  trip: { pickupAt: Date; returnAt?: Date | null; timeZones: TripTimeZones },
  forStaff: boolean,
): Row[] {
  const times = getTripTimes(trip, trip.timeZones);
  return times.map((t, i) => {
    if (forStaff) return [t.label, staffTime(t)];
    const { time, note } = customerTime(t);
    const last = i === times.length - 1;
    return [t.label, time, t.zone && last ? `${note}. ${LOCAL_TIMES_NOTE}` : note];
  });
}

function rowsTable(rows: Row[]): string {
  return `<table style="width:100%;border-collapse:collapse;margin:20px 0;">
    ${rows
      .map(
        ([k, v, note]) =>
          `<tr><td style="padding:10px 0;border-bottom:1px solid #eee;color:#888;font-size:13px;width:38%;">${esc(k)}</td>
           <td style="padding:10px 0;border-bottom:1px solid #eee;font-size:14px;font-weight:600;">${esc(v)}${note ? `<div style="color:#888;font-size:11px;font-weight:400;margin-top:2px;">${esc(note)}</div>` : ""}</td></tr>`,
      )
      .join("")}
  </table>`;
}

function rideDetails(b: EmailBooking, forStaff = false): string {
  const rows: Row[] = [
    ["Confirmation", b.reference],
    ["Service", b.type.replace(/_/g, " ")],
    ["Pickup", b.pickupAddress],
  ];
  if (b.dropoffAddress) rows.push(["Drop-off", b.dropoffAddress]);
  rows.push(...timeRows(b, forStaff));
  rows.push(["Vehicle", b.vehicleName]);
  rows.push(["Passengers", String(b.passengers)]);
  if (b.flightNumber) rows.push(["Flight", b.flightNumber]);
  if (b.meetAndGreet) rows.push(["Meet & greet (in-terminal)", "Included"]);
  if (b.luggageAssistance) rows.push([b.luggageAssistanceLabel ?? "Meet & Greet", "Included"]);
  if (b.travelingWithChild) {
    const seats: string[] = [];
    if (b.boosterSeatCount) seats.push(`${b.boosterSeatCount} booster`);
    if (b.infantSeatCount) seats.push(`${b.infantSeatCount} infant`);
    rows.push([b.childSeatLabel ?? "Child seat", seats.length ? seats.join(", ") : "Yes"]);
  }
  return rowsTable(rows);
}

function heading(text: string): string {
  return `<h1 style="font-size:22px;margin:0 0 4px;font-weight:600;">${text}</h1>`;
}

export function bookingConfirmationEmail(b: EmailBooking) {
  const body = `
    ${heading("Your ride is confirmed")}
    <p style="color:#555;line-height:1.6;">Dear ${esc(b.customerName)}, great news — your chauffeur reservation has been reviewed and confirmed. A professional driver will be assigned ahead of your pickup.</p>
    ${rideDetails(b)}
    <div style="background:#faf8f3;border:1px solid #eee;border-radius:8px;padding:16px 20px;margin:16px 0;">
      <div style="display:flex;justify-content:space-between;font-size:15px;">
        <span style="color:#888;">Total</span>
        <strong>${formatCurrency(Number(b.total))}</strong>
      </div>
    </div>
    <a href="${env.appUrl}/booking/${b.reference}" style="display:inline-block;background:${INK};color:#fff;text-decoration:none;padding:14px 28px;border-radius:6px;font-size:14px;letter-spacing:1px;margin-top:8px;">VIEW RESERVATION</a>
  `;
  return { subject: `Confirmed · ${b.reference} · MiB Lane`, html: shell("Booking Confirmed", body) };
}

/**
 * First of the two customer emails in the payment flow: fires the moment
 * Stripe payment succeeds. Combines the payment receipt with a "pending
 * admin confirmation" notice — the booking isn't CONFIRMED yet, an admin
 * still has to approve or deny it. The second email (confirmed or
 * denied+refunded) follows once that decision is made.
 */
export function paymentReceivedPendingEmail(b: EmailBooking, invoiceNumber: string) {
  const body = `
    ${heading("Payment received — reservation pending confirmation")}
    <p style="color:#555;line-height:1.6;">Dear ${esc(b.customerName)}, thank you for your payment. This message serves as your receipt. Your reservation is now pending confirmation from our team — we'll email you again as soon as it's confirmed, typically within a few hours.</p>
    <p style="color:#888;font-size:13px;">Invoice <strong style="color:${INK};">${invoiceNumber}</strong></p>
    ${rideDetails(b)}
    <div style="background:#faf8f3;border:1px solid #eee;border-radius:8px;padding:16px 20px;margin:16px 0;">
      <div style="display:flex;justify-content:space-between;font-size:14px;color:#888;margin-bottom:8px;"><span>Amount paid</span><strong style="color:${INK};">${formatCurrency(Number(b.amountPaid ?? b.total))}</strong></div>
    </div>
  `;
  return { subject: `Payment received · ${b.reference} · Pending confirmation`, html: shell("Payment Received", body) };
}

/**
 * Second email on the denial branch: fires when an admin denies a pending
 * booking. Combines the cancellation notice and refund confirmation into
 * one message rather than two.
 */
export function bookingDeniedEmail(b: EmailBooking, refundAmount: number) {
  const body = `
    ${heading("Unable to confirm your reservation")}
    <p style="color:#555;line-height:1.6;">Dear ${esc(b.customerName)}, we're sorry — we're unable to confirm reservation <strong>${b.reference}</strong>. A full refund of <strong>${formatCurrency(refundAmount)}</strong> has been issued to your original payment method and should appear within 5–10 business days.</p>
    ${rideDetails(b)}
  `;
  return { subject: `Unable to confirm · ${b.reference} · MiB Lane`, html: shell("Reservation Not Confirmed", body) };
}

export function rideReminderEmail(b: EmailBooking) {
  const body = `
    ${heading("Your ride is tomorrow")}
    <p style="color:#555;line-height:1.6;">Dear ${esc(b.customerName)}, this is a courtesy reminder for your upcoming chauffeured ride with MiB Lane.</p>
    ${rideDetails(b)}
    <p style="color:#555;line-height:1.6;">Your driver's contact details will be shared shortly before pickup. Please have your phone available.</p>
  `;
  return { subject: `Reminder · Your ride ${b.reference}`, html: shell("Ride Reminder", body) };
}

export function driverAssignedEmail(
  b: EmailBooking,
  driver: { name: string; phone: string },
) {
  const body = `
    ${heading("Your chauffeur is assigned")}
    <p style="color:#555;line-height:1.6;">Dear ${esc(b.customerName)}, your professional chauffeur has been assigned for reservation <strong>${b.reference}</strong>.</p>
    <div style="background:#faf8f3;border:1px solid #eee;border-radius:8px;padding:16px 20px;margin:16px 0;">
      <div style="font-size:15px;"><strong>${esc(driver.name)}</strong></div>
      <div style="color:#888;font-size:14px;margin-top:4px;">${esc(driver.phone)}</div>
    </div>
    ${rideDetails(b)}
  `;
  return { subject: `Chauffeur assigned · ${b.reference}`, html: shell("Driver Assigned", body) };
}

export function rideCompletedEmail(b: EmailBooking) {
  const body = `
    ${heading("Thank you for riding with MiB Lane")}
    <p style="color:#555;line-height:1.6;">Dear ${esc(b.customerName)}, we hope you enjoyed your journey. We'd be honored to serve you again.</p>
    ${rideDetails(b)}
    <a href="${env.appUrl}/#book" style="display:inline-block;background:${GOLD};color:${INK};text-decoration:none;padding:14px 28px;border-radius:6px;font-size:14px;letter-spacing:1px;margin-top:8px;">BOOK YOUR NEXT RIDE</a>
  `;
  return { subject: `Thank you · ${b.reference} · MiB Lane`, html: shell("Ride Completed", body) };
}

export function cancellationEmail(b: EmailBooking) {
  const body = `
    ${heading("Reservation cancelled")}
    <p style="color:#555;line-height:1.6;">Dear ${esc(b.customerName)}, your reservation <strong>${b.reference}</strong> has been cancelled. If a payment was made, any eligible refund will be processed to your original payment method.</p>
    ${rideDetails(b)}
  `;
  return { subject: `Cancelled · ${b.reference} · MiB Lane`, html: shell("Cancellation", body) };
}

export function refundEmail(b: EmailBooking, amount: number) {
  const body = `
    ${heading("Refund processed")}
    <p style="color:#555;line-height:1.6;">Dear ${esc(b.customerName)}, a refund of <strong>${formatCurrency(amount)}</strong> has been issued for reservation <strong>${b.reference}</strong>. Please allow 5–10 business days for it to appear on your statement.</p>
    ${rideDetails(b)}
  `;
  return { subject: `Refund issued · ${b.reference}`, html: shell("Refund Confirmation", body) };
}

export function balanceChargedEmail(b: EmailBooking, amount: number) {
  const body = `
    ${heading("Remaining balance charged")}
    <p style="color:#555;line-height:1.6;">Dear ${esc(b.customerName)}, the remaining balance of <strong>${formatCurrency(amount)}</strong> for your ride today has been charged to your card on file for reservation <strong>${b.reference}</strong>. This message serves as your receipt.</p>
    ${rideDetails(b)}
  `;
  return { subject: `Balance charged · ${b.reference} · MiB Lane`, html: shell("Balance Charged", body) };
}

export function balanceChargeFailedAdminEmail(b: EmailBooking, reason: string) {
  const body = `
    ${heading("Balance auto-charge failed")}
    <p style="color:#555;line-height:1.6;">The remaining balance for today's ride <strong>${b.reference}</strong> could not be automatically charged. Please follow up with the customer before pickup.</p>
    <p style="font-size:14px;color:#b91c1c;"><strong>Reason:</strong> ${esc(reason)}</p>
    ${rideDetails(b, true)}
    <p style="font-size:14px;">Customer: <strong>${esc(b.customerName)}</strong> · ${esc(b.customerEmail)}${b.customerPhone ? ` · ${esc(b.customerPhone)}` : ""}</p>
    <a href="${env.appUrl}/admin/bookings/${b.id}" style="display:inline-block;background:${INK};color:#fff;text-decoration:none;padding:12px 24px;border-radius:6px;font-size:14px;margin-top:8px;">OPEN BOOKING</a>
  `;
  return { subject: `⚠️ Balance charge failed · ${b.reference}`, html: shell("Balance Charge Failed", body) };
}

export function adminNotificationEmail(b: EmailBooking) {
  const body = `
    ${heading("New booking — pending confirmation")}
    <p style="color:#555;line-height:1.6;">A new reservation has been paid and is awaiting your confirmation.</p>
    ${b.priceReview ? `<p style="color:#b91c1c;font-size:14px;font-weight:600;">Fare check needed: ${esc(b.priceReview)}</p>` : ""}
    ${rideDetails(b, true)}
    <p style="font-size:14px;">Customer: <strong>${esc(b.customerName)}</strong> · ${esc(b.customerEmail)}${b.customerPhone ? ` · ${esc(b.customerPhone)}` : ""}</p>
    <div style="margin-top:12px;">
      <a href="${env.appUrl}/admin/bookings/${b.id}" style="display:inline-block;background:#15803d;color:#fff;text-decoration:none;padding:12px 24px;border-radius:6px;font-size:14px;margin-right:10px;">CONFIRM BOOKING</a>
      <a href="${env.appUrl}/admin/bookings/${b.id}" style="display:inline-block;background:#b91c1c;color:#fff;text-decoration:none;padding:12px 24px;border-radius:6px;font-size:14px;">DENY &amp; REFUND</a>
    </div>
    <p style="color:#999;font-size:12px;margin-top:8px;">Both open this booking in the admin dashboard, where you can confirm it or deny and automatically refund it (login required).</p>
  `;
  return { subject: `🔔 Pending booking ${b.reference} — ${formatCurrency(Number(b.total))}`, html: shell("New Booking", body) };
}

export interface BusQuoteEmailData {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  vehicleName: string;
  bookingType: string;
  pickupAddress: string;
  dropoffAddress?: string | null;
  pickupAt: Date;
  timeZones: TripTimeZones;
  hours?: number | null;
  isRoundTrip?: boolean;
  returnAt?: Date | null;
  passengers: number;
  luggage: number;
  addOns?: string;
  specialRequests?: string | null;
  estimatedTotal?: number | null;
  /** Staff-only; only the admin email renders it. */
  addressReview?: string;
}

function busQuoteDetails(q: BusQuoteEmailData, forStaff = false): string {
  const rows: Row[] = [
    ["Bus", q.vehicleName],
    ["Service", q.bookingType.replace(/_/g, " ")],
    ["Pickup", q.pickupAddress],
  ];
  if (q.dropoffAddress) rows.push(["Drop-off", q.dropoffAddress]);
  rows.push(...timeRows(q, forStaff));
  if (q.hours) rows.push(["Duration", `${q.hours} hours`]);
  rows.push(["Passengers", String(q.passengers)]);
  rows.push(["Luggage", String(q.luggage)]);
  if (q.addOns) rows.push(["Add-ons", q.addOns]);
  if (q.estimatedTotal != null) {
    // Buses aren't routed, so staff shouldn't quote from this figure.
    const label = forStaff ? "Estimated fare (distance not included)" : "Estimated fare";
    rows.push([label, formatCurrency(q.estimatedTotal)]);
  }

  return rowsTable(rows);
}

export function busQuoteAdminEmail(q: BusQuoteEmailData) {
  const body = `
    ${heading("New charter bus quote request")}
    ${q.addressReview ? `<p style="color:#b91c1c;font-size:14px;font-weight:600;">Address check needed: ${esc(q.addressReview)}</p>` : ""}
    ${busQuoteDetails(q, true)}
    <p style="font-size:14px;">Customer: <strong>${esc(q.customerName)}</strong> · ${esc(q.customerEmail)} · ${esc(q.customerPhone)}</p>
    ${q.specialRequests ? `<div style="background:#faf8f3;border:1px solid #eee;border-radius:8px;padding:16px;color:#333;line-height:1.6;margin-top:12px;">${esc(q.specialRequests)}</div>` : ""}
  `;
  return {
    subject: `🚌 New charter bus quote — ${q.vehicleName} — ${q.customerName}`,
    html: shell("Charter Bus Quote Request", body),
  };
}

export function busQuoteCustomerEmail(q: BusQuoteEmailData) {
  const body = `
    ${heading("We've got your request")}
    <p style="color:#555;line-height:1.6;">Dear ${esc(q.customerName)}, thank you for requesting a charter bus quote from MiB Lane. A member of our team will confirm final pricing and availability and follow up within a few hours.</p>
    ${busQuoteDetails(q)}
    <p style="color:#888;font-size:13px;">The fare above is an estimate — your confirmed quote may reflect route, timing, or fleet availability adjustments.</p>
  `;
  return {
    subject: `Charter bus quote request received · MiB Lane`,
    html: shell("Quote Request Received", body),
  };
}

export function contactLeadEmail(lead: {
  name: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  subject?: string | null;
  message: string;
  isCorporate: boolean;
}) {
  const body = `
    ${heading(lead.isCorporate ? "New corporate inquiry" : "New contact message")}
    <table style="width:100%;border-collapse:collapse;margin:16px 0;">
      <tr><td style="padding:8px 0;color:#888;width:30%;">Name</td><td style="padding:8px 0;font-weight:600;">${esc(lead.name)}</td></tr>
      <tr><td style="padding:8px 0;color:#888;">Email</td><td style="padding:8px 0;">${esc(lead.email)}</td></tr>
      ${lead.phone ? `<tr><td style="padding:8px 0;color:#888;">Phone</td><td style="padding:8px 0;">${esc(lead.phone)}</td></tr>` : ""}
      ${lead.company ? `<tr><td style="padding:8px 0;color:#888;">Company</td><td style="padding:8px 0;">${esc(lead.company)}</td></tr>` : ""}
      ${lead.subject ? `<tr><td style="padding:8px 0;color:#888;">Subject</td><td style="padding:8px 0;">${esc(lead.subject)}</td></tr>` : ""}
    </table>
    <div style="background:#faf8f3;border:1px solid #eee;border-radius:8px;padding:16px;color:#333;line-height:1.6;">${esc(lead.message)}</div>
  `;
  return { subject: `${lead.isCorporate ? "Corporate inquiry" : "Contact"} — ${lead.name}`, html: shell("New Lead", body) };
}
