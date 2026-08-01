import Link from "next/link";
import {
  CalendarClock,
  Clock,
  DollarSign,
  TrendingUp,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { formatCurrency, formatDateTime, toNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    revenueAgg,
    monthRevenueAgg,
    totalBookings,
    upcoming,
    recent,
    statusCounts,
    leadCount,
    pendingCount,
  ] = await Promise.all([
    prisma.booking.aggregate({
      _sum: { amountPaid: true },
      where: { status: { notIn: ["CANCELLED", "REFUNDED", "PENDING", "AWAITING_PAYMENT"] } },
    }),
    prisma.booking.aggregate({
      _sum: { amountPaid: true },
      where: {
        createdAt: { gte: startOfMonth },
        status: { notIn: ["CANCELLED", "REFUNDED", "PENDING", "AWAITING_PAYMENT"] },
      },
    }),
    prisma.booking.count(),
    prisma.booking.findMany({
      where: { pickupAt: { gte: now }, status: { in: ["CONFIRMED", "ASSIGNED", "DRIVER_EN_ROUTE"] } },
      orderBy: { pickupAt: "asc" },
      take: 6,
      include: { vehicle: true },
    }),
    prisma.booking.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { vehicle: true },
    }),
    prisma.booking.groupBy({ by: ["status"], _count: true }),
    prisma.contactLead.count({ where: { status: "NEW" } }),
    prisma.booking.count({ where: { status: "PENDING" } }),
  ]);

  const totalRevenue = toNumber(revenueAgg._sum.amountPaid);
  const monthRevenue = toNumber(monthRevenueAgg._sum.amountPaid);

  const stats = [
    { label: "Total Revenue", value: formatCurrency(totalRevenue), icon: DollarSign },
    { label: "This Month", value: formatCurrency(monthRevenue), icon: TrendingUp },
    { label: "Total Bookings", value: String(totalBookings), icon: CalendarClock },
    { label: "Pending Confirmation", value: String(pendingCount), icon: Clock },
    { label: "New Leads", value: String(leadCount), icon: Users },
  ];

  return (
    <>
      <PageHeader title="Dashboard" description="Revenue, bookings, and operations at a glance." />
      <div className="space-y-8 p-6">
        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {stats.map((s) => (
            <div key={s.label} className="rounded-xl border bg-card p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">{s.label}</span>
                <s.icon className="h-4 w-4 text-gold" />
              </div>
              <div className="mt-2 font-serif text-2xl font-semibold">{s.value}</div>
            </div>
          ))}
        </div>

        {/* Status breakdown */}
        <div className="rounded-xl border bg-card p-5">
          <h2 className="mb-4 text-sm font-medium">Bookings by Status</h2>
          <div className="flex flex-wrap gap-3">
            {statusCounts.map((s) => (
              <div key={s.status} className="flex items-center gap-2 rounded-lg border px-3 py-2">
                <StatusBadge status={s.status} />
                <span className="text-sm font-semibold">{s._count}</span>
              </div>
            ))}
            {statusCounts.length === 0 && (
              <p className="text-sm text-muted-foreground">No bookings yet.</p>
            )}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Upcoming rides */}
          <div className="rounded-xl border bg-card">
            <div className="flex items-center justify-between border-b p-5">
              <h2 className="text-sm font-medium">Upcoming Rides</h2>
              <Link href="/admin/bookings" className="text-xs text-gold hover:underline">View all</Link>
            </div>
            <div className="divide-y">
              {upcoming.length === 0 && (
                <p className="p-5 text-sm text-muted-foreground">No upcoming rides.</p>
              )}
              {upcoming.map((b) => (
                <Link key={b.id} href={`/admin/bookings/${b.id}`} className="flex items-center justify-between p-4 hover:bg-accent/50">
                  <div>
                    <div className="text-sm font-medium">{b.reference} · {b.customerName}</div>
                    <div className="text-xs text-muted-foreground">
                      {formatDateTime(b.pickupAt)} · {b.vehicle.name}
                    </div>
                  </div>
                  <StatusBadge status={b.status} />
                </Link>
              ))}
            </div>
          </div>

          {/* Recent bookings */}
          <div className="rounded-xl border bg-card">
            <div className="flex items-center justify-between border-b p-5">
              <h2 className="text-sm font-medium">Recent Bookings</h2>
              <Link href="/admin/bookings" className="text-xs text-gold hover:underline">View all</Link>
            </div>
            <div className="divide-y">
              {recent.length === 0 && (
                <p className="p-5 text-sm text-muted-foreground">No bookings yet.</p>
              )}
              {recent.map((b) => (
                <Link key={b.id} href={`/admin/bookings/${b.id}`} className="flex items-center justify-between p-4 hover:bg-accent/50">
                  <div>
                    <div className="text-sm font-medium">{b.reference} · {b.customerName}</div>
                    <div className="text-xs text-muted-foreground">
                      {formatDateTime(b.createdAt)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold">{formatCurrency(toNumber(b.total))}</div>
                    <StatusBadge status={b.status} />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
