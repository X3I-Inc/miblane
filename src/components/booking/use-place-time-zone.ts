"use client";

import { useEffect, useState } from "react";

const storageKey = (placeId: string) => `miblane:place:${placeId}`;

interface KnownPlace {
  timeZone?: string | null;
  resolved?: string | null;
}

function readKnownPlace(placeId: string): KnownPlace | null {
  try {
    return JSON.parse(sessionStorage.getItem(storageKey(placeId)) ?? "null");
  } catch {
    return null;
  }
}

/** The server-signed copy of a place, which saves the quote a lookup. */
export function getResolvedPlace(placeId?: string): string | undefined {
  return (placeId && readKnownPlace(placeId)?.resolved) || undefined;
}

/** A picked place's timezone, or undefined until it's known. */
export function usePlaceTimeZone(placeId: string | undefined, text: string): string | undefined {
  const [found, setFound] = useState<{ placeId: string; timeZone: string }>();

  useEffect(() => {
    if (!placeId) return;
    const known = readKnownPlace(placeId);
    if (known?.timeZone) {
      setFound({ placeId, timeZone: known.timeZone });
      return;
    }
    let current = true;
    fetch("/api/place", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ placeId, text }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((place: KnownPlace | null) => {
        if (!place) return;
        // An unsigned answer came from a fallback, so ask again next time.
        if (place.resolved) {
          try {
            sessionStorage.setItem(storageKey(placeId), JSON.stringify(place));
          } catch {
            // sessionStorage unavailable: the quote just looks the place up itself
          }
        }
        if (current && place.timeZone) setFound({ placeId, timeZone: place.timeZone });
      })
      // Only the label is lost: the quote works out the timezone itself.
      .catch(() => {});
    return () => {
      current = false;
    };
    // `text` only changes along with the ID.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeId]);

  return found && found.placeId === placeId ? found.timeZone : undefined;
}
