"use client";

import { useTransition } from "react";
import { updateLeadStatus } from "@/lib/actions/content";

const STATUSES = ["NEW", "CONTACTED", "QUALIFIED", "CONVERTED", "CLOSED"];

export function LeadStatusSelect({ id, status }: { id: string; status: string }) {
  const [pending, start] = useTransition();
  return (
    <select
      defaultValue={status}
      disabled={pending}
      onChange={(e) => start(() => updateLeadStatus(id, e.target.value))}
      className="h-9 rounded-md border border-input bg-background px-2 text-sm"
    >
      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
    </select>
  );
}
