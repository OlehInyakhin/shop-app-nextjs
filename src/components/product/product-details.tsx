"use client";

import { ProductView } from "@shopify/hydrogen/react";
import { useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

import { ProductViewTracker } from "@/components/analytics/view-trackers";
import { AddToCart } from "@/components/product/add-to-cart";
import { ProductProvider, useProduct } from "@/components/product/product-form";
import { ProductGallery } from "@/components/product/product-gallery";
import {
  ProductBuyBox,
  productLayoutClass,
} from "@/components/product/product-layout";
import { ProductPrice } from "@/components/product/product-price";
import { VariantSelector } from "@/components/product/variant-selector";
import { openCartDrawer } from "@/lib/cart-drawer";
import type { ProductFormData } from "@/lib/catalog/products";
import { variantUrl } from "@/lib/variant-url";

export interface ProductDetailsProps {
  product: ProductFormData;
  /** Server-rendered type, title and rating. */
  heading: ReactNode;
  /** Delivery dates, shown while the selected variant can be bought. */
  delivery: ReactNode;
  /** Server-rendered description and specs, shown under the buy box. */
  children?: ReactNode;
}

export function ProductDetails({
  product,
  heading,
  delivery,
  children,
}: ProductDetailsProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  return (
    <ProductView
      context="page"
      product={product}
      className={productLayoutClass}
    >
      <ProductViewTracker product={product} />
      <ProductProvider
        product={product}
        onSelect={(result) => {
          router.replace(
            variantUrl(
              product,
              result.selectedOptions,
              result.selectedVariant?.product?.handle,
              searchParams,
            ),
            { scroll: false },
          );
        }}
      >
        <ProductGallery product={product} />
        <ProductBuyBox>
          <div className="flex flex-col gap-3">
            {heading}
            <SelectedPrice product={product} />
          </div>
          <VariantSelector product={product} searchParams={searchParams} />
          <AddToCart product={product} onAdded={openCartDrawer} />
          <WhenAvailable>{delivery}</WhenAvailable>
          {children}
        </ProductBuyBox>
      </ProductProvider>
    </ProductView>
  );
}

function WhenAvailable({ children }: { children: ReactNode }) {
  const { selectedVariant } = useProduct();
  return selectedVariant?.availableForSale ? children : null;
}

function SelectedPrice({ product }: { product: ProductFormData }) {
  const { selectedVariant } = useProduct();
  return <ProductPrice product={product} variant={selectedVariant} />;
}
