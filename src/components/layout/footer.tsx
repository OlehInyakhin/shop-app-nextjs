import Link from "next/link";

export function Footer() {
  return (
    <footer id="footer" className="mt-auto border-t border-black/17 bg-white">
      <div className="mx-auto max-w-[1240px] px-6 pt-12 pb-10">
        <div className="flex flex-col gap-12 lg:flex-row lg:justify-between">
          <div className="max-w-[285px]">
            <p className="text-2xl font-bold text-black">Funiro.</p>
            <p className="mt-12 text-base leading-6 text-[#9f9f9f]">
              400 University Drive Suite 200 Coral Gables,
              <br />
              FL 33134 USA
            </p>
          </div>

          <div className="grid gap-10 text-base sm:grid-cols-3 sm:gap-18">
            <div className="space-y-7">
              <p className="text-[#9f9f9f]">Links</p>
              <div className="flex flex-col gap-7 font-medium text-black">
                <Link href="/">Home</Link>
                <Link href="/#featured-products">Shop</Link>
                <Link href="/#inspiration">About</Link>
                <Link href="#footer">Contact</Link>
              </div>
            </div>

            <div className="space-y-7">
              <p className="text-[#9f9f9f]">Help</p>
              <div className="flex flex-col gap-7 font-medium text-black">
                <p>Payment Options</p>
                <p>Returns</p>
                <p>Privacy Policies</p>
              </div>
            </div>

            <div className="space-y-7">
              <p className="text-[#9f9f9f]">Newsletter</p>
              <form className="flex flex-wrap items-start gap-3 text-sm">
                <label className="min-w-[200px] border-b border-black pb-1 text-[#9f9f9f]">
                  <span className="sr-only">Email</span>
                  <input
                    type="email"
                    placeholder="Enter Your Email Address"
                    className="w-full border-0 bg-transparent p-0 text-sm outline-none placeholder:text-[#9f9f9f]"
                  />
                </label>
                <button
                  type="submit"
                  className="border-b border-black pb-1 text-sm font-medium tracking-[0.02em] text-black uppercase"
                >
                  Subscribe
                </button>
              </form>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-[#d9d9d9] pt-9">
          <p className="text-base text-black">
            2023 furino. All rights reverved
          </p>
        </div>
      </div>
    </footer>
  );
}
