import {
  parseCollectionParams,
  serializeCollectionParams,
} from "@shopify/hydrogen";

export const BROWSE_PAGE_SIZE = 24;

/**
 * Browse params (filters, sort, cursors) as cache key entries: only what
 * changes the query, in a fixed order. Tracking params and `defaultSort`
 * reuse the default entry.
 */
export function canonicalBrowseEntries(
  params: URLSearchParams,
  defaultSort: string,
) {
  const browse = parseCollectionParams(params);
  const entries = [
    ...serializeCollectionParams({
      ...browse,
      sortKey: browse.sortKey === defaultSort ? undefined : browse.sortKey,
    }),
  ]
    .filter(([key]) => key !== "q")
    .sort(([aKey, aValue], [bKey, bValue]) =>
      aKey === bKey ? compare(aValue, bValue) : compare(aKey, bKey),
    );
  for (const key of ["after", "before"]) {
    const cursor = params.get(key);
    if (cursor) entries.push([key, cursor]);
  }
  return entries;
}

function compare(a: string, b: string) {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Cursor pagination variables from the `after` / `before` params. */
export function pageVariables(params: URLSearchParams) {
  const after = params.get("after") || undefined;
  const before = params.get("before") || undefined;
  return before && !after
    ? { last: BROWSE_PAGE_SIZE, before }
    : { first: BROWSE_PAGE_SIZE, after };
}
