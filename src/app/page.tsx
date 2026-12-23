import { getStandardRoute } from "@shopify/hydrogen";
import Image from "next/image";
import Link from "next/link";

import { ProductGrid } from "@/components/product/product-grid";
import { getFeaturedCollections } from "@/lib/catalog/collections";
import { getFeaturedProducts } from "@/lib/catalog/products";
import { routeTemplates } from "@/lib/route-templates";

const rangeImages = [
  "/figma/home/range-dining.png",
  "/figma/home/range-living.png",
  "/figma/home/range-bedroom.png",
];

const shareImages = [
  {
    src: "/figma/home/share-1.png",
    className: "col-span-2 row-span-2",
  },
  {
    src: "/figma/home/share-2.png",
    className: "col-span-3 row-span-2",
  },
  {
    src: "/figma/home/share-3.png",
    className: "col-span-2 row-span-3",
  },
  {
    src: "/figma/home/share-4.png",
    className: "col-span-2 row-span-2",
  },
  {
    src: "/figma/home/share-5.png",
    className: "col-span-1 row-span-2",
  },
  {
    src: "/figma/home/share-6.png",
    className: "col-span-2 row-span-2",
  },
  {
    src: "/figma/home/share-7.png",
    className: "col-span-2 row-span-2",
  },
  {
    src: "/figma/home/share-8.png",
    className: "col-span-2 row-span-3",
  },
  {
    src: "/figma/home/share-9.png",
    className: "col-span-2 row-span-2",
  },
];

