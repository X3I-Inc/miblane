import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { BookingActions } from "@/components/admin/booking-actions";
import { Button } from "@/components/ui/button";
import { BOOKING_TYPE_LABELS } from "@/lib/constants";
import { formatCurrency, formatDateTime, toNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function BookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [booking, drivers] = await Promise.all([
    prisma.booking.findUnique({
      where: { id },
      include: { vehicle: true, driver: true, payments: true, invoice: true, event: true },
    }),
    prisma.driver.findMany({ where: { status: { not: "INACTIVE" } }, orderBy: { name: "asc" } }),
  ]);
  if (!booking) notFound();

  const field = (label: string, value: React.ReactNode) => (
    <div>
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-sm font-medium">{value}</div>
    </div>
  );

  return (
    <>
      <PageHeader
        title={`Booking ${booking.reference}`}
        description={`Created ${formatDateTime(booking.createdAt)}`}
        action={
          <div className="flex items-center gap-3">
            <StatusBadge status={booking.status} />
            <Button asChild variant="ghost">
              <Link href="/admin/bookings"><ArrowLeft className="h-4 w-4" /> Back</Link>
            </Button>
          </div>
        }
      />

      <div className="grid gap-6 p-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Trip */}
          <section className="rounded-xl border bg-card p-6">
            <h2 className="mb-4 font-medium">Trip Details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {field("Service", BOOKING_TYPE_LABELS[booking.type])}
              {field("Vehicle", booking.vehicle.name)}
              {field("Pickup", booking.pickupAddress)}
              {field("Drop-off", booking.dropoffAddress ?? "—")}
              {field("Pickup time", formatDateTime(booking.pickupAt))}
              {booking.hours ? field("Duration", `${booking.hours} hours`) : null}
              {field("Passengers", booking.passengers)}
              {field("Luggage", booking.luggage)}
              {booking.flightNumber ? field("Flight", `${booking.airline ?? ""} ${booking.flightNumber}`) : null}
              {booking.terminal ? field("Terminal", booking.terminal) : null}
              {booking.meetAndGreet ? field("Meet & greet", "Yes") : null}
              {booking.isRoundTrip && booking.returnAt ? field("Return", formatDateTime(booking.returnAt)) : null}
              {booking.event ? field("Event", booking.event.name) : null}
              {booking.driver ? field("Driver", `${booking.driver.name} · ${booking.driver.phone}`) : null}
            </div>
            {booking.specialRequests && (
              <div className="mt-4 rounded-lg bg-secondary/60 p-4 text-sm">
                <span className="text-muted-foreground">Special requests: </span>
                {booking.specialRequests}
              </div>
            )}
          </section>

          {/* Customer */}
          <section className="rounded-xl border bg-card p-6">
            <h2 className="mb-4 font-medium">Customer</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {field("Name", booking.customerName)}
              {field("Email", <a className="text-gold" href={`mailto:${booking.customerEmail}`}>{booking.customerEmail}</a>)}
              {field("Phone", <a className="text-gold" href={`tel:${booking.customerPhone}`}>{booking.customerPhone}</a>)}
            </div>
          </section>

          {/* Payment */}
          <section className="rounded-xl border bg-card p-6">
            <h2 className="mb-4 font-medium">Payment</h2>
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatCurrency(toNumber(booking.subtotal))}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Gratuity</span><span>{formatCurrency(toNumber(booking.gratuity))}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Taxes & fees</span><span>{formatCurrency(toNumber(booking.taxes))}</span></div>
              <div className="flex justify-between border-t pt-2 font-semibold"><span>Total</span><span>{formatCurrency(toNumber(booking.total))}</span></div>
              <div className="flex justify-between text-emerald-700"><span>Paid</span><span>{formatCurrency(toNumber(booking.amountPaid))}</span></div>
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
                  View Invoice {booking.invoice.number}
                </Link>
              </Button>
            )}
          </section>
        </div>

        {/* Actions */}
        <div className="lg:col-span-1">
          <section className="rounded-xl border bg-card p-6">
            <h2 className="mb-4 font-medium">Manage</h2>
            <BookingActions
              bookingId={booking.id}
              status={booking.status}
              driverId={booking.driverId}
              adminNotes={booking.adminNotes ?? ""}
              total={toNumber(booking.total)}
              amountPaid={toNumber(booking.amountPaid)}
              drivers={drivers.map((d) => ({ id: d.id, name: d.name }))}
            />
          </section>
        </div>
      </div>
    </>
  );
}
