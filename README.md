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
| `NEXT_PUBLIC_STORE_DOMAIN`         | `your-store.myshopify.com`                                      |
| `NEXT_PUBLIC_STOREFRONT_API_TOKEN` | Public Storefront API token (Headless sales channel)            |
| `PRIVATE_STOREFRONT_API_TOKEN`     | Private Storefront API token (`shpat_…`), server-only, required |
| `SHOP_ID`                          | Numeric shop ID (Shopify runtime scripts, Customer Account API) |
| `SHOPIFY_WEBHOOK_SECRET`           | Dev Dashboard app client secret for webhook HMAC verification   |

The Storefront API version (`2026-10`) comes from the installed `@shopify/hydrogen`.

### Shopify access

Storefront API tokens come from the **Headless** sales channel in the Shopify admin (public token for the browser, private token for the server).

Admin API access through the CLI is a one-time interactive login done by the store owner:

```bash
shopify store auth \
  --store nextjs-headless-store-bgs2ipvn.myshopify.com \
  --scopes read_products,write_products,read_publications,write_publications,read_inventory,read_online_store_navigation,write_online_store_navigation,read_content,write_content,read_files,write_files,read_metaobject_definitions,write_metaobject_definitions,read_metaobjects,write_metaobjects,write_inventory,read_discounts,write_discounts,read_markets,write_markets,read_locations,read_shipping

shopify store execute -s nextjs-headless-store-bgs2ipvn.myshopify.com \
  -q '{ shop { name } productsCount { count } }'
```

## Scripts

| Script                                    | What it does                                                                     |
| ----------------------------------------- | -------------------------------------------------------------------------------- |
| `npm run dev`                             | Checks Hydrogen skills, then starts the dev server (Turbopack)                   |
| `npm run build` / `npm start`             | Production build and server                                                      |
| `npm run lint`                            | ESLint                                                                           |
| `npm run typecheck`                       | `tsc --noEmit` + `hydrogen gql check` (GraphQL validation)                       |
| `npm run test:e2e`                        | Playwright tests on a production build (run `npm run build` first, needs Chrome) |
| `npm run format` / `npm run format:check` | Prettier write / check                                                           |
| `npm run seed`                            | Fills the dev store with the catalog (`scripts/seed/README.md`)                  |
| `npm run skills:sync`                     | Resync Hydrogen agent skills after upgrading the package                         |

The Husky pre-commit hook runs `format:check`, `lint` and `typecheck`. GitHub Actions also runs the build and the e2e tests; it needs the repository variables `NEXT_PUBLIC_STORE_DOMAIN` and `SHOP_ID` and the secret `PRIVATE_STOREFRONT_API_TOKEN`.

## Project structure

```text
src/
  proxy.ts              Hydrogen request handlers (cart API, checkout, permalinks)
  app/                  routes: home, collections/[handle], products/[handle], cart,
                        api/products/[handle] (quick add), robots.txt
  components/
    layout/             header, footer, navigation
    home/               homepage sections (metaobjects)
    collection/         collection browser: filters, sort, pagination
    product/            product card, grid, product page parts
    cart/               cart drawer, /cart page, shared line items and summary
    shared/             empty state, section heading
    ui/                 shadcn/ui components
  lib/
    catalog/            cached Storefront API reads (gql + use cache + cacheTag)
    storefront*.ts      Storefront API clients (static catalog, request-scoped)
    i18n.ts, route-templates.ts, money.ts, cache-tags.ts
e2e/                    Playwright tests
scripts/seed/           catalog seed (Admin API)
.claude/skills/         Hydrogen agent skills (synced from the package, do not edit)
```

Shopify data comes through [`@shopify/hydrogen`](https://www.npmjs.com/package/@shopify/hydrogen) 2026.10, the framework-agnostic storefront SDK.

## Deployment

Deployed on Vercel. Set the environment variables for Preview and Production in the Vercel project. Catalog data is cached with `use cache` and invalidated by Shopify webhooks (planned, phase 8).
