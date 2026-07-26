"use client";

import { useActionState, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { submitContact, type ContactState } from "@/lib/actions/contact";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { COUNTRY_CODES } from "@/lib/constants";

export function ContactForm() {
  const [state, action, pending] = useActionState<ContactState, FormData>(
    submitContact,
    {},
  );
  const [phoneCountry, setPhoneCountry] = useState("US");
  const selectedCountry =
    COUNTRY_CODES.find((c) => c.iso === phoneCountry) ?? COUNTRY_CODES[0];

  if (state.ok) {
    return (
      <div className="rounded-xl border bg-card p-10 text-center">
        <CheckCircle2 className="mx-auto mb-4 h-12 w-12 text-emerald-600" />
        <h3 className="font-serif text-xl font-semibold">Message received</h3>
        <p className="mt-2 text-muted-foreground">
          Thank you for reaching out. Our team will respond within a few hours.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4 rounded-xl border bg-card p-6 sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="name" className="mb-1.5 block">Name *</Label>
          <Input id="name" name="name" required />
        </div>
        <div>
          <Label htmlFor="email" className="mb-1.5 block">Email *</Label>
          <Input id="email" name="email" type="email" required />
        </div>
        <div>
          <Label htmlFor="phone" className="mb-1.5 block">Phone</Label>
          <div className="flex gap-2">
            <input type="hidden" name="phoneCountry" value={phoneCountry} />
            <Select value={phoneCountry} onValueChange={setPhoneCountry}>
              <SelectTrigger className="h-10 w-[104px] shrink-0">
                <SelectValue>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className={`fi fi-${selectedCountry.iso.toLowerCase()} rounded-[2px]`}
                    />
                    {selectedCountry.dial}
                  </span>
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {COUNTRY_CODES.map((c) => (
                  <SelectItem key={c.iso} value={c.iso}>
                    <span className="inline-flex items-center gap-2">
                      <span className={`fi fi-${c.iso.toLowerCase()} rounded-[2px]`} />
                      {c.name} ({c.dial})
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input id="phone" name="phone" type="tel" className="flex-1" />
          </div>
        </div>
        <div>
          <Label htmlFor="company" className="mb-1.5 block">Company</Label>
          <Input id="company" name="company" />
        </div>
      </div>
      <div>
        <Label htmlFor="subject" className="mb-1.5 block">Subject</Label>
        <Input id="subject" name="subject" placeholder="Airport transfer, corporate account, event…" />
      </div>
      <div>
        <Label htmlFor="message" className="mb-1.5 block">Message *</Label>
        <Textarea id="message" name="message" required rows={5} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="isCorporate" className="h-4 w-4 accent-[hsl(var(--gold))]" />
        This is a corporate / business account inquiry
      </label>
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" variant="gold" size="lg" className="w-full" disabled={pending}>
        {pending ? "Sending…" : "Send Message"}
      </Button>
    </form>
  );
}
