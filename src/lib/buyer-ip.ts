const DEVELOPMENT_BUYER_IP = "127.0.0.1";

/** Trusted buyer IP for private Storefront API clients. Vercel sets `x-forwarded-for`. */
export function getBuyerIp(headers: Pick<Headers, "get">): string {
  const buyerIp = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (buyerIp) return buyerIp;

  if (process.env.NODE_ENV !== "production") return DEVELOPMENT_BUYER_IP;

  throw new Error(
    "x-forwarded-for is required for private Storefront API clients",
  );
}
