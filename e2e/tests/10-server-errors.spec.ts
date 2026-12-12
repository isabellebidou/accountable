import { expect, test, type Page } from "@playwright/test";
import { resetData } from "../helpers";

// Plain `test`: these cases cause failed requests on purpose, which the shared one rejects.
test.beforeAll(resetData);

const fail = (page: Page, match: (path: string) => boolean) =>
  page.route((url) => match(url.pathname), (route) => route.fulfill({ status: 500, body: "" }));

test("screens say so when their data cannot be loaded", async ({ page }) => {
  await fail(page, (path) => path.startsWith("/api/"));
  for (const path of ["/", "/organizations", "/contacts", "/deals", "/pipeline", "/organizations/1", "/contacts/1", "/deals/1"]) {
    await page.goto(path);
    await expect(page.getByRole("alert"), path).toContainText("Could not load");
    await expect(page.locator("main"), path).not.toContainText(/yet|no longer exists/);
  }
});

test("a record that does not exist is still reported as gone", async ({ page }) => {
  await page.goto("/deals/99999");
  await expect(page.getByText("This deal no longer exists.")).toBeVisible();
});

test("a follow-up that cannot be marked done says so", async ({ page }) => {
  await fail(page, (path) => path.endsWith("/done"));
  await page.goto("/");
  await page.getByRole("button", { name: "Mark done" }).first().click();
  await expect(page.getByRole("alert")).toContainText("Could not update the follow-up");
});
