"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useMaps } from "./maps-loader";
import { searchBounds, type SearchArea } from "@/lib/geo-bias";
import { formatPlaceAddress } from "@/lib/place-address";
import {
  moveHighlight,
  namesOtherState,
  shouldSuggest,
} from "@/lib/suggest";
import { cn } from "@/lib/utils";

export interface PlaceValue {
  address: string;
  /** Set only by picking a suggestion. */
  placeId?: string;
  /** Its pin, only used to estimate while Google is down. */
  pin?: { lat: number; lng: number };
  /** A suggestion was picked, but Google didn't return its details. */
  detailsFailed?: boolean;
}

type Prediction = google.maps.places.AutocompletePrediction;

const DETAIL_FIELDS = ["place_id", "formatted_address", "address_components", "geometry", "name"];
/** A short pause after the last key, so fast typing is one request. */
const TYPING_PAUSE_MS = 150;

/**
 * An address field with Google suggestions. We ask Google ourselves rather
 * than use its ready-made widget, which searches on every key and can't be
 * told to wait: here nothing is asked below three characters, and the list
 * closes as soon as the text is shorter than that.
 */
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
  /** A city page's area: suggestions come from there first. Otherwise
   * Google leans to where the customer is, and any US address can come up. */
  near?: SearchArea;
}) {
  const { isLoaded } = useMaps();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const sessionRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Only the latest request may fill the list. */
  const requestRef = useRef(0);

  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  const [rect, setRect] = useState<DOMRect | null>(null);
  /** The list holds only the city page's area, so it offers the whole US. */
  const [onlyLocal, setOnlyLocal] = useState(false);
  /** The customer asked for the whole US; kept until the field is cleared. */
  const [wide, setWide] = useState(false);

  const listId = `${id ?? "address"}-suggestions`;
  const showing = open && (predictions.length > 0 || onlyLocal) && rect !== null;

  const close = useCallback(() => {
    setOpen(false);
    setHighlight(-1);
  }, []);

  const clearSuggestions = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    requestRef.current++;
    setPredictions([]);
    setOnlyLocal(false);
    setWide(false);
    close();
  }, [close]);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  // The list is drawn over the page, so it can't be cut off by a card.
  useEffect(() => {
    if (!open) return;
    const place = () => setRect(inputRef.current?.getBoundingClientRect() ?? null);
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open]);

  const session = () => {
    sessionRef.current ??= new google.maps.places.AutocompleteSessionToken();
    return sessionRef.current;
  };

  /** One request per pause in typing: never a second one behind it. */
  const ask = (text: string, wholeUs = wide) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const request = ++requestRef.current;
    // On a city page, only the city's area, so "SDF" on the New York page
    // finds New York places rather than Louisville's airport. Text that
    // names another state, or a tap on "Search all of the US", leans to the
    // city but searches everywhere.
    const local = !!near && !wholeUs && !namesOtherState(text, near.state ?? "");
    timerRef.current = setTimeout(async () => {
      const box = searchBounds(near);
      let found: Prediction[] = [];
      try {
        ({ predictions: found } = await new google.maps.places.AutocompleteService().getPlacePredictions({
          input: text,
          componentRestrictions: { country: ["us"] },
          // One session for every search and the pick, billed as one.
          sessionToken: session(),
          ...(box && (local ? { locationRestriction: box } : { locationBias: box })),
        }));
      } catch {
        // ZERO_RESULTS arrives as an error too; either way, nothing to show.
      }
      if (request !== requestRef.current) return;
      setPredictions(found);
      setOnlyLocal(local);
      setHighlight(-1);
      setOpen((found.length > 0 || local) && document.activeElement === inputRef.current);
    }, TYPING_PAUSE_MS);
  };

  const searchWholeUs = () => {
    setWide(true);
    ask(value.address, true);
  };

  const type = (text: string) => {
    onChange({ address: text });
    if (isLoaded && shouldSuggest(text)) ask(text);
    else clearSuggestions();
  };

  const pick = (prediction: Prediction) => {
    clearSuggestions();
    onChange({ address: prediction.description });
    const token = sessionRef.current ?? undefined;
    // A pick ends the session: the next search starts a new one.
    sessionRef.current = null;
    new google.maps.places.PlacesService(document.createElement("div")).getDetails(
      { placeId: prediction.place_id, fields: DETAIL_FIELDS, sessionToken: token },
      (place, status) => {
        if (status !== google.maps.places.PlacesServiceStatus.OK || !place?.place_id) {
          onChange({ address: prediction.description, detailsFailed: true });
          return;
        }
        const at = place.geometry?.location;
        onChange({
          address: formatPlaceAddress(place) || prediction.description,
          placeId: place.place_id,
          pin: at && { lat: at.lat(), lng: at.lng() },
        });
      },
    );
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((i) => moveHighlight(i, predictions.length, e.key === "ArrowDown" ? 1 : -1));
    } else if (e.key === "Enter" && highlight >= 0) {
      e.preventDefault();
      pick(predictions[highlight]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
  };

  const inputProps = {
    ref: inputRef,
    id,
    placeholder,
    value: value.address,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => type(e.target.value),
    onKeyDown,
    onFocus: () => {
      if (predictions.length > 0 && shouldSuggest(value.address)) setOpen(true);
    },
    onBlur: close,
    autoComplete: "off",
    role: "combobox",
    "aria-autocomplete": "list" as const,
    "aria-expanded": showing,
    "aria-controls": showing ? listId : undefined,
    "aria-activedescendant": showing && highlight >= 0 ? `${listId}-${highlight}` : undefined,
  };

  const field = bare ? (
    <Input
      {...inputProps}
      className="h-auto border-0 bg-transparent px-0 py-0 text-sm font-medium shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
    />
  ) : (
    <div className="relative">
      <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gold" />
      <Input {...inputProps} className="pl-9" />
    </div>
  );

  const list =
    showing &&
    createPortal(
      <div
        style={{
          position: "fixed",
          top: rect.bottom + 6,
          left: rect.left,
          width: Math.max(rect.width, 280),
        }}
        className="z-[100] overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-lg"
      >
        <ul id={listId} role="listbox" className={cn("max-h-80 overflow-y-auto", predictions.length > 0 && "py-1")}>
          {predictions.map((p, i) => (
            <li
              key={p.place_id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === highlight}
              // Keep focus in the field, or the list closes before the click.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(p)}
              onMouseEnter={() => setHighlight(i)}
              className={cn(
                "flex cursor-pointer items-start gap-2.5 px-3 py-2.5 text-sm",
                i === highlight && "bg-accent",
              )}
            >
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0">
                <span className="font-medium">{p.structured_formatting.main_text}</span>{" "}
                <span className="text-muted-foreground">{p.structured_formatting.secondary_text}</span>
              </span>
            </li>
          ))}
        </ul>
        {onlyLocal && (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={searchWholeUs}
            className="flex min-h-11 w-full items-center gap-2.5 border-t px-3 py-2 text-left text-sm font-medium text-gold hover:bg-accent"
          >
            {predictions.length === 0 ? "Nothing nearby. " : "Not here? "}Search all of the US
          </button>
        )}
        <div className="border-t px-3 py-1.5 text-right text-[11px] text-muted-foreground">
          powered by Google
        </div>
      </div>,
      document.body,
    );

  return (
    <>
      {field}
      {list}
    </>
  );
}
