import type { NextRequest } from "next/server";

import {
  getProduct,
  getProductSelection,
  isSellable,
  toProductFormData,
} from "@/lib/catalog/products";

/** Product data of the quick add dialog; option params select the variant. */
export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/api/products/[handle]">,
) {
  const { handle } = await params;
  const product = await getProduct(handle);
  if (!isSellable(product)) {
    return Response.json({ error: "Product not found" }, { status: 404 });
  }

  const selected = await getProductSelection(product, request.nextUrl.search);
  return Response.json(toProductFormData(selected ?? product));
}
