import type { Page } from "@playwright/test";
import { expect, resetData, signInToken, test } from "../helpers";

test.beforeEach(resetData);

const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")} USD`;
const compact = (n: number) => {
  const trim = (x: number) => x.toFixed(1).replace(/\.0$/, "");
  return n >= 1_000_000 ? `$${trim(n / 1_000_000)}M` : n >= 1000 ? `$${trim(n / 1000)}k` : `$${Math.round(n)}`;
};

interface Figures {
  revenue_won: number;
  deals_won: number;
  open_pipeline: number;
  expected_revenue: number;
  open_deals: number;
  months: { month: string; revenue: number; deals: number }[];
  by_stage: { stage: string; value: number }[];
  funnel: { stage: string; value: number }[];
}

const api = async (page: Page): Promise<Figures> =>
  (await page.request.get("/api/dashboard", { headers: { Authorization: `Bearer ${await signInToken()}` } })).json();
const tile = (page: Page, title: string) => page.locator(".tile", { hasText: title });

test("tiles and chart labels match the API figures", async ({ page }) => {
  await page.goto("/");
  const f = await api(page);
  await expect(tile(page, "Revenue won")).toContainText(usd(f.revenue_won));
  await expect(tile(page, "Open pipeline")).toContainText(usd(f.open_pipeline));
  await expect(tile(page, "Open pipeline")).toContainText(`${f.open_deals} open deals`);
  await expect(tile(page, "Expected revenue")).toContainText(usd(f.expected_revenue));
  await expect(tile(page, "Deals won")).toContainText(String(f.deals_won));

  // line chart value labels, one per month
  const line = page.getByRole("img", { name: /Line chart of revenue won/ });
  await expect(line).toBeVisible();
  for (const m of f.months) await expect(line).toContainText(compact(m.revenue));
  // bar chart counts
  const bars = page.getByRole("img", { name: /Bar chart of deals won/ });
  await expect(bars.locator(".recharts-bar-rectangle").first()).toBeAttached();
  const labels = await bars.locator(".recharts-label-list text").allTextContents();
  // a month with no wins has no bar and so no label
  expect(labels).toEqual(f.months.filter((m) => m.deals > 0).map((m) => String(m.deals)));
  // donut centre and legend
  const donut = page.getByRole("img", { name: /Donut chart/ });
  await expect(donut).toContainText(compact(f.open_pipeline));
  for (const s of f.by_stage) await expect(page.locator("ul.legend")).toContainText(usd(s.value));
  // funnel labels, New to Won
  const funnel = page.getByRole("img", { name: /Sales funnel/ });
  for (const s of f.funnel) await expect(funnel).toContainText(compact(s.value));
});

test("the dashboard and the pipeline agree on open value and expected revenue", async ({ page }) => {
  await page.goto("/");
  const open = await tile(page, "Open pipeline").locator(".tile-figure").innerText();
  const expected = await tile(page, "Expected revenue").locator(".tile-figure").innerText();
  await page.getByRole("link", { name: "Pipeline", exact: true }).click();
  await expect(page.locator(".board-totals div").first().locator(".mono")).toHaveText(open);
  await expect(page.locator(".board-totals div").nth(1).locator(".mono")).toHaveText(expected);
});

test("marking a deal Won changes revenue and deals won", async ({ page }) => {
  await page.goto("/");
  const before = await api(page);
  await expect(tile(page, "Deals won")).toContainText(String(before.deals_won));

  await page.getByRole("link", { name: "Deals", exact: true }).click();
  const row = page.locator("table.data tbody tr", { hasText: "Cedar Pilot program" });
  const value = Number((await row.locator("td:nth-child(5)").innerText()).replace(/[^0-9]/g, ""));
  await row.getByRole("button", { name: "Edit deal" }).click();
  await page.getByRole("dialog").getByLabel("Stage").selectOption("Won");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(row).toContainText("Won");

  await page.getByRole("link", { name: "Dashboard", exact: true }).click();
  await expect(tile(page, "Revenue won")).toContainText(usd(before.revenue_won + value));
  await expect(tile(page, "Deals won")).toContainText(String(before.deals_won + 1));
  await expect(tile(page, "Open pipeline")).toContainText(usd(before.open_pipeline - value));
});

test("a follow-up shows as upcoming, then overdue by date, then leaves when done", async ({ page }) => {
  const followUps = page.locator("section", { has: page.getByRole("heading", { name: "Follow-ups" }) });
  const mine = followUps.locator("li", { hasText: "E2E follow-up" });

  await page.goto("/contacts");
  await page.getByRole("link", { name: "Priya Raman" }).click();
  await page.getByRole("button", { name: "Log activity" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Type", { exact: true }).selectOption("call");
  await dialog.getByLabel("Date", { exact: true }).fill("2027-01-15");
  await dialog.getByLabel("Description").fill("E2E follow-up");
  await dialog.getByLabel("Follow-up date").fill("2027-01-22");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();

  // upcoming: shows its date, not overdue
  await page.getByRole("link", { name: "Dashboard", exact: true }).click();
  await expect(mine).toHaveCount(1);
  await expect(mine).toContainText("22 Jan");
  await expect(mine.locator(".late")).toHaveCount(0);

  // move the date into the past: overdue, and listed before the upcoming ones
  await page.getByRole("link", { name: "Contacts", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Contacts", level: 1 })).toBeVisible();
  await page.getByRole("link", { name: "Priya Raman" }).click();
  await page.locator("ul.timeline li", { hasText: "E2E follow-up" }).getByRole("button", { name: "Edit activity" }).click();
  await page.getByRole("dialog").getByLabel("Follow-up date").fill("2027-01-10");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await page.getByRole("link", { name: "Dashboard", exact: true }).click();
  await expect(mine).toContainText("5 days overdue");
  await expect(mine.locator(".late")).toHaveCount(1);
  const all = followUps.locator("li");
  const overdueCount = await followUps.locator("li .late").count();
  for (let i = 0; i < overdueCount; i++) await expect(all.nth(i).locator(".late")).toHaveCount(1);

  // mark done from the dashboard
  await mine.getByRole("button", { name: "Mark done" }).click();
  await expect(mine).toHaveCount(0);
  await page.reload();
  await expect(followUps.locator("li").first()).toBeVisible();
  await expect(mine).toHaveCount(0);
});

test("recent activity shows the stage change after a deal moves", async ({ page }) => {
  await page.goto("/pipeline");
  await expect(page.getByTestId("column-New").locator(".deal-card").first()).toBeVisible();
  const name = await page.getByTestId("column-New").locator(".d-name").first().innerText();
  const card = page.getByTestId("column-New").locator(".deal-card").first();
  const s = (await card.boundingBox())!;
  const t = (await page.getByTestId("column-Qualified").boundingBox())!;
  await page.mouse.move(s.x + s.width / 2, s.y + 20);
  await page.mouse.down();
  await page.mouse.move(s.x + s.width / 2 + 10, s.y + 30, { steps: 4 });
  await page.mouse.move(t.x + t.width / 2, t.y + 120, { steps: 25 });
  await page.mouse.up();
  await expect(page.getByTestId("column-Qualified")).toContainText(name);
  await page.getByRole("link", { name: "Dashboard", exact: true }).click();
  const recent = page.locator("section", { has: page.getByRole("heading", { name: "Recent activity" }) });
  await expect(recent.locator("li").first()).toContainText("Moved from New to Qualified");
  await expect(recent.locator("li").first()).toContainText(name);
  await expect(recent.locator("li").first()).toContainText("Today");
});
