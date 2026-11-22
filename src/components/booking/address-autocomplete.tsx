"use client";

import { useRef } from "react";
import { Autocomplete } from "@react-google-maps/api";
import { MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useMaps } from "./maps-loader";
import { SERVICE_AREA_BOUNDS } from "@/lib/constants";
import { formatPlaceAddress } from "@/lib/place-address";

export interface PlaceValue {
  address: string;
  /** Set only by picking a suggestion. */
  placeId?: string;
  /** Its pin, only used to estimate while Google is down. */
  pin?: { lat: number; lng: number };
  /** A suggestion was picked, but Google didn't return its details. */
  detailsFailed?: boolean;
}

export function AddressAutocomplete({
  value,
  onChange,
  placeholder,
  id,
  bare = false,
}: {
  value: PlaceValue;
  onChange: (v: PlaceValue) => void;
  placeholder?: string;
  id?: string;
  /** Borderless, iconless style for use inside a grouped field container. */
  bare?: boolean;
}) {
  const { isLoaded } = useMaps();
  const acRef = useRef<google.maps.places.Autocomplete | null>(null);

  const handlePlaceChanged = () => {
    const place = acRef.current?.getPlace();
    if (!place) return;
    if (!place.place_id) {
      // Enter on unpicked text gives a "place" holding only that text. Any
      // other text is a pick whose details lookup failed.
      const picked = place.name?.trim();
      if (picked && picked !== value.address.trim()) {
        onChange({ address: picked, detailsFailed: true });
      }
      return;
    }
    const at = place.geometry?.location;
    onChange({
      address: formatPlaceAddress(place) || value.address,
      placeId: place.place_id,
      pin: at && { lat: at.lat(), lng: at.lng() },
    });
  };

  const field = bare ? (
    <Input
      id={id}
      className="h-auto border-0 bg-transparent px-0 py-0 text-sm font-medium shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
      placeholder={placeholder}
      value={value.address}
      onChange={(e) => onChange({ address: e.target.value })}
      autoComplete="off"
    />
  ) : (
    <div className="relative">
      <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gold" />
      <Input
        id={id}
        className="pl-9"
        placeholder={placeholder}
        value={value.address}
        onChange={(e) => onChange({ address: e.target.value })}
        autoComplete="off"
      />
    </div>
  );

  if (!isLoaded) return field;

  return (
    <Autocomplete
      onLoad={(ac) => {
        acRef.current = ac;
        ac.setComponentRestrictions({ country: ["us"] });
        ac.setBounds(
          new google.maps.LatLngBounds(
            { lat: SERVICE_AREA_BOUNDS.south, lng: SERVICE_AREA_BOUNDS.west },
            { lat: SERVICE_AREA_BOUNDS.north, lng: SERVICE_AREA_BOUNDS.east },
          ),
        );
        ac.setOptions({ strictBounds: false });
      }}
      onPlaceChanged={handlePlaceChanged}
      fields={["place_id", "formatted_address", "address_components", "geometry.location", "name"]}
    >
      {field}
    </Autocomplete>
  );
}
