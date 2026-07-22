"use client";

import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";

/** Minimal text fallback — only shown if the logo image ever fails to load. */
function FallbackLockup({ light }: { light: boolean }) {
  return (
    <span className="flex flex-col leading-none">
      <span
        className="text-lg font-semibold tracking-[0.3em]"
        style={{ fontFamily: "var(--font-logo), Georgia, serif" }}
      >
        MIBLANE
      </span>
      <span
        className={cn(
          "mt-1 text-[7px] font-medium uppercase tracking-[0.28em]",
          light ? "text-white/60" : "text-muted-foreground",
        )}
      >
        Executive Chauffeur Service
      </span>
    </span>
  );
}

export function Logo({
  className,
  light = false,
  height = "h-8",
}: {
  className?: string;
  light?: boolean;
  /** Tailwind height class applied to the logo image. */
  height?: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = light ? "/logo-white.png" : "/logo.png";

  return (
    <Link
      href="/"
      aria-label="MIBLANE — Executive Chauffeur Service"
      className={cn(
        "inline-flex items-center",
        light ? "text-white" : "text-foreground",
        className,
      )}
    >
      {failed ? (
        <FallbackLockup light={light} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt="MIBLANE Executive Chauffeur Service"
          onError={() => setFailed(true)}
          className={cn("w-auto object-contain", height)}
        />
      )}
    </Link>
  );
}
