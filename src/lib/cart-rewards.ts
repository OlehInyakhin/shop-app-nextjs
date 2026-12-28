import type { CartLine, MoneyV2 } from "@shopify/hydrogen";

/** Thresholds are set in the shop currency, like the discounts behind them. */
export const REWARD_CURRENCY = "USD";

/** One step of the cart progress bar, from a `cart_reward` metaobject. */
export interface CartReward {
  id: string;
  /** Completes the sentence "You're $5 away from ...". */
  title: string;
  threshold: number;
  /** Product added for free at this step; `null` for free shipping. */
  gift: { variantId: string; availableForSale: boolean } | null;
}

export function isRewardGift(line: CartLine, rewards: CartReward[]) {
  const variantId = line.merchandise?.id;
  return (
    variantId != null &&
    rewards.some((reward) => reward.gift?.variantId === variantId)
  );
}

export function isFree(line: CartLine) {
  return Number(line.cost.totalAmount.amount) === 0;
}

/** Cart value that counts toward the rewards; `null` in another currency. */
export function paidTotal(lines: CartLine[], rewards: CartReward[]) {
  let cents = 0;
  for (const line of lines) {
    if (isRewardGift(line, rewards)) continue;
    const { amount, currencyCode } = line.cost.totalAmount;
    if (currencyCode !== REWARD_CURRENCY) return null;
    cents += Math.round(Number(amount) * 100);
  }
  return cents / 100;
}

export function toRewardMoney(amount: number): MoneyV2 {
  return { amount: amount.toFixed(2), currencyCode: REWARD_CURRENCY };
}

export interface GiftChange {
  /** Identifies the attempt, so the same one is not repeated in a loop. */
  key: string;
  line: { id: string; quantity: 0 } | { merchandiseId: string; quantity: 1 };
}

/**
 * The next change that brings the gift in line with the cart value, or `null`
 * when nothing has to change. The cart holds one gift: the highest reached.
 * A gift Shopify charges for is removed, so it never costs anything.
 */
export function nextGiftChange(
  lines: CartLine[],
  rewards: CartReward[],
): GiftChange | null {
  const total = paidTotal(lines, rewards);
  // `rewards` are sorted by threshold.
  const target =
    total === null
      ? undefined
      : rewards.findLast(
          ({ gift, threshold }) => gift?.availableForSale && threshold <= total,
        )?.gift?.variantId;

  const gifts = lines.filter((line) => isRewardGift(line, rewards));
  const wrong = gifts.find(
    (line) => line.merchandise?.id !== target || !isFree(line),
  );
  if (wrong) {
    return {
      key: `remove:${wrong.id}:${total}`,
      line: { id: wrong.id, quantity: 0 },
    };
  }
  if (!target || gifts.length > 0) return null;
  return {
    key: `add:${target}:${total}`,
    line: { merchandiseId: target, quantity: 1 },
  };
}
