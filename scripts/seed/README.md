# Catalog seed

Fills the dev store with the Kiln & Bean catalog (coffee, ceramics, gifts) from `catalog.json` through the Admin API (Shopify CLI).

```bash
shopify store auth -s nextjs-headless-store-bgs2ipvn.myshopify.com --scopes ...   # once, see the root README
npm run seed                                  # all steps
npm run seed -- products everyday-mug         # one step, optionally some product handles
```

Steps run in this order: `definitions`, `glazes`, `products`, `stock`, `collections`, `pages`, `menus`, `content`, `reviews`, `pairs`, `rewards`, `promo`.

- `definitions`: enables `shopify.color-pattern` and creates the `custom.*` product metafield definitions (Storefront read access).
- `glazes`: upserts `shopify--color-pattern` metaobjects. These are the swatches behind the `Glaze` option.
- `products`: runs `productSet` by handle, so rerunning updates products in place. Media are replaced on every run. It also sets metafields and publishes to the Headless channel. Stock from `productSet` applies only to new products.
- `stock`: keeps inventory only at `location` ("Shop location") and sets quantities. Storefront checks availability per market (`@inContext(country)`) and counts only locations that a delivery profile ships from. Stock at "My Custom Location" makes everything show as sold out.
- `collections`: deletes and recreates each collection (new IDs), so rerun `menus`, `content` and `rewards` after it. Collections marked `hidden` are not published.
- `pages`: creates or overwrites the pages in `pages.json` (About us, Shipping, Contact) by handle. The contact email is a placeholder. Shipping rates and times are repeated from the FAQ and `delivery_settings`: change them together. Policies are not seeded: they are legal texts, written in Settings > Policies.
- `menus`: rewrites `main-menu`, `footer` and `footer-help` (creates a missing one). Needs `pages` first.
- `content`: creates or syncs the metaobject definitions in `content.json` (Storefront read access) and upserts the entries by handle. The homepage is the `landing_page` entry `home`: its `sections` field lists section metaobjects (`section_hero`, `section_collections`, `section_products`, `section_features`, `section_faq`, `section_stories`, `section_looks`, `section_promo`, `section_marquee`, `section_quiz`) that the store owner can reorder, add or remove in the admin. References are written by handle (collections) or inline (items, sections). The entry `delivery_settings` / `default` sets the delivery dates on the product page. A field type cannot change in place: delete the definition in the admin first. A hero image is uploaded as a file; a changed image leaves the old file in Files.
- `reviews`: demo reviews from `reviews.json` as `customer_review` metaobjects (`product_review` is reserved by Shopify). The definition is publishable: only Active entries reach the Storefront API, so Draft is the moderation queue. Per product it writes `custom.reviews` (review references, newest first; Storefront cannot filter metaobjects by field) and the standard `reviews.rating` / `reviews.rating_count`. Entries are upserted as `{product}-{n}`; pass product handles to limit the step. Removing reviews from the json does not delete the old entries.
- `pairs`: complementary products (Search & Discovery metafield) from `pairs` in `catalog.json`.
- `rewards`: `cart_reward` metaobjects (progress bar and gift line of the cart) and one automatic Buy X Get Y discount per gift. A threshold changed in the admin must change in both places.
- `promo`: the discount code (10% off) of the `section_promo` entry, with the same start and end as its timer. Dates changed in the admin must change in both places.

`explore.mjs` runs one-off Admin queries: `node scripts/seed/explore.mjs '{ shop { name } }'`.

## Images

- `u:` entries are free-licence photos from [Unsplash](https://unsplash.com/license). Shopify downloads them from the Unsplash CDN.
- `m:` entries (videos in `content.json`) are free [Mixkit](https://mixkit.co/license/) clips by ID, downloaded and uploaded to Files once and shared by several stories.
- `a:` entries are files in `assets/`, uploaded through staged uploads. They were generated from Unsplash photos:
  - the coffee bags are labels drawn over a blank kraft pouch;
  - `everyday-mug-*` are glaze recolours of the white mug photo.
