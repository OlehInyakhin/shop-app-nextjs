import { expect, test, type Page } from "@playwright/test";

type Recorded = { event: string; payload: Record<string, unknown> };
declare global {
  interface Window {
    recorded: Recorded[];
  }
}

const EVENTS = [
  "page_viewed",
  "product_viewed",
  "collection_viewed",
  "search_viewed",
  "cart_viewed",
  "product_added_to_cart",
] as const;

/** Listens as an analytics destination, so consent applies to it too. */
async function record(page: Page) {
  // Test traffic stays out of the store's reports.
  await page.route("**/monorail-edge.shopifysvc.com/**", (route) =>
    route.abort(),
  );
  await page.addInitScript((events) => {
    window.recorded = [];
    const timer = setInterval(() => {
      const analytics = window.Shopify?.analytics;
      if (!analytics) return;
      clearInterval(timer);
      analytics.addDestination({
        name: "e2e",
        setup({ subscribe }) {
          for (const event of events)
            subscribe(event, (payload) =>
              window.recorded.push({ event, payload: { ...payload } }),
            );
        },
      });
    }, 5);
  }, EVENTS);
}

const count = (page: Page, event: (typeof EVENTS)[number]) =>
  page.evaluate(
    (name) => window.recorded.filter((item) => item.event === name).length,
    event,
  );

test("page, collection, product and cart events fire once", async ({
  page,
}) => {
  await record(page);
  await page.goto("/collections/ceramics");
  await expect.poll(() => count(page, "collection_viewed")).toBe(1);
  await expect.poll(() => count(page, "page_viewed")).toBe(1);

  await page
    .getByRole("main")
    .getByRole("link", { name: /Everyday Mug/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/products\/everyday-mug/);
  await expect.poll(() => count(page, "product_viewed")).toBe(1);
  await expect.poll(() => count(page, "page_viewed")).toBe(2);

  // Another variant changes the URL, not the page.
  await page.getByRole("main").getByRole("link", { name: "Sage" }).click();
  await expect(page).toHaveURL(/Sage/);

  await page.getByRole("button", { name: "Add to cart" }).click();
  await expect.poll(() => count(page, "product_added_to_cart")).toBe(1);
  await expect.poll(() => count(page, "cart_viewed")).toBe(1);
  expect(await count(page, "product_viewed")).toBe(1);
  expect(await count(page, "page_viewed")).toBe(2);
});

test("search events carry the term", async ({ page }) => {
  await record(page);
  await page.goto("/search?q=mug");
  await expect.poll(() => count(page, "search_viewed")).toBe(1);
  const term = await page.evaluate(
    () =>
      window.recorded.find((item) => item.event === "search_viewed")?.payload
        .searchTerm,
  );
  expect(term).toBe("mug");
});

test("visitor opts out of data sharing @mobile", async ({ page }) => {
  await record(page);
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Policies" })
    .getByRole("link", { name: "Your Privacy Choices" })
    .click();
  await expect(page).toHaveURL(/\/pages\/data-sharing-opt-out$/);

  const done = page.getByText("This browser is opted out");
  await expect(async () => {
    await page.getByRole("button", { name: "Opt out" }).click();
    await expect(done).toBeVisible({ timeout: 5000 });
  }).toPass();

  await page.reload();
  await expect(done).toBeVisible();
  await expect(page.getByRole("button", { name: "Opt out" })).toHaveCount(0);
});
