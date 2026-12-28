"use client";

import { useSyncExternalStore } from "react";

/**
 * Current time rounded down to `step`, or `null` in the server HTML: pages
 * are cached, so only the browser knows the time.
 */
export function useNow(step: number) {
  return useSyncExternalStore<number | null>(
    (onTick) => {
      const timer = setInterval(onTick, Math.min(step, 10_000));
      return () => clearInterval(timer);
    },
    () => Math.floor(Date.now() / step) * step,
    () => null,
  );
}
