import { test, expect, type Page } from "@playwright/test";
import { buildSync } from "esbuild";
import type { AxeResults } from "axe-core";
import { readFileSync, readdirSync } from "node:fs";
const fixture = buildSync({
  entryPoints: ["tests/fixture.tsx"],
  bundle: true,
  write: false,
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
}).outputFiles[0].text;
async function mount(page: Page, role = "") {
  await page.route("**/fixture", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<!doctype html><html lang="en"><head><title>Component test</title><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="root"></div></body></html>',
    }),
  );
  await page.goto("/fixture#" + role);
  for (const file of readdirSync(".next/static/css"))
    if (file.endsWith(".css"))
      await page.addStyleTag({
        content: readFileSync(".next/static/css/" + file, "utf8"),
      });
  await page.addScriptTag({ content: fixture });
}
async function check(page: Page) {
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  const issues = await page.evaluate(async () => {
    const axe = (
      window as unknown as {
        axe: { run: (options: object) => Promise<AxeResults> };
      }
    ).axe;
    const results = await axe.run({
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      },
    });
    return results.violations.map((v) => [
      v.id,
      v.nodes.map((n) => [n.target, n.failureSummary]),
    ]);
  });
  expect(issues).toEqual([]);
}
test("image field rejects bad files and removes local previews", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await mount(page);
  const input = page.getByLabel("Add photos");
  const quantity = page.getByLabel("Quantity");
  await quantity.fill("0");
  await expect(quantity).toHaveAccessibleDescription(/positive whole number/);
  await quantity.fill("2");
  await expect(quantity).toHaveAttribute("aria-invalid", "false");
  await input.setInputFiles({
    name: "bad.png",
    mimeType: "image/png",
    buffer: Buffer.from("invalid"),
  });
  await expect(page.getByText(/could not be read/)).toBeVisible();
  await check(page);
  await input.setInputFiles({
    name: "large.png",
    mimeType: "image/png",
    buffer: Buffer.alloc(5242881),
  });
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await input.setInputFiles(["public/knits.jpg", "public/notebooks.jpg"]);
  await expect(page.getByRole("img")).toHaveCount(2);
  await input.setInputFiles("public/knits.jpg");
  await expect(page.getByText("Choose up to 2 images.")).toBeVisible();
  await page.getByLabel("Remove knits.jpg").press("Enter");
  await expect(page.getByRole("img")).toHaveCount(1);
  await expect(input).toBeFocused();
  await expect(
    page.evaluate(() => document.documentElement.scrollWidth),
  ).resolves.toBe(320);
});
for (const [role, first, count] of [
  ["INDIVIDUAL_DONOR", "Explore needs", 4],
  ["RECIPIENT", "Find resources", 3],
  ["INSTITUTION_MANAGER", "Institution", 4],
  ["BUSINESS_DONOR", "Surplus food", 4],
  ["VOLUNTEER", "Assignments", 3],
  ["ADMIN", "Analytics", 3],
] as const)
  test("navigation " + role, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await mount(page, role);
    const button = page.getByLabel("Workspace menu");
    await button.press("Enter");
    await page.keyboard.press("Tab");
    const active = page.getByRole("link", { name: first, exact: true });
    await expect(active).toBeFocused();
    await expect(active).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("link")).toHaveCount(count);
    await page.keyboard.press("Escape");
    await expect(button).toBeFocused();
    await expect(active).toBeHidden();
    await page.setViewportSize({ width: 1366, height: 768 });
    await expect(active).toBeVisible();
    if (role === "ADMIN") await check(page);
  });
test("combined filters, notification, confirmation and accessibility", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("article")).toHaveCount(3);
  await check(page);
  await page.getByRole("radio", { name: "All categories" }).press("ArrowRight");
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.getByLabel("Neighborhood").selectOption("Koramangala");
  await page.getByText("Reset filters").click();
  await page.getByLabel("Save Rice & lentils").click();
  await expect(
    page.getByRole("status").filter({ hasText: "Request saved" }),
  ).toBeVisible();
  await page.getByLabel("Dismiss notification").click();
  await page.getByRole("link", { name: "Saved requests (1)" }).click();
  await page.getByText("Clear saved").click();
  await page.getByText("Cancel").click();
  await expect(page.getByText("Clear saved")).toBeFocused();
  await page.getByLabel("Toggle dark mode").click();
  await check(page);
  await page.getByText("Clear saved").click();
  await check(page);
  await page.getByText("Clear all").click();
  await expect(page.getByText("No saved requests yet.")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Saved needs" }),
  ).toBeFocused();
});
test("loading and pagination using an expanded test response", async ({
  page,
}) => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/api/v1/demo/needs", async (route) => {
    const response = await route.fetch();
    const data = await response.json();
    await pending;
    await route.fulfill({
      json: Array.from({ length: 7 }, (_, i) => ({
        ...data[i % 3],
        id: String(i),
      })),
    });
  });
  await page.goto("/");
  await expect(page.getByLabel("Loading needs")).toBeVisible();
  release();
  await page.getByLabel("Next page").click();
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.getByLabel("Previous page").click();
  await expect(page.getByRole("article")).toHaveCount(6);
});
test("mobile keyboard menu, bookmark count and detail dialog", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 760 });
  await page.goto("/");
  await page.getByLabel("Save Rice & lentils").click();
  await page.getByLabel("Dismiss notification").click();
  const menu = page.getByLabel("Menu", { exact: true });
  await menu.press("Enter");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Explore needs", exact: true }),
  ).toBeFocused();
  await check(page);
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await page.getByRole("button", { name: /Food Rice/ }).press("Enter");
  await expect(page.getByLabel("Close", { exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Close", { exact: true })).toBeFocused();
  await check(page);
});

for (const width of [375, 768, 1280, 1920])
  test("onboarding at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    const dark = width === 768 || width === 1920;
    if (dark)
      await page.addInitScript(() => localStorage.setItem("theme", "dark"));
    await page.goto("/auth/login");
    await expect(page.getByRole("heading")).toHaveText("Welcome back");
    await page.screenshot({
      path: "test-results/login" + width + ".jpg",
      fullPage: true,
    });
    await check(page);
    await page.goto("/auth/register");
    if (dark) await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(page.getByRole("heading")).toContainText("How will");
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: "test-results/role" + width + ".jpg",
      fullPage: true,
    });
    await check(page);
    await page.getByRole("button", { name: /Institution manager/ }).click();
    await expect(page.getByLabel("Registration reference")).toBeVisible();
    await expect(
      page.evaluate(() => document.documentElement.scrollWidth),
    ).resolves.toBe(width);
    await check(page);
    await page.screenshot({
      path: "test-results/form" + width + ".jpg",
      fullPage: true,
    });
  });
