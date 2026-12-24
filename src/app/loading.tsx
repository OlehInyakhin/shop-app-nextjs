import { Skeleton } from "@/components/ui/skeleton";

/** Route-level fallback: page heading plus a product grid outline. */
export default function Loading() {
  return (
    <div
      className="container-page flex flex-col gap-10 py-12 lg:py-16"
      aria-busy="true"
      aria-label="Loading"
    >
      <div className="space-y-3">
        <Skeleton className="h-4 w-24 rounded-full" />
        <Skeleton className="h-10 w-72 max-w-full rounded-full" />
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="space-y-3">
            <Skeleton className="rounded-card aspect-[4/5]" />
            <Skeleton className="h-5 w-3/4 rounded-full" />
            <Skeleton className="h-4 w-1/3 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
