import { expect, test as setup } from "@playwright/test";
import { AUTH_FILE } from "./playwright.config";
import { EMAIL, PASSWORD } from "./helpers";

setup("sign in once and keep the session", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveCount(0);
  await page.context().storageState({ path: AUTH_FILE });
});
