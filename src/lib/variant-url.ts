import {
  buildProductSelectionSearchParams,
  getStandardRoute,
  type SelectedOption,
} from "@shopify/hydrogen";

import type { ProductFormData } from "@/lib/catalog/products";
import { routeTemplates } from "@/lib/route-templates";

/** Product URL for an option selection; unrelated params in `base` are kept. */
export function variantUrl(
  product: Pick<ProductFormData, "handle" | "options">,
  selectedOptions: SelectedOption[],
  handle = product.handle,
  base: Pick<URLSearchParams, "toString"> = new URLSearchParams(),
) {
  const params = buildProductSelectionSearchParams({
    selectedOptions,
    optionNames: product.options.map((option) => option.name),
    base: new URLSearchParams(base.toString()),
  });
  const path = getStandardRoute(routeTemplates, "product", {
    productHandle: handle,
  });
  const query = params.toString();
  return `${path}${query ? `?${query}` : ""}`;
}
