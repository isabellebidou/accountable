import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import type { Page } from "@playwright/test";
import { expect, resetData, test } from "../helpers";

test.beforeAll(resetData);

const SHOTS = resolve(import.meta.dirname, "../screenshots");

const SCREENS: [string, string][] = [
  ["dashboard", "/"],
  ["organizations", "/organizations"],
  ["organization-detail", "/organizations/1"],
  ["contacts", "/contacts"],
  ["contact-detail", "/contacts/1"],
  ["deals", "/deals"],
  ["deal-detail", "/deals/1"],
  ["pipeline", "/pipeline"],
];

async function settle(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(300); // charts and fonts finish drawing
}

for (const width of [1440, 1024]) {
  test(`every screen at ${width}px`, async ({ page }) => {
    mkdirSync(SHOTS, { recursive: true });
    await page.setViewportSize({ width, height: 900 });
    for (const [name, path] of SCREENS) {
      await settle(page, path);
      // no sideways scrolling on the page itself (a wide table or board scrolls inside its own panel)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${name} at ${width}px scrolls sideways`).toBeLessThanOrEqual(0);
      await page.screenshot({ path: resolve(SHOTS, `${name}-${width}.png`), fullPage: true });
    }
  });
}

test("fonts load from the app and the dashboard has its three chart kinds", async ({ page }) => {
  await settle(page, "/");
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family.replace(/"/g, ""));
  });
  for (const family of ["Instrument Sans", "Instrument Serif", "JetBrains Mono"]) expect(fonts).toContain(family);
  const families = await page.evaluate(() => [getComputedStyle(document.body).fontFamily, getComputedStyle(document.querySelector("h1")!).fontFamily]);
  expect(families[0]).toContain("Instrument Sans");
  expect(families[1]).toContain("Instrument Serif");

  await expect(page.locator(".recharts-area").first()).toBeAttached(); // line chart
  await expect(page.locator(".recharts-bar").first()).toBeAttached(); // bar chart
  await expect(page.locator(".recharts-pie").first()).toBeAttached(); // donut
});

test("empty states say what to do", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByLabel("Search contacts").fill("no such person anywhere");
  await expect(page.getByText("Nothing matches your search.")).toBeVisible();
  await page.goto("/nowhere");
  await expect(page.getByText("Page not found.")).toBeVisible();
});
