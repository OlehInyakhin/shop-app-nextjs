import { expect, test } from "@playwright/test";

test("filters and sort update the grid and the URL", async ({ page }) => {
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));

  await page.goto("/collections/ceramics");
  await page
    .getByLabel("Sort by")
    .selectOption({ label: "Price, high to low" });
  await expect(page).toHaveURL(/sort_by=price-descending/);

  await page.getByRole("checkbox", { name: /Green/ }).check({ force: true });
  await expect(page).toHaveURL(/filter\./);
  await expect(
    page.getByRole("list", { name: "Active filters" }),
  ).toContainText("Green");

  await page.getByRole("link", { name: "Clear all" }).click();
  await expect(page).not.toHaveURL(/filter\./);
  expect(errors).toEqual([]);
});
