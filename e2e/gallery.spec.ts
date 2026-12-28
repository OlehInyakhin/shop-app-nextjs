import { expect, test } from "@playwright/test";

const VASE = "/products/small-vase";

test("photos open in a lightbox with prev / next @mobile", async ({ page }) => {
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));
  await page.goto(VASE);

  const lightbox = page.getByRole("dialog", { name: /Vase/ });
  const first = page.getByRole("button", { name: "Open image 1 of 3" });
  await first.click();
  await expect(lightbox.getByText("1 / 3")).toBeVisible();
  const prev = lightbox.getByRole("button", { name: "Previous image" });
  const next = lightbox.getByRole("button", { name: "Next image" });
  await expect(prev).toBeDisabled();
  await next.click();
  await expect(lightbox.getByText("2 / 3")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(lightbox.getByText("3 / 3")).toBeVisible();
  await expect(next).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(lightbox).toBeHidden();
  expect(errors).toEqual([]);
});

test("desktop shows a large photo and tiles", async ({ page }) => {
  await page.goto(VASE);
  const box = async (n: number) =>
    (await page
      .getByRole("button", { name: `Open image ${n} of 3` })
      .boundingBox())!;
  await expect(
    page.getByRole("button", { name: "Open image 3 of 3" }),
  ).toBeVisible();
  const [one, two, three] = [await box(1), await box(2), await box(3)];
  expect(one.width).toBeGreaterThan(two.width * 1.9);
  expect(two.y).toBeCloseTo(three.y, 0);
  expect(two.y).toBeGreaterThan(one.y + one.height);
});

test("a swipe moves the row and does not open the lightbox", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(VASE);
  const first = page.getByRole("button", { name: "Open image 1 of 3" });
  await expect(first).toBeVisible();
  const box = (await first.boundingBox())!;
  const y = box.y + box.height / 2;
  await expect(async () => {
    await page.mouse.move(box.x + box.width * 0.8, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.2, y, { steps: 8 });
    await page.mouse.up();
    await expect(page.getByText("2 / 3")).toBeVisible({ timeout: 1500 });
  }).toPass();
  await expect(page.getByRole("dialog", { name: /Vase/ })).toBeHidden();
});
