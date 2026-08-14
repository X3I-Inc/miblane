"use client";

import { useState, useTransition } from "react";
import { Pencil, Plus, Star, Trash2, X } from "lucide-react";
import {
  createEvent,
  deleteEvent,
  setEventStatus,
  toggleEventHighlight,
  updateEvent,
} from "@/lib/actions/events";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n/language-context";

export interface AdminEvent {
  id: string;
  name: string;
  description: string;
  venue: string;
  city: string;
  imageUrl: string | null;
  category: string;
  startDate: string;
  endDate: string;
  surcharge: number;
  status: string;
  isHighlighted: boolean;
}

function toLocal(iso: string) {
  const d = new Date(iso);
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 16);
}

export function EventManager({ events }: { events: AdminEvent[] }) {
  const [editing, setEditing] = useState<AdminEvent | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const { dict: t } = useTranslation();

  const openNew = () => {
    setEditing(null);
    setShowForm(true);
    setError(null);
  };
  const openEdit = (e: AdminEvent) => {
    setEditing(e);
    setShowForm(true);
    setError(null);
  };

  const submit = (formData: FormData) => {
    setError(null);
    start(async () => {
      try {
        if (editing) await updateEvent(editing.id, formData);
        else await createEvent(formData);
        setShowForm(false);
        setEditing(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : t.events.saveError);
      }
    });
  };

  return (
    <div className="space-y-6">
      {!showForm && (
        <Button variant="gold" onClick={openNew}>
          <Plus className="h-4 w-4" /> {t.events.addEvent}
        </Button>
      )}

      {showForm && (
        <form
          action={submit}
          className="space-y-4 rounded-xl border bg-card p-6"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-medium">{editing ? t.events.editEvent : t.events.newEvent}</h3>
            <button type="button" onClick={() => setShowForm(false)}>
              <X className="h-5 w-5 text-muted-foreground" />
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label className="mb-1.5 block">{t.events.name}</Label>
              <Input name="name" required defaultValue={editing?.name} />
            </div>
            <div>
              <Label className="mb-1.5 block">{t.events.category}</Label>
              <Input name="category" defaultValue={editing?.category ?? "General"} />
            </div>
            <div>
              <Label className="mb-1.5 block">{t.events.venue}</Label>
              <Input name="venue" required defaultValue={editing?.venue} />
            </div>
            <div>
              <Label className="mb-1.5 block">{t.events.city}</Label>
              <Input name="city" required defaultValue={editing?.city} />
            </div>
            <div>
              <Label className="mb-1.5 block">{t.events.start}</Label>
              <Input type="datetime-local" name="startDate" required defaultValue={editing ? toLocal(editing.startDate) : ""} />
            </div>
            <div>
              <Label className="mb-1.5 block">{t.events.end}</Label>
              <Input type="datetime-local" name="endDate" required defaultValue={editing ? toLocal(editing.endDate) : ""} />
            </div>
            <div>
              <Label className="mb-1.5 block">{t.events.surcharge}</Label>
              <Input type="number" step="0.01" name="surcharge" defaultValue={editing?.surcharge ?? 0} />
            </div>
            <div>
              <Label className="mb-1.5 block">{t.events.status}</Label>
              <select name="status" defaultValue={editing?.status ?? "PUBLISHED"} className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm">
                <option value="PUBLISHED">{t.events.published}</option>
                <option value="DRAFT">{t.events.draft}</option>
                <option value="ARCHIVED">{t.events.archived}</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <Label className="mb-1.5 block">{t.events.imageUrl}</Label>
              <Input name="imageUrl" defaultValue={editing?.imageUrl ?? ""} placeholder="https://…" />
            </div>
            <div className="sm:col-span-2">
              <Label className="mb-1.5 block">{t.events.description2}</Label>
              <Textarea name="description" required defaultValue={editing?.description} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="isHighlighted" defaultChecked={editing?.isHighlighted} className="h-4 w-4 accent-[hsl(var(--gold))]" />
              {t.events.highlight}
            </label>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2">
            <Button type="submit" variant="gold" disabled={pending}>
              {pending ? t.common.saving : editing ? t.events.updateEvent : t.events.createEvent}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>
              {t.common.cancel}
            </Button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b bg-secondary/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3">{t.events.colEvent}</th>
              <th className="px-4 py-3">{t.events.colDates}</th>
              <th className="px-4 py-3">{t.events.colSurcharge}</th>
              <th className="px-4 py-3">{t.common.status}</th>
              <th className="px-4 py-3 text-right">{t.common.actions}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {events.map((e) => (
              <tr key={e.id}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2 font-medium">
                    {e.isHighlighted && <Star className="h-3.5 w-3.5 fill-gold text-gold" />}
                    {e.name}
                  </div>
                  <div className="text-xs text-muted-foreground">{e.venue} · {e.city}</div>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {formatDate(e.startDate)} – {formatDate(e.endDate)}
                </td>
                <td className="px-4 py-3">${e.surcharge.toFixed(2)}</td>
                <td className="px-4 py-3">
                  <Badge variant={e.status === "PUBLISHED" ? "success" : e.status === "ARCHIVED" ? "muted" : "warning"}>
                    {e.status === "PUBLISHED" ? t.events.published : e.status === "ARCHIVED" ? t.events.archived : t.events.draft}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <button title="Highlight" onClick={() => start(() => toggleEventHighlight(e.id, !e.isHighlighted))} className="rounded p-1.5 hover:bg-accent">
                      <Star className={`h-4 w-4 ${e.isHighlighted ? "fill-gold text-gold" : "text-muted-foreground"}`} />
                    </button>
                    <button title="Edit" onClick={() => openEdit(e)} className="rounded p-1.5 hover:bg-accent">
                      <Pencil className="h-4 w-4 text-muted-foreground" />
                    </button>
                    {e.status !== "ARCHIVED" ? (
                      <button title="Archive" onClick={() => start(() => setEventStatus(e.id, "ARCHIVED"))} className="rounded px-2 py-1 text-xs text-muted-foreground hover:bg-accent">
                        {t.events.archive}
                      </button>
                    ) : (
                      <button title="Publish" onClick={() => start(() => setEventStatus(e.id, "PUBLISHED"))} className="rounded px-2 py-1 text-xs text-muted-foreground hover:bg-accent">
                        {t.events.publish}
                      </button>
                    )}
                    <button title="Delete" onClick={() => { if (confirm(t.events.deleteConfirm)) start(() => deleteEvent(e.id)); }} className="rounded p-1.5 hover:bg-destructive/10">
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {events.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">{t.events.noEvents}</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
