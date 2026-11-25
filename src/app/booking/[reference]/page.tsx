import { notFound } from "next/navigation";
import Link from "next/link";
import {
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Clock,
  MapPin,
  Plane,
  Users,
  XCircle,
} from "lucide-react";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import {
  BOOKING_STATUS_LABELS,
  BOOKING_TYPE_LABELS,
  getVehicleCategoryLabel,
} from "@/lib/constants";
import { formatCurrency, toNumber } from "@/lib/utils";
import { LOCAL_TIMES_NOTE, customerTime, getTripTimeZones, getTripTimes } from "@/lib/trip-time";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

/**
 * Webhook-fallback reconciliation: if the customer returns from Stripe with a
 * session_id and the booking hasn't been confirmed yet (e.g. webhook delayed
 * or not configured in dev), verify the session and confirm here.
 */
async function reconcile(reference: string, sessionId?: string) {
  if (!sessionId) return;
  const booking = await prisma.booking.findUnique({ where: { reference } });
  if (!booking || booking.status !== "AWAITING_PAYMENT") return;
  try {
    const { getStripe, CENTS_TO_DOLLARS } = await import("@/lib/stripe");
    const { confirmBookingPaid } = await import("@/lib/booking-service");
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["payment_intent.latest_charge"],
    });
    if (session.payment_status === "paid" && session.metadata?.bookingId) {
      const pi = session.payment_intent as
        | (import("stripe").Stripe.PaymentIntent & { latest_charge?: unknown })
        | null;
      const charge = pi?.latest_charge as
        | import("stripe").Stripe.Charge
        | undefined;
      const paymentMethodId =
        typeof pi?.payment_method === "string"
          ? pi.payment_method
          : (pi?.payment_method as { id?: string } | undefined)?.id ?? null;
      const customerId =
        typeof session.customer === "string"
          ? session.customer
          : (session.customer as { id?: string } | null)?.id ?? null;
      await confirmBookingPaid({
        bookingId: session.metadata.bookingId,
        paymentIntentId: typeof pi === "object" ? pi?.id : null,
        chargeId: charge?.id ?? null,
        checkoutId: session.id,
        receiptUrl: charge?.receipt_url ?? null,
        amount: CENTS_TO_DOLLARS(session.amount_total ?? 0),
        stripeCustomerId: customerId,
        stripePaymentMethodId: paymentMethodId,
      });
    }
  } catch (err) {
    console.error("[confirmation] reconcile failed", err);
  }
}

