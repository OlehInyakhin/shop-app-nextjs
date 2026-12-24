"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import type { NavLink } from "@/lib/catalog/menus";

/*
 * The current path is URL data: with Cache Components it is read inside
 * <Suspense>, and the prerendered shell shows the same links without the
 * active state (see next/dist/docs/messages/blocking-prerender-client-hook.md).
 */

type Pathname = string | null;

function isActive(pathname: Pathname, href: string) {
  if (!pathname) return false;
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

function MenuLink({
  link,
  pathname,
  className,
  onNavigate,
}: {
  link: NavLink;
  pathname: Pathname;
  className?: string;
  onNavigate?: () => void;
}) {
  if (link.external) {
    return (
      <a href={link.href} className={className} rel="noopener" target="_blank">
        {link.title}
      </a>
    );
  }
  return (
    <Link
      href={link.href}
      className={className}
      aria-current={isActive(pathname, link.href) ? "page" : undefined}
      onClick={onNavigate}
    >
      {link.title}
    </Link>
  );
}

function WithPathname({
  render,
}: {
  render: (pathname: Pathname) => ReactNode;
}) {
  return render(usePathname());
}

function ActivePath({ render }: { render: (pathname: Pathname) => ReactNode }) {
  return (
    <Suspense fallback={render(null)}>
      <WithPathname render={render} />
    </Suspense>
  );
}

const desktopLink =
  "rounded-full px-3.5 py-2 text-sm font-semibold transition-colors hover:bg-secondary aria-[current=page]:bg-secondary";

function DesktopNavView({
  links,
  pathname,
}: {
  links: NavLink[];
  pathname: Pathname;
}) {
  return (
    <ul className="flex items-center gap-1">
      {links.map((link) =>
        link.items.length ? (
          <li key={link.id} className="group relative">
            <span className="flex items-center">
              <MenuLink
                link={link}
                pathname={pathname}
                className={desktopLink}
              />
              <ChevronDown
                aria-hidden
                className="-ml-2 size-4 transition-transform group-focus-within:rotate-180 group-hover:rotate-180"
              />
            </span>
            <ul className="bg-popover invisible absolute top-full left-0 min-w-52 translate-y-1 rounded-2xl border p-2 opacity-0 shadow-lg transition group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
              {link.items.map((child) => (
                <li key={child.id}>
                  <MenuLink
                    link={child}
                    pathname={pathname}
                    className="hover:bg-secondary aria-[current=page]:bg-secondary block rounded-xl px-3 py-2 text-sm font-medium"
                  />
                </li>
              ))}
            </ul>
          </li>
        ) : (
          <li key={link.id}>
            <MenuLink link={link} pathname={pathname} className={desktopLink} />
          </li>
        ),
      )}
    </ul>
  );
}

/** Desktop navigation. Child items open on hover or keyboard focus. */
export function DesktopNav({ links }: { links: NavLink[] }) {
  return (
    <nav aria-label="Main" className="hidden lg:block">
      <ActivePath
        render={(pathname) => (
          <DesktopNavView links={links} pathname={pathname} />
        )}
      />
    </nav>
  );
}

function MobileNavView({
  links,
  pathname,
  onNavigate,
}: {
  links: NavLink[];
  pathname: Pathname;
  onNavigate: () => void;
}) {
  return (
    <ul className="flex flex-col gap-1">
      {links.map((link) => (
        <li key={link.id}>
          <MenuLink
            link={link}
            pathname={pathname}
            onNavigate={onNavigate}
            className="hover:bg-secondary aria-[current=page]:bg-secondary block rounded-2xl px-4 py-3 text-2xl font-extrabold tracking-tight"
          />
          {link.items.length ? (
            <ul className="mb-2 ml-4 flex flex-col">
              {link.items.map((child) => (
                <li key={child.id}>
                  <MenuLink
                    link={child}
                    pathname={pathname}
                    onNavigate={onNavigate}
                    className="text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground block px-4 py-2 text-base font-semibold"
                  />
                </li>
              ))}
            </ul>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/** Stacked links for the mobile sheet; `onNavigate` closes the sheet. */
export function MobileNavLinks({
  links,
  onNavigate,
}: {
  links: NavLink[];
  onNavigate: () => void;
}) {
  return (
    <ActivePath
      render={(pathname) => (
        <MobileNavView
          links={links}
          pathname={pathname}
          onNavigate={onNavigate}
        />
      )}
    />
  );
}
