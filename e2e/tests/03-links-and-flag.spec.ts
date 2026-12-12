import { expect, resetData, test } from "../helpers";

test.beforeEach(resetData);

test("contacts filter by status", async ({ page }) => {
  await page.goto("/contacts");
  const rows = page.locator("table.data tbody tr");
  await expect(rows.first()).toBeVisible();
  const all = await rows.count();
  await page.getByLabel("Filter by status").selectOption("lead");
  await expect(rows.first()).toBeVisible();
  const leads = await rows.count();
  expect(leads).toBeLessThan(all);
  for (const status of await rows.locator("td:nth-child(5)").allInnerTexts()) expect(status).toBe("Lead");
});

test("detail pages show linked records", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("link", { name: "Kestrel Software" }).click();
  await expect(page.getByRole("heading", { name: "Contacts" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Deals" })).toBeVisible();
  await page.locator("ul.linked").first().getByRole("link").first().click();
  // now on a contact page: organization link and deals where they are the main contact
  await expect(page.getByRole("link", { name: "Kestrel Software" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Deals" })).toBeVisible();
});

test("a deal without a main contact is flagged until a new one is assigned", async ({ page }) => {
  const needsPanel = page.locator("section", { has: page.getByRole("heading", { name: "Needs contact" }) });
  await page.goto("/");
  await expect(needsPanel.locator("li")).toHaveCount(1); // the sample data has one
  await page.getByRole("link", { name: "Deals", exact: true }).click();
  const flagged = page.locator("table.data tbody tr", { hasText: "Needs contact" });
  await expect(flagged).toHaveCount(1); // the sample data has one

  // find a deal with a contact, remember who it is, delete that contact
  const row = page.locator("table.data tbody tr", { hasText: "Alder Annual subscription" });
  const contactName = (await row.locator("td:nth-child(3)").innerText()).trim();
  expect(contactName).not.toBe("Needs contact");
  await row.getByRole("link", { name: contactName }).click();
  await expect(page).toHaveURL(/\/contacts\/\d+/);
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText(/will be kept with no main contact, and flagged "Needs contact"/)).toBeVisible();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/contacts$/);

  await page.goto("/deals");
  await expect(flagged).toHaveCount(2);
  await expect(row).toContainText("Needs contact");
  await page.getByRole("link", { name: "Pipeline" }).click();
  await expect(page.locator(".deal-card .tag", { hasText: "Needs contact" })).toHaveCount(2);
  await page.getByRole("link", { name: "Dashboard" }).click();
  await expect(needsPanel.locator("li")).toHaveCount(2);
  await page.getByRole("link", { name: "Deals" }).click();

  // assign a new main contact from the deal's organization
  await row.getByRole("button", { name: "Edit deal" }).click();
  const dialog = page.getByRole("dialog");
  const options = await dialog.getByLabel("Main contact").locator("option").allInnerTexts();
  expect(options.length).toBeGreaterThan(1);
  await dialog.getByLabel("Main contact").selectOption({ label: options[1] });
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(row).not.toContainText("Needs contact");
  await expect(flagged).toHaveCount(1);
  await page.getByRole("link", { name: "Pipeline" }).click();
  await expect(page.locator(".deal-card .tag", { hasText: "Needs contact" })).toHaveCount(1);
  await page.getByRole("link", { name: "Dashboard" }).click();
  await expect(needsPanel.locator("li")).toHaveCount(1);
});

test("the organization confirmation names the counts", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByLabel("Search organizations").fill("Kestrel");
  await page.getByRole("button", { name: "Delete organization" }).click();
  await expect(page.getByText("3 contacts and 4 deals will be kept but no longer belong to an organization.")).toBeVisible();
});
