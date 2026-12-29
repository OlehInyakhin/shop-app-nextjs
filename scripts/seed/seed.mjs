// Seeds the dev store catalog from catalog.json through the Admin API.
//
//   node scripts/seed/seed.mjs [step...]
//
// Steps: definitions, glazes, products, stock, collections, pages, menus, content,
// reviews, pairs, rewards, promo (default: all, in that order). Products and content entries are upserted by
// handle, so a rerun updates them in place; collections are recreated, so
// rerun menus, content and rewards after collections. Images: "u:" entries are Unsplash CDN photos Shopify downloads
// itself, "a:" entries are files in ./assets, uploaded through staged uploads.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { admin, log } from "./lib.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const catalog = JSON.parse(readFileSync(join(here, "catalog.json"), "utf8"));
const pages = JSON.parse(readFileSync(join(here, "pages.json"), "utf8"));

const PRODUCT_TYPES = { coffee: "Coffee", ceramic: "Ceramics", gift: "Gift" };
const COFFEE_CATEGORY = "fb-1-3";
const taxonomyCategory = (id) => `gid://shopify/TaxonomyCategory/${id}`;
const taxonomyValue = (id) => `gid://shopify/TaxonomyValue/${id}`;

// ---------------------------------------------------------------- definitions

const METAFIELD_DEFINITIONS = `#graphql
  query Definitions {
    metafieldDefinitions(first: 100, ownerType: PRODUCT) {
      nodes { namespace key }
    }
  }
`;

const ENABLE_STANDARD = `#graphql
  mutation EnableStandard($namespace: String!, $key: String!) {
    standardMetafieldDefinitionEnable(
      ownerType: PRODUCT
      namespace: $namespace
      key: $key
    ) {
      createdDefinition { id }
      userErrors { field message code }
    }
  }
`;

const CREATE_DEFINITION = `#graphql
  mutation CreateDefinition($definition: MetafieldDefinitionInput!) {
    metafieldDefinitionCreate(definition: $definition) {
      createdDefinition { id }
      userErrors { field message code }
    }
  }
`;

function seedDefinitions() {
  const existing = new Set(
    admin(METAFIELD_DEFINITIONS).metafieldDefinitions.nodes.map(
      (d) => `${d.namespace}.${d.key}`,
    ),
  );

  if (!existing.has("shopify.color-pattern")) {
    admin(ENABLE_STANDARD, { namespace: "shopify", key: "color-pattern" });
    log("enabled shopify.color-pattern");
  }

  for (const def of catalog.metafieldDefinitions) {
    if (existing.has(`custom.${def.key}`)) continue;
    admin(CREATE_DEFINITION, {
      definition: {
        ownerType: "PRODUCT",
        namespace: "custom",
        key: def.key,
        name: def.name,
        type: def.type,
        description: def.description || undefined,
        access: { storefront: "PUBLIC_READ" },
      },
    });
    log(`created custom.${def.key}`);
  }
}

// --------------------------------------------------------------------- glazes

const UPSERT_GLAZE = `#graphql
  mutation UpsertGlaze($handle: MetaobjectHandleInput!, $metaobject: MetaobjectUpsertInput!) {
    metaobjectUpsert(handle: $handle, metaobject: $metaobject) {
      metaobject { id handle }
      userErrors { field message code }
    }
  }
`;

const GLAZES = `#graphql
  query Glazes {
    metaobjects(type: "shopify--color-pattern", first: 100) {
      nodes { id handle }
    }
  }
`;

function seedGlazes() {
  for (const glaze of catalog.glazes) {
    admin(UPSERT_GLAZE, {
      handle: { type: "shopify--color-pattern", handle: glaze.handle },
      metaobject: {
        fields: [
          { key: "label", value: glaze.label },
          { key: "color", value: glaze.color },
          {
            key: "color_taxonomy_reference",
            value: JSON.stringify(glaze.colorTaxonomy.map(taxonomyValue)),
          },
          {
            key: "pattern_taxonomy_reference",
            value: taxonomyValue(glaze.pattern),
          },
        ],
      },
    });
    log(`glaze ${glaze.handle}`);
  }
}

function glazeIds() {
  const ids = Object.fromEntries(
    admin(GLAZES).metaobjects.nodes.map((n) => [n.handle, n.id]),
  );
  for (const g of catalog.glazes) {
    if (!ids[g.handle])
      throw new Error(`Glaze ${g.handle} missing: run the glazes step`);
  }
  return ids;
}

// --------------------------------------------------------------------- images

const STAGED_UPLOADS = `#graphql
  mutation StagedUploads($input: [StagedUploadInput!]!) {
    stagedUploadsCreate(input: $input) {
      stagedTargets { url resourceUrl parameters { name value } }
      userErrors { field message }
    }
  }
`;

const uploaded = new Map();

async function uploadAsset(file) {
  if (uploaded.has(file)) return uploaded.get(file);
  const path = join(here, "assets", file);
  const resourceUrl = await stagedUpload({
    filename: file,
    mimeType: "image/jpeg",
    resource: "IMAGE",
    bytes: readFileSync(path),
  });
  uploaded.set(file, resourceUrl);
  return resourceUrl;
}

async function stagedUpload({ filename, mimeType, resource, bytes }) {
  const { stagedUploadsCreate } = admin(STAGED_UPLOADS, {
    input: [
      {
        resource,
        filename,
        mimeType,
        httpMethod: "POST",
        fileSize: String(bytes.length),
      },
    ],
  });
  const target = stagedUploadsCreate.stagedTargets[0];
  const form = new FormData();
  for (const { name, value } of target.parameters) form.append(name, value);
  form.append("file", new Blob([bytes], { type: mimeType }), filename);
  const res = await fetch(target.url, { method: "POST", body: form });
  if (!res.ok)
    throw new Error(
      `Upload of ${filename} failed: ${res.status} ${await res.text()}`,
    );
  return target.resourceUrl;
}

