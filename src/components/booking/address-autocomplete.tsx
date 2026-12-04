"use client";

import { useEffect, useRef } from "react";
import { MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useMaps } from "./maps-loader";
import { searchBounds, type LatLngLiteral } from "@/lib/geo-bias";
import { formatPlaceAddress } from "@/lib/place-address";
import { shouldSuggest } from "@/lib/suggest";

export interface PlaceValue {
  address: string;
  /** Set only by picking a suggestion. */
  placeId?: string;
  /** Its pin, only used to estimate while Google is down. */
  pin?: { lat: number; lng: number };
  /** A suggestion was picked, but Google didn't return its details. */
  detailsFailed?: boolean;
}

/** Google's suggestion dropdowns that belong to a mounted field. */
const claimedDropdowns = new Set<Element>();

function findUnclaimedDropdown(): Element | null {
  return (
    Array.from(document.querySelectorAll(".pac-container")).find((el) => !claimedDropdowns.has(el)) ??
    null
  );
}

export function AddressAutocomplete({
  value,
  onChange,
  placeholder,
  id,
  bare = false,
  near,
}: {
  value: PlaceValue;
  onChange: (v: PlaceValue) => void;
  placeholder?: string;
  id?: string;
  /** Borderless, iconless style for use inside a grouped field container. */
  bare?: boolean;
  /** A city to lean suggestions towards (a destination page). Otherwise
   * Google leans to where the customer is, and any US address can come up. */
  near?: LatLngLiteral;
}) {
  const { isLoaded } = useMaps();
  const acRef = useRef<google.maps.places.Autocomplete | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  // The listener reads the latest props without rebinding Google.
  const onPickRef = useRef<() => void>(() => {});

  onPickRef.current = () => {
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

  const active = isLoaded && shouldSuggest(value.address);
  const nearKey = near ? `${near.lat},${near.lng}` : "";

  // Google asks for suggestions on every keystroke once attached, so attach
  // only from the third character, and detach again below it.
  useEffect(() => {
    const input = inputRef.current;
    if (!active || !input) return;
    const box = searchBounds(near);
    const ac = new google.maps.places.Autocomplete(input, {
      componentRestrictions: { country: ["us"] },
      fields: ["place_id", "formatted_address", "address_components", "geometry.location", "name"],
      // Only a lean: addresses outside the box still come up.
      strictBounds: false,
      ...(box && {
        bounds: new google.maps.LatLngBounds(
          { lat: box.south, lng: box.west },
          { lat: box.north, lng: box.east },
        ),
      }),
    });
    acRef.current = ac;
    // Google adds this field's dropdown to <body> a moment after attaching.
    // Catch it, so it can be removed with the field; a dropdown left behind
    // stays on screen on the next page.
    let own = findUnclaimedDropdown();
    const watcher = own
      ? null
      : new MutationObserver(() => {
          own = findUnclaimedDropdown();
          if (own) {
            claimedDropdowns.add(own);
            watcher?.disconnect();
          }
        });
    if (own) claimedDropdowns.add(own);
    watcher?.observe(document.body, { childList: true });
    const listener = ac.addListener("place_changed", () => onPickRef.current());
    // Show suggestions for the text already typed, not from the next key.
    if (document.activeElement === input) {
      google.maps.event.trigger(input, "focus", {});
      google.maps.event.trigger(input, "keydown", { keyCode: 0 });
    }
    return () => {
      listener.remove();
      google.maps.event.clearInstanceListeners(ac);
      google.maps.event.clearInstanceListeners(input);
      acRef.current = null;
      watcher?.disconnect();
      if (own) {
        claimedDropdowns.delete(own);
        own.remove();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- near is keyed by nearKey
  }, [active, nearKey]);

  const field = bare ? (
    <Input
      ref={inputRef}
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
        ref={inputRef}
        id={id}
        className="pl-9"
        placeholder={placeholder}
        value={value.address}
        onChange={(e) => onChange({ address: e.target.value })}
        autoComplete="off"
      />
    </div>
  );

  return field;
}
