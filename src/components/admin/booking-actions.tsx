"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import {
  assignDriver,
  cancelBooking,
  confirmPendingBooking,
  denyPendingBooking,
  updateBookingNotes,
  updateBookingStatus,
} from "@/lib/actions/bookings";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BOOKING_STATUS_LABELS } from "@/lib/constants";

interface Props {
  bookingId: string;
  status: string;
  driverId: string | null;
  adminNotes: string;
  amountPaid: number;
  drivers: { id: string; name: string }[];
}

export function BookingActions({
  bookingId,
  status,
  driverId,
  adminNotes,
  amountPaid,
  drivers,
}: Props) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [notes, setNotes] = useState(adminNotes);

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
      {/* Pending confirmation — paid, awaiting admin review */}
      {status === "PENDING" && (
        <div className="space-y-3 rounded-lg border border-amber-300 bg-amber-50 p-4">
          <div className="text-sm font-medium text-amber-800">
            Payment received — awaiting your confirmation
          </div>
          <p className="text-xs text-amber-700">
            The customer has been emailed a receipt and told their reservation
            is pending. Confirming or denying sends them a second email with
            the outcome.
          </p>
          <div className="flex gap-2">
            <Button
              className="flex-1 bg-emerald-700 text-white hover:bg-emerald-800"
              disabled={pending}
              onClick={() =>
                run(() => confirmPendingBooking(bookingId), "Booking confirmed.")
              }
            >
              Confirm Booking
            </Button>
            <Button
              variant="outline"
              className="flex-1 border-destructive/40 text-destructive hover:bg-destructive/10"
              disabled={pending}
              onClick={() => {
                if (!window.confirm(`Deny this booking and refund $${amountPaid.toFixed(2)}?`))
                  return;
                const reason = window.prompt("Reason for denial?") ?? "Denied by admin";
                run(
                  () => denyPendingBooking(bookingId, reason),
                  "Booking denied and refunded.",
                );
              }}
            >
              Deny &amp; Refund
            </Button>
          </div>
        </div>
      )}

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

        {status !== "CANCELLED" && status !== "REFUNDED" && (
          <div>
            <Button
              variant="outline"
              className="w-full border-destructive/40 text-destructive hover:bg-destructive/10"
              disabled={pending}
              onClick={() => {
                const confirmMsg =
                  amountPaid > 0
                    ? `Cancel this booking and refund the full $${amountPaid.toFixed(2)} paid?`
                    : "Cancel this booking?";
                if (!window.confirm(confirmMsg)) return;
                const reason = window.prompt("Cancellation reason?") ?? "Cancelled by admin";
                run(
                  () => cancelBooking(bookingId, reason),
                  amountPaid > 0 ? "Booking cancelled and refunded." : "Booking cancelled.",
                );
              }}
            >
              Cancel Booking
            </Button>
            {amountPaid > 0 && (
              <p className="mt-1.5 text-xs text-muted-foreground">
                Automatically refunds the ${amountPaid.toFixed(2)} paid.
              </p>
            )}
          </div>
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
