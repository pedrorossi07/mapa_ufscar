/**
 * Normalizes a string for fuzzy search comparison.
 * Removes accents, converts to lowercase, strips extra spaces.
 */
export function normalize(str: string): string {
  return str
    .normalize('NFD') // decompose accented chars
    .replace(/[\u0300-\u036f]/g, '') // remove diacritics
    .toLowerCase()
    .replace(/\s+/g, ' ') // collapse multiple spaces
    .trim();
}

/**
 * Checks if a search query matches a target string using normalized comparison.
 * Supports partial, case-insensitive, accent-insensitive matching.
 */
export function matchesQuery(target: string, query: string): boolean {
  const normalizedTarget = normalize(target);
  const normalizedQuery = normalize(query);
  return normalizedTarget.includes(normalizedQuery);
}

/**
 * Strips all non-alphanumeric characters for compact matching.
 * Example: "Sala 203" → "sala203"
 */
export function compact(str: string): string {
  return normalize(str).replace(/[^a-z0-9]/g, '');
}
