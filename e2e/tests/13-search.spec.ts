import { expect, resetData, test } from "../helpers";

test.beforeAll(resetData);

const search = (page: import("@playwright/test").Page) => page.getByRole("combobox", { name: "Search" });

test("finds an organization by part of its name, in any case, and opens it", async ({ page }) => {
  await page.goto("/");
  await search(page).fill("KESTREL");
  await page.getByRole("option", { name: "Kestrel Software" }).click();
  await expect(page).toHaveURL(/\/organizations\/\d+$/);
  await expect(page.getByRole("heading", { name: "Kestrel Software", level: 1 })).toBeVisible();
});

test("finds a contact and opens it", async ({ page }) => {
  await page.goto("/deals");
  await search(page).fill("priya");
  await page.getByRole("option", { name: "Priya Raman" }).click();
  await expect(page).toHaveURL(/\/contacts\/\d+$/);
  await expect(page.getByRole("heading", { name: "Priya Raman", level: 1 })).toBeVisible();
});

test("finds a deal with the keyboard and opens it", async ({ page }) => {
  await page.goto("/pipeline");
  await search(page).fill("kestrel platform");
  const group = page.getByRole("group", { name: "Deals" });
  await expect(group.getByRole("option")).toHaveCount(1);
  await search(page).press("Enter");
  await expect(page).toHaveURL(/\/deals\/\d+$/);
  await expect(page.getByRole("heading", { name: "Kestrel Platform rollout", level: 1 })).toBeVisible();
});

test("says so when nothing matches, and Escape closes the results", async ({ page }) => {
  await page.goto("/");
  await search(page).fill("no such name");
  await expect(page.getByText("No matches.")).toBeVisible();
  await search(page).press("Escape");
  await expect(page.getByRole("listbox")).toHaveCount(0);
});
