"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Full-screen lightbox for a gallery — opened via the expand button.
 * Own left/right nav + Escape/backdrop to close. */
function ImageLightbox({
  images,
  alt,
  startAt,
  onClose,
}: {
  images: string[];
  alt: string;
  startAt: number;
  onClose: () => void;
}) {
  const [i, setI] = useState(startAt);
  const n = images.length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") setI((p) => (p - 1 + n) % n);
      if (e.key === "ArrowRight") setI((p) => (p + 1) % n);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [n, onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4"
      onClick={(e) => {
        // The viewer is inside the vehicle card; don't select it on close.
        e.stopPropagation();
        onClose();
      }}
    >
      <button
        type="button"
        aria-label="Close"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
      >
        <X className="h-5 w-5" />
      </button>
      <div className="relative h-full max-h-[85vh] w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
        <Image
          src={images[i]}
          alt={`${alt} — photo ${i + 1}`}
          fill
          sizes="90vw"
          className="object-contain"
        />
        {n > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => setI((p) => (p - 1 + n) % n)}
              className="absolute left-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-foreground shadow-md hover:bg-white"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => setI((p) => (p + 1) % n)}
              className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-foreground shadow-md hover:bg-white"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <div className="absolute -bottom-8 left-1/2 flex -translate-x-1/2 gap-1.5">
              {images.map((_, idx) => (
                <span
                  key={idx}
                  className={cn(
                    "h-1.5 rounded-full transition-all",
                    idx === i ? "w-5 bg-white" : "w-1.5 bg-white/50",
                  )}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** Small swipeable/arrow-navigable photo gallery for a vehicle card —
 * exterior, interior, whatever's in the vehicle's `gallery` array. Falls
 * back to a single static image when there's nothing to page through.
 * Arrow/expand clicks stop propagation so they don't also select the card;
 * the expand button opens a full-screen lightbox for a closer look. */
export function VehicleImageGallery({
  images,
  alt,
  className,
  overlay,
  sizes = "150px",
  fit = "cover",
}: {
  images: string[];
  alt: string;
  className?: string;
  overlay?: React.ReactNode;
  /** next/image sizes hint for how wide the gallery renders. */
  sizes?: string;
  /** "contain" shows the whole photo, for one whose subject fills the frame. */
  fit?: "cover" | "contain";
}) {
  const [i, setI] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const n = images.length;
  const go = (e: React.MouseEvent, d: number) => {
    e.stopPropagation();
    e.preventDefault();
    setI((p) => (p + d + n) % n);
  };

  return (
    <div className={cn("relative overflow-hidden bg-secondary", className)}>
      {images.map((src, idx) => (
        <Image
          key={src}
          src={src}
          alt={`${alt} — photo ${idx + 1}`}
          fill
          sizes={sizes}
          className={cn(
            fit === "contain" ? "object-contain" : "object-cover",
            "transition-opacity duration-300",
            idx === i ? "opacity-100" : "pointer-events-none opacity-0",
          )}
        />
      ))}
      <button
        type="button"
        aria-label="Expand photo"
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          setLightboxOpen(true);
        }}
        className="absolute right-1 top-1 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-foreground shadow-sm hover:bg-white"
      >
        <Maximize2 className="h-3 w-3" />
      </button>
      {n > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous photo"
            onClick={(e) => go(e, -1)}
            className="absolute left-1 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-foreground shadow-sm hover:bg-white"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Next photo"
            onClick={(e) => go(e, 1)}
            className="absolute right-1 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-foreground shadow-sm hover:bg-white"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <div className="absolute bottom-1 left-1/2 z-10 flex -translate-x-1/2 gap-1">
            {images.map((_, idx) => (
              <span
                key={idx}
                className={cn(
                  "h-1 rounded-full transition-all",
                  idx === i ? "w-3 bg-white" : "w-1 bg-white/60",
                )}
              />
            ))}
          </div>
        </>
      )}
      {overlay}
      {lightboxOpen && (
        <ImageLightbox
          images={images}
          alt={alt}
          startAt={i}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </div>
  );
}
