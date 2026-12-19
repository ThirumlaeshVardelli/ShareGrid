import { test, expect } from "@playwright/test";
for (const width of [320, 375, 768, 1280, 1440, 1920]) {
  test("discovery at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 1280 ? 720 : 900 });
    await page.goto("/");
    const cards = page.getByRole("article");
    await expect(cards).toHaveCount(3);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: "test-results/" + width + ".jpg",
      fullPage: true,
    });
    await expect(
      page.evaluate(() => document.documentElement.scrollWidth),
    ).resolves.toBe(width);
    if (width < 768) {
      await page.getByLabel("Menu", { exact: true }).click();
      await expect(page.getByRole("navigation")).toBeVisible();
      await page.keyboard.press("Escape");
    }
    await page.getByLabel("Next photo").click();
    await expect(
      page.getByRole("img", { name: /changing hands/ }),
    ).toBeVisible();
    await page.getByLabel("Toggle dark mode").click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.screenshot({
      path: "test-results/dark" + width + ".jpg",
      fullPage: true,
    });
    await page.getByRole("link", { name: "Explore community needs" }).click();
    const search = page.getByRole("searchbox");
    await search.fill("xyz");
    await page.getByText("Clear search").click();
    await search.fill("koramangala");
    await expect(cards).toHaveCount(1);
    const card = page.getByRole("button", { name: /Education School/ });
    await card.press("Enter");
    await expect(page.getByRole("dialog")).toContainText("60 books");
    await page.keyboard.press("Escape");
    await expect(card).toBeFocused();
    await page.getByLabel("Save School notebooks").click();
    await page.reload();
    await page.getByRole("link", { name: "Saved requests (1)" }).click();
    await expect(cards).toHaveCount(1);
    await page.getByLabel("Save School notebooks").click();
    await expect(page.getByText("No saved requests yet.")).toBeVisible();
    await page.getByText("View all needs").click();
    await expect(cards).toHaveCount(3);
  });
}
test("failed request can recover", async ({ page }) => {
  await page.route(
    "**/api/v1/demo/needs",
    (route) => route.fulfill({ status: 503 }),
    { times: 1 },
  );
  await page.goto("/");
  await page.getByText("Try again").click();
  await expect(page.getByRole("article")).toHaveCount(3);
});
