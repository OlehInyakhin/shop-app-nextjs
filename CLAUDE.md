@AGENTS.md

# Project: Shopify headless storefront on Next.js 16

Roadmap, decisions and open questions: `dev-plan.md` (Ukrainian). Read it before starting a phase and tick items off there when done.

## Store

- Dev store: `nextjs-headless-store-bgs2ipvn.myshopify.com` (admin: `https://admin.shopify.com/store/nextjs-headless-store-bgs2ipvn`), shop ID `80046325909`.
- Markets: US, CA. Currencies: USD, CAD. Language: EN. Storefront password-protected (dev store).
- Storefront API version: `2026-10`, pinned by the installed `@shopify/hydrogen` (2026.10.x). Shopify drops versions after ~12 months: upgrading Hydrogen is how the API version moves.
- Catalog: Kiln & Bean coffee, ceramics and cart-tier gifts (`dev-plan.md` 4.1). Homepage content: metaobject `landing_page` `home` with ordered section metaobjects (`scripts/seed/content.json`, read in `src/lib/catalog/content.ts`). A new section type needs a definition in `content.json`, a case in `toSection` and a component in `src/components/home/`. `LANDING_PAGE_QUERY` is near TypeScript's recursion limit (TS2589): give a section with nested references its own query, like `LOOKS_QUERY`.
- Admin API via Shopify CLI: `shopify store execute -s <domain> -q '...'`. Needs `shopify store auth` first (interactive, run by the owner). Mutations need `--allow-mutations` and explicit approval.
- Inventory lives at "Shop location" (`gid://shopify/Location/90019233941`), the only location in a delivery profile. Storefront `availableForSale` with `@inContext(country)` ignores stock at other locations, so stock elsewhere shows as sold out.
- Catalog seed: `npm run seed` (`scripts/seed/`, data in `catalog.json`, `content.json` and `reviews.json`).
- Reviews (no app): publishable metaobject `customer_review` (Draft = not shown). A product reads them through `custom.reviews` (list of references) plus `reviews.rating` / `reviews.rating_count`; whoever writes a review (seed now, review form later) must update all three. Parsing: `src/lib/reviews.ts`.
- Legacy custom apps can no longer be created in the admin (since 2026-01-01). Webhooks go through a Dev Dashboard app.

## Stack and decisions

- Next.js 16.5 App Router with `cacheComponents: true`, `partialPrefetching: true` and `reactCompiler: true`. Bundled docs live in `node_modules/next/dist/docs/app/`. Middleware is `src/proxy.ts` (exported `proxy`), not `middleware.ts`.
- Shopify data layer: `@shopify/hydrogen` 2026.10 (framework-agnostic SDK). Typed `gql()` queries, no codegen. Layout:
  - `src/lib/storefront-client.ts`: client factories (also imported by `proxy.ts`, so not `server-only`).
  - `src/lib/storefront-static.ts`: `private_no_buyer_context` client for every catalog read.
  - `src/lib/storefront.ts`: request-scoped `private` client (buyer IP from `x-forwarded-for`) for cart and other personalized data only; it calls `headers()`, so it makes the caller dynamic.
  - `src/lib/catalog/*`: cached catalog reads. Throw on GraphQL `errors` (`assertNoGraphQLErrors`), return `null` only when the resource is missing.
  - `src/proxy.ts`: `handleShopifyRoutes` with cart handlers. `src/app/not-found.tsx`: `handleShopifyRedirects`.
  - Links to products/collections via `getStandardRoute(routeTemplates, ...)`, prices via `formatPrice` in `src/lib/money.ts`.
