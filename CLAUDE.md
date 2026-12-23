@AGENTS.md

# Project: Shopify headless storefront on Next.js 16

Roadmap, decisions and open questions: `dev-plan.md` (Ukrainian). Read it before starting a phase and tick items off there when done.

## Store

- Dev store: `nextjs-headless-store-bgs2ipvn.myshopify.com` (admin: `https://admin.shopify.com/store/nextjs-headless-store-bgs2ipvn`), shop ID `80046325909`.
- Markets: US, CA. Currencies: USD, CAD. Language: EN. Storefront password-protected (dev store).
- Storefront API version: `2026-10`. Shopify drops versions after ~12 months: check the `x-shopify-api-version` response header when bumping.
- Content is still the default dev-store snowboards; the homepage design is a furniture store (open question in `dev-plan.md`).
- Admin API via Shopify CLI: `shopify store execute -s <domain> -q '...'`. Needs `shopify store auth` first (interactive, run by the owner). Mutations need `--allow-mutations` and explicit approval.
- Legacy custom apps can no longer be created in the admin (since 2026-01-01). Webhooks go through a Dev Dashboard app.

## Stack and decisions

- Next.js 16.5 App Router with `cacheComponents: true` and `reactCompiler: true`. Middleware is `src/proxy.ts` (exported `proxy`), not `middleware.ts`.
- Shopify data layer: **migrating to `@shopify/hydrogen` 2026.10** (framework-agnostic SDK; phase 1 of `dev-plan.md`). Until then the old layer in `src/lib/shopify/` (`@shopify/storefront-api-client` + codegen) is live; do not extend it, it will be deleted.
- After Hydrogen setup, its agent skills live in `.claude/skills/hydrogen-*`. Use them (they match the installed version) over memory or older blog posts; run `npx @shopify/hydrogen skills sync` after every Hydrogen upgrade.
- UI: Tailwind v4 (tokens in `src/app/globals.css` `@theme`), shadcn/ui style `base-nova` on Base UI (`npx shadcn add <component>`), `lucide-react` icons. Images via `next/image` from `cdn.shopify.com`.
- Cart: Hydrogen cart handlers + `CartProvider`, cart ID in a cookie. No zustand, no client-side persistence of cart data.

## Caching rules

- Catalog reads (products, collections, menus): `"use cache"` + `cacheLife(...)` + `cacheTag(...)`, using the static `private_no_buyer_context` client. Never call `headers()`, `cookies()` or read `searchParams` inside them.
- Tags: `products`, `product:{handle}`, `collections`, `collection:{handle}`, `menus`.
- Cart and customer data: request-scoped client, never cached.
- Invalidation: `revalidateTag(tag, "max")` from the webhook route. The one-argument `revalidateTag(tag)` is deprecated. `updateTag` only in Server Actions. No route segment `revalidate` exports.
- Pass search params into `use cache` functions as a string, not `URLSearchParams`.

## Env

Server-only values never go into client components or modules they import. Target names (Hydrogen canonical) are listed in `dev-plan.md`; `.env.example` holds the ones the current code reads. `.env*` is gitignored.

## Commands

- `npm run dev`, `npm run build`, `npm run lint`, `npm run typecheck`, `npm run format` / `format:check`.
- `npm run graphql-codegen`: regenerates `src/lib/shopify/generated/` (old layer only, goes away with the Hydrogen migration).
- Pre-commit (Husky) runs `format:check`, `lint`, `typecheck`. Run all three plus `build` before calling a phase done.

## Conventions

- Code, comments, commit messages, UI copy: English.
- Server Components by default; `"use client"` only for interactive leaves.
- Async request APIs: `await params` / `await searchParams` (`PageProps<"/route">`, `LayoutProps<"/">` global helpers).
- Missing Shopify resource → `notFound()`. GraphQL errors → log and throw (500), never render an empty page silently.
- Temporary files go to the scratchpad, not the repo.
