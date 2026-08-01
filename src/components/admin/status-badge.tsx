import { Badge } from "@/components/ui/badge";
import { BOOKING_STATUS_LABELS } from "@/lib/constants";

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
  return (
    <Badge variant={VARIANT[status] ?? "muted"}>
      {BOOKING_STATUS_LABELS[status] ?? status}
    </Badge>
  );
}
