import { expect, test } from "@playwright/test";

test("hero slider moves by arrows and dots @mobile", async ({ page }) => {
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));
  await page.goto("/");
  const hero = page.getByRole("group", { name: "Highlights" });
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  const next = hero.getByRole("button", { name: "Next slide" });
  await expect(async () => {
    await next.click();
    await expect(
      hero.getByRole("link", { name: "Shop ceramics" }),
    ).toBeInViewport({ timeout: 1000 });
  }).toPass();
  await hero.getByRole("button", { name: "Go to slide 1" }).click();
  await expect(
    hero.getByRole("link", { name: "Shop coffee" }),
  ).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflow).toBe(false);
  expect(errors).toEqual([]);
});

test("video story plays, moves on and links to the product @mobile", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Play video: The double shot" })
    .click();
  const player = page.getByRole("dialog");
  await expect(player).toHaveAccessibleName(/The double shot/);
  await expect
    .poll(() =>
      player
        .locator("video")
        .evaluate((video: HTMLVideoElement) => video.currentTime),
    )
    .toBeGreaterThan(0);
  await page.keyboard.press("ArrowRight");
  await expect(player).toHaveAccessibleName(/The slow milk pour/);
  await player.getByRole("link", { name: /Latte Cup/ }).click();
  await expect(page).toHaveURL(/\/products\/latte-cup/);
  await expect(player).toBeHidden();
});
