import type { NextRequest } from "next/server";

import { getProductCard } from "@/lib/catalog/product-cards";

const MAX_HANDLES = 8;
const HANDLE = /^[\p{L}\p{N}_-]{1,255}$/u;

/** Cards of `?handles=a,b` in that order; unknown handles are left out. */
export async function GET(request: NextRequest) {
  const handles = (request.nextUrl.searchParams.get("handles") ?? "")
    .split(",")
    .filter((handle) => HANDLE.test(handle));
  const cards = await Promise.all(
    [...new Set(handles)].slice(0, MAX_HANDLES).map(getProductCard),
  );
  return Response.json(cards.filter((card) => card !== null));
}
