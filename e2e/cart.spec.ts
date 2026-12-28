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
  await expect(cart.getByText("Gift with your order")).toBeVisible();

  await page.reload();
  // Two mugs and the free gift over $40.
  await expect(cartLink(page)).toHaveAccessibleName("Cart, 3 items");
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
  await expect(cartLink(page)).toHaveAccessibleName("Cart, 3 items");
  await expect(main.getByText("$56.00").first()).toBeVisible();
  await expect(main.getByText("Gift with your order")).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflow).toBe(false);
});

test("free gift follows the cart value @mobile", async ({ page }) => {
  await addMug(page);
  const cart = drawer(page);
  const quantity = cart.getByRole("textbox", { name: /Quantity/ });
  const gift = cart.getByRole("listitem").filter({ hasText: "Gift with your" });
  const setQuantity = async (value: string) => {
    await quantity.fill(value);
    await quantity.press("Enter");
  };

  await expect(cart.getByRole("status")).toHaveText(
    "You're $12.00 away from a free postcard set.",
  );
  await expect(gift).toHaveCount(0);

  await setQuantity("2");
  await expect(gift).toContainText("Postcard Set");
  await expect(gift).toContainText("Free");
  await expect(gift.getByRole("button")).toHaveCount(0);

  // One gift at a time: a higher step swaps it.
  await setQuantity("5");
  await expect(gift).toContainText("Mini Espresso Cup");
  await expect(gift).toHaveCount(1);
  await expect(cart.getByRole("status")).toHaveText(
    "You've unlocked every reward.",
  );
  await expect(cart.getByText("$140.00").first()).toBeVisible();

  await setQuantity("1");
  await expect(gift).toHaveCount(0);
  await expect(cartLink(page)).toHaveAccessibleName("Cart, 1 item");
});

test("free shipping counts the value after a discount code", async ({
  page,
}) => {
  await addMug(page);
  const cart = drawer(page);
  const quantity = cart.getByRole("textbox", { name: /Quantity/ });
  await quantity.fill("2");
  await quantity.press("Enter");
  await expect(cart.getByRole("status")).toHaveText(
    "You're $14.00 away from free US shipping.",
  );

  await cart.getByLabel("Discount code", { exact: true }).fill("NEWYEAR10");
  await cart.getByRole("button", { name: "Apply" }).click();
  await expect(cart.getByText("NEWYEAR10", { exact: true })).toBeVisible();
  await expect(
    cart.getByRole("link", { name: "Checkout", exact: true }),
  ).toBeVisible();
  const applies = await cart.getByText("does not apply").isHidden();
  test.skip(!applies, "The promo code is not running");
  await expect(cart.getByText("You're $19.60 away from")).toBeVisible();
  // The gift stays: its threshold ignores the code.
  await expect(cart.getByText("Gift with your order")).toBeVisible();
});

test("cart suggestions add a product in place @mobile", async ({ page }) => {
  await addMug(page);
  const cart = drawer(page);
  const suggestions = cart.getByRole("region", { name: /Goes well with/ });
  await suggestions
    .getByRole("button", { name: "Add Stoneware Side Plate" })
    .first()
    .click();
  await expect(cart.getByRole("textbox", { name: /Quantity/ })).toHaveCount(2);
  await expect(
    suggestions.getByRole("link", { name: /Side Plate/ }),
  ).toHaveCount(0);
});

test("product page shows pairs without gifts", async ({ page }) => {
  await page.goto(MUG);
  const pairs = page.getByRole("region", { name: "Pairs well with" });
  await expect(pairs.getByRole("listitem")).toHaveCount(4);
  await expect(pairs.getByRole("heading", { level: 3 }).first()).toContainText(
    "Colombia",
  );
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
