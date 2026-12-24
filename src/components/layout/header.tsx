import { getStandardRoute } from "@shopify/hydrogen";
import { ShoppingBag } from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/layout/logo";
import { MobileNav } from "@/components/layout/mobile-nav";
import { DesktopNav } from "@/components/layout/nav-links";
import { buttonVariants } from "@/components/ui/button";
import { getMenu } from "@/lib/catalog/menus";
import { routeTemplates } from "@/lib/route-templates";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

export async function Header() {
  const links = await getMenu(site.menus.main);

  return (
    <header className="bg-background/90 supports-backdrop-filter:bg-background/75 sticky top-0 z-40 border-b border-transparent backdrop-blur-md">
      <div className="container-page flex h-16 items-center gap-2 lg:h-20 lg:gap-8">
        <MobileNav links={links} />
        <Logo />
        <div className="flex flex-1 justify-center">
          <DesktopNav links={links} />
        </div>
        {/* The cart drawer and line count arrive with the cart (phase 5). */}
        <Link
          href={getStandardRoute(routeTemplates, "cart", {})}
          // No prefetch until the /cart route exists (phase 5).
          prefetch={false}
          aria-label="Cart"
          className={cn(
            buttonVariants({ variant: "ghost", size: "icon-lg" }),
            "rounded-full",
          )}
        >
          <ShoppingBag className="size-5" />
        </Link>
      </div>
    </header>
  );
}
