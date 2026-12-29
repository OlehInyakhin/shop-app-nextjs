import { expect, test } from "@playwright/test";

test("collection list links to collections @mobile", async ({ page }) => {
  await page.goto("/collections");
  await expect(
    page.getByRole("heading", { level: 1, name: "Collections" }),
  ).toBeVisible();
  const main = page.getByRole("main");
  // Gifts are not published, "all" is a separate button.
  await expect(main.getByRole("link", { name: "Gifts" })).toHaveCount(0);
  await main.getByRole("link", { name: "Coffee", exact: true }).click();
  await expect(page).toHaveURL(/\/collections\/coffee$/);
});

test("footer opens the privacy policy @mobile", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Policies" })
    .getByRole("link", { name: "Privacy Policy" })
    .click();
  await expect(page).toHaveURL(/\/policies\/privacy-policy$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Privacy Policy" }),
  ).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflow).toBe(false);
});

test("content page renders, unknown ones are not found", async ({ page }) => {
  await page.goto("/pages/contact");
  await expect(
    page.getByRole("heading", { level: 1, name: "Contact" }),
  ).toBeVisible();

  for (const path of [
    "/pages/no-such-page",
    "/pages/data-sharing-opt-out",
    "/policies/no-such-policy",
  ]) {
    await page.goto(path);
    await expect(
      page.getByRole("heading", { level: 1, name: "Page not found" }),
    ).toBeVisible();
  }
});

test("footer help column opens the shipping page @mobile", async ({ page }) => {
  await page.goto("/");
  const help = page.getByRole("navigation", { name: "Help" });
  await expect(help.getByRole("link")).toHaveCount(3);
  await help.getByRole("link", { name: "Shipping" }).click();
  await expect(page).toHaveURL(/\/pages\/shipping$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Shipping" }),
  ).toBeVisible();
  await expect(page.getByRole("table")).toContainText("free on orders over");
});
