import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { formatCurrency, formatDateTime, toNumber } from "@/lib/utils";
import { getVehicleCategoryLabel } from "@/lib/constants";
import { LOCAL_TIMES_NOTE, customerTime, getTripTimeZones, getTripTimes } from "@/lib/trip-time";
import { PrintButton } from "@/components/print-button";

export const dynamic = "force-dynamic";
export const metadata = { title: "Invoice", robots: { index: false } };

interface LineItem {
  key: string;
  label: string;
  amount: number;
  meta?: string;
}

export default async function InvoicePage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const { reference } = await params;
  const booking = await prisma.booking.findUnique({
    where: { reference },
    include: { vehicle: true, invoice: true },
  });
  if (!booking || !booking.invoice) notFound();

  const breakdown = booking.quoteBreakdown as unknown as {
    lineItems: LineItem[];
  };

  const times = getTripTimes(
    { pickupAt: booking.pickupAt, returnAt: booking.isRoundTrip ? booking.returnAt : null },
    getTripTimeZones(booking.quoteBreakdown),
  );

  return (
    <div className="mx-auto max-w-2xl bg-white p-10 text-neutral-900 print:p-0">
      <div className="mb-8 flex items-start justify-between">
        <div>
          <div className="text-2xl font-semibold tracking-[0.3em]">MiB LANE</div>
          <div className="mt-1 text-xs uppercase tracking-[0.25em] text-[hsl(40,33%,45%)]">
            Luxury Transportation · Bay Area
          </div>
        </div>
        <div className="text-right text-sm">
          <div className="text-lg font-semibold">INVOICE</div>
          <div className="text-neutral-500">{booking.invoice.number}</div>
          <div className="mt-1 text-neutral-500">
            {formatDateTime(booking.invoice.issuedAt)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6 border-y border-neutral-200 py-6 text-sm">
        <div>
          <div className="mb-1 text-xs uppercase tracking-wide text-neutral-400">
            Billed to
          </div>
          <div className="font-medium">{booking.customerName}</div>
          <div className="text-neutral-500">{booking.customerEmail}</div>
          <div className="text-neutral-500">{booking.customerPhone}</div>
        </div>
        <div className="text-right">
          <div className="mb-1 text-xs uppercase tracking-wide text-neutral-400">
            Reservation
          </div>
          <div className="font-medium">{booking.reference}</div>
          <div className="text-neutral-500">{getVehicleCategoryLabel(booking.vehicle)}</div>
          {times.map((t) => {
            const { time, note } = customerTime(t);
            return (
              <div key={t.key} className="mt-1 text-neutral-500">
                {t.label}: {time}
                <div className="text-[11px]">{note}</div>
              </div>
            );
          })}
          {times[0].zone && <div className="text-[11px] text-neutral-400">{LOCAL_TIMES_NOTE}</div>}
        </div>
      </div>

      <table className="mt-6 w-full text-sm">
        <thead>
          <tr className="border-b border-neutral-200 text-left text-xs uppercase tracking-wide text-neutral-400">
            <th className="py-2">Description</th>
            <th className="py-2 text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {breakdown.lineItems.map((li) => (
            <tr key={li.key} className="border-b border-neutral-100">
              <td className="py-2.5">
                {li.label}
                {li.meta && (
                  <span className="ml-1 text-xs text-neutral-400">({li.meta})</span>
                )}
              </td>
              <td className="py-2.5 text-right">{formatCurrency(li.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-4 ml-auto w-64 space-y-1.5 text-sm">
        <div className="flex justify-between">
          <span className="text-neutral-500">Subtotal</span>
          <span>{formatCurrency(toNumber(booking.subtotal))}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-neutral-500">Gratuity</span>
          <span>{formatCurrency(toNumber(booking.gratuity))}</span>
        </div>
        {toNumber(booking.taxes) > 0 && (
          <div className="flex justify-between">
            <span className="text-neutral-500">Taxes & fees</span>
            <span>{formatCurrency(toNumber(booking.taxes))}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-neutral-300 pt-2 text-base font-semibold">
          <span>Total</span>
          <span>{formatCurrency(toNumber(booking.total))}</span>
        </div>
        <div className="flex justify-between text-emerald-700">
          <span>Amount paid</span>
          <span>{formatCurrency(toNumber(booking.amountPaid))}</span>
        </div>
      </div>

      <div className="mt-10 border-t border-neutral-200 pt-6 text-xs text-neutral-500">
        <p>
          Thank you for choosing MiB Lane. {env.companyEmail} · {env.companyPhone}
        </p>
        <p className="mt-1">
          MiB Lane — TCP licensed & insured luxury ground transportation, San
          Francisco Bay Area.
        </p>
      </div>

      <div className="mt-8 print:hidden">
        <PrintButton />
      </div>
    </div>
  );
}
