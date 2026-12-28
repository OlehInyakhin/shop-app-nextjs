import { expect, test, type Page } from "@playwright/test";

const dialog = (page: Page) => page.getByRole("dialog", { name: "Search" });

async function openSearch(page: Page) {
  await page.goto("/");
  await expect(async () => {
    await page
      .getByRole("banner")
      .getByRole("link", { name: "Search" })
      .click();
    await expect(dialog(page)).toBeVisible({ timeout: 500 });
  }).toPass();
}

test("suggestions lead to a product and to all results @mobile", async ({
  page,
}) => {
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));

  await openSearch(page);
  const input = dialog(page).getByRole("searchbox");
  await input.fill("mug");
  await dialog(page)
    .getByRole("link", { name: /Everyday Mug/ })
    .click();
  await expect(page).toHaveURL(/\/products\/everyday-mug/);
  await expect(dialog(page)).toBeHidden();

  await openSearch(page);
  await input.fill("cup");
  await input.press("Enter");
  await expect(page).toHaveURL(/\/search\?q=cup/);
  await expect(
    page
      .getByRole("main")
      .getByRole("link", { name: /Latte Cup/ })
      .first(),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("sort and a new term keep the search state", async ({ page }) => {
  await page.goto("/search?q=coffee");
  await page
    .getByLabel("Sort by")
    .selectOption({ label: "Price, high to low" });
  await expect(page).toHaveURL(/q=coffee/);
  await expect(page).toHaveURL(/sort_by=price-descending/);

  const box = page.getByRole("main").getByRole("searchbox");
  await box.fill("mug");
  await box.press("Enter");
  await expect(page).toHaveURL(/q=mug/);
  await expect(
    page
      .getByRole("main")
      .getByRole("link", { name: /Everyday Mug/ })
      .first(),
  ).toBeVisible();
});

test("free gifts are not listed; an empty term shows no products", async ({
  page,
}) => {
  await page.goto("/search?q=postcard");
  await expect(page.getByText(/No results for/)).toBeVisible();
  await page.goto("/search");
  await expect(page.getByText(/Type what you are looking for/)).toBeVisible();
});
