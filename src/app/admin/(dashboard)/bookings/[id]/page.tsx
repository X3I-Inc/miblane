import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { BookingActions } from "@/components/admin/booking-actions";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDateTime, refundableAmount, toNumber } from "@/lib/utils";
import { getDict } from "@/lib/i18n/get-lang";
import { requirePageSession } from "@/lib/auth";
import { getPriceReview } from "@/lib/booking-service";
import { getTripTimeZones, getTripTimes, staffTime } from "@/lib/trip-time";

export const dynamic = "force-dynamic";

export default async function BookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePageSession();
  const dict = await getDict();
  const { id } = await params;
  const [booking, drivers] = await Promise.all([
    prisma.booking.findUnique({
      where: { id },
      include: { vehicle: true, driver: true, payments: true, invoice: true, event: true },
    }),
    prisma.driver.findMany({ where: { status: { not: "INACTIVE" } }, orderBy: { name: "asc" } }),
  ]);
  if (!booking) notFound();
  const priceReview = getPriceReview(booking.quoteBreakdown);

  const [pickupTime, returnTime] = getTripTimes(
    { pickupAt: booking.pickupAt, returnAt: booking.isRoundTrip ? booking.returnAt : null },
    getTripTimeZones(booking.quoteBreakdown),
  );

  const field = (label: string, value: React.ReactNode) => (
    <div>
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-sm font-medium">{value}</div>
    </div>
  );

  return (
    <>
      <PageHeader
        title={dict.bookingDetail.bookingTitle(booking.reference)}
        description={`${dict.bookingDetail.createdOn} ${formatDateTime(booking.createdAt)}`}
        action={
          <div className="flex items-center gap-3">
            <StatusBadge status={booking.status} />
            <Button asChild variant="ghost">
              <Link href="/admin/bookings"><ArrowLeft className="h-4 w-4" /> {dict.bookingDetail.back}</Link>
            </Button>
          </div>
        }
      />

      <div className="grid gap-6 p-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {priceReview && (
            <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm font-medium text-destructive">
              {dict.bookingDetail.priceReview} {dict.bookingDetail.priceReviewText(priceReview)}
            </p>
          )}
          {/* Trip */}
          <section className="rounded-xl border bg-card p-6">
            <h2 className="mb-4 font-medium">{dict.bookingDetail.tripDetails}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {field(dict.bookingDetail.service, dict.bookingType[booking.type as keyof typeof dict.bookingType])}
              {field(dict.bookingDetail.vehicle, booking.vehicle.name)}
              {field(dict.bookingDetail.pickup, booking.pickupAddress)}
              {field(dict.bookingDetail.dropoff, booking.dropoffAddress ?? "—")}
              {field(dict.bookingDetail.pickupTime, staffTime(pickupTime, dict.tripTime))}
              {booking.hours ? field(dict.bookingDetail.duration, dict.bookingDetail.durationHours(booking.hours)) : null}
              {field(dict.bookingDetail.passengers, booking.passengers)}
              {field(dict.bookingDetail.luggage, booking.luggage)}
              {booking.flightNumber ? field(dict.bookingDetail.flight, `${booking.airline ?? ""} ${booking.flightNumber}`) : null}
              {booking.terminal ? field(dict.bookingDetail.terminal, booking.terminal) : null}
              {booking.meetAndGreet ? field(dict.bookingDetail.meetAndGreet, dict.bookingDetail.yes) : null}
              {booking.luggageAssistance ? field(dict.bookingDetail.meetGreetAddOn, dict.bookingDetail.yes) : null}
              {booking.travelingWithChild
                ? field(
                    dict.bookingDetail.childSeat,
                    [
                      booking.boosterSeatCount ? `${booking.boosterSeatCount} booster` : "",
                      booking.infantSeatCount ? `${booking.infantSeatCount} infant` : "",
                    ].filter(Boolean).join(", ") || dict.bookingDetail.yes,
                  )
                : null}
              {returnTime ? field(dict.bookingDetail.returnLabel, staffTime(returnTime, dict.tripTime)) : null}
              {booking.event ? field(dict.bookingDetail.event, booking.event.name) : null}
              {booking.driver ? field(dict.bookingDetail.driver, `${booking.driver.name} · ${booking.driver.phone}`) : null}
            </div>
            {booking.specialRequests && (
              <div className="mt-4 rounded-lg bg-secondary/60 p-4 text-sm">
                <span className="text-muted-foreground">{dict.bookingDetail.specialRequests} </span>
                {booking.specialRequests}
              </div>
            )}
          </section>

          {/* Customer */}
          <section className="rounded-xl border bg-card p-6">
            <h2 className="mb-4 font-medium">{dict.bookingDetail.customer}</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {field(dict.bookingDetail.name, booking.customerName)}
              {field(dict.bookingDetail.email, <a className="text-gold" href={`mailto:${booking.customerEmail}`}>{booking.customerEmail}</a>)}
              {field(dict.bookingDetail.phone, <a className="text-gold" href={`tel:${booking.customerPhone}`}>{booking.customerPhone}</a>)}
            </div>
          </section>

          {/* Payment */}
          <section className="rounded-xl border bg-card p-6">
            <h2 className="mb-4 font-medium">{dict.bookingDetail.payment}</h2>
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">{dict.bookingDetail.subtotal}</span><span>{formatCurrency(toNumber(booking.subtotal))}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">{dict.bookingDetail.gratuity}</span><span>{formatCurrency(toNumber(booking.gratuity))}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">{dict.bookingDetail.taxesFees}</span><span>{formatCurrency(toNumber(booking.taxes))}</span></div>
              <div className="flex justify-between border-t pt-2 font-semibold"><span>{dict.bookingDetail.total}</span><span>{formatCurrency(toNumber(booking.total))}</span></div>
              <div className="flex justify-between text-emerald-700"><span>{dict.bookingDetail.paid}</span><span>{formatCurrency(toNumber(booking.amountPaid))}</span></div>
            </div>
            <div className="mt-4 space-y-2">
              {booking.payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-lg border p-3 text-xs">
                  <div>
                    <div className="font-medium">{p.type} · {p.status}</div>
                    {p.stripePaymentIntentId && (
                      <div className="text-muted-foreground">{p.stripePaymentIntentId}</div>
                    )}
                  </div>
                  <div className="text-right">
                    <div>{formatCurrency(toNumber(p.amount))}</div>
                    {toNumber(p.amountRefunded) > 0 && (
                      <div className="text-destructive">−{formatCurrency(toNumber(p.amountRefunded))}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {booking.invoice && (
              <Button asChild variant="outline" size="sm" className="mt-4">
                <Link href={`/booking/${booking.reference}/invoice`} target="_blank">
                  {dict.bookingDetail.viewInvoice} {booking.invoice.number}
                </Link>
              </Button>
            )}
          </section>
        </div>

        {/* Actions */}
        <div className="lg:col-span-1">
          <section className="rounded-xl border bg-card p-6">
            <h2 className="mb-4 font-medium">{dict.bookingDetail.manage}</h2>
            <BookingActions
              bookingId={booking.id}
              status={booking.status}
              driverId={booking.driverId}
              adminNotes={booking.adminNotes ?? ""}
              refundable={refundableAmount(booking.payments)}
              drivers={drivers.map((d) => ({ id: d.id, name: d.name }))}
            />
          </section>
        </div>
      </div>
    </>
  );
}
