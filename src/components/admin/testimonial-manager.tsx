"use client";

import { useTransition } from "react";
import { Star, Trash2 } from "lucide-react";
import {
  createTestimonial,
  deleteTestimonial,
  toggleTestimonial,
} from "@/lib/actions/content";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useTranslation } from "@/lib/i18n/language-context";

export interface AdminTestimonial {
  id: string;
  author: string;
  role: string | null;
  company: string | null;
  quote: string;
  rating: number;
  isPublished: boolean;
}

export function TestimonialManager({ items }: { items: AdminTestimonial[] }) {
  const [pending, start] = useTransition();
  const { dict } = useTranslation();

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
      <form
        action={(fd) => start(async () => { await createTestimonial(fd); (document.getElementById("t-form") as HTMLFormElement)?.reset(); })}
        id="t-form"
        className="h-fit space-y-4 rounded-xl border bg-card p-6"
      >
        <h3 className="font-medium">{dict.testimonials.addTestimonial}</h3>
        <div><Label className="mb-1.5 block">{dict.testimonials.author}</Label><Input name="author" required /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><Label className="mb-1.5 block">{dict.testimonials.role}</Label><Input name="role" /></div>
          <div><Label className="mb-1.5 block">{dict.testimonials.company}</Label><Input name="company" /></div>
        </div>
        <div><Label className="mb-1.5 block">{dict.testimonials.quote}</Label><Textarea name="quote" required /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><Label className="mb-1.5 block">{dict.testimonials.rating}</Label><Input type="number" name="rating" min={1} max={5} defaultValue={5} /></div>
          <div><Label className="mb-1.5 block">{dict.testimonials.sortOrder}</Label><Input type="number" name="sortOrder" defaultValue={0} /></div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="isPublished" defaultChecked className="h-4 w-4 accent-[hsl(var(--gold))]" /> {dict.testimonials.published}
        </label>
        <Button type="submit" variant="gold" disabled={pending}>{dict.testimonials.addTestimonial}</Button>
      </form>

      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.id} className="rounded-xl border bg-card p-5">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex gap-0.5">
                  {Array.from({ length: item.rating }).map((_, i) => <Star key={i} className="h-3.5 w-3.5 fill-gold text-gold" />)}
                </div>
                <div className="mt-1 font-medium">{item.author}</div>
                <div className="text-xs text-muted-foreground">{[item.role, item.company].filter(Boolean).join(", ")}</div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => start(() => toggleTestimonial(item.id, !item.isPublished))}>
                  <Badge variant={item.isPublished ? "success" : "muted"}>{item.isPublished ? dict.common.live : dict.common.hidden}</Badge>
                </button>
                <button onClick={() => { if (confirm(dict.testimonials.deleteConfirm)) start(() => deleteTestimonial(item.id)); }} className="rounded p-1.5 hover:bg-destructive/10">
                  <Trash2 className="h-4 w-4 text-destructive" />
                </button>
              </div>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">“{item.quote}”</p>
          </div>
        ))}
        {items.length === 0 && <p className="text-sm text-muted-foreground">{dict.testimonials.noTestimonials}</p>}
      </div>
    </div>
  );
}
