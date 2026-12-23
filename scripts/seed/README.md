# Catalog seed

Fills the dev store with the Kiln & Bean catalog (coffee, ceramics, gifts) from `catalog.json` through the Admin API (Shopify CLI).

```bash
shopify store auth -s nextjs-headless-store-bgs2ipvn.myshopify.com --scopes ...   # once, see the root README
npm run seed                                  # all steps
npm run seed -- products everyday-mug         # one step, optionally some product handles
```

Steps run in this order: `definitions`, `glazes`, `products`, `stock`, `collections`, `menus`.

- `definitions`: enables `shopify.color-pattern` and creates the `custom.*` product metafield definitions (Storefront read access).
- `glazes`: upserts `shopify--color-pattern` metaobjects. These are the swatches behind the `Glaze` option.
- `products`: runs `productSet` by handle, so rerunning updates products in place. Media are replaced on every run. It also sets metafields and publishes to the Headless channel. Stock from `productSet` applies only to new products.
- `stock`: keeps inventory only at `location` ("Shop location") and sets quantities. Storefront checks availability per market (`@inContext(country)`) and counts only locations that a delivery profile ships from. Stock at "My Custom Location" makes everything show as sold out.
- `collections`: deletes and recreates each collection (new IDs), so rerun `menus` after it. Collections marked `hidden` are not published.
- `menus`: rewrites `main-menu` and `footer`.

`explore.mjs` runs one-off Admin queries: `node scripts/seed/explore.mjs '{ shop { name } }'`.

## Images

- `u:` entries are free-licence photos from [Unsplash](https://unsplash.com/license). Shopify downloads them from the Unsplash CDN.
- `a:` entries are files in `assets/`, uploaded through staged uploads. They were generated from Unsplash photos:
  - the coffee bags are labels drawn over a blank kraft pouch;
  - `everyday-mug-*` are glaze recolours of the white mug photo.
