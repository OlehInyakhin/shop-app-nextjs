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

function progressMessage(total: number, rewards: CartReward[]) {
  const next = rewards.find((reward) => reward.threshold > total);
  if (!next) return "You've unlocked every reward.";

  const away = formatPrice(toRewardMoney(next.threshold - total));
  // One gift per order: the next one takes the place of the current one.
  const upgrades =
    next.gift &&
    rewards.some((reward) => reward.gift && reward.threshold <= total);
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
  const total = paidTotal(lines, rewards);

  if (rewards.length === 0 || lines.length === 0 || total === null) return null;

  return (
    <div className="flex flex-col gap-3">
      <p
        role="status"
        className={cn(
          "text-sm font-semibold transition-opacity",
          stale && "opacity-40",
        )}
      >
        {progressMessage(total, rewards)}
      </p>
      <ol className="flex gap-1.5">
        {rewards.map((reward, index) => {
          const from = rewards[index - 1]?.threshold ?? 0;
          const share = (total - from) / (reward.threshold - from);
          const reached = share >= 1;
          const Icon = reached ? Check : reward.gift ? Gift : Truck;
          return (
            <li key={reward.id} className="flex flex-1 flex-col gap-1.5">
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
                {threshold.format(reward.threshold)}
                <span className="sr-only">
                  {`: ${reward.title}${reached ? ", reached" : ""}`}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
