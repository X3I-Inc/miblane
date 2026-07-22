"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { createFaq, deleteFaq, toggleFaq } from "@/lib/actions/content";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

export interface AdminFaq {
  id: string;
  question: string;
  answer: string;
  category: string;
  isPublished: boolean;
}

export function FaqManager({ items }: { items: AdminFaq[] }) {
  const [pending, start] = useTransition();

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
      <form
        id="faq-form"
        action={(fd) => start(async () => { await createFaq(fd); (document.getElementById("faq-form") as HTMLFormElement)?.reset(); })}
        className="h-fit space-y-4 rounded-xl border bg-card p-6"
      >
        <h3 className="font-medium">Add FAQ</h3>
        <div><Label className="mb-1.5 block">Question</Label><Input name="question" required /></div>
        <div><Label className="mb-1.5 block">Answer</Label><Textarea name="answer" required /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><Label className="mb-1.5 block">Category</Label><Input name="category" defaultValue="General" /></div>
          <div><Label className="mb-1.5 block">Sort order</Label><Input type="number" name="sortOrder" defaultValue={0} /></div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="isPublished" defaultChecked className="h-4 w-4 accent-[hsl(var(--gold))]" /> Published
        </label>
        <Button type="submit" variant="gold" disabled={pending}>Add FAQ</Button>
      </form>

      <div className="space-y-3">
        {items.map((f) => (
          <div key={f.id} className="rounded-xl border bg-card p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="font-medium">{f.question}</div>
              <div className="flex shrink-0 items-center gap-2">
                <button onClick={() => start(() => toggleFaq(f.id, !f.isPublished))}>
                  <Badge variant={f.isPublished ? "success" : "muted"}>{f.isPublished ? "Live" : "Hidden"}</Badge>
                </button>
                <button onClick={() => { if (confirm("Delete?")) start(() => deleteFaq(f.id)); }} className="rounded p-1.5 hover:bg-destructive/10">
                  <Trash2 className="h-4 w-4 text-destructive" />
                </button>
              </div>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{f.answer}</p>
          </div>
        ))}
        {items.length === 0 && <p className="text-sm text-muted-foreground">No FAQs yet.</p>}
      </div>
    </div>
  );
}