async function imageSource(key) {
  const image = catalog.images[key];
  if (!image) throw new Error(`Unknown image ${key}`);
  const [kind, ref] = [image.src.slice(0, 2), image.src.slice(2)];
  const url =
    kind === "u:"
      ? `https://images.unsplash.com/${ref}?w=2000&q=80&fm=jpg`
      : await uploadAsset(ref);
  return { url, alt: image.alt };
}

async function fileInput(key) {
  const { url, alt } = await imageSource(key);
  // Shopify rejects a filename whose extension the source URL lacks (Unsplash
  // URLs have none), so only staged uploads get one.
  const filename = catalog.images[key].src.startsWith("a:")
    ? `${key}.jpg`
    : undefined;
  return { originalSource: url, alt, contentType: "IMAGE", filename };
}

// ------------------------------------------------------------------- products

const PRODUCT_SET = `#graphql
  mutation ProductSet($identifier: ProductSetIdentifiers!, $input: ProductSetInput!) {
    productSet(identifier: $identifier, input: $input, synchronous: true) {
      product { id handle }
      userErrors { field message code }
    }
  }
`;

const PUBLISH = `#graphql
  mutation Publish($id: ID!, $publicationId: ID!) {
    publishablePublish(id: $id, input: [{ publicationId: $publicationId }]) {
      userErrors { field message }
    }
  }
`;

const METAFIELDS_SET = `#graphql
  mutation MetafieldsSet($metafields: [MetafieldsSetInput!]!) {
    metafieldsSet(metafields: $metafields) {
      userErrors { field message code }
    }
  }
`;

const METAFIELD_TYPES = Object.fromEntries(
  catalog.metafieldDefinitions.map((d) => [d.key, d.type]),
);

function metafieldInputs(values = {}) {
  return Object.entries(values).map(([key, value]) => ({
    namespace: "custom",
    key,
    type: METAFIELD_TYPES[key],
    value: typeof value === "string" ? value : JSON.stringify(value),
  }));
}

function stock(soldOut) {
  return {
    inventoryPolicy: "DENY",
    inventoryItem: { tracked: true },
    // Applies on creation only; the stock step keeps existing items in line.
    inventoryQuantities: [
      {
        locationId: catalog.location,
        name: "available",
        quantity: soldOut ? 0 : catalog.defaultStock,
      },
    ],
  };
}

