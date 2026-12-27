import { expect, test, type Page } from "@playwright/test";

const MUG = "/products/everyday-mug";

const drawer = (page: Page) => page.getByRole("dialog", { name: "Cart" });
const cartLink = (page: Page) =>
  page.getByRole("banner").getByRole("link", { name: /^Cart/ });

async function addMug(page: Page) {
  await page.goto(MUG);
  await page.getByRole("button", { name: "Add to cart" }).click();
  await expect(drawer(page)).toBeVisible();
  await expect(
    drawer(page).getByRole("link", { name: /Everyday Mug/ }),
  ).toBeVisible();
}

let pageErrors: Error[] = [];

test.beforeEach(({ page }) => {
  pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error));
});

// Hydration mismatches and other uncaught errors fail the test.
test.afterEach(() => {
  expect(pageErrors).toEqual([]);
});

test("product page: add, change quantity, reload, checkout @mobile", async ({
  page,
}) => {
  await addMug(page);
  const cart = drawer(page);
  await expect(cart.getByText("$28.00").first()).toBeVisible();

  await cart.getByRole("button", { name: /Increase quantity/ }).click();
  await expect(cart.getByRole("textbox", { name: /Quantity/ })).toHaveValue(
    "2",
  );
  await expect(cart.getByRole("link", { name: "Checkout" })).toBeVisible();
  await expect(cart.getByText("$56.00").first()).toBeVisible();

  await page.reload();
  await expect(cartLink(page)).toHaveAccessibleName("Cart, 2 items");
  await cartLink(page).click();
  await expect(cart.getByRole("link", { name: "Checkout" })).toHaveAttribute(
    "href",
    /^https:\/\/.+\/(cart|checkouts)\//,
  );
});

test("drawer closes with Escape and gives focus back", async ({ page }) => {
  await page.goto("/");
  await cartLink(page).click();
  await expect(drawer(page).getByText("Your cart is empty")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(drawer(page)).toBeHidden();
  await expect(cartLink(page)).toBeFocused();
});

test("openCart() standard action opens the drawer", async ({ page }) => {
  await page.goto("/", { waitUntil: "load" });
  await expect(async () => {
    await page.evaluate(() => window.Shopify?.actions?.openCart());
    await expect(drawer(page)).toBeVisible({ timeout: 500 });
  }).toPass();
});

test("typed quantity, invalid discount code and removal", async ({ page }) => {
  await addMug(page);
  const cart = drawer(page);
  const quantity = cart.getByRole("textbox", { name: /Quantity/ });
  await quantity.fill("3");
  await quantity.press("Enter");
  await expect(cart.getByText("$84.00").first()).toBeVisible();

  await cart.getByLabel("Discount code", { exact: true }).fill("NOPE");
  await cart.getByRole("button", { name: "Apply" }).click();
  await expect(cart.getByText("NOPE", { exact: true })).toBeVisible();
  await expect(cart.getByRole("alert")).toHaveText(
    "Enter a valid discount code",
  );

  await cart.getByRole("button", { name: /^Remove Everyday/ }).click();
  await expect(cart.getByText("Your cart is empty")).toBeVisible();
});

test("quick add: single variant and options dialog @mobile", async ({
  page,
}) => {
  await page.goto("/collections/ceramics");
  await page
    .getByRole("button", { name: /^Add .+ to cart$/ })
    .first()
    .click();
  const cart = drawer(page);
  await expect(cart).toBeVisible();
  await expect(cart.getByRole("textbox", { name: /Quantity/ })).toHaveCount(1);
  await expect(cart.getByRole("link", { name: "Checkout" })).toBeVisible();
  await cart.getByRole("button", { name: "Close cart" }).click();

  await page
    .getByRole("button", { name: "Choose options for Everyday Mug 300 ml" })
    .click();
  const options = page.getByRole("dialog", { name: /Everyday Mug/ });
  await options.getByRole("link", { name: "Sage" }).click();
  await expect(options.getByText(": Sage")).toBeVisible();
  await expect(page).toHaveURL(/\/collections\/ceramics$/);
  await options.getByRole("button", { name: "Add to cart" }).click();
  await expect(options).toBeHidden();
  await expect(cart.getByText("Sage")).toBeVisible();
  await expect(cart.getByRole("textbox", { name: /Quantity/ })).toHaveCount(2);
});

test("/cart page shares its state with the header @mobile", async ({
  page,
}) => {
  await addMug(page);
  await page.goto("/cart");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Cart");
  await expect(cartLink(page)).toHaveAccessibleName("Cart, 1 item");
  await main.getByRole("button", { name: /Increase quantity/ }).click();
  await expect(cartLink(page)).toHaveAccessibleName("Cart, 2 items");
  await expect(main.getByText("$56.00").first()).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflow).toBe(false);
});

test("/cart works without JavaScript", async ({ browser, page, baseURL }) => {
  await addMug(page);
  await expect(
    drawer(page).getByRole("link", { name: "Checkout" }),
  ).toBeVisible();
  const context = await browser.newContext({
    baseURL,
    javaScriptEnabled: false,
    storageState: await page.context().storageState(),
  });
  const plain = await context.newPage();
  await plain.goto("/cart");
  const main = plain.getByRole("main");
  await expect(main.getByRole("link", { name: /Everyday Mug/ })).toBeVisible();
  await main.getByRole("button", { name: /Increase quantity/ }).click();
  await expect(main.getByRole("textbox", { name: /Quantity/ })).toHaveValue(
    "2",
  );
  await context.close();
});
