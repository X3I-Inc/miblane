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
import { useTranslation } from "@/lib/i18n/language-context";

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
  const { dict: t } = useTranslation();

  const submit = (formData: FormData) => {
    setError(null);
    start(async () => {
      try {
        await upsertVehicle(editing?.id ?? null, formData);
        setShowForm(false);
        setEditing(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : t.fleet.saveError);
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
          <Plus className="h-4 w-4" /> {t.fleet.addVehicle}
        </Button>
      )}

      {showForm && (
        <form action={submit} className="space-y-4 rounded-xl border bg-card p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-medium">{editing ? t.fleet.editVehicle : t.fleet.newVehicle}</h3>
            <button type="button" onClick={() => setShowForm(false)}><X className="h-5 w-5 text-muted-foreground" /></button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2">
              <Label className="mb-1.5 block">{t.fleet.name}</Label>
              <Input name="name" required defaultValue={editing?.name} />
            </div>
            <div>
              <Label className="mb-1.5 block">{t.fleet.class}</Label>
              <select name="vehicleClass" defaultValue={editing?.vehicleClass ?? "SEDAN"} className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm">
                {CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <Label className="mb-1.5 block">{t.fleet.imageUrl}</Label>
              <Input name="imageUrl" required defaultValue={editing?.imageUrl} />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <Label className="mb-1.5 block">{t.fleet.description2}</Label>
              <Textarea name="description" required defaultValue={editing?.description} />
            </div>
            {num("passengers", t.fleet.passengers, editing?.passengers ?? 3)}
            {num("luggage", t.fleet.luggage, editing?.luggage ?? 3)}
            {num("sortOrder", t.fleet.sortOrder, editing?.sortOrder ?? 0)}
            {num("hourlyRate", t.fleet.hourlyRate, editing?.hourlyRate ?? 125, "0.01")}
            {num("minHours", t.fleet.minHours, editing?.minHours ?? 3)}
            {num("baseFare", t.fleet.baseFare, editing?.baseFare ?? 75, "0.01")}
            {num("perMile", t.fleet.perMile, editing?.perMile ?? 4.25, "0.01")}
            {num("perMinute", t.fleet.perMinute, editing?.perMinute ?? 0.6, "0.01")}
            {num("classMultiplier", t.fleet.classMultiplier, editing?.classMultiplier ?? 1.2, "0.01")}
            <div className="sm:col-span-2 lg:col-span-3">
              <Label className="mb-1.5 block">{t.fleet.amenities}</Label>
              <Input name="amenities" defaultValue={editing?.amenities.join(", ")} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="isActive" defaultChecked={editing?.isActive ?? true} className="h-4 w-4 accent-[hsl(var(--gold))]" />
              {t.fleet.activeBookable}
            </label>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2">
            <Button type="submit" variant="gold" disabled={pending}>{pending ? t.common.saving : t.fleet.saveVehicle}</Button>
            <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>{t.common.cancel}</Button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b bg-secondary/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3">{t.fleet.colVehicle}</th>
              <th className="px-4 py-3">{t.fleet.colCapacity}</th>
              <th className="px-4 py-3">{t.fleet.colRates}</th>
              <th className="px-4 py-3">{t.common.status}</th>
              <th className="px-4 py-3 text-right">{t.common.actions}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {vehicles.map((v) => (
              <tr key={v.id}>
                <td className="px-4 py-3">
                  <div className="font-medium">{v.name}</div>
                  <div className="text-xs text-muted-foreground">{v.vehicleClass}</div>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{t.fleet.paxBags(v.passengers, v.luggage)}</td>
                <td className="px-4 py-3 text-muted-foreground">
                  {formatCurrency(v.hourlyRate)}{t.fleet.perHr} · {formatCurrency(v.baseFare)} {t.fleet.baseSuffix}
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => start(() => toggleVehicleActive(v.id, !v.isActive))}>
                    <Badge variant={v.isActive ? "success" : "muted"}>{v.isActive ? t.common.active : t.common.hidden}</Badge>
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
