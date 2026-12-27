"use client";

import type { CartErrorGroup } from "@shopify/hydrogen";
import { X } from "lucide-react";
import { useState } from "react";

import { useCart } from "@/lib/cart";

export function errorMessages(group: CartErrorGroup | undefined): string[] {
  if (!group) return [];
  return [...group.userErrors, ...group.warnings].map(({ message }) => message);
}

/**
 * Errors without an inline home: network, cart-level, and errors of lines
 * that are no longer in the cart. Line and code errors show next to them.
 */
export function CartErrorBanner() {
  const errors = useCart((state) => state.errors);
  const lines = useCart((state) => state.data.lines.nodes);
  const [dismissedAt, setDismissedAt] = useState(0);

  const lineIds = new Set(lines.map((line) => line.id));
  const messages = new Set([
    ...errors.network.map(({ message }) => message),
    ...errorMessages(errors.cart),
    ...[...errors.lines]
      .filter(([id]) => !lineIds.has(id))
      .flatMap(([, group]) => errorMessages(group)),
  ]);
  const updatedAt = errors.lastUpdatedAt ?? 0;

  if (messages.size === 0 || updatedAt <= dismissedAt) return null;

  return (
    <div
      role="alert"
      className="bg-destructive/10 text-destructive flex items-start gap-3 rounded-2xl px-4 py-3 text-sm"
    >
      <ul className="flex-1 space-y-1">
        {[...messages].map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
      <button
        type="button"
        aria-label="Dismiss message"
        onClick={() => setDismissedAt(updatedAt)}
        className="focus-visible:ring-ring rounded-full p-1 outline-none focus-visible:ring-2"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}
