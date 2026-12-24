import { formatMoney, type MoneyV2 } from "@shopify/hydrogen";

import { i18n } from "@/lib/i18n";

/** Fixed locale, so server and client format money the same way. */
export const defaultLocale = `${i18n.defaultLocale.language.toLowerCase()}-${i18n.defaultLocale.country}`;

/** Formats a Storefront API MoneyV2 value. Pass the market locale once markets exist. */
export function formatPrice(money: MoneyV2, locale = defaultLocale): string {
  return formatMoney(money, { locale }).toString();
}

export function formatPriceRange(
  min: MoneyV2,
  max: MoneyV2,
  locale = defaultLocale,
): string {
  if (min.amount === max.amount) return formatPrice(min, locale);
  return formatMoney([min, max], { locale }).toString();
}
