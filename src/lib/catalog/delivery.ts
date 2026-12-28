import "server-only";

import { gql } from "@shopify/hydrogen";
import { cacheLife, cacheTag } from "next/cache";

import { cacheTags } from "@/lib/cache-tags";
import { assertNoGraphQLErrors } from "@/lib/catalog/errors";
import { WEEKDAYS, type DaySpan, type DeliverySettings } from "@/lib/delivery";
import { staticStorefrontClient } from "@/lib/storefront-static";
import { CLOCK_TIME } from "@/lib/wall-clock";

const DELIVERY_SETTINGS_QUERY = gql(`
  query DeliverySettings {
    metaobject(handle: { type: "delivery_settings", handle: "default" }) {
      fields {
        key
        value
      }
    }
  }
`);

/** `null` when the entry is missing or incomplete: no dates are shown then. */
export async function getDeliverySettings(): Promise<DeliverySettings | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.content);

  const { data, errors } = await staticStorefrontClient.graphql(
    DELIVERY_SETTINGS_QUERY,
  );
  assertNoGraphQLErrors("DeliverySettings", errors);

  const fields = new Map(
    data?.metaobject?.fields.map(({ key, value }) => [key, value]),
  );
  const list = (key: string) => {
    const value = fields.get(key);
    return value ? (JSON.parse(value) as string[]) : [];
  };
  const span = (key: string): DaySpan | null => {
    const min = Number(fields.get(`${key}_min`) ?? NaN);
    const max = Number(fields.get(`${key}_max`) ?? NaN);
    return min >= 0 && max >= min ? { min, max } : null;
  };

  const orderBy = fields.get("order_by") ?? "";
  const days = list("days").filter((day) => WEEKDAYS.includes(day));
  const handling = span("handling");
  const methods = [
    { name: "Standard", transit: span("standard") },
    { name: "Express", transit: span("express") },
  ].flatMap(({ name, transit }) => (transit ? [{ name, transit }] : []));

  if (!CLOCK_TIME.test(orderBy) || !days.length || !handling || !methods.length)
    return null;
  return { orderBy, days, holidays: list("holidays"), handling, methods };
}
