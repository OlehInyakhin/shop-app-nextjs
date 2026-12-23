/**
 * Storefront configuration read from env. Server-side only: imported by
 * `proxy.ts` and server modules, never by client components.
 */
function requireEnv(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Missing required environment variable ${name}`);
  }
  return value;
}

export function getStorefrontEnv() {
  return {
    storeDomain: requireEnv(
      "NEXT_PUBLIC_STORE_DOMAIN",
      process.env.NEXT_PUBLIC_STORE_DOMAIN,
    ),
    privateStorefrontToken: requireEnv(
      "PRIVATE_STOREFRONT_API_TOKEN",
      process.env.PRIVATE_STOREFRONT_API_TOKEN,
    ),
  };
}
