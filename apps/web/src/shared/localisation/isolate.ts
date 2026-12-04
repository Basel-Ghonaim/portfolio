/**
 * Wraps a value inserted into a line, such as a name or a number, in a first-strong isolate
 * (U+2068 … U+2069), so its direction cannot reorder the text around it
 * (docs/frontend/localisation.md §7).
 */
export function isolate(value: string): string {
  return `⁨${value}⁩`;
}
