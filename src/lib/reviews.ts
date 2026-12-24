/** Parses a Shopify `rating` metafield value: `{"value":"4.5","scale_max":"5.0",...}`. */
export function parseRating(value: string | null | undefined) {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as { value?: string; scale_max?: string };
    const rating = Number(parsed.value);
    const max = Number(parsed.scale_max ?? 5);
    return Number.isFinite(rating) && max > 0 ? { rating, max } : null;
  } catch {
    return null;
  }
}

export function parseCount(value: string | null | undefined) {
  const count = Number(value);
  return Number.isInteger(count) && count > 0 ? count : 0;
}
