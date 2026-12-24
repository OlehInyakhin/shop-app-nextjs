"use client";

import { useEffect } from "react";

import { manrope } from "@/lib/fonts";

import "./globals.css";

/** Replaces the root layout when it fails, so it renders its own document. */
export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en" className={`${manrope.variable} h-full antialiased`}>
      <body className="flex min-h-full items-center justify-center p-6">
        <title>Something went wrong</title>
        <div className="bg-secondary rounded-sheet flex w-full max-w-xl flex-col items-center gap-5 px-6 py-14 text-center">
          <p className="text-muted-foreground text-sm font-bold tracking-[0.14em] uppercase">
            Error
          </p>
          <h1 className="text-4xl font-extrabold">Something went wrong</h1>
          <p className="text-muted-foreground max-w-md leading-7">
            The store could not load. Please try again in a moment.
          </p>
          <button
            type="button"
            onClick={retry}
            className="bg-primary text-primary-foreground h-11 rounded-full px-6 text-sm font-semibold"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
