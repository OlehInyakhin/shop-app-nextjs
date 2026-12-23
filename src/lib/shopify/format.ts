import type { ShopifyMoney } from "@/lib/shopify/types";

export function formatMoney(value: ShopifyMoney | null) {
  if (!value) {
    return null;
  }

  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: value.currencyCode,
    maximumFractionDigits: 2,
  }).format(Number(value.amount));
}
