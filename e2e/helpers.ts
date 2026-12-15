import { test as base, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const TEST_DB = resolve(ROOT, "data/e2e.db");
const TODAY = "2027-01-15";

/** Put the test database back to the sample data, the way `npm run seed` does. */
export function resetData() {
  execFileSync("npm", ["run", "seed", "--silent"], {
    cwd: ROOT,
    shell: process.platform === "win32", // npm is npm.cmd there
    env: { ...process.env, ACCOUNTABLE_DB: TEST_DB, ACCOUNTABLE_TODAY: TODAY },
    stdio: "pipe",
  });
}

export const EMAIL = "test.user@example.com";
export const PASSWORD = "accountable-test";
const AUTH_URL = "http://127.0.0.1:8767";

/** A token from the stand-in, for tests that call the API directly. */
export async function signInToken(): Promise<string> {
  const res = await fetch(`${AUTH_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });
  return (await res.json()).access_token;
}

const LOCAL = new Set(["127.0.0.1", "localhost"]);

/** A page that fails its test on any console error or any request outside localhost. */
export const test = base.extend({
  page: async ({ page }, use) => {
    const problems: string[] = [];
    page.on("console", (m) => m.type() === "error" && problems.push(`console: ${m.text()}`));
    page.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
    page.on("requestfailed", (r) => {
      // A reload or navigation cancels requests in flight. That is not a failure.
      if (!r.failure()?.errorText.includes("ERR_ABORTED")) problems.push(`request failed: ${r.url()}`);
    });
    page.on("request", (r) => {
      const url = new URL(r.url());
      if (url.protocol.startsWith("http") && !LOCAL.has(url.hostname)) problems.push(`outside request: ${r.url()}`);
    });
    await use(page);
    expect(problems).toEqual([]);
  },
});

export { expect };
