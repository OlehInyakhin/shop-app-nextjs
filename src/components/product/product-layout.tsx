import type { ReactNode } from "react";

/** Two-column PDP grid, for the static preview and the interactive version. */
export const productLayoutClass =
  "grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-14 xl:gap-20";

/** Sticky column with the title, price, options and specs. */
export function ProductBuyBox({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-8 lg:sticky lg:top-28 lg:self-start">
      {children}
    </div>
  );
}
