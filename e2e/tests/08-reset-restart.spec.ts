import { spawn, type ChildProcess } from "node:child_process";
import { resolve } from "node:path";
import { expect as pwExpect } from "@playwright/test";
import { expect, resetData, signInToken, test } from "../helpers";

const ROOT = resolve(import.meta.dirname, "../..");
const TODAY = "2027-01-15";

const rows = (page: import("@playwright/test").Page) => page.locator("table.data tbody tr");

test("the reset command brings the sample data back", async ({ page }) => {
  resetData();
  await page.goto("/organizations");
  await pwExpect(rows(page).first()).toBeVisible();
  const orgs = await rows(page).count();

  // change things: add an organization, delete a deal
  await page.getByRole("button", { name: "Add organization" }).click();
  await page.getByRole("dialog").getByLabel("Name").fill("Gone After Reset Ltd");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await pwExpect(rows(page)).toHaveCount(orgs + 1);
  await page.getByRole("link", { name: "Deals", exact: true }).click();
  await page.getByLabel("Search deals").fill("Kestrel Platform rollout");
  await page.getByRole("button", { name: "Delete deal" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await pwExpect(page.getByText("Nothing matches your search.")).toBeVisible();

  // run the documented command, the same one a person would type
  resetData();

  await page.goto("/organizations");
  await pwExpect(rows(page)).toHaveCount(orgs);
  await pwExpect(page.getByText("Gone After Reset Ltd")).toHaveCount(0);
  await page.getByRole("link", { name: "Deals", exact: true }).click();
  await page.getByLabel("Search deals").fill("Kestrel Platform rollout");
  await pwExpect(rows(page)).toHaveCount(1);
});

// ---- restart: stop the backend and start it again on the same database file ----

const PORT = 8766;
const DB = resolve(ROOT, "data/e2e-restart.db");

function startBackend(): ChildProcess {
  return spawn("uv", ["run", "uvicorn", "backend.main:app", "--host", "127.0.0.1", "--port", String(PORT)], {
    cwd: ROOT,
    env: { ...process.env, ACCOUNTABLE_DB: DB, ACCOUNTABLE_TODAY: TODAY, SUPABASE_URL: "http://127.0.0.1:8767" },
    stdio: "ignore",
    detached: process.platform !== "win32",
  });
}

async function stopBackend(proc: ChildProcess) {
  const exited = new Promise((done) => proc.once("exit", done));
  if (process.platform === "win32") proc.kill();
  else process.kill(-proc.pid!); // the whole group, so uvicorn goes too
  await exited;
}

async function waitUntilUp() {
  for (let i = 0; i < 100; i++) {
    try {
      await fetch(`http://127.0.0.1:${PORT}/api/health`); // any answer, even 401, means it is up
      return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error("backend did not start");
}

let token = "";
const api = (path: string, init: RequestInit = {}) =>
  fetch(`http://127.0.0.1:${PORT}${path}`, { ...init, headers: { ...init.headers, Authorization: `Bearer ${token}` } });
const json = { "Content-Type": "application/json" };

test("changes are still there after the app is stopped and started again", async () => {
  const { rmSync } = await import("node:fs");
  rmSync(DB, { force: true });

  token = await signInToken();
  let proc = startBackend();
  try {
    await waitUntilUp();
    const before = (await (await api("/api/deals")).json()).length;
    expect(before).toBeGreaterThan(25); // seeded on the first start

    const org = await (await api("/api/organizations", { method: "POST", headers: json, body: JSON.stringify({ name: "Survives Restart Ltd" }) })).json();
    const deal = (await (await api("/api/deals")).json())[0];
    expect((await api(`/api/deals/${deal.id}`, { method: "DELETE" })).status).toBe(204);
    const contact = (await (await api("/api/contacts")).json())[0];
    await api(`/api/contacts/${contact.id}`, {
      method: "PUT", headers: json, body: JSON.stringify({ name: "Renamed Before Restart", status: "customer" }),
    });

    await stopBackend(proc);
    proc = startBackend();
    await waitUntilUp();

    expect((await api(`/api/organizations/${org.id}`)).status).toBe(200);
    expect((await api(`/api/deals/${deal.id}`)).status).toBe(404);
    expect((await (await api("/api/deals")).json()).length).toBe(before - 1); // not seeded a second time
    expect((await (await api(`/api/contacts/${contact.id}`)).json()).name).toBe("Renamed Before Restart");
  } finally {
    await stopBackend(proc);
  }
});
