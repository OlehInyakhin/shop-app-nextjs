export interface ShopifyMoney {
  amount: string;
  currencyCode: string;
}

export interface ShopifyImage {
  id?: string | null;
  url: string;
  altText?: string | null;
  width?: number | null;
  height?: number | null;
}

export interface ShopifySelectedOption {
  name: string;
  value: string;
}

export interface ProductCard {
  id: string;
  handle: string;
  title: string;
  image: ShopifyImage | null;
  price: ShopifyMoney | null;
}

export interface CollectionCard {
  id: string;
  handle: string;
  title: string;
  description: string;
  image: ShopifyImage | null;
}

export interface ShopifyProductVariant {
  id: string;
  title: string;
  availableForSale: boolean;
  price: ShopifyMoney | null;
  selectedOptions: ShopifySelectedOption[];
}

export interface ShopifyCollection {
  id: string;
  handle: string;
  title: string;
  description: string;
  image: ShopifyImage | null;
  products: ProductCard[];
}

export interface ShopifyProduct {
  id: string;
  handle: string;
  title: string;
  description: string;
  availableForSale: boolean;
  featuredImage: ShopifyImage | null;
  images: ShopifyImage[];
  minPrice: ShopifyMoney | null;
  maxPrice: ShopifyMoney | null;
  variants: ShopifyProductVariant[];
}

export interface ShopifyCart {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  totalAmount: ShopifyMoney | null;
}