export default async function Home() {
  const [collections, products] = await Promise.all([
    getFeaturedCollections(3),
    getFeaturedProducts(8),
  ]);
  const rangeCards = rangeImages.map((image, index) => ({
    image,
    title: collections[index]?.title || ["Dining", "Living", "Bedroom"][index],
    href: collections[index]
      ? getStandardRoute(routeTemplates, "collection", {
          collectionHandle: collections[index].handle,
        })
      : "/",
  }));

  return (
    <main className="flex flex-1 flex-col bg-white">
      <section className="relative min-h-[calc(100vh-100px)] overflow-hidden">
        <Image
          src="/figma/home/hero-bg.png"
          alt="Scandinavian interior"
          fill
          priority
          className="object-cover"
          sizes="100vw"
        />
        <div className="relative mx-auto flex min-h-[calc(100vh-100px)] w-full max-w-[1440px] items-center justify-end px-6 py-16">
          <div className="w-full max-w-[643px] rounded-[10px] bg-[#fff3e3] px-10 py-15 shadow-[0_20px_60px_rgba(0,0,0,0.08)] sm:px-14">
            <p className="text-base font-semibold tracking-[0.19em] text-[#333333] uppercase">
              New Arrival
            </p>
            <h1 className="mt-1 text-4xl leading-[1.25] font-bold text-[#b88e2f] sm:text-[52px] sm:leading-[1.25]">
              Discover Our
              <br />
              New Collection
            </h1>
            <p className="mt-4 max-w-[546px] text-lg leading-[1.35] font-medium text-[#333333]">
              Lorem ipsum dolor sit amet, consectetur adipiscing elit. Ut elit
              tellus, luctus nec ullamcorper mattis.
            </p>
            <Link
              href="/#featured-products"
              className="mt-11 inline-flex bg-[#b88e2f] px-18 py-6 text-base font-bold text-white uppercase transition-opacity hover:opacity-90"
            >
              Buy Now
            </Link>
          </div>
        </div>
      </section>

      <section
        id="featured-collections"
        className="mx-auto w-full max-w-[1183px] px-6 py-14 sm:py-16"
      >
        <div className="text-center">
          <h2 className="text-3xl font-bold text-[#333333] sm:text-[32px]">
            Browse The Range
          </h2>
          <p className="mt-1 text-xl text-[#666666]">
            Lorem ipsum dolor sit amet, consectetur adipiscing elit.
          </p>
        </div>

        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {rangeCards.map((card) => (
            <Link key={card.title} href={card.href} className="group block">
              <div className="relative aspect-[381/480] overflow-hidden rounded-[10px] bg-[#f4f4f4]">
                <Image
                  src={card.image}
                  alt={card.title}
                  fill
                  className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  sizes="(min-width: 1024px) 28vw, 100vw"
                />
              </div>
              <h3 className="mt-7 text-center text-2xl font-semibold text-[#333333]">
                {card.title}
              </h3>
            </Link>
          ))}
        </div>
      </section>

      <section id="featured-products" className="px-6 py-14 sm:py-16">
        <div className="mx-auto w-full max-w-[1236px]">
          <h2 className="text-center text-[40px] leading-[1.2] font-bold text-[#3a3a3a]">
            Our Products
          </h2>
          <div className="mt-8">
            <ProductGrid
              products={products}
              emptyTitle="No products yet"
              emptyDescription="Products will appear here once they are published to the storefront."
            />
          </div>

          {products.length > 0 ? (
            <div className="mt-8 flex justify-center">
              <Link
                href="/#featured-products"
                className="inline-flex min-w-[245px] justify-center border border-[#b88e2f] px-6 py-3 text-base font-semibold text-[#b88e2f] transition-colors hover:bg-[#b88e2f] hover:text-white"
              >
                Show More
              </Link>
            </div>
          ) : null}
        </div>
      </section>

      <section
        id="inspiration"
        className="overflow-hidden bg-[#fcf8f3] px-6 py-11 sm:py-16"
      >
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-[422px] lg:pl-10">
            <h2 className="text-[40px] leading-[1.2] font-bold text-[#3a3a3a]">
              50+ Beautiful rooms inspiration
            </h2>
            <p className="mt-2 text-base leading-6 font-medium text-[#616161]">
              Our designer already made a lot of beautiful prototype of rooms
              that inspire you.
            </p>
            <Link
              href="/#share"
              className="mt-6 inline-flex bg-[#b88e2f] px-9 py-3 text-base font-semibold text-white transition-opacity hover:opacity-90"
            >
              Explore More
            </Link>
          </div>

          <div className="flex w-full max-w-[1196px] gap-6 overflow-x-auto pb-2">
            <div className="relative h-[582px] w-[404px] shrink-0 overflow-hidden">
              <Image
                src="/figma/home/inspiration-main.png"
                alt="Bedroom inspiration"
                fill
                className="object-cover"
                sizes="404px"
              />
              <div className="absolute bottom-6 left-6 bg-white/72 px-8 py-8 backdrop-blur-sm">
                <p className="text-base font-medium text-[#616161]">
                  01 - Bed Room
                </p>
                <p className="mt-2 text-[28px] leading-[1.2] font-semibold text-[#3a3a3a]">
                  Inner Peace
                </p>
              </div>
            </div>

            <div className="relative h-[486px] w-[372px] shrink-0 overflow-hidden">
              <Image
                src="/figma/home/inspiration-side-1.png"
                alt="Living room inspiration"
                fill
                className="object-cover"
                sizes="372px"
              />
            </div>

            <div className="relative h-[486px] w-[372px] shrink-0 overflow-hidden">
              <Image
                src="/figma/home/inspiration-side-2.png"
                alt="Additional interior inspiration"
                fill
                className="object-cover"
                sizes="372px"
              />
            </div>
          </div>
        </div>
      </section>

      <section id="share" className="overflow-hidden px-6 py-14 sm:py-16">
        <div className="mx-auto max-w-[1800px]">
          <div className="text-center">
            <p className="text-xl font-semibold text-[#616161]">
              Share your setup with
            </p>
            <h2 className="mt-2 text-[40px] leading-[1.2] font-bold text-[#3a3a3a]">
              #FuniroFurniture
            </h2>
          </div>

          <div className="mt-10 hidden grid-cols-9 grid-rows-6 gap-4 lg:grid">
            {shareImages.map((image, index) => (
              <div
                key={image.src}
                className={`relative overflow-hidden rounded-sm ${image.className}`}
              >
                <Image
                  src={image.src}
                  alt={`Funiro setup ${index + 1}`}
                  fill
                  className="object-cover"
                  sizes="(min-width: 1280px) 14vw, 100vw"
                />
              </div>
            ))}
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:hidden">
            {shareImages.slice(0, 6).map((image, index) => (
              <div
                key={image.src}
                className="relative aspect-[4/5] overflow-hidden rounded-sm"
              >
                <Image
                  src={image.src}
                  alt={`Funiro setup ${index + 1}`}
                  fill
                  className="object-cover"
                  sizes="(min-width: 640px) 50vw, 100vw"
                />
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
