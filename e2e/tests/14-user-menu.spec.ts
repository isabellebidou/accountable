import type { Page } from "@playwright/test";
import { EMAIL, expect, resetData, test } from "../helpers";

test.beforeAll(resetData);

const LIGHT_PAGE = "rgb(240, 244, 245)";
const DARK_PAGE = "rgb(4, 35, 46)";

const background = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

async function choose(page: Page, name: "Light" | "Dark" | "System") {
  await page.getByRole("button", { name: EMAIL }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

test("the button shows initials, and the menu shows the email", async ({ page }) => {
  await page.goto("/");
  const button = page.getByRole("button", { name: EMAIL });
  await expect(button).toHaveText("TU");
  await button.click();
  await expect(page.getByRole("menu").getByText(EMAIL)).toBeVisible();
});

test("Light and Dark are remembered after a reload", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await choose(page, "Dark");
  expect(await background(page)).toBe(DARK_PAGE);
  await page.reload();
  expect(await background(page)).toBe(DARK_PAGE);

  await choose(page, "Light");
  await page.emulateMedia({ colorScheme: "dark" }); // the device does not matter now
  expect(await background(page)).toBe(LIGHT_PAGE);
  await page.reload();
  expect(await background(page)).toBe(LIGHT_PAGE);
});

test("System follows the device, also while the page is open", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await choose(page, "System");
  expect(await background(page)).toBe(LIGHT_PAGE);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect.poll(() => background(page)).toBe(DARK_PAGE);
  await page.reload();
  expect(await background(page)).toBe(DARK_PAGE);
});

test("Sign out returns to sign-in, and a reload stays signed out", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("button", { name: EMAIL }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page.getByLabel("Email")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Email")).toBeVisible();
});
