import type { ReactNode } from "react";

import { SectionHeading } from "@/components/shared/section-heading";
import { Skeleton } from "@/components/ui/skeleton";

/** Reading column shared by content pages and policies. */
export function TextPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <article className="mx-auto w-full max-w-3xl">
      <SectionHeading as="h1" title={title} />
      <div className="mt-8">{children}</div>
    </article>
  );
}

export function TextPageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-3xl">
      <Skeleton className="h-12 w-64 max-w-full" />
      <div className="mt-8 space-y-4">
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-2/3" />
      </div>
    </div>
  );
}
