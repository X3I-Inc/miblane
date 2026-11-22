"use client";

import { useJsApiLoader, type Libraries } from "@react-google-maps/api";
import { createContext, useContext, useEffect, useState } from "react";

const LIBRARIES: Libraries = ["places"];

/** Google reports a rejected key only through this global hook, then
 * disables every input it was attached to. */
let authFailed = false;
const authListeners = new Set<() => void>();

/**
 * Whether the customer could have picked a suggestion. Only when they
 * couldn't may a typed address be sent, for the server to look up and flag.
 */
export async function suggestionsWork(text: string): Promise<boolean> {
  if (!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY) return false;
  // The script may still be loading.
  for (let i = 0; i < 20 && !window.google?.maps?.places && !authFailed; i++) {
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  if (authFailed || !window.google?.maps?.places) return false;

  return new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => resolve(false), 4000);
    new google.maps.places.AutocompleteService().getPlacePredictions(
      { input: text, componentRestrictions: { country: ["us"] } },
      (_, status) => {
        clearTimeout(timer);
        resolve(["OK", "ZERO_RESULTS", "INVALID_REQUEST"].includes(status));
      },
    )?.catch(() => resolve(false));
  });
}

interface MapsContextValue {
  isLoaded: boolean;
  loadError?: Error;
  hasKey: boolean;
}

const MapsContext = createContext<MapsContextValue>({
  isLoaded: false,
  hasKey: false,
});

export function useMaps() {
  return useContext(MapsContext);
}

export function MapsProvider({ children }: { children: React.ReactNode }) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";
  const { isLoaded, loadError } = useJsApiLoader({
    id: "miblane-google-maps",
    googleMapsApiKey: apiKey,
    libraries: LIBRARIES,
    // Avoid attempting a load with an empty key
    preventGoogleFontsLoading: true,
  });

  const [keyRejected, setKeyRejected] = useState(authFailed);
  useEffect(() => {
    const onFailure = () => setKeyRejected(true);
    authListeners.add(onFailure);
    (window as Window & { gm_authFailure?: () => void }).gm_authFailure = () => {
      authFailed = true;
      authListeners.forEach((notify) => notify());
    };
    return () => {
      authListeners.delete(onFailure);
    };
  }, []);

  return (
    <MapsContext.Provider
      value={{
        isLoaded: !!apiKey && isLoaded && !keyRejected,
        loadError: loadError ?? undefined,
        hasKey: !!apiKey,
      }}
    >
      {children}
    </MapsContext.Provider>
  );
}
