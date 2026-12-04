/** Characters typed before address suggestions start, so Google isn't
 * asked about every single letter. */
export const MIN_SUGGEST_CHARS = 3;

export function shouldSuggest(text: string): boolean {
  return text.trim().length >= MIN_SUGGEST_CHARS;
}

/** The next highlighted suggestion for an arrow key; -1 is none. Wraps
 * around, as Google's own list did. */
export function moveHighlight(current: number, count: number, step: 1 | -1): number {
  if (count === 0) return -1;
  if (current < 0) return step === 1 ? 0 : count - 1;
  return (current + step + count) % count;
}

const STATES: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California",
  CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "District of Columbia",
  FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois",
  IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana",
  ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota",
  MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada",
  NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York",
  NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon",
  PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota",
  TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia",
  WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
};

/**
 * Whether the typed text names a state other than the city page's, as in
 * "Louisville, KY" or "atlantic city new jersey". Such an address shouldn't
 * be kept to the city's area. Two-letter codes count only in capitals, since
 * "in", "or" and "me" are ordinary words.
 */
export function namesOtherState(text: string, homeState: string): boolean {
  const lower = ` ${text.toLowerCase().replace(/[^a-z]+/g, " ")} `;
  const home = homeState.toUpperCase();
  return Object.entries(STATES).some(([code, name]) => {
    if (code === home) return false;
    // "Kansas" shouldn't match inside "Arkansas", nor "Virginia" in "West Virginia".
    if (lower.includes(` ${name.toLowerCase()} `)) {
      const homeName = STATES[home]?.toLowerCase();
      return !(homeName && homeName.includes(name.toLowerCase()) && lower.includes(` ${homeName} `));
    }
    return new RegExp(`(^|[\\s,])${code}(\\s+\\d{5})?\\s*$|(^|[\\s,])${code},`).test(text.trim());
  });
}

/** Local suggestions first, then the rest, without repeats. */
export function mergeSuggestions<T extends { place_id: string }>(local: T[], wide: T[], max = 5): T[] {
  const seen = new Set(local.map((p) => p.place_id));
  return [...local, ...wide.filter((p) => !seen.has(p.place_id))].slice(0, max);
}

/** Fewer local suggestions than this, and the rest of the US is asked too. */
export const MIN_LOCAL_SUGGESTIONS = 3;
