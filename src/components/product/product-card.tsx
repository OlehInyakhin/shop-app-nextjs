import Image from "next/image";
import Link from "next/link";

import { formatMoney } from "@/lib/shopify/format";
import type { ProductCard as ProductCardType } from "@/lib/shopify/types";

interface ProductCardProps {
  product: ProductCardType;
}

export function ProductCard({ product }: ProductCardProps) {
  const price = formatMoney(product.price);
  const subtitle = product.handle.replaceAll("-", " ");

  return (
    <Link
      href={`/products/${product.handle}`}
      className="group flex h-full flex-col overflow-hidden bg-[#f4f5f7] transition-transform duration-300 hover:-translate-y-1"
    >
      <div className="relative aspect-[285/301] overflow-hidden bg-[#f4f5f7]">
        {product.image ? (
          <Image
            src={product.image.url}
            alt={product.image.altText || product.title}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            sizes="(min-width: 1280px) 18vw, (min-width: 768px) 24vw, 100vw"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-[#898989]">
            Изображение появится позже
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 px-4 py-4">
        <h3 className="text-2xl leading-[1.2] font-semibold text-[#3a3a3a]">
          {product.title}
        </h3>
        <p className="line-clamp-1 text-base font-medium text-[#898989]">
          {subtitle}
        </p>
        <div className="mt-1 text-xl font-semibold text-[#3a3a3a]">
          {price || "Цена скоро появится"}
        </div>
      </div>
    </Link>
  );
}