for (const manager of [false, true])
  test(
    manager
      ? "manager registration and review boundary"
      : "account registration verification login bookmarks and recovery",
    async ({ page, request }) => {
      test.setTimeout(85000);
      const email = "qa-" + crypto.randomUUID() + "@example.test";
      const password = "sample password 837";
      async function openMail(action: string) {
        const mail = "http://127.0.0.1:8025/api/v1/";
        let link = "";
        await expect
          .poll(async () => {
            const list = await (await request.get(mail + "messages")).json();
            for (const m of list.messages) {
              if (m.To[0]?.Address !== email) continue;
              const body = await (
                await request.get(mail + "message/" + m.ID)
              ).json();
              link =
                body.Text.split(/\s+/).find((s: string) =>
                  s.includes("/auth/" + action + "#"),
                ) || "";
              if (link) return true;
            }
            return false;
          })
          .toBe(true);
        await page.goto(link);
      }
      await page.goto("/account");
      await expect(page).toHaveURL(/auth\/login/);
      await check(page);
      await page.getByText("Create account").click();
      await page
        .getByRole("button", {
          name: manager ? /Institution manager/ : /Individual donor/,
        })
        .click();
      await page.getByLabel("Your name").fill("Mira");
      if (manager) {
        await page.getByLabel("Institution name").fill("QA test organization");
        await page
          .getByLabel("Registration reference")
          .fill("Example only, do not approve");
      }
      await page.getByLabel("Email address").fill(email);
      await page.getByLabel("Password", { exact: true }).fill(password);
      await page.getByRole("button", { name: "Create account" }).click();
      await expect(page.getByText("Check your inbox")).toBeVisible({
        timeout: 14000,
      });
      await openMail("verify");
      await page.getByRole("button", { name: "Verify email" }).click();
      await page.getByText("Sign in", { exact: true }).click();
      async function login(secret: string) {
        await page.getByLabel("Email address").fill(email);
        await page.getByLabel("Password", { exact: true }).fill(secret);
        await page.getByRole("button", { name: "Sign in" }).click();
      }
      await login("incorrect");
      await expect(
        page.getByRole("alert").filter({ hasText: "Check your email" }),
      ).toBeVisible();
      await login(password);
      await expect(page.getByText("Hello,", { exact: false })).toBeVisible();
      if (manager) {
        await expect(page.getByText("PENDING", { exact: true })).toBeVisible();
        await expect(page.getByText("QA test organization")).toBeVisible();
        expect(
          (await page.request.get("/api/v1/admin/institutions")).status(),
        ).toBe(403);
        await check(page);
        await page.getByText("Sign out").click();
        await expect(page).toHaveURL("http://127.0.0.1:3000/");
        return;
      }
      await page.screenshot({
        path: "test-results/account.jpg",
        fullPage: true,
      });
      await check(page);
      await page.setViewportSize({ width: 375, height: 812 });
      await expect(
        page.evaluate(() => document.documentElement.scrollWidth),
      ).resolves.toBe(375);
      await check(page);
      await page.screenshot({
        path: "test-results/account-mobile.jpg",
        fullPage: true,
      });
      await page.setViewportSize({ width: 1280, height: 850 });
      await page.getByLabel("Display name").fill("Mira S");
      await page.getByText("Save profile").click();
      await expect(page.getByText("Profile updated")).toBeVisible();
      await page.getByText("Explore community needs").click();
      await page.getByLabel("Save School notebooks").click();
      await expect(
        page.getByText("Request saved", { exact: true }),
      ).toBeVisible();
      await page.reload();
      await expect(page.getByLabel("Save School notebooks")).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await page.getByText("My account").click();
      await page.getByText("Sign out").click();
      await expect(page).toHaveURL("http://127.0.0.1:3000/");
      await page.goto("/auth/forgot");
      await page.getByLabel("Email address").fill(email);
      await page.getByText("Send link").click();
      await expect(page.getByText("Check your inbox")).toBeVisible();
      await openMail("reset");
      await page.getByLabel("Password", { exact: true }).fill(password + "2");
      await page.getByText("Update password").click();
      await page.getByText("Sign in", { exact: true }).click();
      await login(password + "2");
      await expect(page.getByRole("heading", { name: /Mira S/ })).toBeVisible();
    },
  );
