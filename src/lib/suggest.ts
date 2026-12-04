/** Characters typed before address suggestions start, so Google isn't
 * asked about every single letter. */
export const MIN_SUGGEST_CHARS = 3;

export function shouldSuggest(text: string): boolean {
  return text.trim().length >= MIN_SUGGEST_CHARS;
}
