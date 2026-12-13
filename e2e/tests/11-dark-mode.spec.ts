import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page } from "@playwright/test";
import { expect, resetData, test } from "../helpers";

test.beforeAll(resetData);

const SCREENS = ["/", "/organizations", "/organizations/1", "/contacts", "/contacts/1", "/deals", "/deals/1", "/pipeline"];

const LIGHT_PAGE = "rgb(240, 244, 245)";
const DARK_PAGE = "rgb(4, 35, 46)";
const SEA_MIST = "rgb(205, 216, 219)";
const MIDNIGHT = "rgb(7, 59, 76)";

const background = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

const toggle = (page: Page) => page.getByRole("button", { name: /Switch to (dark|light) mode/ });
const style = (element: Locator, property: string) => element.evaluate((e, p) => getComputedStyle(e).getPropertyValue(p), property);

async function settle(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(300); // charts and fonts finish drawing
}

async function expectReadable(page: Page, where: string) {
  const { violations } = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
  const failures = violations.flatMap((v) => v.nodes.map((n) => `${n.target}: ${n.any[0]?.message}`));
  expect(failures, where).toEqual([]);
}

test("the app starts light, even when the browser asks for dark", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(toggle(page)).toHaveAccessibleName("Switch to dark mode");
  expect(await background(page)).toBe(LIGHT_PAGE);
});

test("the toggle switches to dark and back, and each is remembered after a reload", async ({ page }) => {
  await page.goto("/");
  await toggle(page).click();
  expect(await background(page)).toBe(DARK_PAGE);
  await page.reload();
  await expect(toggle(page)).toHaveAccessibleName("Switch to light mode");
  expect(await background(page)).toBe(DARK_PAGE);

  await toggle(page).click();
  expect(await background(page)).toBe(LIGHT_PAGE);
  await page.reload();
  await expect(toggle(page)).toHaveAccessibleName("Switch to dark mode");
  expect(await background(page)).toBe(LIGHT_PAGE);
});

test("the toggle is on every screen", async ({ page }) => {
  for (const path of [...SCREENS, "/nowhere"]) {
    await page.goto(path);
    await expect(toggle(page), path).toBeVisible();
  }
});

test.describe("in dark mode", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("accountable-theme", "dark"));
  });

  test("text on every screen has enough contrast", async ({ page }) => {
    for (const path of SCREENS) {
      await settle(page, path);
      await expectReadable(page, path);
    }
  });

  test("text in the side panel and its form errors has enough contrast", async ({ page }) => {
    await settle(page, "/deals/1");
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    const panel = page.getByRole("dialog");
    await panel.getByLabel("Name").fill("");
    await panel.getByRole("button", { name: "Save" }).click();
    await expect(panel.getByText("Name is required.")).toBeVisible();
    await page.waitForTimeout(300); // the panel finishes sliding in
    await expectReadable(page, "side panel");
  });

  test("text in the delete dialog has enough contrast", async ({ page }) => {
    await settle(page, "/deals/1");
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog.getByRole("button", { name: "Delete" })).toBeEnabled();
    expect(await style(dialog.getByRole("button", { name: "Cancel" }), "background-color")).toBe(MIDNIGHT); // shows on black
    await expectReadable(page, "delete dialog");
  });

  test("charts draw their text and Won marks in Sea Mist", async ({ page }) => {
    await settle(page, "/");
    const line = page.getByRole("img", { name: /Line chart/ });
    const bars = page.getByRole("img", { name: /Bar chart/ });
    const funnel = page.getByRole("img", { name: /Sales funnel/ });
    for (const chart of [line, bars, funnel]) {
      expect(await style(chart.locator(".recharts-cartesian-axis-tick-value").first(), "fill")).toBe(SEA_MIST);
      expect(await style(chart.locator(".recharts-label-list text").first(), "fill")).toBe(SEA_MIST);
    }
    expect(await style(line.locator(".recharts-area-curve"), "stroke")).toBe(SEA_MIST);

    const donut = page.getByRole("img", { name: /Donut chart/ });
    const d = (await donut.boundingBox())!;
    await page.mouse.move(d.x + d.width / 2 - 70, d.y + d.height / 2); // on the ring
    const item = donut.locator(".recharts-tooltip-item").first();
    await expect(item).toBeVisible();
    expect(await style(item, "color")).toBe(SEA_MIST);
    expect(await style(donut.locator(".recharts-default-tooltip"), "background-color")).toBe(MIDNIGHT);

    await settle(page, "/pipeline");
    const dot = page.getByRole("region", { name: "Won column" }).locator(".col-title i");
    expect(await style(dot, "background-color")).toBe(SEA_MIST);
  });
});
