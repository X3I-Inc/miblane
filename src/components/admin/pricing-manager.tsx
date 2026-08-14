"use client";

import { useState, useTransition } from "react";
import { updatePricingRule } from "@/lib/actions/content";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useTranslation } from "@/lib/i18n/language-context";
import type { Dict } from "@/lib/i18n/dictionary";

export interface AdminRule {
  id: string;
  type: string;
  label: string;
  value: number;
  vehicleClass: string | null;
  isActive: boolean;
}

function hintFor(type: string, t: Dict): string | undefined {
  switch (type) {
    case "GRATUITY_PCT": return t.pricing.hintGratuity;
    case "TAX_PCT": return t.pricing.hintTax;
    case "PEAK_HOUR_MULTIPLIER": return t.pricing.hintPeak;
    case "VEHICLE_MULTIPLIER": return t.pricing.hintVehicle;
    default: return undefined;
  }
}

function Row({ rule }: { rule: AdminRule }) {
  const [value, setValue] = useState(String(rule.value));
  const [active, setActive] = useState(rule.isActive);
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState(false);
  const { dict: t } = useTranslation();
  const hint = hintFor(rule.type, t);

  return (
    <tr>
      <td className="px-4 py-3">
        <div className="font-medium">{rule.label}</div>
        <div className="text-xs text-muted-foreground">
          {rule.type}
          {rule.vehicleClass ? ` · ${rule.vehicleClass}` : ""}
          {hint ? ` · ${hint}` : ""}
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
          <Badge variant={active ? "success" : "muted"}>{active ? t.common.active : t.pricing.off}</Badge>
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
          {pending ? t.common.saving : saved ? t.common.saved : t.common.save}
        </Button>
      </td>
    </tr>
  );
}

export function PricingManager({ rules }: { rules: AdminRule[] }) {
  const { dict: t } = useTranslation();
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <table className="w-full text-sm">
        <thead className="border-b bg-secondary/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            <th className="px-4 py-3">{t.pricing.colRule}</th>
            <th className="px-4 py-3">{t.pricing.colValue}</th>
            <th className="px-4 py-3">{t.common.status}</th>
            <th className="px-4 py-3 text-right">{t.common.actions}</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {rules.map((r) => <Row key={r.id} rule={r} />)}
        </tbody>
      </table>
    </div>
  );
}