export default async function ConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ reference: string }>;
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { reference } = await params;
  const { session_id } = await searchParams;

  await reconcile(reference, session_id);

  const booking = await prisma.booking.findUnique({
    where: { reference },
    include: { vehicle: true, invoice: true, payments: true, driver: true },
  });
  if (!booking) notFound();

  const isConfirmed = [
    "CONFIRMED",
    "ASSIGNED",
    "DRIVER_EN_ROUTE",
    "PASSENGER_ON_BOARD",
    "COMPLETED",
  ].includes(booking.status);

  const isCancelled = booking.status === "CANCELLED" || booking.status === "REFUNDED";

  const receipt = booking.payments.find((p) => p.receiptUrl)?.receiptUrl;

  const times = getTripTimes(
    { pickupAt: booking.pickupAt, returnAt: booking.isRoundTrip ? booking.returnAt : null },
    getTripTimeZones(booking.quoteBreakdown),
  );
  const detail = [
    { icon: MapPin, label: "Pickup", value: booking.pickupAddress },
    booking.dropoffAddress
      ? { icon: MapPin, label: "Drop-off", value: booking.dropoffAddress }
      : null,
    ...times.map((t, i) => {
      const { time, note } = customerTime(t);
      const last = i === times.length - 1;
      return {
        icon: CalendarClock,
        label: t.label,
        value: time,
        note: t.zone && last ? `${note}. ${LOCAL_TIMES_NOTE}` : note,
      };
    }),
    booking.hours
      ? { icon: Clock, label: "Duration", value: `${booking.hours} hours` }
      : null,
    { icon: Users, label: "Passengers", value: String(booking.passengers) },
    { icon: Briefcase, label: "Luggage", value: String(booking.luggage) },
    booking.flightNumber
      ? { icon: Plane, label: "Flight", value: booking.flightNumber }
      : null,
  ].filter(Boolean) as { icon: typeof MapPin; label: string; value: string; note?: string }[];

  return (
    <>
      <Navbar phone={env.companyPhone} />
      <main className="min-h-screen bg-secondary/30 pt-10 pb-20">
        <div className="container max-w-3xl">
          <div className="rounded-2xl border bg-card p-8 shadow-sm sm:p-10">
            <div className="text-center">
              <div
                className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ${
                  isConfirmed ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                }`}
              >
                {isCancelled ? <XCircle className="h-9 w-9" /> : <CheckCircle2 className="h-9 w-9" />}
              </div>
              <h1 className="font-serif text-3xl font-semibold">
                {isConfirmed
                  ? "Your ride is confirmed"
                  : isCancelled
                    ? "Reservation cancelled"
                    : "Reservation received"}
              </h1>
              <p className="mt-2 text-muted-foreground">
                {isConfirmed
                  ? "A confirmation and receipt are on the way to your inbox."
                  : isCancelled
                    ? "This reservation is no longer active. If you have questions about a payment or refund, please call us."
                    : booking.status === "PENDING"
                    ? "We've received your payment and a receipt is on its way. Your reservation is pending confirmation from our team — you'll get an email as soon as it's confirmed."
                    : "We're finalizing your payment. This page will update once confirmed."}
              </p>
              <div className="mt-4 flex items-center justify-center gap-3">
                <Badge variant="gold" className="text-sm">
                  {booking.reference}
                </Badge>
                <Badge variant={isConfirmed ? "success" : "warning"}>
                  {BOOKING_STATUS_LABELS[booking.status]}
                </Badge>
              </div>
            </div>

            <div className="my-8 gold-line h-px" />

            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <div className="text-xs uppercase tracking-luxe text-muted-foreground">
                  Service
                </div>
                <div className="mt-1 font-medium">
                  {BOOKING_TYPE_LABELS[booking.type]} · {getVehicleCategoryLabel(booking.vehicle)}
                </div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-luxe text-muted-foreground">
                  Booked for
                </div>
                <div className="mt-1 font-medium">{booking.customerName}</div>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              {detail.map((d) => (
                <div key={d.label} className="flex gap-3">
                  <d.icon className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  <div>
                    <div className="text-xs text-muted-foreground">{d.label}</div>
                    <div className="text-sm font-medium">{d.value}</div>
                    {d.note && <div className="text-[11px] text-muted-foreground">{d.note}</div>}
                  </div>
                </div>
              ))}
            </div>

            {booking.specialRequests && (
              <div className="mt-6 rounded-lg bg-secondary/60 p-4 text-sm">
                <span className="text-muted-foreground">Special requests: </span>
                {booking.specialRequests}
              </div>
            )}

            <div className="mt-8 rounded-lg border p-5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatCurrency(toNumber(booking.subtotal))}</span>
              </div>
              <div className="mt-1 flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Gratuity</span>
                <span>{formatCurrency(toNumber(booking.gratuity))}</span>
              </div>
              {toNumber(booking.taxes) > 0 && (
                <div className="mt-1 flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Taxes & fees</span>
                  <span>{formatCurrency(toNumber(booking.taxes))}</span>
                </div>
              )}
              <div className="mt-3 flex items-center justify-between border-t pt-3 font-semibold">
                <span>Total</span>
                <span>{formatCurrency(toNumber(booking.total))}</span>
              </div>
              <div className="mt-1 flex items-center justify-between text-sm text-emerald-700">
                <span>Paid</span>
                <span>{formatCurrency(toNumber(booking.amountPaid))}</span>
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              {booking.invoice && (
                <Button variant="outline" className="flex-1" asChild>
                  <Link href={`/booking/${booking.reference}/invoice`}>
                    View Invoice {booking.invoice.number}
                  </Link>
                </Button>
              )}
              {receipt && (
                <Button variant="outline" className="flex-1" asChild>
                  <a href={receipt} target="_blank" rel="noreferrer">
                    Stripe Receipt
                  </a>
                </Button>
              )}
              <Button variant="gold" className="flex-1" asChild>
                <Link href="/">Return Home</Link>
              </Button>
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Questions? Call{" "}
            <a href={`tel:${env.companyPhone.replace(/[^+\d]/g, "")}`} className="text-gold">
              {env.companyPhone}
            </a>{" "}
            — we&apos;re available around the clock.
          </p>
        </div>
      </main>
      <Footer phone={env.companyPhone} email={env.companyEmail} />
    </>
  );
}
