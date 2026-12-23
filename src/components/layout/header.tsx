import Image from "next/image";
import Link from "next/link";
import { Heart, Search, ShoppingCart, UserRound } from "lucide-react";

export function Header() {
  return (
    <header className="bg-background sticky top-0 z-30 border-b border-black/8">
      <div className="mx-auto flex w-full max-w-[1286px] items-center justify-between gap-6 px-6 py-7">
        <Link href="/" className="flex items-center gap-2.5">
          <Image
            src="/figma/home/logo-739411.png"
            alt="Furniro"
            width={50}
            height={32}
            className="h-8 w-auto"
          />
          <span className="text-[30px] font-bold tracking-tight text-[#000000]">
            Furniro
          </span>
        </Link>

        <nav className="hidden items-center gap-16 text-base font-medium text-[#000000] md:flex">
          <Link href="/" className="transition-opacity hover:opacity-70">
            Home
          </Link>
          <Link
            href="/#featured-products"
            className="transition-opacity hover:opacity-70"
          >
            Shop
          </Link>
          <Link
            href="/#inspiration"
            className="transition-opacity hover:opacity-70"
          >
            About
          </Link>
          <Link href="#footer" className="transition-opacity hover:opacity-70">
            Contact
          </Link>
        </nav>

        <div className="flex items-center gap-6 text-[#000000]">
          <Link href="#footer" aria-label="Account">
            <UserRound className="size-7 stroke-[1.8]" />
          </Link>
          <Link href="/#featured-products" aria-label="Search">
            <Search className="size-7 stroke-[1.8]" />
          </Link>
          <Link href="/#share" aria-label="Wishlist">
            <Heart className="size-7 stroke-[1.8]" />
          </Link>
          <Link href="/#featured-products" aria-label="Cart">
            <ShoppingCart className="size-7 stroke-[1.8]" />
          </Link>
        </div>
      </div>
    </header>
  );
}
