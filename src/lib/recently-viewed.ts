/** Handles of viewed products, newest first. Stays in the browser. */
const STORAGE_KEY = "recently-viewed";
/** One more than is shown: the product being viewed is left out. */
const MAX_HANDLES = 5;

const listeners = new Set<() => void>();

/** The stored string: a stable snapshot for `useSyncExternalStore`. */
export function readRecentlyViewed(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    // Storage is blocked.
    return "";
  }
}

export function parseHandles(stored: string) {
  return stored.split(",").filter(Boolean);
}

export function addRecentlyViewed(handle: string) {
  const handles = parseHandles(readRecentlyViewed());
  const next = [handle, ...handles.filter((other) => other !== handle)];
  try {
    localStorage.setItem(STORAGE_KEY, next.slice(0, MAX_HANDLES).join(","));
  } catch {
    // Blocked or full: the section just does not show.
  }
  listeners.forEach((listener) => listener());
}

export function subscribeToRecentlyViewed(listener: () => void) {
  listeners.add(listener);
  // Other tabs.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}
