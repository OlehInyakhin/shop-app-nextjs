# Shopify Headless Storefront

Headless Shopify storefront built with Next.js 16 (App Router, Cache Components), React 19 and Tailwind CSS v4. Checkout is Shopify-hosted.

Roadmap and architecture decisions: [dev-plan.md](dev-plan.md).

## Requirements

- Node.js 24
- npm 11
- [Shopify CLI](https://shopify.dev/docs/api/shopify-cli) 5.x (`npm install -g @shopify/cli`) for Admin API work
- Access to the Shopify dev store

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in the values
npm run dev
```

Open <http://localhost:3000>.

### Environment variables

| Variable                           | Description                                                     |
| ---------------------------------- | --------------------------------------------------------------- |
| `NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN` | `your-store.myshopify.com`                                      |
| `SHOPIFY_STOREFRONT_ACCESS_TOKEN`  | Public Storefront API token (Headless sales channel)            |
| `SHOPIFY_STOREFRONT_API_VERSION`   | Storefront API version, currently `2026-10`                     |
| `SHOPIFY_WEBHOOK_SECRET`           | Dev Dashboard app client secret for webhook HMAC verification   |
| `PRIVATE_STOREFRONT_API_TOKEN`     | Private Storefront API token (`shpat_…`), server-only           |
| `SHOP_ID`                          | Numeric shop ID (Shopify runtime scripts, Customer Account API) |

These names change when the data layer moves to `@shopify/hydrogen` (see `dev-plan.md`, phase 1).

### Shopify access

Storefront API tokens come from the **Headless** sales channel in the Shopify admin (public token for the browser, private token for the server).

Admin API access through the CLI is a one-time interactive login done by the store owner:

```bash
shopify store auth \
  --store nextjs-headless-store-bgs2ipvn.myshopify.com \
  --scopes read_products,write_products,read_publications,write_publications,read_inventory,read_online_store_navigation,write_online_store_navigation,read_content,write_content,read_files,write_files

shopify store execute -s nextjs-headless-store-bgs2ipvn.myshopify.com \
  -q '{ shop { name } productsCount { count } }'
```

## Scripts

| Script                                    | What it does                                                      |
| ----------------------------------------- | ----------------------------------------------------------------- |
| `npm run dev`                             | Dev server (Turbopack)                                            |
| `npm run build` / `npm start`             | Production build and server                                       |
| `npm run lint`                            | ESLint                                                            |
| `npm run typecheck`                       | `tsc --noEmit`                                                    |
| `npm run format` / `npm run format:check` | Prettier write / check                                            |
| `npm run graphql-codegen`                 | Regenerate Storefront API types into `src/lib/shopify/generated/` |

The Husky pre-commit hook runs `format:check`, `lint` and `typecheck`.

## Project structure

```text
src/
  app/                  routes: home, collections/[handle], products/[handle]
  components/
    layout/             header, footer
    product/            product card and grid
    shared/             empty state, section heading
    ui/                 shadcn/ui components
  lib/shopify/          Storefront API client, queries, adapters, generated types
public/figma/           design assets exported from Figma
```

## Deployment

Deployed on Vercel. Set the environment variables for Preview and Production in the Vercel project. Catalog data is cached with `use cache` and invalidated by Shopify webhooks (planned, phase 8).
