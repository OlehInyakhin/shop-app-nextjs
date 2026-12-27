import { getStandardRoute } from "@shopify/hydrogen";
import { cacheLife } from "next/cache";
import Link from "next/link";

import { Logo } from "@/components/layout/logo";
import { MenuAnchor } from "@/components/layout/menu-anchor";
import { getMenu } from "@/lib/catalog/menus";
import { routeTemplates } from "@/lib/route-templates";
import { site } from "@/lib/site";

async function getCurrentYear() {
  "use cache";
  cacheLife("max");
  return new Date().getFullYear();
}

export async function Footer() {
  const [links, year] = await Promise.all([
    getMenu(site.menus.footer),
    getCurrentYear(),
  ]);

  return (
    <footer className="bg-espresso text-cream rounded-t-sheet mt-16 lg:mt-24">
      <div className="container-page grid gap-12 py-14 md:grid-cols-[1.4fr_1fr] lg:py-20">
        <div className="max-w-sm space-y-4">
          <Logo className="[&>span]:bg-cream [&>span]:text-espresso" />
          <p className="text-cream/85 text-base leading-7">{site.tagline}</p>
        </div>

        {links.length ? (
          <nav aria-label="Footer">
            <h2 className="text-cream/70 text-xs font-bold tracking-[0.14em] uppercase">
              Shop
            </h2>
            <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3">
              {links.map((link) => (
                <li key={link.id}>
                  <MenuAnchor
                    link={link}
                    className="font-semibold underline-offset-4 hover:underline"
                  />
                </li>
              ))}
              <li>
                <Link
                  href={getStandardRoute(routeTemplates, "cart", {})}
                  prefetch={false}
                  className="font-semibold underline-offset-4 hover:underline"
                >
                  Cart
                </Link>
              </li>
            </ul>
          </nav>
        ) : null}
      </div>

      <div className="container-page">
        <div className="border-cream/15 text-cream/70 flex flex-col gap-2 border-t py-6 text-sm sm:flex-row sm:justify-between">
          <p>
            © {year} {site.name}
          </p>
          <p>
            Photos:{" "}
            <a
              href="https://unsplash.com"
              rel="noopener"
              target="_blank"
              className="underline underline-offset-4"
            >
              Unsplash
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
