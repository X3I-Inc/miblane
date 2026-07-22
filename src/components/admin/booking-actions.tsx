"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import {
  assignDriver,
  cancelBooking,
  refundBooking,
  updateBookingNotes,
  updateBookingStatus,
} from "@/lib/actions/bookings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BOOKING_STATUS_LABELS } from "@/lib/constants";

interface Props {
  bookingId: string;
  status: string;
  driverId: string | null;
  adminNotes: string;
  total: number;
  amountPaid: number;
  drivers: { id: string; name: string }[];
}

export function BookingActions({
  bookingId,
  status,
  driverId,
  adminNotes,
  total,
  amountPaid,
  drivers,
}: Props) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [notes, setNotes] = useState(adminNotes);
  const [refundAmt, setRefundAmt] = useState(String(amountPaid.toFixed(2)));

  const run = (fn: () => Promise<unknown>, ok: string) => {
    setMsg(null);
    start(async () => {
      try {
        await fn();
        setMsg(ok);
      } catch (e) {
        setMsg(e instanceof Error ? e.message : "Action failed");
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Status */}
      <div>
        <Label className="mb-2 block">Update Status</Label>
        <div className="flex gap-2">
          <select
            defaultValue={status}
            id="status-select"
            className="h-11 flex-1 rounded-md border border-input bg-background px-3 text-sm"
          >
            {Object.entries(BOOKING_STATUS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <Button
            disabled={pending}
            onClick={() => {
              const el = document.getElementById("status-select") as HTMLSelectElement;
              run(() => updateBookingStatus(bookingId, el.value), "Status updated.");
            }}
          >
            Save
          </Button>
        </div>
      </div>

      {/* Driver */}
      <div>
        <Label className="mb-2 block">Assign Driver</Label>
        <div className="flex gap-2">
          <select
            defaultValue={driverId ?? ""}
            id="driver-select"
            className="h-11 flex-1 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="">— Unassigned —</option>
            {drivers.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          <Button
            variant="outline"
            disabled={pending}
            onClick={() => {
              const el = document.getElementById("driver-select") as HTMLSelectElement;
              run(() => assignDriver(bookingId, el.value || null), "Driver updated.");
            }}
          >
            Assign
          </Button>
        </div>
      </div>

      {/* Notes */}
      <div>
        <Label className="mb-2 block">Internal Notes</Label>
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
        <Button
          variant="outline"
          size="sm"
          className="mt-2"
          disabled={pending}
          onClick={() => run(() => updateBookingNotes(bookingId, notes), "Notes saved.")}
        >
          Save Notes
        </Button>
      </div>

      {/* Danger zone */}
      <div className="space-y-4 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
        <div className="text-sm font-medium text-destructive">Danger Zone</div>

        {amountPaid > 0 && status !== "REFUNDED" && (
          <div>
            <Label className="mb-1.5 block">Refund amount (USD)</Label>
            <div className="flex gap-2">
              <Input
                type="number"
                step="0.01"
                max={amountPaid}
                value={refundAmt}
                onChange={(e) => setRefundAmt(e.target.value)}
              />
              <Button
                variant="destructive"
                disabled={pending}
                onClick={() => {
                  const amt = parseFloat(refundAmt);
                  run(
                    () => refundBooking(bookingId, amt >= amountPaid ? undefined : amt),
                    "Refund issued.",
                  );
                }}
              >
                Refund
              </Button>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Max {total.toFixed(2)} · Paid {amountPaid.toFixed(2)}
            </p>
          </div>
        )}

        {status !== "CANCELLED" && status !== "REFUNDED" && (
          <Button
            variant="outline"
            className="w-full border-destructive/40 text-destructive hover:bg-destructive/10"
            disabled={pending}
            onClick={() => {
              const reason = window.prompt("Cancellation reason?") ?? "Cancelled by admin";
              run(() => cancelBooking(bookingId, reason), "Booking cancelled.");
            }}
          >
            Cancel Booking
          </Button>
        )}
      </div>

      {pending && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Working…
        </p>
      )}
      {msg && !pending && <p className="text-sm text-gold">{msg}</p>}
    </div>
  );
}
