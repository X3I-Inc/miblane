"use client";

import { useState, useTransition } from "react";
import { Pencil, Plus, X } from "lucide-react";
import { setDriverStatus, upsertDriver } from "@/lib/actions/drivers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import type { DriverStatus } from "@prisma/client";

export interface AdminDriver {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  licenseNo: string | null;
  status: string;
  notes: string | null;
}

const STATUS_VARIANT: Record<string, "success" | "muted" | "gold"> = {
  ACTIVE: "success",
  INACTIVE: "muted",
  ON_TRIP: "gold",
};

export function DriverManager({ drivers }: { drivers: AdminDriver[] }) {
  const [editing, setEditing] = useState<AdminDriver | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const submit = (formData: FormData) => {
    setError(null);
    start(async () => {
      try {
        await upsertDriver(editing?.id ?? null, formData);
        setShowForm(false);
        setEditing(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to save driver");
      }
    });
  };

  const cycleStatus = (current: string): DriverStatus => {
    const order: DriverStatus[] = ["ACTIVE", "ON_TRIP", "INACTIVE"];
    return order[(order.indexOf(current as DriverStatus) + 1) % order.length];
  };

  return (
    <div className="space-y-6">
      {!showForm && (
        <Button variant="gold" onClick={() => { setEditing(null); setShowForm(true); }}>
          <Plus className="h-4 w-4" /> Add Driver
        </Button>
      )}

      {showForm && (
        <form action={submit} className="space-y-4 rounded-xl border bg-card p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-medium">{editing ? "Edit Driver" : "New Driver"}</h3>
            <button type="button" onClick={() => setShowForm(false)}><X className="h-5 w-5 text-muted-foreground" /></button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label className="mb-1.5 block">Name</Label>
              <Input name="name" required defaultValue={editing?.name} />
            </div>
            <div>
              <Label className="mb-1.5 block">Phone</Label>
              <Input name="phone" type="tel" required defaultValue={editing?.phone} placeholder="(415) 555-0100" />
            </div>
            <div>
              <Label className="mb-1.5 block">Email</Label>
              <Input name="email" type="email" defaultValue={editing?.email ?? ""} />
            </div>
            <div>
              <Label className="mb-1.5 block">License number</Label>
              <Input name="licenseNo" defaultValue={editing?.licenseNo ?? ""} />
            </div>
            <div>
              <Label className="mb-1.5 block">Status</Label>
              <select name="status" defaultValue={editing?.status ?? "ACTIVE"} className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm">
                <option value="ACTIVE">Active</option>
                <option value="ON_TRIP">On Trip</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <Label className="mb-1.5 block">Notes</Label>
              <Textarea name="notes" defaultValue={editing?.notes ?? ""} />
            </div>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2">
            <Button type="submit" variant="gold" disabled={pending}>{pending ? "Saving…" : "Save Driver"}</Button>
            <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b bg-secondary/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Driver</th>
              <th className="px-4 py-3">Contact</th>
              <th className="px-4 py-3">License</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {drivers.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  No drivers yet — add one to start assigning rides.
                </td>
              </tr>
            )}
            {drivers.map((d) => (
              <tr key={d.id}>
                <td className="px-4 py-3 font-medium">{d.name}</td>
                <td className="px-4 py-3 text-muted-foreground">
                  <div>{d.phone}</div>
                  {d.email && <div className="text-xs">{d.email}</div>}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{d.licenseNo || "—"}</td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => start(() => setDriverStatus(d.id, cycleStatus(d.status)))}
                    title="Click to cycle status"
                  >
                    <Badge variant={STATUS_VARIANT[d.status] ?? "muted"}>
                      {d.status === "ON_TRIP" ? "On Trip" : d.status === "ACTIVE" ? "Active" : "Inactive"}
                    </Badge>
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => { setEditing(d); setShowForm(true); }} className="rounded p-1.5 hover:bg-accent">
                    <Pencil className="h-4 w-4 text-muted-foreground" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
