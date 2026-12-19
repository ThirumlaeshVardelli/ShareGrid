import { test, expect, type Page } from "@playwright/test";
import type { AxeResults } from "axe-core";
async function donor(page: Page) {
  const email = "qa-" + crypto.randomUUID() + "@example.test";
  const password = crypto.randomUUID();
  const post = async (action: string, data: object) => {
    const response = await page.request.post("/api/v1/auth/" + action, {
      headers: { "X-ShareGrid": "1" },
      data,
    });
    expect(response.status()).toBe(200);
  };
  await post("register", {
    email,
    password,
    name: "QA donor",
    role: "BUSINESS_DONOR",
  });
  const mail = "http://127.0.0.1:8025/api/v1/";
  const list = await (await page.request.get(mail + "messages")).json();
  const id = list.messages.find(
    (m: { To: { Address: string }[] }) => m.To[0]?.Address === email,
  ).ID;
  const body = await (await page.request.get(mail + "message/" + id)).json();
  await post("verify", { token: body.Text.split("#")[1].trim() });
  await post("login", { email, password });
}
async function review(page: Page, name: string, width: number) {
  await page.setViewportSize({ width, height: 850 });
  await page.evaluate(() => document.fonts.ready);
  await expect(
    page.evaluate(() => document.documentElement.scrollWidth),
  ).resolves.toBe(width);
  await page.screenshot({
    path: "test-results/" + name + width + ".jpg",
    fullPage: true,
  });
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  const issues = await page.evaluate(async () => {
    const axe = (
      window as unknown as {
        axe: { run: (options: object) => Promise<AxeResults> };
      }
    ).axe;
    return (
      await axe.run({
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
        },
      })
    ).violations.map((v) => [v.id, v.nodes.map((n) => n.target)]);
  });
  expect(issues).toEqual([]);
}
async function stamp(page: Page, minutes: number) {
  return page.evaluate((delta) => {
    const d = new Date(Date.now() + delta * 60000);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
  }, minutes);
}
async function pickup(page: Page) {
  await page.getByLabel("Neighborhood").fill("North Park");
  await page.getByLabel("Pickup closes").fill(await stamp(page, 90));
  await page.getByLabel("Pickup address").fill("PRIVATE QA street");
  await page.getByLabel("Pickup contact").fill("PRIVATE QA contact");
}
test("donation lifecycle, public gallery and contribution stats", async ({
  page,
  browser,
}) => {
  test.setTimeout(120000);
  await donor(page);
  await page.goto("/account");
  await page.getByText("New donation").click();
  await expect(page.getByRole("button", { name: "Books" })).toBeVisible();
  await review(page, "category", 1280);
  await page.getByRole("button", { name: "Books" }).click();
  const title = "QA books " + crypto.randomUUID().slice(0, 8);
  await page.getByLabel("Donation title").fill(title);
  await page.getByLabel("Description").fill("QA reading collection");
  await page.getByLabel("Language & reading level").fill("English · Age 10");
  await page.getByLabel("Total quantity").fill("6");
  await page.getByLabel("Allow partial pickups").check();
  await page
    .getByLabel("Add photos")
    .setInputFiles(["public/notebooks.jpg", "public/knits.jpg"]);
  await expect(page.getByText("2 selected")).toBeVisible();
  await review(page, "editor", 375);
  await page.getByText("Continue").click();
  await pickup(page);
  await page.getByText("Review donation").click();
  await page.getByText("Publish donation").click();
  await expect(page.getByText("Published", { exact: true })).toBeVisible({
    timeout: 12000,
  });
  await page.getByText("Edit donation").click();
  await page.getByLabel("Total quantity").fill("8");
  await page.getByText("Continue").click();
  await page.getByText("Review donation").click();
  await page.getByText("Save changes").click();
  await expect(page.getByText("Edited", { exact: true })).toBeVisible();
  await page.getByLabel("Quantity handed over").fill("3");
  await page.getByText("Record pickup").click();
  await page.getByRole("button", { name: "Confirm pickup" }).click();
  await expect(page.getByText("Partial handover")).toBeVisible();
  await review(page, "history", 1280);
  await review(page, "history", 375);
  const guest = await browser.newPage({
    baseURL: "http://127.0.0.1:3000",
    reducedMotion: "reduce",
  });
  try {
    await guest.goto("/donations");
    await guest.getByRole("searchbox").fill(title);
    await guest.getByRole("button", { name: "Books", exact: true }).click();
    await guest.getByLabel("Pickup open now").check();
    await expect(guest.getByText(title)).toBeVisible();
    await review(guest, "market", 1440);
    await guest.getByLabel("Toggle dark mode").click();
    await review(guest, "market", 375);
    await guest.getByText(title).click();
    await expect(guest.getByText("5 of 8 books remaining")).toBeVisible();
    await guest.getByLabel("Next image").click();
    await expect(guest.getByRole("img", { name: /photo 2/ })).toBeVisible();
    await expect(guest.getByText(/PRIVATE QA/)).toHaveCount(0);
    await guest.keyboard.press("Escape");
  } finally {
    await guest.close();
  }
  await page.getByText("Cancel donation").click();
  await page.getByText("Confirm cancellation").click();
  await expect(page.getByText("CANCELLED", { exact: true })).toBeVisible();
  await page.goto("/donations/mine");
  await expect(page.getByText(title)).toBeVisible();
  await expect(
    page.getByText("With handovers").locator("..").getByRole("definition"),
  ).toHaveText("1");
  await review(page, "mine", 768);
});
test("quick surplus validates the deadline and records a complete pickup", async ({
  page,
}) => {
  test.setTimeout(60000);
  await donor(page);
  await page.goto("/donations/food");
  await page.getByLabel("Donation title").fill("QA food example");
  await page.getByLabel("Food description").fill("Test only");
  await page.getByLabel("Storage & allergens").fill("Sample storage details");
  await page.getByLabel("Prepared at").fill(await stamp(page, -30));
  await pickup(page);
  await page.getByLabel("Safe collection deadline").fill(await stamp(page, 30));
  await page.getByText("Review donation").click();
  await expect(page.getByText(/Close pickup on/)).toBeVisible();
  await page
    .getByLabel("Safe collection deadline")
    .fill(await stamp(page, 120));
  await review(page, "quick", 375);
  await page.getByText("Review donation").click();
  await page.getByRole("checkbox").check();
  await page.getByText("Publish donation").click();
  await page.getByText("Record pickup").click();
  await page.getByRole("button", { name: "Confirm pickup" }).click();
  await expect(page.getByText("COMPLETED", { exact: true })).toBeVisible();
});
