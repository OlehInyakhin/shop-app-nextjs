import { Manrope } from "next/font/google";

/** One font instance shared by the root layout and global-error. */
export const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});
