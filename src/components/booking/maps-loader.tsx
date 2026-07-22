"use client";

import { useJsApiLoader, type Libraries } from "@react-google-maps/api";
import { createContext, useContext } from "react";

const LIBRARIES: Libraries = ["places"];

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

  return (
    <MapsContext.Provider
      value={{
        isLoaded: !!apiKey && isLoaded,
        loadError: loadError ?? undefined,
        hasKey: !!apiKey,
      }}
    >
      {children}
    </MapsContext.Provider>
  );
}
