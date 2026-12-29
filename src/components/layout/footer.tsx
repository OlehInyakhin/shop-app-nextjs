import { getStandardRoute } from "@shopify/hydrogen";
import { cacheLife } from "next/cache";
import Link from "next/link";
import type { ReactNode } from "react";

import { Logo } from "@/components/layout/logo";
import { MenuAnchor } from "@/components/layout/menu-anchor";
import { getMenu, type NavLink } from "@/lib/catalog/menus";
import { getPage } from "@/lib/catalog/pages";
import { getPolicyLinks } from "@/lib/catalog/policies";
import { routeTemplates } from "@/lib/route-templates";
import { site } from "@/lib/site";

async function getCurrentYear() {
  "use cache";
  cacheLife("max");
  return new Date().getFullYear();
}

const footerLink = "font-semibold underline-offset-4 hover:underline";

/** A footer column from a Shopify menu; hidden while the menu is empty. */
function FooterNav({
  title,
  links,
  children,
}: {
  title: string;
  links: NavLink[];
  children?: ReactNode;
}) {
  if (!links.length) return null;
  return (
    <nav aria-label={title}>
      <h2 className="text-cream/70 text-xs font-bold tracking-[0.14em] uppercase">
        {title}
      </h2>
      <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3">
        {links.map((link) => (
          <li key={link.id}>
            <MenuAnchor link={link} className={footerLink} />
          </li>
        ))}
        {children}
      </ul>
    </nav>
  );
}

export async function Footer() {
  const [shopLinks, helpLinks, policies, privacyChoices, year] =
    await Promise.all([
      getMenu(site.menus.footer),
      getMenu(site.menus.footerHelp),
      getPolicyLinks(),
      getPage(site.privacyChoicesPage),
      getCurrentYear(),
    ]);
  const legalLinks = policies.map(({ handle, title }) => ({
    href: getStandardRoute(routeTemplates, "policy", { policyHandle: handle }),
    title,
  }));
  if (privacyChoices) {
    legalLinks.push({
      href: getStandardRoute(routeTemplates, "page", {
        pageHandle: privacyChoices.handle,
      }),
      title: privacyChoices.title,
    });
  }

  return (
    <footer className="bg-espresso text-cream rounded-t-sheet mt-16 lg:mt-24">
      <div className="container-page grid gap-12 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr] lg:py-20">
        <div className="max-w-sm space-y-4 sm:col-span-2 lg:col-span-1">
          <Logo className="[&>span]:bg-cream [&>span]:text-espresso" />
          <p className="text-cream/85 text-base leading-7">{site.tagline}</p>
        </div>

        <FooterNav title="Shop" links={shopLinks}>
          <li>
            <Link
              href={getStandardRoute(routeTemplates, "cart", {})}
              prefetch={false}
              className={footerLink}
            >
              Cart
            </Link>
          </li>
        </FooterNav>
        <FooterNav title="Help" links={helpLinks} />
      </div>

      <div className="container-page">
        <div className="border-cream/15 text-cream/70 flex flex-col gap-2 border-t py-6 text-sm sm:flex-row sm:justify-between">
          <p>
            © {year} {site.name}
          </p>
          {legalLinks.length ? (
            <nav aria-label="Policies">
              <ul className="flex flex-wrap gap-x-5 gap-y-2">
                {legalLinks.map(({ href, title }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="underline-offset-4 hover:underline"
                    >
                      {title}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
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
