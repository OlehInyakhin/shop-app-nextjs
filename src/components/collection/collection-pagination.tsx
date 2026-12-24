import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import type { CollectionPageData } from "@/lib/catalog/collections";
import { cn } from "@/lib/utils";

interface CollectionPaginationProps {
  pageInfo: CollectionPageData["pageInfo"];
  /** The current URL search string; filters and sort carry over. */
  search: string;
  path: string;
}

/** Cursor pagination as plain GET links, so it works without JavaScript. */
export function CollectionPagination({
  pageInfo,
  search,
  path,
}: CollectionPaginationProps) {
  if (!pageInfo.hasNextPage && !pageInfo.hasPreviousPage) return null;

  const hrefWith = (key: "after" | "before", cursor: string | null) => {
    const params = new URLSearchParams(search);
    params.delete("after");
    params.delete("before");
    if (cursor) params.set(key, cursor);
    const query = params.toString();
    return query ? `${path}?${query}` : path;
  };
  const linkClass = cn(buttonVariants({ variant: "outline", size: "pill" }));

  return (
    <nav
      aria-label="Pagination"
      className="mt-12 flex items-center justify-center gap-3"
    >
      {pageInfo.hasPreviousPage ? (
        <Link
          href={hrefWith("before", pageInfo.startCursor)}
          className={linkClass}
          rel="prev"
        >
          <ArrowLeft aria-hidden="true" />
          Previous
        </Link>
      ) : null}
      {pageInfo.hasNextPage ? (
        <Link
          href={hrefWith("after", pageInfo.endCursor)}
          className={linkClass}
          rel="next"
        >
          Next
          <ArrowRight aria-hidden="true" />
        </Link>
      ) : null}
    </nav>
  );
}
