const MAX_TERM_LENGTH = 100;

/** Next.js `searchParams` object → URLSearchParams, keeping repeated keys. */
export function toURLSearchParams(
  input: Record<string, string | string[] | undefined>,
) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(input)) {
    if (Array.isArray(value)) {
      for (const item of value) params.append(key, item);
    } else if (value != null) {
      params.set(key, value);
    }
  }
  return params;
}

/** The `q` param as the shopper meant it. */
export function searchTerm(search: string) {
  return (new URLSearchParams(search).get("q") ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, MAX_TERM_LENGTH);
}
