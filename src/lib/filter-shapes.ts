import type { ProductFilter } from "@shopify/hydrogen";
import type { ProductFilter as StorefrontApiProductFilter } from "@shopify/hydrogen/storefront-api-types";

// Workaround for @shopify/hydrogen 2026.10.5: the Storefront API returns and
// accepts `taxonomyMetafield: { namespace, key, value }` (the Search &
// Discovery "Color" filter), while Hydrogen's collection helpers use
// `{ key: "namespace.key", value }`. Without this, the colour filter
// serializes to a broken URL param and never reads as checked.
// Every other filter shape passes through unchanged.

type StorefrontTaxonomy = { namespace?: string; key: string; value: string };

/** Storefront `FilterValue.input` → the input string Hydrogen helpers expect. */
export function toHydrogenFilterInput(input: string): string {
  let filter: Record<string, unknown>;
  try {
    filter = JSON.parse(input) as Record<string, unknown>;
  } catch {
    return input;
  }
  const taxonomy = filter.taxonomyMetafield as StorefrontTaxonomy | undefined;
  if (!taxonomy?.namespace) return input;
  return JSON.stringify({
    taxonomyMetafield: {
      key: `${taxonomy.namespace}.${taxonomy.key}`,
      value: taxonomy.value,
    },
  });
}

/** Hydrogen-parsed filters → Storefront API query variables. */
export function toStorefrontFilters(
  filters: ProductFilter[],
): StorefrontApiProductFilter[] {
  return filters.map((filter) => {
    const taxonomy = filter.taxonomyMetafield;
    if (!taxonomy) return filter as StorefrontApiProductFilter;
    const dot = taxonomy.key.indexOf(".");
    if (dot < 0) return filter as StorefrontApiProductFilter;
    return {
      taxonomyMetafield: {
        namespace: taxonomy.key.slice(0, dot),
        key: taxonomy.key.slice(dot + 1),
        value: taxonomy.value,
      },
    };
  });
}
