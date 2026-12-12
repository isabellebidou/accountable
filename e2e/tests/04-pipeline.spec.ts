import type { Locator, Page } from "@playwright/test";
import { expect, resetData, test } from "../helpers";

test.beforeEach(resetData);

const cards = (page: Page, stage: string) => page.getByTestId(`column-${stage}`).locator(".deal-card");
const names = async (page: Page, stage: string) => (await cards(page, stage).locator(".d-name").allInnerTexts());

/** Drag with real mouse moves in small steps, the way a person would. */
async function drag(page: Page, source: Locator, target: Locator, where: "above" | "below" | "inside" = "inside") {
  const s = (await source.boundingBox())!;
  const t = (await target.boundingBox())!;
  const x = t.x + t.width / 2;
  const y = where === "above" ? t.y + 4 : where === "below" ? t.y + t.height - 4 : t.y + t.height / 2;
  await page.mouse.move(s.x + s.width / 2, s.y + 20);
  await page.mouse.down();
  await page.mouse.move(s.x + s.width / 2 + 10, s.y + 30, { steps: 4 });
  await page.mouse.move(x, y, { steps: 25 });
  await page.mouse.up();
}

const openValue = (page: Page) => page.locator(".board-totals div").first().locator(".mono");

test("dragging a card to another column changes stage and probability", async ({ page }) => {
  await page.goto("/pipeline");
  await expect(cards(page, "New").first()).toBeVisible();
  const name = (await names(page, "New"))[0];
  const before = await cards(page, "New").count();
  await drag(page, cards(page, "New").first(), cards(page, "Proposal").nth(1));
  await expect(cards(page, "New")).toHaveCount(before - 1);
  expect(await names(page, "Proposal")).toContain(name);

  // the deals table shows both
  await page.getByRole("link", { name: "Deals" }).click();
  const row = page.locator("table.data tbody tr", { hasText: name }).first();
  await expect(row).toContainText("Proposal");
  await expect(row).toContainText("50%");
});

test("a card dropped higher or lower in its own column stays there after a reload", async ({ page }) => {
  await page.goto("/pipeline");
  await expect(cards(page, "Qualified").first()).toBeVisible();
  const start = await names(page, "Qualified");
  expect(start.length).toBeGreaterThanOrEqual(4);

  // last card to the top
  await drag(page, cards(page, "Qualified").last(), cards(page, "Qualified").first(), "above");
  await expect.poll(() => names(page, "Qualified")).toEqual([start.at(-1), ...start.slice(0, -1)]);
  await page.reload();
  await expect(cards(page, "Qualified").first()).toBeVisible();
  expect(await names(page, "Qualified")).toEqual([start.at(-1), ...start.slice(0, -1)]);

  // first card to the bottom
  const now = await names(page, "Qualified");
  await drag(page, cards(page, "Qualified").first(), cards(page, "Qualified").last(), "below");
  await expect.poll(() => names(page, "Qualified")).toEqual([...now.slice(1), now[0]]);
  await page.reload();
  await expect(cards(page, "Qualified").first()).toBeVisible();
  expect(await names(page, "Qualified")).toEqual([...now.slice(1), now[0]]);
});

test("a card can be dropped in the middle of another column and the order holds", async ({ page }) => {
  await page.goto("/pipeline");
  await expect(cards(page, "New").first()).toBeVisible();
  const mover = (await names(page, "New"))[0];
  const qualified = await names(page, "Qualified");
  await drag(page, cards(page, "New").first(), cards(page, "Qualified").nth(1), "above");
  await expect.poll(() => names(page, "Qualified")).toEqual([qualified[0], mover, ...qualified.slice(1)]);
  await page.reload();
  await expect(cards(page, "Qualified").first()).toBeVisible();
  expect(await names(page, "Qualified")).toEqual([qualified[0], mover, ...qualified.slice(1)]);
});

test("totals change at once when a card moves", async ({ page }) => {
  await page.goto("/pipeline");
  await expect(cards(page, "New").first()).toBeVisible();
  const before = await openValue(page).innerText();
  await drag(page, cards(page, "New").first(), page.getByTestId("column-Won"));
  await expect(cards(page, "Won").first()).toBeVisible();
  await expect.poll(() => openValue(page).innerText()).not.toBe(before);
  // the Won column now holds its own value
  await expect(page.getByLabel("Won column")).toContainText("USD");
});

test("a deal added in a column starts at that stage", async ({ page }) => {
  await page.goto("/pipeline");
  await expect(cards(page, "Negotiation").first()).toBeVisible();
  const before = await cards(page, "Negotiation").count();
  await page.getByLabel("Negotiation column").getByRole("button", { name: "Add deal" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Stage")).toHaveValue("Negotiation");
  await dialog.getByLabel("Name").fill("Zenith board deal");
  await dialog.getByLabel("Organization").selectOption({ label: "Alder Manufacturing" });
  await dialog.getByLabel("Value (USD)").fill("9000");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(cards(page, "Negotiation")).toHaveCount(before + 1);
  expect((await names(page, "Negotiation")).at(-1)).toBe("Zenith board deal");
  await expect(cards(page, "Negotiation").last()).toContainText("75%");
});

test("late deals stand out and deals without a contact are tagged", async ({ page }) => {
  await page.goto("/pipeline");
  await expect(cards(page, "New").first()).toBeVisible();
  expect(await page.locator(".deal-card .tag", { hasText: "Late" }).count()).toBeGreaterThanOrEqual(3);
  await expect(page.locator(".deal-card .tag", { hasText: "Needs contact" })).toHaveCount(1);
  await expect(page.locator(".d-date.late").first()).toBeVisible();
});

async function press(page: Page, ...keys: string[]) {
  for (const key of keys) {
    await page.keyboard.press(key);
    await page.waitForTimeout(250); // the board re-measures between steps
  }
}

test("Enter on a deal name opens the deal", async ({ page }) => {
  await page.goto("/pipeline");
  await cards(page, "New").first().locator(".d-name").focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/deals\/\d+$/);
});

test("a card can be moved with the keyboard", async ({ page }) => {
  await page.goto("/pipeline");
  await expect(cards(page, "New").first()).toBeVisible();
  const name = (await names(page, "New"))[0];
  await cards(page, "New").first().focus();
  await press(page, "Space", "ArrowRight", "Space");
  await expect.poll(() => names(page, "Qualified")).toContain(name);
  await page.reload();
  await expect(cards(page, "Qualified").first()).toBeVisible();
  expect(await names(page, "Qualified")).toContain(name);
});

test("picking up and dropping with the keyboard after a mouse drag moves nothing", async ({ page }) => {
  await page.goto("/pipeline");
  await expect(cards(page, "New").first()).toBeVisible();
  const count = await cards(page, "Proposal").count();
  await drag(page, cards(page, "New").first(), cards(page, "Proposal").first());
  await expect(cards(page, "Proposal")).toHaveCount(count + 1);
  const before = await names(page, "New");
  await cards(page, "New").first().focus();
  await press(page, "Space", "Space");
  await page.waitForLoadState("networkidle");
  expect(await names(page, "New")).toEqual(before);
});
