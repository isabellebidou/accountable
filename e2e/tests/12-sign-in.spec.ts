import { expect as pwExpect, request, test as plainTest } from "@playwright/test";
import { EMAIL, expect, resetData, test } from "../helpers";

test.beforeAll(resetData);

const signedOut = { cookies: [], origins: [] };
const PATHS = [
  "/",
  "/organizations",
  "/contacts",
  "/deals",
  "/pipeline",
  "/organizations/1",
  "/deals/1",
];

test.describe("signed out", () => {
  test.use({ storageState: signedOut });

  for (const path of PATHS)
    test(`${path} shows the sign-in screen`, async ({ page }) => {
      await page.goto(path);
      await pwExpect(page.getByLabel("Email")).toBeVisible();
      await pwExpect(
        page.getByRole("button", { name: "Sign in" }),
      ).toBeVisible();
    });

  test("the API refuses without a token", async ({ baseURL }) => {
    const api = await request.newContext({ baseURL });
    for (const path of [
      "/api/organizations",
      "/api/deals",
      "/api/dashboard",
      "/api/health",
    ])
      pwExpect((await api.get(path)).status(), path).toBe(401);
  });

  test("signing in lands on the address asked for", async ({ page }) => {
    await page.goto("/deals/1");
    await page.getByLabel("Email").fill(EMAIL);
    await page.getByLabel("Password").fill("accountable-test");
    await page.getByRole("button", { name: "Sign in" }).click();
    await pwExpect(page).toHaveURL(/\/deals\/1$/);
    await pwExpect(
      page.getByRole("link", { name: "Deals", exact: true }).first(),
    ).toBeVisible();
  });
});

// Plain test: the wrong password makes a failed request on purpose, which the shared one rejects.
plainTest.describe("wrong password", () => {
  plainTest.use({ storageState: signedOut });
  plainTest("a wrong password is explained", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Email").fill(EMAIL);
    await page.getByLabel("Password").fill("not-the-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await pwExpect(page.getByRole("alert")).toContainText(
      "Wrong email or password",
    );
  });
});

test("a new record shows who added it, and sample records show Sample data", async ({
  page,
}) => {
  await page.goto("/organizations");
  await page.getByRole("button", { name: "Add organization" }).click();
  await page.getByRole("dialog").getByLabel("Name").fill("Signed In Ltd");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await page.getByRole("link", { name: "Signed In Ltd" }).click();
  await expect(page.getByText(`Added by ${EMAIL}`)).toBeVisible();
  await expect(page.getByText(`Last changed by ${EMAIL}`)).toBeVisible();

  await page.goto("/organizations/1");
  await expect(page.getByText("Added by Sample data")).toBeVisible();
});
