"use client";

import { Check, Gift, Truck } from "lucide-react";

import { useCartRewards } from "@/components/cart/cart-rewards-provider";
import { useCart } from "@/lib/cart";
import {
  paidTotal,
  REWARD_CURRENCY,
  toRewardMoney,
  type CartReward,
} from "@/lib/cart-rewards";
import { defaultLocale, formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";

const threshold = new Intl.NumberFormat(defaultLocale, {
  style: "currency",
  currency: REWARD_CURRENCY,
  maximumFractionDigits: 0,
});

type Progress = CartReward & {
  /** Cart value that counts toward this step. */
  value: number;
};

function progressMessage(steps: Progress[]) {
  const next = steps.find((step) => step.threshold > step.value);
  if (!next) return "You've unlocked every reward.";

  const away = formatPrice(toRewardMoney(next.threshold - next.value));
  // One gift per order: the next one takes the place of the current one.
  const upgrades =
    next.gift &&
    steps.some((step) => step.gift && step.threshold <= step.value);
  return upgrades
    ? `You're ${away} away from swapping your gift for ${next.title}.`
    : `You're ${away} away from ${next.title}.`;
}

/**
 * Progress toward free gifts and free shipping. Steps have equal width: $70
 * and $75 would overlap on a proportional scale.
 */
export function CartRewards() {
  const rewards = useCartRewards();
  const lines = useCart((state) => state.data.lines.nodes);
  const stale = useCart(
    (state) => state.loading || state.revalidating || !!state.pending.cost,
  );
  const cost = useCart((state) => state.data.cost?.totalAmount);
  const total = paidTotal(lines, rewards);

  if (rewards.length === 0 || lines.length === 0 || total === null) return null;

  // Shopify compares free shipping with the value after discount codes, and
  // free gifts with the value before them.
  const discounted = cost ? Math.min(total, Number(cost.amount)) : total;
  const steps = rewards.map((reward) => ({
    ...reward,
    value: reward.gift ? total : discounted,
  }));

  return (
    <div className="flex flex-col gap-3">
      <p
        role="status"
        className={cn(
          "text-sm font-semibold transition-opacity",
          stale && "opacity-40",
        )}
      >
        {progressMessage(steps)}
      </p>
      <ol className="flex gap-1.5">
        {steps.map((step, index) => {
          const from = steps[index - 1]?.threshold ?? 0;
          const share = (step.value - from) / (step.threshold - from);
          const reached = share >= 1;
          const Icon = reached ? Check : step.gift ? Gift : Truck;
          return (
            <li key={step.id} className="flex flex-1 flex-col gap-1.5">
              <span
                aria-hidden="true"
                className="bg-secondary block h-1.5 overflow-hidden rounded-full"
              >
                <span
                  className="bg-primary block h-full origin-left rounded-full transition-transform duration-500 motion-reduce:transition-none"
                  style={{
                    transform: `scaleX(${Math.min(Math.max(share, 0), 1)})`,
                  }}
                />
              </span>
              <span
                className={cn(
                  "flex items-center justify-end gap-1 text-xs font-semibold tabular-nums",
                  !reached && "text-muted-foreground",
                )}
              >
                <Icon aria-hidden="true" className="size-3.5" />
                {threshold.format(step.threshold)}
                <span className="sr-only">
                  {`: ${step.title}${reached ? ", reached" : ""}`}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
