import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { getProduct, getProductHandles } from "@/lib/catalog/products";
import { formatPrice, formatPriceRange } from "@/lib/money";

export async function generateStaticParams() {
  const handles = await getProductHandles();
  return handles.map((handle) => ({ handle }));
}

export async function generateMetadata(
  props: PageProps<"/products/[handle]">,
): Promise<Metadata> {
  const { handle } = await props.params;
  const product = await getProduct(handle);

  if (!product) return { title: "Product not found" };

  return {
    title: product.title,
    description: product.description || undefined,
  };
}

export default function ProductPage(props: PageProps<"/products/[handle]">) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-6 py-14 lg:flex-row lg:items-start">
      <Suspense
        fallback={
          <div className="text-muted-foreground text-sm">Loading product…</div>
        }
      >
        <ProductContent params={props.params} />
      </Suspense>
    </main>
  );
}

// Interim PDP: phase 4 replaces the variant list with the hydrogen-variant-form
// picker and wires add to cart.
async function ProductContent({
  params,
}: Pick<PageProps<"/products/[handle]">, "params">) {
  const { handle } = await params;
  const product = await getProduct(handle);

  if (!product) notFound();

  const images =
    product.images.nodes.length > 0
      ? product.images.nodes
      : product.featuredImage
        ? [product.featuredImage]
        : [];
  const firstAvailableVariant = product.variants.nodes.find(
    (variant) => variant.availableForSale,
  );

  return (
    <>
      <section className="grid flex-1 gap-4 sm:grid-cols-2">
        {images.length > 0 ? (
          images.map((image, index) => (
            <div
              key={image.id ?? image.url}
              className="bg-muted relative aspect-square overflow-hidden rounded-3xl border"
            >
              <Image
                src={image.url}
                alt={image.altText || `${product.title} image ${index + 1}`}
                fill
                className="object-cover"
                sizes="(min-width: 1280px) 30vw, (min-width: 1024px) 40vw, 100vw"
                priority={index === 0}
              />
            </div>
          ))
        ) : (
          <div className="bg-muted text-muted-foreground flex aspect-square items-center justify-center rounded-3xl border text-sm">
            No image
          </div>
        )}
      </section>

      <section className="w-full max-w-xl space-y-6 lg:sticky lg:top-28">
        <div className="space-y-3">
          <p className="text-muted-foreground text-sm">{product.vendor}</p>
          <h1 className="text-4xl font-semibold tracking-tight text-balance">
            {product.title}
          </h1>
          <p className="text-xl font-medium">
            {formatPriceRange(
              product.priceRange.minVariantPrice,
              product.priceRange.maxVariantPrice,
            )}
          </p>
          {product.description ? (
            <p className="text-muted-foreground text-sm leading-7">
              {product.description}
            </p>
          ) : null}
        </div>

        {product.variants.nodes.length > 1 ? (
          <div className="space-y-4">
            <h2 className="text-sm font-medium">Variants</h2>
            <div className="flex flex-wrap gap-3">
              {product.variants.nodes.map((variant) => (
                <div
                  key={variant.id}
                  className="border-border bg-card min-w-32 rounded-2xl border px-4 py-3 text-sm"
                >
                  <p className="font-medium">{variant.title}</p>
                  <p className="text-muted-foreground mt-1">
                    {formatPrice(variant.price)}
                  </p>
                  <p className="text-muted-foreground mt-1 text-xs">
                    {variant.availableForSale ? "In stock" : "Sold out"}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        <Button disabled className="w-full" size="lg">
          {firstAvailableVariant ? "Add to cart (phase 5)" : "Sold out"}
        </Button>
      </section>
    </>
  );
}
