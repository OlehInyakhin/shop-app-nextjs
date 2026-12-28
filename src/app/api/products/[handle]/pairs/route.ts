import {
  getProductPairs,
  toCartSuggestion,
} from "@/lib/catalog/recommendations";

/** Suggestions of the cart: products that go with `handle`. */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/products/[handle]/pairs">,
) {
  const { handle } = await params;
  const pairs = await getProductPairs(handle);
  return Response.json(
    pairs.map(toCartSuggestion).filter((item) => item !== null),
    { headers: { "Cache-Control": "public, max-age=300" } },
  );
}
