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
import { useTranslation } from "@/lib/i18n/language-context";
import { formatCurrency } from "@/lib/utils";

const CLOSED = ["CANCELLED", "REFUNDED"];

interface Props {
  bookingId: string;
  status: string;
  driverId: string | null;
  adminNotes: string;
  /** Captured and not yet refunded — what Cancel or Deny would return. */
  refundable: number;
  drivers: { id: string; name: string }[];
}

export function BookingActions({
  bookingId,
  status,
  driverId,
  adminNotes,
  refundable,
  drivers,
}: Props) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [notes, setNotes] = useState(adminNotes);
  const { dict: t } = useTranslation();

  const run = (fn: () => Promise<unknown>, ok: string) => {
    setMsg(null);
    start(async () => {
      try {
        await fn();
        setMsg(ok);
      } catch (e) {
        setMsg(e instanceof Error ? e.message : t.bookingDetail.msgActionFailed);
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Pending confirmation — paid, awaiting admin review */}
      {status === "PENDING" && (
        <div className="space-y-3 rounded-lg border border-amber-300 bg-amber-50 p-4">
          <div className="text-sm font-medium text-amber-800">
            {t.bookingDetail.paymentReceivedTitle}
          </div>
          <p className="text-xs text-amber-700">
            {t.bookingDetail.paymentReceivedBody}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              className="h-auto min-h-10 flex-1 whitespace-normal bg-emerald-700 text-white hover:bg-emerald-800"
              disabled={pending}
              onClick={() =>
                run(() => confirmPendingBooking(bookingId), t.bookingDetail.msgBookingConfirmed)
              }
            >
              {t.bookingDetail.confirmBooking}
            </Button>
            <Button
              variant="outline"
              className="h-auto min-h-10 flex-1 whitespace-normal border-destructive/40 text-destructive hover:bg-destructive/10"
              disabled={pending}
              onClick={() => {
                if (!window.confirm(t.bookingDetail.denyConfirm(formatCurrency(refundable))))
                  return;
                const reason = window.prompt(t.bookingDetail.denyReasonPrompt) ?? "Denied by admin";
                run(
                  () => denyPendingBooking(bookingId, reason),
                  t.bookingDetail.msgBookingDenied,
                );
              }}
            >
              {t.bookingDetail.denyRefund}
            </Button>
          </div>
        </div>
      )}

      {/* Status */}
      <div>
        <Label className="mb-2 block">{t.bookingDetail.updateStatus}</Label>
        <div className="flex gap-2">
          {/* Keyed on the saved status so the select resets to it after any
              change (e.g. Confirm Booking); otherwise it keeps showing the old
              value and Save would quietly put the booking back. */}
          <select
            key={status}
            defaultValue={status}
            id="status-select"
            className="h-11 flex-1 rounded-md border border-input bg-background px-3 text-sm"
          >
            {/* Cancelled/Refunded are only set by Cancel or Deny, which refund. */}
            {Object.keys(BOOKING_STATUS_LABELS)
              .filter((k) => !CLOSED.includes(k) || k === status)
              .map((k) => (
                <option key={k} value={k} disabled={CLOSED.includes(k)}>
                  {(t.bookingStatus as Record<string, string>)[k]}
                </option>
              ))}
          </select>
          <Button
            disabled={pending}
            onClick={() => {
              const el = document.getElementById("status-select") as HTMLSelectElement;
              if (el.value === status) return; // nothing changed; don't re-save or re-email
              run(() => updateBookingStatus(bookingId, el.value), t.bookingDetail.msgStatusUpdated);
            }}
          >
            {t.common.save}
          </Button>
        </div>
      </div>

      {/* Driver */}
      <div>
        <Label className="mb-2 block">{t.bookingDetail.assignDriver}</Label>
        <div className="flex gap-2">
          <select
            key={driverId ?? ""}
            defaultValue={driverId ?? ""}
            id="driver-select"
            className="h-11 flex-1 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="">{t.bookingDetail.unassigned}</option>
            {drivers.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          <Button
            variant="outline"
            disabled={pending}
            onClick={() => {
              const el = document.getElementById("driver-select") as HTMLSelectElement;
              run(() => assignDriver(bookingId, el.value || null), t.bookingDetail.msgDriverUpdated);
            }}
          >
            {t.bookingDetail.assign}
          </Button>
        </div>
      </div>

      {/* Notes */}
      <div>
        <Label className="mb-2 block">{t.bookingDetail.internalNotes}</Label>
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
        <Button
          variant="outline"
          size="sm"
          className="mt-2"
          disabled={pending}
          onClick={() => run(() => updateBookingNotes(bookingId, notes), t.bookingDetail.msgNotesSaved)}
        >
          {t.bookingDetail.saveNotes}
        </Button>
      </div>

      {/* Danger zone */}
      <div className="space-y-4 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
        <div className="text-sm font-medium text-destructive">{t.bookingDetail.dangerZone}</div>

        {(!CLOSED.includes(status) || refundable > 0) && (
          <div>
            <Button
              variant="outline"
              className="w-full border-destructive/40 text-destructive hover:bg-destructive/10"
              disabled={pending}
              onClick={() => {
                const confirmMsg =
                  refundable > 0
                    ? t.bookingDetail.cancelConfirmWithRefund(formatCurrency(refundable))
                    : t.bookingDetail.cancelConfirmNoRefund;
                if (!window.confirm(confirmMsg)) return;
                const reason = window.prompt(t.bookingDetail.cancelReasonPrompt) ?? "Cancelled by admin";
                run(
                  () => cancelBooking(bookingId, reason),
                  refundable > 0 ? t.bookingDetail.msgBookingCancelledRefunded : t.bookingDetail.msgBookingCancelled,
                );
              }}
            >
              {t.bookingDetail.cancelBooking}
            </Button>
            {refundable > 0 && (
              <p className="mt-1.5 text-xs text-muted-foreground">
                {t.bookingDetail.autoRefundNote(formatCurrency(refundable))}
              </p>
            )}
          </div>
        )}
      </div>

      {pending && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> {t.common.working}
        </p>
      )}
      {msg && !pending && <p className="text-sm text-gold">{msg}</p>}
    </div>
  );
}
