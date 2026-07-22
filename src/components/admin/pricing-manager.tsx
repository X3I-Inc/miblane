"use client";

import { useState, useTransition } from "react";
import { updatePricingRule } from "@/lib/actions/content";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export interface AdminRule {
  id: string;
  type: string;
  label: string;
  value: number;
  vehicleClass: string | null;
  isActive: boolean;
}

const HINT: Record<string, string> = {
  GRATUITY_PCT: "decimal (0.20 = 20%)",
  TAX_PCT: "decimal (0.08 = 8%)",
  PEAK_HOUR_MULTIPLIER: "multiplier (1.15 = +15%)",
  VEHICLE_MULTIPLIER: "multiplier",
};

function Row({ rule }: { rule: AdminRule }) {
  const [value, setValue] = useState(String(rule.value));
  const [active, setActive] = useState(rule.isActive);
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState(false);

  return (
    <tr>
      <td className="px-4 py-3">
        <div className="font-medium">{rule.label}</div>
        <div className="text-xs text-muted-foreground">
          {rule.type}
          {rule.vehicleClass ? ` · ${rule.vehicleClass}` : ""}
          {HINT[rule.type] ? ` · ${HINT[rule.type]}` : ""}
        </div>
      </td>
      <td className="px-4 py-3">
        <Input
          type="number"
          step="0.0001"
          value={value}
          onChange={(e) => { setValue(e.target.value); setSaved(false); }}
          className="h-9 w-32"
        />
      </td>
      <td className="px-4 py-3">
        <button
          onClick={() => { setActive(!active); setSaved(false); }}
          className="text-sm"
        >
          <Badge variant={active ? "success" : "muted"}>{active ? "Active" : "Off"}</Badge>
        </button>
      </td>
      <td className="px-4 py-3 text-right">
        <Button
          size="sm"
          disabled={pending}
          onClick={() =>
            start(async () => {
              await updatePricingRule(rule.id, parseFloat(value), active);
              setSaved(true);
            })
          }
        >
          {pending ? "Saving…" : saved ? "Saved ✓" : "Save"}
        </Button>
      </td>
    </tr>
  );
}

export function PricingManager({ rules }: { rules: AdminRule[] }) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <table className="w-full text-sm">
        <thead className="border-b bg-secondary/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            <th className="px-4 py-3">Rule</th>
            <th className="px-4 py-3">Value</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {rules.map((r) => <Row key={r.id} rule={r} />)}
        </tbody>
      </table>
    </div>
  );
}
