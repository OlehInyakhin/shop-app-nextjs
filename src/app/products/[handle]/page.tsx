import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/shopify/format";
import { getProductByHandle } from "@/lib/shopify/storefront";

function getPriceLabel(
  minPrice: ReturnType<typeof formatMoney>,
  maxPrice: ReturnType<typeof formatMoney>,
) {
  if (minPrice && maxPrice && minPrice !== maxPrice) {
    return `${minPrice} - ${maxPrice}`;
  }

  return minPrice || maxPrice || "Цена скоро появится";
}

export async function generateMetadata(
  props: PageProps<"/products/[handle]">,
): Promise<Metadata> {
  const { handle } = await props.params;

  try {
    const product = await getProductByHandle(handle);

    if (!product) {
      return {
        title: "Товар не найден",
      };
    }

    return {
      title: product.title,
      description:
        product.description || `Товар ${product.title} в storefront.`,
    };
  } catch {
    return {
      title: "Товар",
    };
  }
}

export default function ProductPage(props: PageProps<"/products/[handle]">) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-6 py-14 lg:flex-row lg:items-start">
      <Suspense
        fallback={
          <div className="text-muted-foreground text-sm">
            Загрузка товара...
          </div>
        }
      >
        <ProductContent params={props.params} />
      </Suspense>
    </main>
  );
}

async function ProductContent({
  params,
}: Pick<PageProps<"/products/[handle]">, "params">) {
  const { handle } = await params;

  let product = null;

  try {
    product = await getProductByHandle(handle);
  } catch {
    product = null;
  }

  if (!product) {
    notFound();
  }

  const images =
    product.images.length > 0
      ? product.images
      : product.featuredImage
        ? [product.featuredImage]
        : [];
  const minPrice = formatMoney(product.minPrice);
  const maxPrice = formatMoney(product.maxPrice);
  const firstAvailableVariant = product.variants.find(
    (variant) => variant.availableForSale,
  );

  return (
    <>
      <section className="grid flex-1 gap-4 sm:grid-cols-2">
        {images.length > 0 ? (
          images.map((image, index) => (
            <div
              key={image.id || image.url}
              className="bg-muted relative aspect-square overflow-hidden rounded-3xl border"
            >
              <Image
                src={image.url}
                alt={image.altText || `${product.title} image ${index + 1}`}
                fill
                className="object-cover"
                sizes="(min-width: 1280px) 30vw, (min-width: 1024px) 40vw, 100vw"
              />
            </div>
          ))
        ) : (
          <div className="bg-muted text-muted-foreground flex aspect-square items-center justify-center rounded-3xl border text-sm">
            Изображение товара отсутствует
          </div>
        )}
      </section>

      <section className="w-full max-w-xl space-y-6 lg:sticky lg:top-28">
        <div className="space-y-3">
          <p className="text-muted-foreground text-sm">Товар</p>
          <h1 className="text-4xl font-semibold tracking-tight text-balance">
            {product.title}
          </h1>
          <p className="text-xl font-medium">
            {getPriceLabel(minPrice, maxPrice)}
          </p>
          <p className="text-muted-foreground text-sm leading-7">
            {product.description || "Описание товара будет добавлено позже."}
          </p>
        </div>

        <div className="space-y-4">
          <h2 className="text-sm font-medium">Варианты</h2>
          <div className="flex flex-wrap gap-3">
            {product.variants.length > 0 ? (
              product.variants.map((variant) => (
                <div
                  key={variant.id}
                  className="border-border bg-card min-w-32 rounded-2xl border px-4 py-3 text-sm"
                >
                  <p className="font-medium">{variant.title}</p>
                  <p className="text-muted-foreground mt-1">
                    {formatMoney(variant.price) || "Цена уточняется"}
                  </p>
                  <p className="text-muted-foreground mt-1 text-xs">
                    {variant.availableForSale ? "В наличии" : "Недоступен"}
                  </p>
                </div>
              ))
            ) : (
              <div className="text-muted-foreground text-sm">
                Варианты отсутствуют.
              </div>
            )}
          </div>
        </div>

        {firstAvailableVariant?.selectedOptions.length ? (
          <div className="space-y-3">
            <h2 className="text-sm font-medium">
              Опции первого доступного варианта
            </h2>
            <div className="flex flex-wrap gap-2">
              {firstAvailableVariant.selectedOptions.map((option) => (
                <span
                  key={`${option.name}-${option.value}`}
                  className="bg-secondary text-secondary-foreground rounded-full px-3 py-1 text-xs"
                >
                  {option.name}: {option.value}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        <div className="space-y-3">
          <Button
            disabled={!product.availableForSale || !firstAvailableVariant}
            className="w-full"
            size="lg"
          >
            {product.availableForSale && firstAvailableVariant
              ? "Add to cart появится на следующем этапе"
              : "Товар недоступен"}
          </Button>
          <p className="text-muted-foreground text-xs leading-5">
            На этом этапе PDP уже готов для навигации. Variant picker и cart
            flow будут подключены следующим шагом.
          </p>
        </div>
      </section>
    </>
  );
}
