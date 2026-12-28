"use client";

import { Truck, Zap } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { useNow } from "@/hooks/use-now";
import { estimateDelivery, type DeliverySettings } from "@/lib/delivery";
import { defaultLocale } from "@/lib/money";

const MINUTE = 60_000;

// Calendar days are kept as midnight UTC.
const dayFormat = new Intl.DateTimeFormat(defaultLocale, {
  timeZone: "UTC",
  weekday: "short",
  month: "short",
  day: "numeric",
});

/** Not `formatRange`: around New Year it adds both years and wraps on phones. */
function formatDays(from: number, to: number) {
  const first = dayFormat.format(from);
  return from === to ? first : `${first} – ${dayFormat.format(to)}`;
}

interface DeliveryEstimateProps {
  settings: DeliverySettings;
  timeZone: string;
  /** `settings.orderBy` formatted on the server. */
  orderByLabel: string;
}

/** When an order placed now arrives. Same height before the dates are known. */
export function DeliveryEstimate({
  settings,
  timeZone,
  orderByLabel,
}: DeliveryEstimateProps) {
  const now = useNow(MINUTE);
  const estimate =
    now === null ? null : estimateDelivery(settings, now, timeZone);

  return (
    <section
      aria-label="Estimated delivery"
      className="bg-secondary/60 rounded-2xl px-5 py-4 text-sm"
    >
      <dl className="flex flex-col gap-2">
        {settings.methods.map(({ name }, index) => {
          const method = estimate?.methods[index];
          const Icon = name === "Express" ? Zap : Truck;
          return (
            <div
              key={name}
              className="flex min-h-5 items-center justify-between gap-4"
            >
              <dt className="flex items-center gap-2 font-semibold">
                <Icon aria-hidden="true" className="size-4" />
                {name}
              </dt>
              <dd className="text-right tabular-nums">
                {method ? (
                  formatDays(method.from, method.to)
                ) : (
                  <Skeleton className="h-4 w-36" />
                )}
              </dd>
            </div>
          );
        })}
      </dl>
      <p className="text-muted-foreground mt-3 min-h-5">
        {estimate === null
          ? null
          : estimate.startsToday
            ? `Order by ${orderByLabel} ET today. US addresses.`
            : `We start on orders placed now on ${dayFormat.format(estimate.start)}. US addresses.`}
      </p>
    </section>
  );
}
