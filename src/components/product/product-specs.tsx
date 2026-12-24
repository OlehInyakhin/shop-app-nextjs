import type { ProductDetail } from "@/lib/catalog/products";

// Order and labels of the product metafields shown as specs (`custom.*`,
// definitions in scripts/seed/catalog.json).
const SPEC_LABELS: Record<string, string> = {
  origin: "Origin",
  process: "Process",
  roast_level: "Roast level",
  altitude: "Altitude",
  capacity: "Capacity",
  material: "Material",
  dishwasher_safe: "Dishwasher safe",
  microwave_safe: "Microwave safe",
};

type Metafield = NonNullable<ProductDetail["metafields"][number]>;

function listValue(field: Metafield): string[] {
  try {
    const parsed: unknown = JSON.parse(field.value);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function specValue(field: Metafield): string {
  if (field.type === "boolean") return field.value === "true" ? "Yes" : "No";
  if (field.type.startsWith("list.")) return listValue(field).join(", ");
  return field.value;
}

/** Description, tasting notes and spec table, rendered on the server. */
export function ProductSpecs({ product }: { product: ProductDetail }) {
  const fields = product.metafields.filter((field) => field != null);
  const tastingNotes = fields.find((field) => field.key === "tasting_notes");
  const notes = tastingNotes ? listValue(tastingNotes) : [];
  const specs = Object.keys(SPEC_LABELS).flatMap((key) => {
    const field = fields.find((f) => f.key === key);
    return field
      ? [{ key, label: SPEC_LABELS[key], value: specValue(field) }]
      : [];
  });

  if (!product.descriptionHtml && notes.length === 0 && specs.length === 0) {
    return null;
  }

  return (
    <div className="border-border flex flex-col gap-8 border-t pt-8">
      {notes.length > 0 ? (
        <section
          aria-labelledby="tasting-notes"
          className="flex flex-col gap-3"
        >
          <h2 id="tasting-notes" className="text-sm font-semibold">
            Tasting notes
          </h2>
          <ul className="flex flex-wrap gap-2">
            {notes.map((note) => (
              <li
                key={note}
                className="bg-secondary rounded-full px-4 py-1.5 text-sm font-medium"
              >
                {note}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {product.descriptionHtml ? (
        <section
          aria-labelledby="product-description"
          className="flex flex-col gap-3"
        >
          <h2 id="product-description" className="text-sm font-semibold">
            Description
          </h2>
          <div
            // Merchant-authored HTML from the Shopify admin.
            dangerouslySetInnerHTML={{ __html: product.descriptionHtml }}
            className="text-muted-foreground [&_strong]:text-foreground flex flex-col gap-3 leading-7 [&_a]:underline [&_li]:ml-5 [&_ol]:list-decimal [&_ul]:list-disc"
          />
        </section>
      ) : null}

      {specs.length > 0 ? (
        <section
          aria-labelledby="product-details"
          className="flex flex-col gap-3"
        >
          <h2 id="product-details" className="text-sm font-semibold">
            Details
          </h2>
          <dl className="divide-border divide-y text-sm">
            {specs.map((spec) => (
              <div key={spec.key} className="flex justify-between gap-6 py-3">
                <dt className="text-muted-foreground">{spec.label}</dt>
                <dd className="text-right font-medium">{spec.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}
    </div>
  );
}
