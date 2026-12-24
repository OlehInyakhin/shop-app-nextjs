"use client";

import { ShoppingBag } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { cn } from "@/lib/utils";

/** Header cart link with the live line count. The drawer comes in phase 5. */
export function CartLink({ href }: { href: string }) {
  const count = useCart((state) => state.data?.totalQuantity ?? 0);

  return (
    <Link
      href={href}
      // No prefetch until the /cart route exists (phase 5).
      prefetch={false}
      aria-label={
        count > 0 ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart"
      }
      className={cn(
        buttonVariants({ variant: "ghost", size: "icon-lg" }),
        "relative rounded-full",
      )}
    >
      <ShoppingBag className="size-5" />
      {count > 0 ? (
        <span
          aria-hidden
          className="bg-primary text-primary-foreground absolute top-1 right-1 flex size-4.5 items-center justify-center rounded-full text-[0.625rem] font-bold tabular-nums"
        >
          {count > 99 ? "99" : count}
        </span>
      ) : null}
    </Link>
  );
}
