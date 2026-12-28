import { getStandardRoute } from "@shopify/hydrogen";

import { CartLink } from "@/components/layout/cart-link";
import { Logo } from "@/components/layout/logo";
import { MobileNav } from "@/components/layout/mobile-nav";
import { DesktopNav } from "@/components/layout/nav-links";
import { SearchDialog } from "@/components/search/search-dialog";
import { getMenu } from "@/lib/catalog/menus";
import { routeTemplates } from "@/lib/route-templates";
import { site } from "@/lib/site";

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
        <div className="flex items-center gap-1">
          <SearchDialog />
          <CartLink href={getStandardRoute(routeTemplates, "cart", {})} />
        </div>
      </div>
    </header>
  );
}
