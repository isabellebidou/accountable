import { expect, resetData, test } from "../helpers";

test.beforeAll(resetData);

test("opens on the dashboard and every section has sample data", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Here is how sales are going." })).toBeVisible();
  await expect(page.locator(".tile")).toHaveCount(4);
  await expect(page.locator(".tile").first()).toContainText("USD");

  const tables: [string, string, number][] = [
    ["Organizations", "Organizations", 10],
    ["Contacts", "Contacts", 25],
    ["Deals", "Deals", 25],
  ];
  for (const [link, heading, min] of tables) {
    await page.getByRole("link", { name: link, exact: true }).click();
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    await expect(page.locator("table.data tbody tr").first()).toBeVisible();
    expect(await page.locator("table.data tbody tr").count()).toBeGreaterThanOrEqual(min);
  }

  await page.getByRole("link", { name: "Pipeline", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Pipeline" })).toBeVisible();
  for (const stage of ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]) {
    expect(await page.getByTestId(`column-${stage}`).locator(".deal-card").count()).toBeGreaterThanOrEqual(3);
  }
});