- Hydrogen agent skills live in `.claude/skills/hydrogen-*` (mirrored in `.agents/skills` for other agents). Use them over memory or blog posts: they match the installed version. Never edit or reformat them (they are in `.prettierignore`); after a Hydrogen upgrade run `npm run skills:sync`. On Windows the sync can fail with `EPERM` while the IDE holds a lock: rerun it. `npx @shopify/hydrogen setup` fails on Windows (`spawn npm ENOENT`): install with npm and sync instead.
- UI: Tailwind v4 (tokens in `src/app/globals.css` `@theme`), shadcn/ui style `base-nova` on Base UI (`npx shadcn add <component>`), `lucide-react` icons. Images via `next/image` with a custom loader (`src/lib/shopify-image-loader.ts`): Shopify's CDN resizes with `width=`, the Next.js optimizer is not used.
- Carousels: Embla through `useCarousel` (`src/hooks/use-carousel.ts`; handles reduced motion). Destructure its result: the React hooks lint rejects `carousel.index` next to `carousel.ref`. No Swiper.
- Product gallery: `product-gallery-layout.tsx` holds the markup shared by the static preview and the interactive gallery (tiles from `lg`, swipe row below, selected variant's photo first). Clicks open `product-lightbox.tsx`.
- Pages and policies: `/pages/[handle]` (`src/lib/catalog/pages.ts`), `/policies/[handle]` (`src/lib/catalog/policies.ts`). Their HTML goes through `toRichText` (drops scripts, localizes store links) and `<RichText>`. The footer lists filled-in policies by itself; its Help column is the menu `footer-help`, hidden while missing. On `data-sharing-opt-out` the app adds its own button (`DataOptOut`), because the page's form needs Shopify's theme scripts.
- Analytics: `ShopScripts` in the layout (Shopify runtime, consent banner, event bus `window.Shopify.analytics`), trackers in `src/components/analytics/`. Cart deltas come from `useCartAnalytics`: never publish `product_added_to_cart` by hand. Page views key on the path and the search term, not on variants or filters. Shopify's collector rejects `localhost` (CORS errors in the console are expected): check delivery on a deployment. Checkout events come from Shopify's checkout.
- Search: `/search` reuses `CollectionBrowser` (`mode="search"`), suggestions come from `/api/predictive-search`. Gifts are dropped in code (`src/lib/gifts.ts`): never add `NOT tag:gift` to a `search` term, it makes Shopify match the whole catalog.
- Cart: Hydrogen cart handlers + `CartProvider`, cart ID in a cookie. No zustand, no client-side persistence of cart data.
  - Drawer (`src/components/cart/cart-drawer.tsx`, native `<dialog>`) is rendered once in the layout; open it with `openCartDrawer()` from `src/lib/cart-drawer.ts`. `/cart` is its fallback and shares the same line items and summary.
  - Quick add on cards: one variant adds directly, several open a dialog fed by `GET /api/products/[handle]`. Cards therefore contain a `<form>`: never render them inside another form.
  - Rewards: `cart_reward` metaobjects (`src/lib/catalog/rewards.ts`) drive the progress bar; `CartGiftSync` adds, swaps and removes the one free gift (highest step reached) by the rule in `src/lib/cart-rewards.ts`. Shopify automatic discounts make it free: a threshold lives in both places (`npm run seed -- rewards`).
  - The free shipping step uses the cart value after discount codes, gift steps the value before them: that is how Shopify applies them.
  - Suggestions in the cart add a variant directly: a Base UI dialog would open under the native modal drawer. Pairs come from `getProductPairs` (Search & Discovery complementary products, then related).
  - `/cart` is the only page that works without JS. It uses `instant = false` and awaits the cart. Do not add a root `loading.tsx`: its Suspense boundary hides the page until JS runs.

- Promo timer (`section_promo`, `src/lib/countdown.ts`): modes `dates` and `daily`. The browser counts and hides the banner; the server drops a promo that is not running when the page cache refreshes. The discount code is separate and must have the same dates (`npm run seed -- content promo`).
- Coffee quiz (`section_quiz`, `src/lib/coffee-quiz.ts`): ranks by `custom.roast_level` and the tags `espresso` / `filter`, and picks the variant by the `Grind` value; the tag `decaf` keeps a coffee out of the ranking. A new coffee needs these to show up.
- Delivery dates on the product page: metaobject `delivery_settings` / `default`, rules in `src/lib/delivery.ts`. The time is known only in the browser (`useNow`), pages are cached.

## Caching rules

- Catalog reads (products, collections, menus): `"use cache"` + `cacheLife(...)` + `cacheTag(...)`, using the static `private_no_buyer_context` client. Never call `headers()`, `cookies()` or read `searchParams` inside them.
- Tags: `product:{handle}` (that product page only), `products` (lists that contain products: collections, home, handles), `collections`, `collection:{handle}`, `menus`, `content` (metaobjects, pages, policies). A product webhook revalidates both `product:{handle}` and `products`.
- Cart and customer data: request-scoped client, never cached.
- Invalidation: `revalidateTag(tag, "max")` from the webhook route. The one-argument `revalidateTag(tag)` is deprecated. `updateTag` only in Server Actions. No route segment `revalidate` exports.
- Pass search params into `use cache` functions as a string or plain values, not `URLSearchParams`, and only the ones that change the query: `canonicalSearch` (collections) and `matchProductOptions` (products) drop `utm_*` and unknown options. Never put a raw URL search string into a cache key.

## Env

Canonical Hydrogen names: `NEXT_PUBLIC_STORE_DOMAIN`, `NEXT_PUBLIC_STOREFRONT_API_TOKEN`, `PRIVATE_STOREFRONT_API_TOKEN`, `SHOP_ID`, `SHOPIFY_WEBHOOK_SECRET` (see `.env.example`). Read env only in server modules (`src/lib/env.ts`); missing required values throw. No mock.shop fallback. `.env*` is gitignored except `.env.example`.

## Commands

- `npm run dev`, `npm run build`, `npm run lint`, `npm run typecheck`, `npm run format` / `format:check`.
- `npm run typecheck` also runs `hydrogen gql check --fail-on-warn`, which validates every `gql()` document against the bundled schema. Editor validation needs the workspace TypeScript version (Hydrogen ts-plugin).
- `npm run dev` first runs `hydrogen skills check --mode=warn`.
- `npm run test:e2e`: Playwright (`e2e/`) against `next start` on port 3111, run `npm run build` first. Reduced motion is on: in parallel headless Chrome the drawer's exit transition can stall.
- Pre-commit (Husky) runs `format:check`, `lint`, `typecheck`. Run all three plus `build` before calling a phase done.

## Conventions

- Navigation hooks (`usePathname` etc.) in client components that render on dynamic routes go inside `<Suspense>` with a static fallback (see `src/components/layout/nav-links.tsx`), otherwise Cache Components prerendering fails.
- `npx shadcn add` can generate `import { cn } from "cn"` and install the unrelated `cn` package: change the import to `@/lib/utils` and uninstall it. Merge `buttonVariants(...)` classes with `cn()` when overriding.

- Code, comments, commit messages, UI copy: English.
- Server Components by default; `"use client"` only for interactive leaves.
- Async request APIs: `await params` / `await searchParams` (`PageProps<"/route">`, `LayoutProps<"/">` global helpers).
- Missing Shopify resource → `notFound()`. GraphQL errors → throw (handled by `error.tsx`), never render an empty page silently.
- `notFound()` inside `<Suspense>` streams the 404 UI with HTTP 200 (+ `noindex`) on the first request. Later requests get a real 404, but only if the lookup runs before `searchParams` is read.
- Render everything that does not depend on `searchParams` before awaiting it, so it lands in the prerendered HTML. PDP: `ProductPreview` is the static fallback of `ProductDetails`; keep both on the shared parts (`product-layout`, `product-gallery-layout`, `product-price`) so they do not shift. Client components get `ProductFormData`, not the full product.
- Partial Prefetching: never `await params` / `searchParams` at the top of a page. Pass the promise to a child inside `<Suspense>` (instant-navigation validation fails otherwise, even with `generateStaticParams`). See `src/app/collections/[handle]/page.tsx`.
- Collection browsing follows the `hydrogen-collection-browser` skill: `CollectionProvider` + GET form with explicit `action`, filter params from `FilterValue.input` through `serializeCollectionParams`, cursor pagination as links. The server grid is passed into the client browser as `children`.
- `robots.txt` / `sitemap.xml` are excluded from the proxy matcher so they stay publicly cacheable.
- Temporary files go to the scratchpad, not the repo.
