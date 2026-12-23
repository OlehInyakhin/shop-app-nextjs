import type {
  CollectionCard,
  ProductCard,
  ShopifyCart,
  ShopifyCollection,
  ShopifyImage,
  ShopifyMoney,
  ShopifyProduct,
  ShopifyProductVariant,
} from "@/lib/shopify/types";

export function adaptMoney(
  value?: Partial<ShopifyMoney> | null,
): ShopifyMoney | null {
  if (!value?.amount || !value.currencyCode) {
    return null;
  }

  return {
    amount: value.amount,
    currencyCode: value.currencyCode,
  };
}

export function adaptImage(
  value?: Partial<ShopifyImage> | null,
): ShopifyImage | null {
  if (!value?.url) {
    return null;
  }

  return {
    id: value.id ?? null,
    url: value.url,
    altText: value.altText ?? null,
    width: value.width ?? null,
    height: value.height ?? null,
  };
}

export function adaptProductCard(
  value?: {
    id?: string | null;
    handle?: string | null;
    title?: string | null;
    featuredImage?: Partial<ShopifyImage> | null;
    priceRange?: {
      minVariantPrice?: Partial<ShopifyMoney> | null;
    } | null;
  } | null,
): ProductCard | null {
  if (!value?.id || !value.handle || !value.title) {
    return null;
  }

  return {
    id: value.id,
    handle: value.handle,
    title: value.title,
    image: adaptImage(value.featuredImage),
    price: adaptMoney(value.priceRange?.minVariantPrice),
  };
}

export function adaptCollectionCard(
  value?: {
    id?: string | null;
    handle?: string | null;
    title?: string | null;
    description?: string | null;
    image?: Partial<ShopifyImage> | null;
  } | null,
): CollectionCard | null {
  if (!value?.id || !value.handle || !value.title) {
    return null;
  }

  return {
    id: value.id,
    handle: value.handle,
    title: value.title,
    description: value.description ?? "",
    image: adaptImage(value.image),
  };
}

export function adaptProductVariant(
  value?: {
    id?: string | null;
    title?: string | null;
    availableForSale?: boolean | null;
    selectedOptions?: Array<{ name: string; value: string }> | null;
    price?: Partial<ShopifyMoney> | null;
  } | null,
): ShopifyProductVariant | null {
  if (!value?.id || !value.title || value.availableForSale == null) {
    return null;
  }

  return {
    id: value.id,
    title: value.title,
    availableForSale: value.availableForSale,
    price: adaptMoney(value.price),
    selectedOptions: value.selectedOptions ?? [],
  };
}

export function adaptCollection(
  value?: {
    id?: string | null;
    handle?: string | null;
    title?: string | null;
    description?: string | null;
    image?: Partial<ShopifyImage> | null;
    products?: {
      nodes?: Array<Parameters<typeof adaptProductCard>[0]>;
    } | null;
  } | null,
): ShopifyCollection | null {
  if (!value?.id || !value.handle || !value.title) {
    return null;
  }

  return {
    id: value.id,
    handle: value.handle,
    title: value.title,
    description: value.description ?? "",
    image: adaptImage(value.image),
    products:
      value.products?.nodes
        ?.map((product) => adaptProductCard(product))
        .filter((product): product is ProductCard => product !== null) ?? [],
  };
}

export function adaptProduct(
  value?: {
    id?: string | null;
    handle?: string | null;
    title?: string | null;
    description?: string | null;
    availableForSale?: boolean | null;
    featuredImage?: Partial<ShopifyImage> | null;
    images?: {
      nodes?: Array<Partial<ShopifyImage>>;
    } | null;
    priceRange?: {
      minVariantPrice?: Partial<ShopifyMoney> | null;
      maxVariantPrice?: Partial<ShopifyMoney> | null;
    } | null;
    variants?: {
      nodes?: Array<Parameters<typeof adaptProductVariant>[0]>;
    } | null;
  } | null,
): ShopifyProduct | null {
  if (
    !value?.id ||
    !value.handle ||
    !value.title ||
    value.availableForSale == null
  ) {
    return null;
  }

  return {
    id: value.id,
    handle: value.handle,
    title: value.title,
    description: value.description ?? "",
    availableForSale: value.availableForSale,
    featuredImage: adaptImage(value.featuredImage),
    images:
      value.images?.nodes
        ?.map((image) => adaptImage(image))
        .filter((image): image is ShopifyImage => image !== null) ?? [],
    minPrice: adaptMoney(value.priceRange?.minVariantPrice),
    maxPrice: adaptMoney(value.priceRange?.maxVariantPrice),
    variants:
      value.variants?.nodes
        ?.map((variant) => adaptProductVariant(variant))
        .filter(
          (variant): variant is ShopifyProductVariant => variant !== null,
        ) ?? [],
  };
}

export function adaptCart(
  value?: {
    id?: string | null;
    checkoutUrl?: string | null;
    totalQuantity?: number | null;
    cost?: {
      totalAmount?: Partial<ShopifyMoney> | null;
    } | null;
  } | null,
): ShopifyCart | null {
  if (!value?.id || !value.checkoutUrl || value.totalQuantity == null) {
    return null;
  }

  return {
    id: value.id,
    checkoutUrl: value.checkoutUrl,
    totalQuantity: value.totalQuantity,
    totalAmount: adaptMoney(value.cost?.totalAmount),
  };
}
