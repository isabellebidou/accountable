import type { Page } from "@playwright/test";
import { expect, resetData, test } from "../helpers";

test.beforeEach(resetData);

const rows = (page: Page) => page.locator("table.data tbody tr");

interface Kind {
  path: string;
  noun: string;
  name: string;
  renamed: string;
  fillAdd: (page: Page) => Promise<void>;
  fillEdit: (page: Page) => Promise<void>;
  /** Text that must show in the row after the edit. */
  afterEdit: string;
}

const kinds: Kind[] = [
  {
    path: "/organizations",
    noun: "organization",
    name: "Zenith Test Co",
    renamed: "Zenith Renamed",
    fillAdd: async (p) => {
      await p.getByRole("dialog").getByLabel("Name").fill("Zenith Test Co");
      await p.getByRole("dialog").getByLabel("Industry").fill("Aerospace");
    },
    fillEdit: async (p) => p.getByRole("dialog").getByLabel("Name").fill("Zenith Renamed"),
    afterEdit: "Aerospace",
  },
  {
    path: "/contacts",
    noun: "contact",
    name: "Zzyzx Zenith Person",
    renamed: "Zenith Renamed",
    fillAdd: async (p) => {
      await p.getByRole("dialog").getByLabel("Name").fill("Zzyzx Zenith Person");
      await p.getByRole("dialog").getByLabel("Status").selectOption("customer");
      await p.getByRole("dialog").getByLabel("Organization").selectOption({ label: "Alder Manufacturing" });
    },
    fillEdit: async (p) => p.getByRole("dialog").getByLabel("Name").fill("Zenith Renamed"),
    afterEdit: "Alder Manufacturing",
  },
  {
    path: "/deals",
    noun: "deal",
    name: "Zenith Deal",
    renamed: "Zenith Renamed",
    fillAdd: async (p) => {
      await p.getByRole("dialog").getByLabel("Name").fill("Zenith Deal");
      await p.getByRole("dialog").getByLabel("Organization").selectOption({ label: "Alder Manufacturing" });
      await p.getByRole("dialog").getByLabel("Value (USD)").fill("12345");
    },
    fillEdit: async (p) => {
      await p.getByRole("dialog").getByLabel("Name").fill("Zenith Renamed");
      await p.getByRole("dialog").getByLabel("Value (USD)").fill("20000");
    },
    afterEdit: "$20,000 USD",
  },
];

for (const k of kinds) {
  test(`${k.noun}s: add, search, sort, edit, delete, reload`, async ({ page }) => {
    const search = page.getByLabel(`Search ${k.noun}s`);
    await page.goto(k.path);
    await expect(rows(page).first()).toBeVisible();
    const total = await rows(page).count();

    // add
    await page.getByRole("button", { name: `Add ${k.noun}` }).click();
    await k.fillAdd(page);
    await page.getByRole("button", { name: "Save" }).click();
    await expect(rows(page)).toHaveCount(total + 1);

    // search
    await search.fill("zenith");
    await expect(rows(page)).toHaveCount(1);
    await search.fill("");

    // sort by the Name heading, both directions
    const firstName = () => rows(page).first().locator("td").first().innerText();
    await page.getByRole("button", { name: "Name" }).click();
    const asc = await firstName();
    await page.getByRole("button", { name: "Name" }).click();
    const desc = await firstName();
    expect(asc.toLowerCase() < desc.toLowerCase()).toBe(true);
    expect(desc).toBe(k.name);

    // edit, then reload to see that it stuck
    await search.fill("zenith");
    await page.getByRole("button", { name: `Edit ${k.noun}` }).click();
    await k.fillEdit(page);
    await page.getByRole("button", { name: "Save" }).click();
    await page.reload();
    await search.fill("renamed");
    await expect(rows(page)).toHaveCount(1);
    await expect(rows(page).first()).toContainText(k.afterEdit);

    // cancel on the confirmation changes nothing
    await page.getByRole("button", { name: `Delete ${k.noun}` }).click();
    await expect(page.getByText(`Delete "${k.renamed}"?`)).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(rows(page)).toHaveCount(1);

    // delete after the confirmation, and it stays deleted after a reload
    await page.getByRole("button", { name: `Delete ${k.noun}` }).click();
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(page.getByText("Nothing matches your search.")).toBeVisible();
    await page.reload();
    await search.fill("zenith");
    await expect(page.getByText("Nothing matches your search.")).toBeVisible();
  });
}

test("a record can be deleted from its own page", async ({ page }) => {
  await page.goto("/deals");
  await page.getByRole("link", { name: "Kestrel Platform rollout" }).first().click();
  await expect(page.getByRole("heading", { name: "Kestrel Platform rollout" })).toBeVisible();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/deals$/);
});
