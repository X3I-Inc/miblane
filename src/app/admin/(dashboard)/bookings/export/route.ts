import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { toNumber, formatDateTime } from "@/lib/utils";
import { getTripTimeZones } from "@/lib/trip-time";
import { BOOKING_STATUS_LABELS } from "@/lib/constants";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

function csvCell(v: unknown): string {
  let s = v == null ? "" : String(v);
  // Spreadsheets run cells starting with these as formulas. Plain phone
  // numbers and negative amounts are left alone.
  if (/^\s*[=+\-@]|^[\t\r]/.test(s) && !/^(\+[\d\s().-]+((x|ext\.?)\s*\d+)?|-\d+(\.\d+)?)$/i.test(s)) {
    s = `'${s}`;
  }
  return /[",;\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return new Response("Unauthorized", { status: 401 });

  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim() ?? "";
  const status = url.searchParams.get("status") ?? "";

  const where: Prisma.BookingWhereInput = {};
  if (status && status in BOOKING_STATUS_LABELS) {
    where.status = status as Prisma.BookingWhereInput["status"];
  }
  if (q) {
    where.OR = [
      { reference: { contains: q, mode: "insensitive" } },
      { customerName: { contains: q, mode: "insensitive" } },
      { customerEmail: { contains: q, mode: "insensitive" } },
      { customerPhone: { contains: q, mode: "insensitive" } },
    ];
  }

  const bookings = await prisma.booking.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { vehicle: true, driver: true },
  });

  const headers = [
    "Reference", "Status", "Type", "Created", "Pickup Time",
    "Customer", "Email", "Phone", "Pickup", "Dropoff",
    "Vehicle", "Driver", "Passengers", "Luggage",
    "Subtotal", "Gratuity", "Taxes", "Total", "Paid", "Flight",
    // "Pickup Time" and "Return Time" are local to each location.
    "Pickup Time (San Francisco)", "Return Time", "Return Time (San Francisco)",
  ];

  const rows = bookings.map((b) => {
    const zones = getTripTimeZones(b.quoteBreakdown);
    const returnAt = b.isRoundTrip ? b.returnAt : null;
    return [
      b.reference,
      BOOKING_STATUS_LABELS[b.status] ?? b.status,
      b.type,
      formatDateTime(b.createdAt),
      formatDateTime(b.pickupAt, zones.pickup),
      b.customerName,
      b.customerEmail,
      b.customerPhone,
      b.pickupAddress,
      b.dropoffAddress ?? "",
      b.vehicle.name,
      b.driver?.name ?? "",
      b.passengers,
      b.luggage,
      toNumber(b.subtotal).toFixed(2),
      toNumber(b.gratuity).toFixed(2),
      toNumber(b.taxes).toFixed(2),
      toNumber(b.total).toFixed(2),
      toNumber(b.amountPaid).toFixed(2),
      b.flightNumber ?? "",
      formatDateTime(b.pickupAt),
      returnAt ? formatDateTime(returnAt, zones.dropoff) : "",
      returnAt ? formatDateTime(returnAt) : "",
    ].map(csvCell).join(",");
  });

  const csv = [headers.join(","), ...rows].join("\n");
  const filename = `miblane-bookings-${new Date().toISOString().slice(0, 10)}.csv`;

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
