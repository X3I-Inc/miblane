"use client";

import { useState, useTransition } from "react";
import { Pencil, Plus, X } from "lucide-react";
import { toggleVehicleActive, upsertVehicle } from "@/lib/actions/content";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";

export interface AdminVehicle {
  id: string;
  name: string;
  vehicleClass: string;
  description: string;
  imageUrl: string;
  passengers: number;
  luggage: number;
  amenities: string[];
  hourlyRate: number;
  minHours: number;
  baseFare: number;
  perMile: number;
  perMinute: number;
  classMultiplier: number;
  isActive: boolean;
  sortOrder: number;
}

const CLASSES = [
  "SEDAN",
  "SUV",
  "VAN",
  "SPRINTER",
  "EXECUTIVE_SPRINTER",
  "MINI_BUS",
  "MID_SIZE_BUS",
  "LARGE_BUS",
  "FULL_SIZE_BUS",
];

export function FleetManager({ vehicles }: { vehicles: AdminVehicle[] }) {
  const [editing, setEditing] = useState<AdminVehicle | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const submit = (formData: FormData) => {
    setError(null);
    start(async () => {
      try {
        await upsertVehicle(editing?.id ?? null, formData);
        setShowForm(false);
        setEditing(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to save vehicle");
      }
    });
  };

  const num = (name: string, label: string, def: number, step = "1") => (
    <div>
      <Label className="mb-1.5 block">{label}</Label>
      <Input type="number" step={step} name={name} defaultValue={def} />
    </div>
  );

  return (
    <div className="space-y-6">
      {!showForm && (
        <Button variant="gold" onClick={() => { setEditing(null); setShowForm(true); }}>
          <Plus className="h-4 w-4" /> Add Vehicle
        </Button>
      )}

      {showForm && (
        <form action={submit} className="space-y-4 rounded-xl border bg-card p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-medium">{editing ? "Edit Vehicle" : "New Vehicle"}</h3>
            <button type="button" onClick={() => setShowForm(false)}><X className="h-5 w-5 text-muted-foreground" /></button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2">
              <Label className="mb-1.5 block">Name</Label>
              <Input name="name" required defaultValue={editing?.name} />
            </div>
            <div>
              <Label className="mb-1.5 block">Class</Label>
              <select name="vehicleClass" defaultValue={editing?.vehicleClass ?? "SEDAN"} className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm">
                {CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <Label className="mb-1.5 block">Image URL</Label>
              <Input name="imageUrl" required defaultValue={editing?.imageUrl} />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <Label className="mb-1.5 block">Description</Label>
              <Textarea name="description" required defaultValue={editing?.description} />
            </div>
            {num("passengers", "Passengers", editing?.passengers ?? 3)}
            {num("luggage", "Luggage", editing?.luggage ?? 3)}
            {num("sortOrder", "Sort order", editing?.sortOrder ?? 0)}
            {num("hourlyRate", "Hourly rate", editing?.hourlyRate ?? 125, "0.01")}
            {num("minHours", "Min hours", editing?.minHours ?? 3)}
            {num("baseFare", "Base fare", editing?.baseFare ?? 75, "0.01")}
            {num("perMile", "Per mile", editing?.perMile ?? 4.25, "0.01")}
            {num("perMinute", "Per minute", editing?.perMinute ?? 0.6, "0.01")}
            {num("classMultiplier", "Class multiplier", editing?.classMultiplier ?? 1.2, "0.01")}
            <div className="sm:col-span-2 lg:col-span-3">
              <Label className="mb-1.5 block">Amenities (comma-separated)</Label>
              <Input name="amenities" defaultValue={editing?.amenities.join(", ")} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="isActive" defaultChecked={editing?.isActive ?? true} className="h-4 w-4 accent-[hsl(var(--gold))]" />
              Active (bookable)
            </label>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2">
            <Button type="submit" variant="gold" disabled={pending}>{pending ? "Saving…" : "Save Vehicle"}</Button>
            <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b bg-secondary/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Vehicle</th>
              <th className="px-4 py-3">Capacity</th>
              <th className="px-4 py-3">Rates</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {vehicles.map((v) => (
              <tr key={v.id}>
                <td className="px-4 py-3">
                  <div className="font-medium">{v.name}</div>
                  <div className="text-xs text-muted-foreground">{v.vehicleClass}</div>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{v.passengers} pax · {v.luggage} bags</td>
                <td className="px-4 py-3 text-muted-foreground">
                  {formatCurrency(v.hourlyRate)}/hr · {formatCurrency(v.baseFare)} base
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => start(() => toggleVehicleActive(v.id, !v.isActive))}>
                    <Badge variant={v.isActive ? "success" : "muted"}>{v.isActive ? "Active" : "Hidden"}</Badge>
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => { setEditing(v); setShowForm(true); }} className="rounded p-1.5 hover:bg-accent">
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
