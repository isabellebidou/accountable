import type { Page } from "@playwright/test";
import { expect, resetData, test } from "../helpers";

test.beforeEach(resetData);

async function logActivity(page: Page, type: string, text: string, date: string, followUp?: string) {
  await page.getByRole("button", { name: "Log activity" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Type", { exact: true }).selectOption(type);
  await dialog.getByLabel("Date", { exact: true }).fill(date);
  await dialog.getByLabel("Description").fill(text);
  if (followUp) await dialog.getByLabel("Follow-up date").fill(followUp);
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();
  await expect(entries(page).filter({ hasText: text })).toHaveCount(1);
}

const entries = (page: Page) => page.locator("ul.timeline li");

async function checkLogEditDelete(page: Page) {
  await logActivity(page, "note", "E2E note", "2027-01-10");
  await logActivity(page, "call", "E2E call", "2027-01-14", "2027-01-20");
  await logActivity(page, "email", "E2E email", "2027-01-12", "2027-01-05");

  // newest first
  const mine = (await entries(page).locator("b").allInnerTexts()).filter((t) => t.startsWith("E2E"));
  expect(mine).toEqual(["E2E call", "E2E email", "E2E note"]);
  await expect(entries(page).filter({ hasText: "E2E call" })).toContainText("Follow-up on 20 Jan 2027");
  await expect(entries(page).filter({ hasText: "E2E email" })).toContainText("Follow-up overdue, 5 Jan 2027");

  // edit
  await entries(page).filter({ hasText: "E2E note" }).getByRole("button", { name: "Edit activity" }).click();
  await page.getByRole("dialog").getByLabel("Description").fill("E2E note edited");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("E2E note edited")).toBeVisible();

  // mark done, then delete
  await entries(page).filter({ hasText: "E2E call" }).getByRole("button", { name: "Mark done" }).click();
  await expect(entries(page).filter({ hasText: "E2E call" })).toContainText("Follow-up done");
  await entries(page).filter({ hasText: "E2E email" }).getByRole("button", { name: "Delete activity" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("E2E email")).toHaveCount(0);

  // it all survives a reload
  await page.reload();
  await expect(page.getByText("E2E note edited")).toBeVisible();
  await expect(page.getByText("E2E email")).toHaveCount(0);
}

test("activities on a contact", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByRole("link", { name: "Priya Raman" }).click();
  await checkLogEditDelete(page);
});

test("activities on a deal, and the stage change entry", async ({ page }) => {
  await page.goto("/deals");
  await page.getByRole("link", { name: "Kestrel Platform rollout" }).click();
  await checkLogEditDelete(page);

  // a stage change made in the edit form is logged by itself
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByRole("dialog").getByLabel("Stage").selectOption("Proposal");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  const moved = entries(page).filter({ hasText: "Moved from Qualified to Proposal" });
  await expect(moved).toHaveCount(1);
  // and it cannot be edited or deleted by hand
  await expect(moved.getByRole("button", { name: "Edit activity" })).toHaveCount(0);
  await expect(moved.getByRole("button", { name: "Delete activity" })).toHaveCount(0);
});

test("a contact's timeline shows activity on the deals they lead, labelled with the deal", async ({ page }) => {
  await page.goto("/deals");
  const row = page.locator("table.data tbody tr", { hasText: "Kestrel Platform rollout" });
  const contact = (await row.locator("td:nth-child(3)").innerText()).trim();
  await row.getByRole("link", { name: "Kestrel Platform rollout" }).click();
  await logActivity(page, "note", "E2E on the deal", "2027-01-14");
  await page.goto("/contacts");
  await page.getByRole("link", { name: contact }).click();
  const entry = entries(page).filter({ hasText: "E2E on the deal" });
  await expect(entry).toContainText("on Kestrel Platform rollout");
});
