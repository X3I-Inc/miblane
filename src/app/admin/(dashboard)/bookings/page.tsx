import Link from "next/link";
import { Download, Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BOOKING_STATUS_LABELS } from "@/lib/constants";
import { formatCurrency, formatDateTime, toNumber } from "@/lib/utils";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const status = sp.status ?? "";
  const page = Math.max(1, Number(sp.page) || 1);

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
      { pickupAddress: { contains: q, mode: "insensitive" } },
    ];
  }

  const [bookings, total] = await Promise.all([
    prisma.booking.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { vehicle: true },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.booking.count({ where }),
  ]);

  const pages = Math.ceil(total / PAGE_SIZE);
  const exportParams = new URLSearchParams();
  if (q) exportParams.set("q", q);
  if (status) exportParams.set("status", status);

  return (
    <>
      <PageHeader
        title="Bookings"
        description={`${total} total reservation${total === 1 ? "" : "s"}`}
        action={
          <Button asChild variant="outline">
            <a href={`/admin/bookings/export?${exportParams.toString()}`}>
              <Download className="h-4 w-4" /> Export CSV
            </a>
          </Button>
        }
      />

      <div className="p-6">
        {/* Filters */}
        <form className="mb-5 flex flex-wrap items-center gap-3" method="get">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              name="q"
              defaultValue={q}
              placeholder="Search reference, name, email, phone, address…"
              className="pl-9"
            />
          </div>
          <select
            name="status"
            defaultValue={status}
            className="h-11 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="">All statuses</option>
            {Object.entries(BOOKING_STATUS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <Button type="submit">Filter</Button>
          {(q || status) && (
            <Button asChild variant="ghost">
              <Link href="/admin/bookings">Reset</Link>
            </Button>
          )}
        </form>

        {/* Table */}
        <div className="overflow-hidden rounded-xl border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b bg-secondary/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Pickup</th>
                  <th className="px-4 py-3">Vehicle</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-accent/40">
                    <td className="px-4 py-3">
                      <Link href={`/admin/bookings/${b.id}`} className="font-medium text-foreground hover:text-gold">
                        {b.reference}
                      </Link>
                      <div className="text-xs text-muted-foreground">
                        {formatDateTime(b.createdAt)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div>{b.customerName}</div>
                      <div className="text-xs text-muted-foreground">{b.customerEmail}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="max-w-[220px] truncate">{b.pickupAddress}</div>
                      <div className="text-xs text-muted-foreground">{formatDateTime(b.pickupAt)}</div>
                    </td>
                    <td className="px-4 py-3">{b.vehicle.name}</td>
                    <td className="px-4 py-3 text-right font-medium">
                      {formatCurrency(toNumber(b.total))}
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                  </tr>
                ))}
                {bookings.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                      No bookings found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination */}
        {pages > 1 && (
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Page {page} of {pages}</span>
            <div className="flex gap-2">
              {page > 1 && (
                <Button asChild variant="outline" size="sm">
                  <Link href={`/admin/bookings?${new URLSearchParams({ ...(q && { q }), ...(status && { status }), page: String(page - 1) })}`}>
                    Previous
                  </Link>
                </Button>
              )}
              {page < pages && (
                <Button asChild variant="outline" size="sm">
                  <Link href={`/admin/bookings?${new URLSearchParams({ ...(q && { q }), ...(status && { status }), page: String(page + 1) })}`}>
                    Next
                  </Link>
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
