"use client";

import { Menu } from "lucide-react";
import { useState } from "react";

import { MobileNavLinks } from "@/components/layout/nav-links";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { NavLink } from "@/lib/catalog/menus";
import { site } from "@/lib/site";

export function MobileNav({ links }: { links: NavLink[] }) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            size="icon-lg"
            className="rounded-full lg:hidden"
            aria-label="Open menu"
          />
        }
      >
        <Menu className="size-5" />
      </SheetTrigger>
      <SheetContent
        side="left"
        className="bg-background w-[88vw] max-w-sm rounded-r-[2rem] border-r-0 p-0"
      >
        <SheetHeader className="px-6 pt-6">
          <SheetTitle className="text-lg font-extrabold">
            {site.name}
          </SheetTitle>
          <SheetDescription>{site.tagline}</SheetDescription>
        </SheetHeader>
        <nav aria-label="Main" className="px-2 pb-8">
          <MobileNavLinks links={links} onNavigate={() => setOpen(false)} />
        </nav>
      </SheetContent>
    </Sheet>
  );
}
