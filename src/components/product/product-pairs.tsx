import { ProductGrid } from "@/components/product/product-grid";
import { SectionHeading } from "@/components/shared/section-heading";
import { getProductPairs } from "@/lib/catalog/recommendations";

/** "Pairs well with" on the product page. */
export async function ProductPairs({ handle }: { handle: string }) {
  const products = await getProductPairs(handle);
  if (products.length === 0) return null;

  return (
    <section aria-labelledby="pairs" className="mt-16 lg:mt-24">
      <SectionHeading id="pairs" title="Pairs well with" />
      <div className="mt-8">
        <ProductGrid products={products} context="recommendation" />
      </div>
    </section>
  );
}
