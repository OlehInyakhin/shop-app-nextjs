import Link from "next/link";
import type { ComponentProps } from "react";

import type { NavLink } from "@/lib/catalog/menus";

interface MenuAnchorProps extends Pick<
  ComponentProps<typeof Link>,
  "aria-current" | "className" | "onClick"
> {
  link: NavLink;
}

/** A Shopify menu item: local routes use `next/link`, the rest a new tab. */
export function MenuAnchor({ link, ...props }: MenuAnchorProps) {
  if (link.external) {
    return (
      <a href={link.href} rel="noopener" target="_blank" {...props}>
        {link.title}
      </a>
    );
  }
  return (
    <Link href={link.href} {...props}>
      {link.title}
    </Link>
  );
}
