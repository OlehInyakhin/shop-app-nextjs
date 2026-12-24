import "server-only";

import { getStandardRoute, gql, type StorefrontApi } from "@shopify/hydrogen";
import { cacheLife, cacheTag } from "next/cache";

import { cacheTags } from "@/lib/cache-tags";
import { assertNoGraphQLErrors } from "@/lib/catalog/errors";
import { getStorefrontEnv } from "@/lib/env";
import { routeTemplates } from "@/lib/route-templates";
import { staticStorefrontClient } from "@/lib/storefront-static";

const MENU_ITEM_FRAGMENT = gql(`
  fragment MenuItemFields on MenuItem {
    id
    title
    type
    url
    resource {
      __typename
      ... on Collection { handle }
      ... on Product { handle }
      ... on Page { handle }
      ... on ShopPolicy { handle }
    }
  }
`);

// Two levels: top items and one row of children (dropdown / mobile groups).
const MENU_QUERY = gql(
  `
  query Menu($handle: String!, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    menu(handle: $handle) {
      items {
        ...MenuItemFields
        items {
          ...MenuItemFields
        }
      }
    }
  }
`,
  [MENU_ITEM_FRAGMENT],
);

type TopMenuItem = NonNullable<
  StorefrontApi.ResultOf<typeof MENU_QUERY>["menu"]
>["items"][number];
type MenuItemFields = TopMenuItem["items"][number];

/** A menu link resolved to a local route (or an external URL). */
export interface NavLink {
  id: string;
  title: string;
  href: string;
  external: boolean;
  items: NavLink[];
}

/** Shopify's catalog page ("Shop all") is the `all` collection. */
const CATALOG_COLLECTION_HANDLE = "all";

function localPath(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname !== getStorefrontEnv().storeDomain) return null;
    return `${parsed.pathname}${parsed.search}` || "/";
  } catch {
    // Relative URLs (e.g. "/pages/about") are already local.
    return url.startsWith("/") ? url : null;
  }
}

function resolveHref(item: MenuItemFields): Pick<NavLink, "href" | "external"> {
  const handle =
    item.resource && "handle" in item.resource ? item.resource.handle : null;
  const local = (href: string) => ({ href, external: false });

  switch (item.type) {
    case "FRONTPAGE":
      return local("/");
    case "CATALOG":
      return local(
        getStandardRoute(routeTemplates, "collection", {
          collectionHandle: CATALOG_COLLECTION_HANDLE,
        }),
      );
    case "COLLECTIONS":
      return local(getStandardRoute(routeTemplates, "collectionList", {}));
    case "SEARCH":
      return local(getStandardRoute(routeTemplates, "search", {}));
    case "COLLECTION":
      if (handle) {
        return local(
          getStandardRoute(routeTemplates, "collection", {
            collectionHandle: handle,
          }),
        );
      }
      break;
    case "PRODUCT":
      if (handle) {
        return local(
          getStandardRoute(routeTemplates, "product", {
            productHandle: handle,
          }),
        );
      }
      break;
    case "PAGE":
      if (handle) {
        return local(
          getStandardRoute(routeTemplates, "page", { pageHandle: handle }),
        );
      }
      break;
    case "SHOP_POLICY":
      if (handle) {
        return local(
          getStandardRoute(routeTemplates, "policy", { policyHandle: handle }),
        );
      }
      break;
  }

  // HTTP links and anything without a known resource: keep links to the
  // store's own domain local, everything else opens as an external link.
  const path = localPath(item.url);
  return path ? local(path) : { href: item.url ?? "/", external: true };
}

function toNavLink(
  item: MenuItemFields & { items?: MenuItemFields[] },
): NavLink {
  return {
    id: item.id,
    title: item.title,
    ...resolveHref(item),
    items: (item.items ?? []).map(toNavLink),
  };
}

/** Menu by handle (Admin → Content → Menus); empty when the menu is missing. */
export async function getMenu(handle: string): Promise<NavLink[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.menus);

  const { data, errors } = await staticStorefrontClient.graphql(MENU_QUERY, {
    variables: { handle },
  });
  assertNoGraphQLErrors("Menu", errors);

  return (data?.menu?.items ?? []).map(toNavLink);
}
