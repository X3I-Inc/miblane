interface PickedPlace {
  name?: string;
  formatted_address?: string;
  address_components?: { long_name: string; short_name: string; types: string[] }[];
}

const plain = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/**
 * The text saved for a picked suggestion, which is all the driver gets.
 * Google's formatted_address leaves out venue names ("San Francisco, CA
 * 94128" for SFO) and can be ambiguous when there's no city ("Venice Beach,
 * California" for the one in Half Moon Bay), so add the name, and the county
 * when the city is missing.
 */
export function formatPlaceAddress(place: PickedPlace): string {
  const name = place.name?.trim() ?? "";
  const address = place.formatted_address?.trim() ?? "";
  if (!address) return name;

  const part = (type: string) => place.address_components?.find((c) => c.types.includes(type));
  const county = part("administrative_area_level_2")?.long_name;
  if (name && county && !part("locality") && !part("route")) {
    const state = part("administrative_area_level_1")?.short_name;
    const zip = part("postal_code")?.short_name;
    return [name, county, [state, zip].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  }

  if (!name || plain(address).startsWith(plain(name))) return address.slice(0, 300);
  // "1 Market Street" is the same thing as "1 Market St, ..."
  const houseNumber = /^\d+\s/.exec(name)?.[0];
  if (houseNumber && address.startsWith(houseNumber)) return address.slice(0, 300);

  return `${name}, ${address}`.slice(0, 300);
}
