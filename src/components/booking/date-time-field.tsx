"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

/** Parse a yyyy-mm-dd string as a local date (not UTC) — avoids the
 * off-by-one-day bug you get from `new Date("2026-08-01")`. */
function parseLocalDate(v: string): Date | null {
  if (!v) return null;
  const [y, m, d] = v.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}
function toDateValue(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];
const MONTH_FMT = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
const DATE_DISPLAY_FMT = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" });

/** Generic anchored popover — closes on outside click or Escape. The panel
 * is portaled to <body>, so "outside" must exclude both the trigger wrapper
 * and the portaled panel itself. */
function usePopover() {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (wrapRef.current?.contains(target)) return;
      if (panelRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return { open, setOpen, wrapRef, panelRef };
}

function FieldShell({
  label,
  icon: Icon,
  display,
  placeholder,
  open,
  onToggle,
  wrapRef,
  panelRef,
  children,
}: {
  label: string;
  icon: typeof CalendarDays;
  display: string;
  placeholder: string;
  open: boolean;
  onToggle: () => void;
  wrapRef: React.RefObject<HTMLDivElement | null>;
  panelRef: React.RefObject<HTMLDivElement | null>;
  children: React.ReactNode;
}) {
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  // The panel is portaled to <body> and positioned with fixed coordinates so
  // it can't be clipped by an ancestor's overflow-hidden (e.g. the hero
  // section), and so it can flip above the trigger when there isn't enough
  // room below the viewport.
  useEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    const reposition = () => {
      const wrap = wrapRef.current;
      const panel = panelRef.current;
      if (!wrap) return;
      const margin = 8;
      const rect = wrap.getBoundingClientRect();
      const panelWidth = panel?.offsetWidth ?? rect.width;
      const panelHeight = panel?.offsetHeight ?? 0;

      let left = rect.left;
      if (left + panelWidth > window.innerWidth - margin) {
        left = window.innerWidth - margin - panelWidth;
      }
      if (left < margin) left = margin;

      let top = rect.bottom + 6;
      if (panelHeight && top + panelHeight > window.innerHeight - margin) {
        const above = rect.top - 6 - panelHeight;
        top = above >= margin ? above : Math.max(margin, window.innerHeight - margin - panelHeight);
      }

      setPos({ top, left });
    };
    // Runs after commit, when both the trigger and the (already-mounted)
    // portaled panel are in the DOM, so no rAF/paint wait is needed here.
    reposition();
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, true);
    return () => {
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition, true);
    };
  }, [open, wrapRef, panelRef]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={onToggle}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-xl bg-secondary/70 px-3.5 py-2.5 text-left transition-colors",
          open && "ring-2 ring-gold/60",
        )}
      >
        <Icon className="h-4 w-4 shrink-0 text-gold" />
        <span className="min-w-0 flex-1">
          <span className="block text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            {label}
          </span>
          <span className={cn("block truncate text-sm font-semibold", !display && "text-muted-foreground/70 font-medium")}>
            {display || placeholder}
          </span>
        </span>
      </button>
      {open && mounted &&
        createPortal(
          <div
            ref={panelRef}
            style={{
              position: "fixed",
              top: pos?.top ?? -9999,
              left: pos?.left ?? -9999,
              visibility: pos ? "visible" : "hidden",
            }}
            className="z-50 rounded-xl border bg-card p-3 shadow-xl"
          >
            {children}
          </div>,
          document.body,
        )}
    </div>
  );
}

export function DateField({
  label = "Pickup date",
  value,
  onChange,
  min,
  today,
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  min?: string;
  /** yyyy-mm-dd at the trip's location, which can differ from the browser's. */
  today: string;
}) {
  const { open, setOpen, wrapRef, panelRef } = usePopover();
  const selected = parseLocalDate(value);
  const minDate = parseLocalDate(min ?? "");
  const [viewDate, setViewDate] = useState(() => selected ?? minDate ?? new Date());

  useEffect(() => {
    if (open) setViewDate(selected ?? minDate ?? new Date());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const todayDate = parseLocalDate(today) ?? new Date();
  const firstOfMonth = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
  const startOffset = firstOfMonth.getDay();
  const daysInMonth = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate();

  const cells: (Date | null)[] = [
    ...Array(startOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(viewDate.getFullYear(), viewDate.getMonth(), i + 1)),
  ];

  return (
    <FieldShell
      label={label}
      icon={CalendarDays}
      display={selected ? DATE_DISPLAY_FMT.format(selected) : ""}
      placeholder="Select date"
      open={open}
      onToggle={() => setOpen((o) => !o)}
      wrapRef={wrapRef}
      panelRef={panelRef}
    >
      <div className="w-[260px]">
        <div className="flex items-center justify-between px-1 pb-2">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => setViewDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
            className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-sm font-semibold">{MONTH_FMT.format(viewDate)}</span>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => setViewDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
            className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-y-1 text-center">
          {WEEKDAYS.map((w, i) => (
            <span key={i} className="text-[10px] font-medium text-muted-foreground">
              {w}
            </span>
          ))}
          {cells.map((d, i) => {
            if (!d) return <span key={i} />;
            const disabled = !!minDate && d < minDate && !sameDay(d, minDate);
            const isSelected = selected && sameDay(d, selected);
            const isToday = sameDay(d, todayDate);
            return (
              <button
                key={i}
                type="button"
                disabled={disabled}
                onClick={() => {
                  onChange(toDateValue(d));
                  setOpen(false);
                }}
                className={cn(
                  "mx-auto flex h-8 w-8 items-center justify-center rounded-full text-sm transition-colors",
                  disabled && "cursor-not-allowed text-muted-foreground/30",
                  !disabled && !isSelected && "hover:bg-secondary",
                  isSelected && "bg-gold font-semibold text-gold-foreground",
                  !isSelected && isToday && !disabled && "font-semibold text-gold",
                )}
              >
                {d.getDate()}
              </button>
            );
          })}
        </div>
      </div>
    </FieldShell>
  );
}

const TIME_OPTIONS = Array.from({ length: 24 * 4 }, (_, i) => {
  const h = Math.floor(i / 4);
  const m = (i % 4) * 15;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
});
function formatTime(v: string) {
  const [h, m] = v.split(":").map(Number);
  const period = h < 12 ? "AM" : "PM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

export function TimeField({
  label = "Pickup time",
  value,
  onChange,
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const { open, setOpen, wrapRef, panelRef } = usePopover();
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector<HTMLElement>('[data-selected="true"]');
    el?.scrollIntoView({ block: "center" });
  }, [open]);

  return (
    <FieldShell
      label={label}
      icon={Clock}
      display={value ? formatTime(value) : ""}
      placeholder="Select time"
      open={open}
      onToggle={() => setOpen((o) => !o)}
      wrapRef={wrapRef}
      panelRef={panelRef}
    >
      <div ref={listRef} className="h-56 w-32 overflow-y-auto pr-1">
        {TIME_OPTIONS.map((t) => {
          const isSelected = t === value;
          return (
            <button
              key={t}
              type="button"
              data-selected={isSelected}
              onClick={() => {
                onChange(t);
                setOpen(false);
              }}
              className={cn(
                "block w-full rounded-lg px-3 py-1.5 text-left text-sm transition-colors",
                isSelected ? "bg-gold font-semibold text-gold-foreground" : "hover:bg-secondary",
              )}
            >
              {formatTime(t)}
            </button>
          );
        })}
      </div>
    </FieldShell>
  );
}
