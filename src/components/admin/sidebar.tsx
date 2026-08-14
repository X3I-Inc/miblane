"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  Car,
  DollarSign,
  IdCard,
  LayoutDashboard,
  MessageSquareQuote,
  HelpCircle,
  Inbox,
  LogOut,
  Menu,
  X,
  Ticket,
} from "lucide-react";
import { logoutAction } from "@/lib/actions/auth";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n/language-context";
import type { Dict } from "@/lib/i18n/dictionary";

function links(t: Dict) {
  return [
    { href: "/admin", label: t.nav.dashboard, icon: LayoutDashboard, exact: true },
    { href: "/admin/bookings", label: t.nav.bookings, icon: CalendarDays },
    { href: "/admin/fleet", label: t.nav.fleet, icon: Car },
    { href: "/admin/drivers", label: t.nav.drivers, icon: IdCard },
    { href: "/admin/pricing", label: t.nav.pricing, icon: DollarSign },
    { href: "/admin/events", label: t.nav.events, icon: Ticket },
    { href: "/admin/testimonials", label: t.nav.testimonials, icon: MessageSquareQuote },
    { href: "/admin/faqs", label: t.nav.faqs, icon: HelpCircle },
    { href: "/admin/leads", label: t.nav.leads, icon: Inbox },
  ];
}

function LanguageSwitcher() {
  const { lang, setLang, dict } = useTranslation();
  return (
    <div className="mb-3 px-3">
      <div className="mb-1.5 text-[10px] uppercase tracking-wide text-muted-foreground">
        {dict.common.language}
      </div>
      <div className="flex gap-1">
        {(["en", "tr"] as const).map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => setLang(l)}
            className={cn(
              "flex-1 rounded-md border px-2 py-1.5 text-xs font-semibold uppercase transition-colors",
              lang === l
                ? "border-primary bg-primary text-primary-foreground"
                : "border-input text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}

function NavLinks({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  const { dict } = useTranslation();
  return (
    <>
      {links(dict).map((l) => {
        const active = l.exact
          ? pathname === l.href
          : pathname.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            <l.icon className="h-4 w-4" />
            {l.label}
          </Link>
        );
      })}
    </>
  );
}

export function AdminSidebar({ name }: { name: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { dict } = useTranslation();

  return (
    <>
      {/* Mobile/tablet top bar — the sidebar below is desktop-only */}
      <div className="flex items-center justify-between border-b bg-card p-4 lg:hidden">
        <div>
          <div className="text-base font-semibold tracking-[0.3em]">MiB LANE</div>
          <div className="text-[10px] uppercase tracking-luxe text-gold">Admin</div>
        </div>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle menu"
          className="-m-2.5 p-2.5 text-foreground"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-b bg-card lg:hidden">
          <nav className="flex flex-col gap-1 p-4">
            <NavLinks pathname={pathname} onNavigate={() => setOpen(false)} />
          </nav>
          <div className="border-t p-4">
            <LanguageSwitcher />
            <div className="mb-3 px-3 text-xs text-muted-foreground">
              {dict.common.signedInAs}
              <div className="truncate font-medium text-foreground">{name}</div>
            </div>
            <form action={logoutAction}>
              <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground">
                <LogOut className="h-4 w-4" /> {dict.common.signOut}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r bg-card lg:flex">
        <div className="border-b p-6">
          <div className="text-lg font-semibold tracking-[0.3em]">MiB LANE</div>
          <div className="text-xs uppercase tracking-luxe text-gold">Admin</div>
        </div>
        <nav className="flex-1 space-y-1 p-4">
          <NavLinks pathname={pathname} />
        </nav>
        <div className="border-t p-4">
          <LanguageSwitcher />
          <div className="mb-3 px-3 text-xs text-muted-foreground">
            {dict.common.signedInAs}
            <div className="truncate font-medium text-foreground">{name}</div>
          </div>
          <form action={logoutAction}>
            <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground">
              <LogOut className="h-4 w-4" /> {dict.common.signOut}
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
