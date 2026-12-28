import { expect, test } from "@playwright/test";

import { estimateDelivery, type DeliverySettings } from "../src/lib/delivery";

const settings: DeliverySettings = {
  orderBy: "14:00",
  days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
  holidays: ["2027-01-01"],
  handling: { min: 1, max: 2 },
  methods: [{ name: "Standard", transit: { min: 3, max: 5 } }],
};

const estimate = (now: string) => {
  const { start, startsToday, methods } = estimateDelivery(
    settings,
    Date.parse(now),
    "America/New_York",
  );
  const day = (time: number) => new Date(time).toISOString().slice(0, 10);
  return [day(start), startsToday, day(methods[0].from), day(methods[0].to)];
};

test("delivery counts working days and skips holidays", () => {
  // Monday 13:59 in New York.
  expect(estimate("2027-01-11T18:59:00Z")).toEqual([
    "2027-01-11",
    true,
    "2027-01-15",
    "2027-01-20",
  ]);
  // One minute later the order waits for Tuesday.
  expect(estimate("2027-01-11T19:00:00Z")).toEqual([
    "2027-01-12",
    false,
    "2027-01-18",
    "2027-01-21",
  ]);
  // Thursday evening before New Year's Day: work starts on Monday.
  expect(estimate("2026-12-31T23:00:00Z")).toEqual([
    "2027-01-04",
    false,
    "2027-01-08",
    "2027-01-13",
  ]);
  // Already Tuesday in UTC, still Monday evening in New York.
  expect(estimate("2027-01-12T03:00:00Z")[0]).toBe("2027-01-12");
});

test("delivery dates around New Year have no years", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-28T15:00:00Z"));
  await page.goto("/products/everyday-mug");
  await expect(
    page.getByRole("region", { name: "Estimated delivery" }),
  ).toContainText(/Express\s*Wed, Dec 30 – Mon, Jan 4(?!,)/);
});

test("product page shows delivery dates @mobile", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-01-11T15:00:00Z"));
  await page.goto("/products/everyday-mug");
  const delivery = page.getByRole("region", { name: "Estimated delivery" });
  await expect(delivery).toContainText("Order by 2:00 PM ET today");
  await expect(delivery).toContainText(
    /Standard\s*Fri, Jan 15\s–\sWed, Jan 20/,
  );
  await expect(delivery).toContainText(/Express\s*Wed, Jan 13\s–\sFri, Jan 15/);
});