function skuOf(...parts) {
  return parts
    .join("-")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function coffeeShape(p) {
  const { sizes, grinds } = catalog.coffeeOptions;
  const files = await Promise.all(p.images.map(fileInput));
  const variants = sizes.flatMap((size) =>
    grinds.map((grind) => ({
      optionValues: [
        { optionName: "Size", name: size },
        { optionName: "Grind", name: grind },
      ],
      price: p.prices[size],
      compareAtPrice: p.compareAt?.[size] ?? null,
      sku: skuOf(p.handle, size, grind),
      ...stock(p.soldOut?.includes(size)),
    })),
  );
  return {
    category: taxonomyCategory(COFFEE_CATEGORY),
    files,
    productOptions: [
      { name: "Size", position: 1, values: sizes.map((name) => ({ name })) },
      { name: "Grind", position: 2, values: grinds.map((name) => ({ name })) },
    ],
    variants,
  };
}

async function glazedShape(p, glazes) {
  const variantFiles = await Promise.all(
    p.glazes.map((g) => fileInput(g.image)),
  );
  const extraFiles = await Promise.all((p.extraImages ?? []).map(fileInput));
  return {
    category: taxonomyCategory(p.category),
    files: [...variantFiles, ...extraFiles],
    productOptions: [
      {
        name: "Glaze",
        position: 1,
        linkedMetafield: {
          namespace: "shopify",
          key: "color-pattern",
          values: p.glazes.map((g) => glazes[g.glaze]),
        },
      },
    ],
    variants: p.glazes.map((g, i) => ({
      optionValues: [
        { optionName: "Glaze", linkedMetafieldValue: glazes[g.glaze] },
      ],
      price: p.price,
      compareAtPrice: p.compareAt ?? null,
      sku: skuOf(p.handle, g.glaze),
      file: variantFiles[i],
      ...stock(g.soldOut),
    })),
  };
}

async function singleShape(p) {
  return {
    category: taxonomyCategory(p.category),
    files: await Promise.all(p.images.map(fileInput)),
    productOptions: [
      { name: "Title", position: 1, values: [{ name: "Default Title" }] },
    ],
    variants: [
      {
        optionValues: [{ optionName: "Title", name: "Default Title" }],
        price: p.price,
        compareAtPrice: p.compareAt ?? null,
        sku: skuOf(p.handle),
        ...stock(p.soldOut),
      },
    ],
  };
}

async function seedProducts(only) {
  const glazes = glazeIds();
  const ids = {};
  for (const p of catalog.products) {
    if (only.length && !only.includes(p.handle)) continue;
    const shape =
      p.kind === "coffee"
        ? await coffeeShape(p)
        : p.glazes
          ? await glazedShape(p, glazes)
          : await singleShape(p);
    const { productSet } = admin(PRODUCT_SET, {
      identifier: { handle: p.handle },
      input: {
        handle: p.handle,
        title: p.title,
        descriptionHtml: p.description,
        vendor: catalog.vendor,
        productType: PRODUCT_TYPES[p.kind],
        tags: p.tags,
        status: "ACTIVE",
        ...shape,
      },
    });
    const id = productSet.product.id;
    // Set separately: productSet treats its metafields list as the full set and
    // trips over shopify.color-pattern, which the Glaze option owns.
    const metafields = metafieldInputs(p.metafields);
    // Keeps free gifts out of storefront search and sitemaps.
    if (p.kind === "gift")
      metafields.push({
        namespace: "seo",
        key: "hidden",
        type: "number_integer",
        value: "1",
      });
    if (metafields.length) {
      admin(METAFIELDS_SET, {
        metafields: metafields.map((m) => ({ ...m, ownerId: id })),
      });
    }
    admin(PUBLISH, { id, publicationId: catalog.publication });
    ids[p.handle] = id;
    log(`product ${p.handle} (${shape.variants.length} variants)`);
  }
  return ids;
}

// ---------------------------------------------------------------------- stock
//
// Storefront availability in a market context (@inContext(country)) only
// counts locations that a delivery profile ships from. catalog.location must be
// such a location ("Shop location"); stock anywhere else makes products show as
// sold out. This step moves every seeded item to that location only and sets
// the quantities from catalog.json.

const VARIANT_INVENTORY = `#graphql
  query VariantInventory($handle: String!) {
    productByIdentifier(identifier: { handle: $handle }) {
      variants(first: 100) {
        nodes {
          sku
          inventoryItem {
            id
            inventoryLevels(first: 10) {
              nodes { location { id } }
            }
          }
        }
      }
    }
  }
`;

const TOGGLE_LOCATIONS = `#graphql
  mutation ToggleLocations($id: ID!, $updates: [InventoryBulkToggleActivationInput!]!) {
    inventoryBulkToggleActivation(inventoryItemId: $id, inventoryItemUpdates: $updates) {
      userErrors { field message code }
    }
  }
`;

const SET_QUANTITIES = `#graphql
  mutation SetQuantities($input: InventorySetQuantitiesInput!, $key: String!) {
    inventorySetQuantities(input: $input) @idempotent(key: $key) {
      userErrors { field message code }
    }
  }
`;

// sku -> sold out?, mirroring the variant shapes above.
function soldOutBySku(p) {
  if (p.kind === "coffee") {
    const { sizes, grinds } = catalog.coffeeOptions;
    return Object.fromEntries(
      sizes.flatMap((size) =>
        grinds.map((grind) => [
          skuOf(p.handle, size, grind),
          Boolean(p.soldOut?.includes(size)),
        ]),
      ),
    );
  }
  if (p.glazes) {
    return Object.fromEntries(
      p.glazes.map((g) => [skuOf(p.handle, g.glaze), Boolean(g.soldOut)]),
    );
  }
  return { [skuOf(p.handle)]: Boolean(p.soldOut) };
}

function seedStock(only) {
  for (const p of catalog.products) {
    if (only.length && !only.includes(p.handle)) continue;
    const soldOut = soldOutBySku(p);
    const variants =
      admin(VARIANT_INVENTORY, { handle: p.handle }).productByIdentifier
        ?.variants.nodes ?? [];
    if (!variants.length)
      throw new Error(`Product ${p.handle} missing: run products`);

    for (const { inventoryItem } of variants) {
      const active = inventoryItem.inventoryLevels.nodes.map(
        (n) => n.location.id,
      );
      const updates = [
        ...(active.includes(catalog.location)
          ? []
          : [{ locationId: catalog.location, activate: true }]),
        ...active
          .filter((id) => id !== catalog.location)
          .map((locationId) => ({ locationId, activate: false })),
      ];
      if (updates.length)
        admin(TOGGLE_LOCATIONS, { id: inventoryItem.id, updates });
    }

    admin(SET_QUANTITIES, {
      key: randomUUID(),
      input: {
        name: "available",
        reason: "correction",
        quantities: variants.map(({ sku, inventoryItem }) => ({
          inventoryItemId: inventoryItem.id,
          locationId: catalog.location,
          quantity: soldOut[sku] ? 0 : catalog.defaultStock,
          changeFromQuantity: null,
        })),
      },
    });
    log(`stock ${p.handle}`);
  }
}

// ---------------------------------------------------------------- collections

const COLLECTION_BY_HANDLE = `#graphql
  query CollectionByHandle($handle: String!) {
    collectionByHandle(handle: $handle) { id }
  }
`;

const PRODUCTS_BY_HANDLE = `#graphql
  query ProductsByHandle($query: String!) {
    products(first: 100, query: $query) { nodes { id handle } }
  }
`;

const COLLECTION_DELETE = `#graphql
  mutation CollectionDelete($id: ID!) {
    collectionDelete(input: { id: $id }) {
      deletedCollectionId
      userErrors { field message }
    }
  }
`;

const COLLECTION_CREATE = `#graphql
  mutation CollectionCreate($collection: CollectionCreateInput!) {
    collectionCreate(collection: $collection) {
      collection { id handle }
      userErrors { field message }
    }
  }
`;

function conditionFor(rule) {
  if (rule.column === "TYPE") {
    return {
      productType: {
        relation: "EQUALS",
        values: [rule.condition],
        matchType: "ANY",
      },
    };
  }
  if (rule.column === "TAG") {
    return {
      productTag: {
        relation: "TAGGED_WITH",
        values: [rule.condition],
        matchType: "ANY",
      },
    };
  }
  throw new Error(`Unsupported rule column ${rule.column}`);
}

async function seedCollections() {
  const handles = catalog.collections.flatMap((c) => c.products ?? []);
  const products = Object.fromEntries(
    admin(PRODUCTS_BY_HANDLE, {
      query: handles.map((h) => `handle:${h}`).join(" OR "),
    }).products.nodes.map((n) => [n.handle, n.id]),
  );

  for (const c of catalog.collections) {
    const existing = admin(COLLECTION_BY_HANDLE, {
      handle: c.handle,
    }).collectionByHandle;
    if (existing) admin(COLLECTION_DELETE, { id: existing.id });

    const inclusion = c.rules
      ? { matchType: c.match ?? "ALL", conditions: c.rules.map(conditionFor) }
      : {
          selections: c.products.map((h) => {
            if (!products[h])
              throw new Error(`Collection ${c.handle}: product ${h} missing`);
            return { productId: products[h] };
          }),
        };

    const { url, alt } = await imageSource(c.image);
    const { collectionCreate } = admin(COLLECTION_CREATE, {
      collection: {
        handle: c.handle,
        title: c.title,
        descriptionHtml: c.description,
        image: { src: url, altText: alt },
        sortOrder: c.rules ? "BEST_SELLING" : "MANUAL",
        sources: [{ source: { title: c.title, inclusion } }],
      },
    });
    // Hidden collections (gift tiers) feed discounts, not storefront listings.
    if (!c.hidden) {
      admin(PUBLISH, {
        id: collectionCreate.collection.id,
        publicationId: catalog.publication,
      });
    }
    log(`collection ${c.handle}${c.hidden ? " (hidden)" : ""}`);
  }
}

// ---------------------------------------------------------------------- pages

const PAGES = `#graphql
  query Pages { pages(first: 100) { nodes { id handle } } }
`;

const PAGE_CREATE = `#graphql
  mutation PageCreate($page: PageCreateInput!) {
    pageCreate(page: $page) {
      page { id }
      userErrors { field message code }
    }
  }
`;

const PAGE_UPDATE = `#graphql
  mutation PageUpdate($id: ID!, $page: PageUpdateInput!) {
    pageUpdate(id: $id, page: $page) {
      page { id }
      userErrors { field message code }
    }
  }
`;

const pageIds = () =>
  Object.fromEntries(admin(PAGES).pages.nodes.map((p) => [p.handle, p.id]));

function seedPages() {
  const ids = pageIds();
  for (const { handle, title, body } of pages) {
    const page = { handle, title, body: body.join("\n"), isPublished: true };
    const id = ids[handle];
    if (id) admin(PAGE_UPDATE, { id, page });
    else admin(PAGE_CREATE, { page });
    log(`page ${handle} ${id ? "updated" : "created"}`);
  }
}

// ---------------------------------------------------------------------- menus

const MENUS = `#graphql
  query Menus { menus(first: 20) { nodes { id handle } } }
`;

const MENU_UPDATE = `#graphql
  mutation MenuUpdate($id: ID!, $title: String!, $handle: String!, $items: [MenuItemUpdateInput!]!) {
    menuUpdate(id: $id, title: $title, handle: $handle, items: $items) {
      menu { id handle }
      userErrors { field message code }
    }
  }
`;

const MENU_CREATE = `#graphql
  mutation MenuCreate($title: String!, $handle: String!, $items: [MenuItemCreateInput!]!) {
    menuCreate(title: $title, handle: $handle, items: $items) {
      menu { id handle }
      userErrors { field message code }
    }
  }
`;

function seedMenus() {
  const pagesByHandle = pageIds();
  const menus = Object.fromEntries(
    admin(MENUS).menus.nodes.map((m) => [m.handle, m.id]),
  );
  const collections = {};
  const collectionId = (handle) =>
    (collections[handle] ??= admin(COLLECTION_BY_HANDLE, {
      handle,
    }).collectionByHandle?.id);

  for (const menu of catalog.menus) {
    const items = menu.items.map((item) => {
      const out = { title: item.title, type: item.type, tags: [], items: [] };
      if (item.collection) {
        out.resourceId = collectionId(item.collection);
        if (!out.resourceId)
          throw new Error(
            `Menu ${menu.handle}: collection ${item.collection} missing`,
          );
      }
      if (item.page) {
        out.resourceId = pagesByHandle[item.page];
        if (!out.resourceId)
          throw new Error(`Menu ${menu.handle}: page ${item.page} missing`);
      }
      return out;
    });
    const input = { title: menu.title, handle: menu.handle, items };
    const id = menus[menu.handle];
    if (id) admin(MENU_UPDATE, { id, ...input });
    else admin(MENU_CREATE, input);
    log(`menu ${menu.handle}`);
  }
}

// -------------------------------------------------------------------- content
// Homepage and other landing pages as metaobjects (content.json): a
// `landing_page` holds an ordered list of section metaobjects, which the store
// owner can reorder, add or remove in the admin.

const content = JSON.parse(readFileSync(join(here, "content.json"), "utf8"));

const DEFINITION_BY_TYPE = `#graphql
  query DefinitionByType($type: String!) {
    metaobjectDefinitionByType(type: $type) {
      id
      fieldDefinitions { key }
    }
  }
`;

const DEFINITION_CREATE = `#graphql
  mutation DefinitionCreate($definition: MetaobjectDefinitionCreateInput!) {
    metaobjectDefinitionCreate(definition: $definition) {
      metaobjectDefinition { id }
      userErrors { field message code }
    }
  }
`;

const DEFINITION_UPDATE = `#graphql
  mutation DefinitionUpdate($id: ID!, $definition: MetaobjectDefinitionUpdateInput!) {
    metaobjectDefinitionUpdate(id: $id, definition: $definition) {
      metaobjectDefinition { id }
      userErrors { field message code }
    }
  }
`;

const ENTRY_UPSERT = `#graphql
  mutation EntryUpsert($handle: MetaobjectHandleInput!, $metaobject: MetaobjectUpsertInput!) {
    metaobjectUpsert(handle: $handle, metaobject: $metaobject) {
      metaobject { id }
      userErrors { field message code }
    }
  }
`;

const ENTRY_IMAGE = `#graphql
  query EntryImage($handle: MetaobjectHandleInput!, $key: String!) {
    metaobjectByHandle(handle: $handle) {
      field(key: $key) {
        reference {
          ... on MediaImage { id alt }
          ... on Video { id alt }
        }
      }
    }
  }
`;

const FILE_CREATE = `#graphql
  mutation FileCreate($files: [FileCreateInput!]!) {
    fileCreate(files: $files) {
      files { id }
      userErrors { field message code }
    }
  }
`;

const FILE_STATUS = `#graphql
  query FileStatus($id: ID!) {
    node(id: $id) {
      ... on MediaImage { fileStatus }
      ... on Video { fileStatus }
    }
  }
`;

const sleep = (ms) =>
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

const definitionIds = {};
function definitionId(type) {
  const id = (definitionIds[type] ??= admin(DEFINITION_BY_TYPE, {
    type,
  }).metaobjectDefinitionByType?.id);
  if (!id) throw new Error(`Metaobject definition ${type} missing`);
  return id;
}

// content.json names referenced definitions by type; the Admin API validates
// references by definition ID.
function validationInput(name, value) {
  if (name === "metaobject_definition_type")
    return { name: "metaobject_definition_id", value: definitionId(value) };
  if (name === "metaobject_definition_types")
    return {
      name: "metaobject_definition_ids",
      value: JSON.stringify(value.map(definitionId)),
    };
  return {
    name,
    value: typeof value === "string" ? value : JSON.stringify(value),
  };
}

function fieldInput(field) {
  const validations = Object.entries(field.validations ?? {}).map(
    ([name, value]) => validationInput(name, value),
  );
  return {
    key: field.key,
    name: field.name,
    required: field.required ?? false,
    validations,
  };
}

function seedContentDefinitions() {
  for (const def of content.definitions) {
    const existing = admin(DEFINITION_BY_TYPE, {
      type: def.type,
    }).metaobjectDefinitionByType;
    if (!existing) {
      admin(DEFINITION_CREATE, {
        definition: {
          type: def.type,
          name: def.name,
          displayNameKey: def.displayNameKey,
          access: { storefront: "PUBLIC_READ" },
          fieldDefinitions: def.fields.map((f) => ({
            ...fieldInput(f),
            type: f.type,
          })),
        },
      });
      log(`definition ${def.type} created`);
      continue;
    }
    // Field types cannot change in place; everything else is synced.
    const keys = new Set(existing.fieldDefinitions.map((f) => f.key));
    admin(DEFINITION_UPDATE, {
      id: existing.id,
      definition: {
        name: def.name,
        displayNameKey: def.displayNameKey,
        access: { storefront: "PUBLIC_READ" },
        fieldDefinitions: def.fields.map((f) =>
          keys.has(f.key)
            ? { update: fieldInput(f) }
            : { create: { ...fieldInput(f), type: f.type } },
        ),
      },
    });
    log(`definition ${def.type} synced`);
  }
}

// Reuses the image the entry already points to when its alt text matches, so
// reruns do not pile up duplicate files.
function contentImage(type, handle, key, image) {
  const current = admin(ENTRY_IMAGE, { handle: { type, handle }, key })
    .metaobjectByHandle?.field?.reference;
  if (current?.alt === image.alt) return current.id;

  const url = `https://images.unsplash.com/${image.src.slice(2)}?w=2400&q=80&fm=jpg`;
  if (!image.src.startsWith("u:"))
    throw new Error(`Content image ${image.src}: only "u:" sources`);
  const { fileCreate } = admin(FILE_CREATE, {
    files: [{ originalSource: url, alt: image.alt, contentType: "IMAGE" }],
  });
  return readyFile(fileCreate.files[0].id, url);
}

function readyFile(id, name) {
  for (let i = 0; i < 30; i++) {
    const status = admin(FILE_STATUS, { id }).node?.fileStatus;
    if (status === "READY") return id;
    if (status === "FAILED") throw new Error(`File ${name} failed to process`);
    sleep(2000);
  }
  throw new Error(`File ${name} not ready after 60 s`);
}

const videoIds = new Map();

// "m:" entries are Mixkit clips by ID. Shopify takes videos only through a
// staged upload; several entries can share one file.
async function contentVideo(type, handle, key, video) {
  if (videoIds.has(video.src)) return videoIds.get(video.src);
  const current = admin(ENTRY_IMAGE, { handle: { type, handle }, key })
    .metaobjectByHandle?.field?.reference;
  let id = current?.alt === video.alt ? current.id : null;
  if (!id) {
    if (!video.src.startsWith("m:"))
      throw new Error(`Content video ${video.src}: only "m:" sources`);
    const clip = video.src.slice(2);
    const url = `https://assets.mixkit.co/videos/${clip}/${clip}-720.mp4`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Download of ${url} failed: ${res.status}`);
    const originalSource = await stagedUpload({
      filename: `story-${clip}.mp4`,
      mimeType: "video/mp4",
      resource: "VIDEO",
      bytes: Buffer.from(await res.arrayBuffer()),
    });
    const { fileCreate } = admin(FILE_CREATE, {
      files: [{ originalSource, alt: video.alt, contentType: "VIDEO" }],
    });
    id = readyFile(fileCreate.files[0].id, url);
    log(`video ${clip} uploaded`);
  }
  videoIds.set(video.src, id);
  return id;
}

const PRODUCT_VARIANTS = `#graphql
  query ProductVariants($handle: String!) {
    productByIdentifier(identifier: { handle: $handle }) {
      variants(first: 100) {
        nodes { id selectedOptions { value } }
      }
    }
  }
`;

// "product-handle" (first variant) or "product-handle:Option value".
function variantId(value) {
  const [handle, option] = value.split(":");
  const variants =
    admin(PRODUCT_VARIANTS, { handle }).productByIdentifier?.variants.nodes ??
    [];
  const variant = option
    ? variants.find((v) => v.selectedOptions.some((o) => o.value === option))
    : variants[0];
  if (!variant) throw new Error(`Variant ${value} missing`);
  return variant.id;
}

async function contentValue(entry, key, type, value, collectionId) {
  const ref = (handle) => {
    const id = collectionId(handle);
    if (!id)
      throw new Error(`${entry.handle}.${key}: collection ${handle} missing`);
    return id;
  };
  switch (type) {
    case "collection_reference":
      return ref(value);
    case "list.collection_reference":
      return JSON.stringify(value.map(ref));
    case "file_reference":
      return value.src.startsWith("m:")
        ? contentVideo(entry.type, entry.handle, key, value)
        : contentImage(entry.type, entry.handle, key, value);
    case "product_reference": {
      const id = admin(PRODUCT_ID_BY_HANDLE, { handle: value })
        .productByIdentifier?.id;
      if (!id)
        throw new Error(`${entry.handle}.${key}: product ${value} missing`);
      return id;
    }
    case "variant_reference":
      return variantId(value);
    case "metaobject_reference":
    case "mixed_reference":
      return upsertEntry(value, collectionId);
    case "list.metaobject_reference":
    case "list.mixed_reference":
      return JSON.stringify(await upsertEntries(value, collectionId));
    default:
      return typeof value === "string" ? value : JSON.stringify(value);
  }
}

const definitionsByType = Object.fromEntries(
  content.definitions.map((d) => [d.type, d]),
);

async function upsertEntries(entries, collectionId) {
  const ids = [];
  for (const entry of entries) ids.push(await upsertEntry(entry, collectionId));
  return ids;
}

async function upsertEntry(entry, collectionId) {
  const def = definitionsByType[entry.type];
  if (!def) throw new Error(`Unknown metaobject type ${entry.type}`);
  const fields = [];
  for (const { key, type } of def.fields) {
    const value = entry.fields[key];
    if (value === undefined) continue;
    fields.push({
      key,
      value: await contentValue(entry, key, type, value, collectionId),
    });
  }
  const { metaobjectUpsert } = admin(ENTRY_UPSERT, {
    handle: { type: entry.type, handle: entry.handle },
    metaobject: { fields },
  });
  log(`${entry.type} ${entry.handle}`);
  return metaobjectUpsert.metaobject.id;
}

async function seedContent() {
  seedContentDefinitions();
  const collections = {};
  const collectionId = (handle) =>
    (collections[handle] ??= admin(COLLECTION_BY_HANDLE, {
      handle,
    }).collectionByHandle?.id);
  await upsertEntries(content.pages, collectionId);
}

// -------------------------------------------------------------------- reviews
// Demo product reviews (reviews.json) as `customer_review` metaobjects. The
// definition is publishable: a Draft review stays out of the Storefront API,
// which is the moderation queue. Storefront cannot filter metaobjects by field,
// so each product lists its reviews in `custom.reviews` (newest first), next
// to the standard `reviews.rating` / `reviews.rating_count` aggregates.

const reviewsData = JSON.parse(
  readFileSync(join(here, "reviews.json"), "utf8"),
);

const PRODUCT_ID_BY_HANDLE = `#graphql
  query ProductIdByHandle($handle: String!) {
    productByIdentifier(identifier: { handle: $handle }) { id }
  }
`;

const REVIEW_METAFIELD_DEFINITIONS = `#graphql
  query ReviewMetafieldDefinitions {
    metafieldDefinitions(first: 100, ownerType: PRODUCT) {
      nodes { id namespace key access { storefront } }
    }
  }
`;

const ENABLE_STANDARD_PUBLIC = `#graphql
  mutation EnableStandardPublic($namespace: String!, $key: String!) {
    standardMetafieldDefinitionEnable(
      ownerType: PRODUCT
      namespace: $namespace
      key: $key
      access: { storefront: PUBLIC_READ }
    ) {
      createdDefinition { id }
      userErrors { field message code }
    }
  }
`;

const METAFIELD_DEFINITION_UPDATE = `#graphql
  mutation MetafieldDefinitionUpdate($definition: MetafieldDefinitionUpdateInput!) {
    metafieldDefinitionUpdate(definition: $definition) {
      updatedDefinition { id }
      userErrors { field message code }
    }
  }
`;

const REVIEW_METAFIELDS_SET = `#graphql
  mutation ReviewMetafieldsSet($metafields: [MetafieldsSetInput!]!) {
    metafieldsSet(metafields: $metafields) {
      metafields { id }
      userErrors { field message code }
    }
  }
`;

function seedReviewDefinitions() {
  const def = reviewsData.definition;
  const existing = admin(DEFINITION_BY_TYPE, {
    type: def.type,
  }).metaobjectDefinitionByType;
  const shared = {
    name: def.name,
    displayNameKey: def.displayNameKey,
    access: { storefront: "PUBLIC_READ" },
    capabilities: { publishable: { enabled: true } },
  };
  if (!existing) {
    admin(DEFINITION_CREATE, {
      definition: {
        type: def.type,
        ...shared,
        fieldDefinitions: def.fields.map((f) => ({
          ...fieldInput(f),
          type: f.type,
        })),
      },
    });
    log(`definition ${def.type} created`);
  } else {
    const keys = new Set(existing.fieldDefinitions.map((f) => f.key));
    admin(DEFINITION_UPDATE, {
      id: existing.id,
      definition: {
        ...shared,
        fieldDefinitions: def.fields.map((f) =>
          keys.has(f.key)
            ? { update: fieldInput(f) }
            : { create: { ...fieldInput(f), type: f.type } },
        ),
      },
    });
    log(`definition ${def.type} synced`);
  }

  const current = Object.fromEntries(
    admin(REVIEW_METAFIELD_DEFINITIONS).metafieldDefinitions.nodes.map((d) => [
      `${d.namespace}.${d.key}`,
      d,
    ]),
  );
  for (const key of ["rating", "rating_count"]) {
    const found = current[`reviews.${key}`];
    if (!found) {
      admin(ENABLE_STANDARD_PUBLIC, { namespace: "reviews", key });
      log(`enabled reviews.${key}`);
    } else if (found.access.storefront !== "PUBLIC_READ") {
      admin(METAFIELD_DEFINITION_UPDATE, {
        definition: {
          ownerType: "PRODUCT",
          namespace: "reviews",
          key,
          access: { storefront: "PUBLIC_READ" },
        },
      });
      log(`reviews.${key}: storefront access`);
    }
  }
  if (!current["custom.reviews"]) {
    admin(CREATE_DEFINITION, {
      definition: {
        ownerType: "PRODUCT",
        namespace: "custom",
        key: "reviews",
        name: "Reviews",
        type: "list.metaobject_reference",
        description:
          "Published reviews, newest first. Kept in sync by the seed and the review form.",
        validations: [
          { name: "metaobject_definition_id", value: definitionId(def.type) },
        ],
        access: { storefront: "PUBLIC_READ" },
      },
    });
    log("definition custom.reviews created");
  }
}

function seedReviews(only) {
  seedReviewDefinitions();
  for (const [handle, reviews] of Object.entries(reviewsData.reviews)) {
    if (only.length && !only.includes(handle)) continue;
    const productId = admin(PRODUCT_ID_BY_HANDLE, { handle })
      .productByIdentifier?.id;
    if (!productId) throw new Error(`Reviews: product ${handle} missing`);

    const sorted = [...reviews].sort((a, b) => b.date.localeCompare(a.date));
    const ids = sorted.map((review, index) => {
      const { metaobjectUpsert } = admin(ENTRY_UPSERT, {
        handle: { type: "customer_review", handle: `${handle}-${index + 1}` },
        metaobject: {
          capabilities: { publishable: { status: "ACTIVE" } },
          fields: [
            { key: "product", value: productId },
            {
              key: "rating",
              value: JSON.stringify({
                value: String(review.rating),
                scale_min: "1",
                scale_max: "5",
              }),
            },
            { key: "title", value: review.title },
            { key: "body", value: review.body },
            { key: "author", value: review.author },
            { key: "date", value: review.date },
          ],
        },
      });
      return metaobjectUpsert.metaobject.id;
    });

    const average =
      sorted.reduce((sum, review) => sum + review.rating, 0) / sorted.length;
    admin(REVIEW_METAFIELDS_SET, {
      metafields: [
        {
          ownerId: productId,
          namespace: "custom",
          key: "reviews",
          type: "list.metaobject_reference",
          value: JSON.stringify(ids),
        },
        {
          ownerId: productId,
          namespace: "reviews",
          key: "rating",
          type: "rating",
          value: JSON.stringify({
            value: average.toFixed(1),
            scale_min: "1.0",
            scale_max: "5.0",
          }),
        },
        {
          ownerId: productId,
          namespace: "reviews",
          key: "rating_count",
          type: "number_integer",
          value: String(sorted.length),
        },
      ],
    });
    log(`reviews ${handle}: ${sorted.length}, ${average.toFixed(1)}`);
  }
}

// ---------------------------------------------------------------------- pairs
// Complementary products of Search & Discovery: "Pairs well with" on the
// product page and suggestions in the cart. Editable in that app afterwards.

function productIds() {
  return Object.fromEntries(
    admin(PRODUCTS_BY_HANDLE, { query: "" }).products.nodes.map((n) => [
      n.handle,
      n.id,
    ]),
  );
}

function seedPairs() {
  const ids = productIds();
  admin(METAFIELDS_SET, {
    metafields: Object.entries(catalog.pairs).map(([handle, pairs]) => ({
      ownerId: ids[handle],
      namespace: "shopify--discovery--product_recommendation",
      key: "complementary_products",
      type: "list.product_reference",
      value: JSON.stringify(pairs.map((pair) => ids[pair])),
    })),
  });
  log(`pairs for ${Object.keys(catalog.pairs).length} products`);
}

// -------------------------------------------------------------------- rewards
// Cart value rewards: `cart_reward` metaobjects drive the progress bar and the
// gift line; an automatic Buy X Get Y discount per gift makes it free. The
// free shipping reward only describes the rate set in Settings > Shipping.

const REWARD_DEFINITION = {
  type: "cart_reward",
  name: "Cart reward",
  displayNameKey: "title",
  fields: [
    {
      key: "title",
      name: "Title (as in: You are $5 away from ...)",
      type: "single_line_text_field",
      required: true,
    },
    {
      key: "threshold",
      name: "Cart value, USD",
      type: "number_decimal",
      required: true,
    },
    {
      key: "gift",
      name: "Gift product (empty: free shipping)",
      type: "product_reference",
    },
  ],
};

const AUTOMATIC_DISCOUNTS = `#graphql
  query AutomaticDiscounts {
    discountNodes(first: 100, query: "method:automatic") {
      nodes {
        id
        discount { ... on DiscountAutomaticBxgy { title } }
      }
    }
  }
`;

const BXGY_CREATE = `#graphql
  mutation BxgyCreate($input: DiscountAutomaticBxgyInput!) {
    discountAutomaticBxgyCreate(automaticBxgyDiscount: $input) {
      automaticDiscountNode { id }
      userErrors { field message code }
    }
  }
`;

const BXGY_UPDATE = `#graphql
  mutation BxgyUpdate($id: ID!, $input: DiscountAutomaticBxgyInput!) {
    discountAutomaticBxgyUpdate(id: $id, automaticBxgyDiscount: $input) {
      automaticDiscountNode { id }
      userErrors { field message code }
    }
  }
`;

function seedRewards() {
  const def = REWARD_DEFINITION;
  const existing = admin(DEFINITION_BY_TYPE, { type: def.type });
  if (!existing.metaobjectDefinitionByType)
    admin(DEFINITION_CREATE, {
      definition: {
        type: def.type,
        name: def.name,
        displayNameKey: def.displayNameKey,
        access: { storefront: "PUBLIC_READ" },
        fieldDefinitions: def.fields.map((f) => ({
          ...fieldInput(f),
          type: f.type,
        })),
      },
    });

  const ids = productIds();
  const paid = admin(COLLECTION_BY_HANDLE, { handle: "all" });
  const paidCollection = paid.collectionByHandle?.id;
  if (!paidCollection) throw new Error("Collection all missing");
  const discounts = Object.fromEntries(
    admin(AUTOMATIC_DISCOUNTS).discountNodes.nodes.map((n) => [
      n.discount.title,
      n.id,
    ]),
  );

  for (const reward of catalog.rewards) {
    const giftId = reward.gift && ids[reward.gift];
    if (reward.gift && !giftId) throw new Error(`Gift ${reward.gift} missing`);
    admin(ENTRY_UPSERT, {
      handle: { type: def.type, handle: reward.handle },
      metaobject: {
        fields: [
          { key: "title", value: reward.title },
          { key: "threshold", value: reward.threshold },
          ...(giftId ? [{ key: "gift", value: giftId }] : []),
        ],
      },
    });
    log(`reward ${reward.handle}`);
    if (!giftId) continue;

    const title = `Free gift over $${Number(reward.threshold)}`;
    const id = discounts[title];
    const shared = {
      title,
      usesPerOrderLimit: "1",
      combinesWith: {
        productDiscounts: true,
        orderDiscounts: true,
        shippingDiscounts: true,
      },
    };
    // On update the collection and the gift are already set.
    if (id) {
      admin(BXGY_UPDATE, {
        id,
        input: {
          ...shared,
          customerBuys: {
            value: { amount: reward.threshold },
            items: { collections: { add: [paidCollection] } },
          },
        },
      });
    } else {
      admin(BXGY_CREATE, {
        input: {
          ...shared,
          startsAt: new Date().toISOString(),
          customerBuys: {
            value: { amount: reward.threshold },
            items: { collections: { add: [paidCollection] } },
          },
          customerGets: {
            value: {
              discountOnQuantity: { quantity: "1", effect: { percentage: 1 } },
            },
            items: { products: { productsToAdd: [giftId] } },
          },
        },
      });
    }
    log(`discount "${title}" ${id ? "updated" : "created"}`);
  }
}

// ---------------------------------------------------------------------- promo
// The discount code behind `section_promo`. It runs exactly as long as the
// timer in content.json shows, so the countdown is never made up.

const PROMO_PERCENTAGE = 0.1;

const CODE_DISCOUNT = `#graphql
  query CodeDiscount($code: String!) {
    codeDiscountNodeByCode(code: $code) { id }
  }
`;

const CODE_CREATE = `#graphql
  mutation CodeCreate($input: DiscountCodeBasicInput!) {
    discountCodeBasicCreate(basicCodeDiscount: $input) {
      codeDiscountNode { id }
      userErrors { field message code }
    }
  }
`;

const CODE_UPDATE = `#graphql
  mutation CodeUpdate($id: ID!, $input: DiscountCodeBasicInput!) {
    discountCodeBasicUpdate(id: $id, basicCodeDiscount: $input) {
      codeDiscountNode { id }
      userErrors { field message code }
    }
  }
`;

function seedPromo() {
  const promos = content.pages
    .flatMap((page) => page.fields.sections ?? [])
    .filter(({ type, fields }) => type === "section_promo" && fields.code);
  for (const { fields } of promos) {
    const { code } = fields;
    const input = {
      title: code,
      code,
      startsAt: fields.starts_at ?? new Date().toISOString(),
      endsAt: fields.ends_at ?? null,
      context: { all: "ALL" },
      customerGets: {
        value: { percentage: PROMO_PERCENTAGE },
        items: { all: true },
      },
      // Free gifts and free shipping keep working with the code.
      combinesWith: {
        productDiscounts: true,
        orderDiscounts: true,
        shippingDiscounts: true,
      },
    };
    const id = admin(CODE_DISCOUNT, { code }).codeDiscountNodeByCode?.id;
    if (id) admin(CODE_UPDATE, { id, input });
    else admin(CODE_CREATE, { input });
    log(`code ${code} ${id ? "updated" : "created"}`);
  }
}

// ----------------------------------------------------------------------- main

const STEPS = [
  "definitions",
  "glazes",
  "products",
  "stock",
  "collections",
  "pages",
  "menus",
  "content",
  "reviews",
  "pairs",
  "rewards",
  "promo",
];
const args = process.argv.slice(2);
const steps = args.filter((a) => STEPS.includes(a));
const productFilter = args.filter((a) => !STEPS.includes(a));

for (const step of steps.length ? steps : STEPS) {
  log(`== ${step}`);
  if (step === "definitions") seedDefinitions();
  if (step === "glazes") seedGlazes();
  if (step === "products") await seedProducts(productFilter);
  if (step === "stock") seedStock(productFilter);
  if (step === "collections") await seedCollections();
  if (step === "pages") seedPages();
  if (step === "menus") seedMenus();
  if (step === "content") await seedContent();
  if (step === "reviews") seedReviews(productFilter);
  if (step === "pairs") seedPairs();
  if (step === "rewards") seedRewards();
  if (step === "promo") seedPromo();
}
log("done");
