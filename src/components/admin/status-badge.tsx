"use client";

import { Badge } from "@/components/ui/badge";
import { useTranslation } from "@/lib/i18n/language-context";

const VARIANT: Record<string, "default" | "success" | "warning" | "destructive" | "muted" | "gold"> = {
  PENDING: "warning",
  AWAITING_PAYMENT: "warning",
  CONFIRMED: "success",
  ASSIGNED: "gold",
  DRIVER_EN_ROUTE: "gold",
  PASSENGER_ON_BOARD: "gold",
  COMPLETED: "default",
  CANCELLED: "destructive",
  REFUNDED: "destructive",
};

export function StatusBadge({ status }: { status: string }) {
  const { dict } = useTranslation();
  const label = (dict.bookingStatus as Record<string, string>)[status] ?? status;
  return (
    <Badge variant={VARIANT[status] ?? "muted"}>
      {label}
    </Badge>
  );
}
