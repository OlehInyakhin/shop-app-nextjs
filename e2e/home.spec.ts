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

test("moving line pauses and stands still with reduced motion", async ({
  page,
}) => {
  await page.goto("/");
  const line = page.getByRole("region", { name: "Good to know" });
  await expect(line.getByRole("listitem")).toHaveCount(5);
  const track = line.locator("div").first();
  await expect(track).toHaveCSS("animation-name", "none");

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(track).toHaveCSS("animation-name", "marquee");
  await expect(track).toHaveCSS("animation-play-state", "running");
  await line.getByRole("button", { name: "Pause moving text" }).click();
  await page.mouse.move(0, 0);
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await expect(track).toHaveCSS("animation-play-state", "paused");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflow).toBe(false);
});

test("recently viewed products, newest first @mobile", async ({ page }) => {
  const recent = page.getByRole("region", { name: "Recently viewed" });
  const titles = recent.getByRole("heading", { level: 3 });

  await page.goto("/products/small-vase");
  // Written after hydration: do not leave the page before that.
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("recently-viewed")))
    .toBe("small-vase");
  await page.goto("/products/latte-cup");
  await expect(titles).toHaveText([/Small Vase/]);
  await page.goto("/products/everyday-mug");
  await expect(titles).toHaveText([/Latte Cup/, /Small Vase/]);
  await page.goto("/");
  await expect(titles).toHaveText([/Everyday Mug/, /Latte Cup/, /Small Vase/]);
});

test("a look point opens the shown variant and adds it @mobile", async ({
  page,
}) => {
  await page.goto("/");
  const looks = page.getByRole("region", { name: "Shop the look" });
  await looks
    .getByRole("button", { name: /^Quick view: Espresso Cup/ })
    .click();
  const dialog = page.getByRole("dialog", { name: /Espresso Cup/ });
  await expect(dialog.getByText(": Charcoal")).toBeVisible();
  await dialog.getByRole("button", { name: "Add to cart" }).click();
  await expect(dialog).toBeHidden();
  const cart = page.getByRole("dialog", { name: "Cart" });
  await expect(cart.getByText("Charcoal")).toBeVisible();
});

test("promo timer ticks and hides when the promo ends @mobile", async ({
  page,
}) => {
  const banner = page.getByRole("region", { name: /New Year sale/ });
  await page.clock.install({ time: new Date("2027-01-11T04:58:50Z") });
  await page.goto("/");
  // The server drops the promo once it is over.
  test.skip((await banner.count()) === 0, "The promo is not running");
  await expect(banner.locator('[data-unit="Days"]')).toContainText("00");
  await expect(banner.locator('[data-unit="Sec"]')).toHaveText(/0\d/);
  await page.clock.runFor(15_000);
  await expect(banner).toHaveCount(0);
});
