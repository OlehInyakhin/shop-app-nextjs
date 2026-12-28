import { expect, test } from "@playwright/test";

import {
  matchCoffees,
  type QuizAnswers,
  type QuizCoffee,
} from "../src/lib/coffee-quiz";

function coffee(
  handle: string,
  roast: string | null,
  tags: string[],
  grinds = ["Whole bean", "Espresso", "Filter"],
): QuizCoffee {
  return {
    id: handle,
    handle,
    title: handle,
    imageUrl: null,
    roast,
    notes: [],
    tags,
    variants: grinds.map((value) => ({
      id: `${handle}:${value}`,
      options: [{ name: "Grind", value }],
      price: { amount: "10.0", currencyCode: "USD" },
    })),
  };
}

const coffees = [
  coffee("light", "Light", ["filter"]),
  coffee("medium", "Medium", ["filter", "espresso"]),
  coffee("dark", "Medium-dark", ["espresso"]),
  coffee("decaf", "Medium", ["decaf", "filter", "espresso"]),
  coffee("unknown", null, ["filter", "espresso"]),
];

const pick = (answers: QuizAnswers, from = coffees) =>
  matchCoffees(from, answers).matches.map(({ variant }) => variant.id);

test("quiz ranks by taste and brewing, with the right grind", () => {
  expect(pick({ taste: "bright", brew: "filter", grinder: "no" })).toEqual([
    "light:Filter",
    "medium:Filter",
    "dark:Filter",
  ]);
  expect(pick({ taste: "rich", brew: "espresso", grinder: "yes" })).toEqual([
    "dark:Whole bean",
    "medium:Whole bean",
    "light:Whole bean",
  ]);
  // A light roast that does not suit espresso gives way to one that does.
  expect(pick({ taste: "bright", brew: "espresso", grinder: "no" })[0]).toBe(
    "medium:Espresso",
  );
});

test("quiz keeps decaf apart and skips a sold out grind", () => {
  const answers: QuizAnswers = {
    taste: "bright",
    brew: "filter",
    grinder: "no",
  };
  expect(matchCoffees(coffees, answers).decaf?.variant.id).toBe("decaf:Filter");
  expect(
    pick(answers, [coffee("light", "Light", ["filter"], ["Whole bean"])]),
  ).toEqual([]);
});

test("quiz leads to a coffee in the cart @mobile", async ({ page }) => {
  await page.goto("/");
  const quiz = page.getByRole("region", { name: "Find your coffee" });
  await quiz.getByRole("button", { name: /Bright and fruity/ }).click();
  await expect(
    quiz.getByRole("heading", { name: "How do you brew it?" }),
  ).toBeFocused();

  await quiz.getByRole("button", { name: "Back" }).click();
  await expect(
    quiz.getByRole("button", { name: /Bright and fruity/ }),
  ).toHaveAttribute("aria-pressed", "true");
  await quiz.getByRole("button", { name: /Rich and chocolatey/ }).click();
  await quiz.getByRole("button", { name: /Espresso machine/ }).click();
  await quiz.getByRole("button", { name: /^No/ }).click();

  await expect(
    quiz.getByRole("heading", { name: "Your coffees" }),
  ).toBeFocused();
  const results = quiz.getByRole("listitem");
  await expect(results).toHaveCount(3);
  await expect(results.first()).toContainText("Medium-dark roast");
  await expect(results.first()).toContainText("250 g, Espresso");
  await expect(quiz.getByRole("link", { name: "Decaf Peru" })).toBeVisible();

  const title = await results.first().getByRole("heading").innerText();
  await results.first().getByRole("button", { name: /^Add/ }).click();
  const cart = page.getByRole("dialog", { name: "Cart" });
  await expect(cart.getByRole("link", { name: title })).toBeVisible();
  await expect(cart.getByText("250 g · Espresso")).toBeVisible();
});
