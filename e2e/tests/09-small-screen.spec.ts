import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import type { Page } from "@playwright/test";
import { expect, resetData, test } from "../helpers";

test.beforeAll(resetData);

const SHOTS = resolve(import.meta.dirname, "../screenshots");
const PHONE = { width: 390, height: 844 };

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

const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

async function open(page: Page, path: string) {
  await page.setViewportSize(PHONE);
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(300);
}

test("no screen scrolls sideways on a phone", async ({ page }) => {
  mkdirSync(SHOTS, { recursive: true });
  for (const [name, path] of SCREENS) {
    await open(page, path);
    expect(await sideways(page), `${name} scrolls sideways at 390px`).toBeLessThanOrEqual(0);
    await page.screenshot({ path: resolve(SHOTS, `${name}-390.png`), fullPage: true });
    if (name === "dashboard") await page.screenshot({ path: resolve(SHOTS, "dashboard-390-top.png") });
  }
});

test("the navigation is a bar at the bottom and every link works", async ({ page }) => {
  await open(page, "/");
  const bar = page.locator(".rail-inner");
  const box = (await bar.boundingBox())!;
  expect(box.y + box.height).toBeGreaterThan(PHONE.height - 30);
  expect(box.width).toBeGreaterThan(PHONE.width - 40);
  await page.mouse.wheel(0, 600); // it stays put while the page scrolls
  await page.waitForTimeout(200);
  expect((await bar.boundingBox())!.y).toBeCloseTo(box.y, 0);

  for (const [link, heading] of [["Organizations", "Organizations"], ["Contacts", "Contacts"], ["Deals", "Deals"], ["Pipeline", "Pipeline"], ["Dashboard", "Here is how sales are going."]]) {
    await page.getByRole("link", { name: link, exact: true }).click();
    await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
  }
  // the last thing on a page is not hidden behind the bar
  await page.mouse.wheel(0, 20000);
  await page.waitForTimeout(200);
  const last = (await page.locator("main section").last().boundingBox())!;
  const barTop = (await bar.boundingBox())!.y;
  expect(last.y + last.height).toBeLessThanOrEqual(barTop);
});

test("dashboard panels are full width, stacked, and their text stays inside", async ({ page }) => {
  await open(page, "/");
  await expect(page.locator(".recharts-pie").first()).toBeAttached();
  const blocks = page.locator(".tile, main section.panel");
  const n = await blocks.count();
  expect(n).toBeGreaterThanOrEqual(11); // 4 tiles and 7 panels

  let previousBottom = -1;
  for (let i = 0; i < n; i++) {
    const b = (await blocks.nth(i).boundingBox())!;
    expect(b.width, `block ${i} is too narrow`).toBeGreaterThan(PHONE.width - 50);
    expect(b.x + b.width, `block ${i} runs off the screen`).toBeLessThanOrEqual(PHONE.width);
    expect(b.y, `block ${i} is not below the one before`).toBeGreaterThanOrEqual(previousBottom - 1);
    previousBottom = b.y + b.height;
  }

  // no element sticks out of its panel (long names are cut with an ellipsis, not spilled)
  const spills = await page.evaluate(() => {
    const out: string[] = [];
    for (const panel of document.querySelectorAll<HTMLElement>(".tile, main section.panel")) {
      const edge = panel.getBoundingClientRect().right;
      for (const el of panel.querySelectorAll<HTMLElement>("*")) {
        if (el.closest("svg")) continue;
        if (el.getBoundingClientRect().right > edge + 1) out.push(`${el.tagName}.${el.className}`);
      }
    }
    return out;
  });
  expect(spills).toEqual([]);

  // each chart is readable: tall enough and wide enough
  for (const name of [/Line chart of revenue won/, /Bar chart of deals won/, /Donut chart/, /Sales funnel/]) {
    const c = (await page.getByRole("img", { name }).boundingBox())!;
    expect(c.width).toBeGreaterThan(250);
    expect(c.height).toBeGreaterThan(150);
  }
});

for (const viewport of [{ width: 1440, height: 900 }, PHONE]) {
  test(`the donut tooltip is above the centre label at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const donut = page.getByRole("img", { name: /Donut chart/ });
    await expect(donut.locator(".recharts-pie")).toBeAttached();
    await page.waitForTimeout(400);
    await donut.scrollIntoViewIfNeeded();
    const d = (await donut.boundingBox())!;
    await page.mouse.move(d.x + d.width / 2 - 70, d.y + d.height / 2); // on the ring, close to the centre label
    const tip = donut.locator(".recharts-tooltip-wrapper");
    await expect(tip).toBeVisible();
    await expect(tip).toContainText("USD");

    // the tooltip ignores the pointer, so elementFromPoint cannot see it: compare stacking order instead.
    // It must have a z-index above the centre label, which sits on the ring and so can overlap it.
    const z = await page.evaluate(() => {
      const zi = (el: Element | null) => Number.parseInt(getComputedStyle(el!).zIndex, 10) || 0;
      return { tip: zi(document.querySelector("[aria-label^='Donut chart'] .recharts-tooltip-wrapper")), label: zi(document.querySelector(".donut-centre")) };
    });
    expect(z.tip).toBeGreaterThan(z.label);
    // and its text is dark, not a stage color
    const color = await tip.locator(".recharts-tooltip-item").first().evaluate((e) => getComputedStyle(e).color);
    expect(color).toBe("rgb(7, 59, 76)");
  });
}

test("the search box fits on a phone and finds a record", async ({ page }) => {
  await open(page, "/");
  const box = page.getByRole("combobox", { name: "Search" });
  const size = (await box.boundingBox())!;
  expect(size.x + size.width).toBeLessThanOrEqual(PHONE.width);
  await box.fill("kestrel");
  await expect(page.getByRole("option", { name: "Kestrel Software" })).toBeVisible();
  expect(await sideways(page)).toBeLessThanOrEqual(0);
});
