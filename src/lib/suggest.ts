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
