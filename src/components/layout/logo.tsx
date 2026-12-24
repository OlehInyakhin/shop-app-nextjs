import { Coffee } from "lucide-react";
import Link from "next/link";

import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn(
        "inline-flex items-center gap-2.5 rounded-full text-lg font-extrabold tracking-tight",
        className,
      )}
    >
      <span
        aria-hidden
        className="bg-primary text-primary-foreground grid size-9 place-items-center rounded-full"
      >
        <Coffee className="size-[18px]" strokeWidth={2.25} />
      </span>
      {site.name}
    </Link>
  );
}
