import { defineConfig } from "@playwright/test";
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

export const API_PORT = 8765;
export const WEB_PORT = 5273;
export const AUTH_PORT = 8767;
export const TEST_DB = resolve(import.meta.dirname, "../data/e2e.db");
export const TODAY = "2027-01-15";
// outside the repository, so the throwaway token in it is never scanned or committed
export const AUTH_FILE = join(tmpdir(), "accountable-e2e-session.json");
const SUPABASE_URL = `http://127.0.0.1:${AUTH_PORT}`;

if (!process.env.TEST_WORKER_INDEX) rmSync(TEST_DB, { force: true });

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 1,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: `http://127.0.0.1:${WEB_PORT}`, channel: "chrome", viewport: { width: 1440, height: 1200 } },
  projects: [
    { name: "setup", testDir: ".", testMatch: /auth\.setup\.ts/ },
    { name: "app", testIgnore: /auth\.setup\.ts/, dependencies: ["setup"], use: { storageState: AUTH_FILE } },
  ],
  webServer: [
    {
      command: `uv run uvicorn backend.tests.auth_stand_in:app --host 127.0.0.1 --port ${AUTH_PORT}`,
      cwd: "..",
      url: `http://127.0.0.1:${AUTH_PORT}/auth/v1/.well-known/jwks.json`,
      reuseExistingServer: false,
      env: { SUPABASE_URL },
    },
    {
      command: `uv run uvicorn backend.main:app --host 127.0.0.1 --port ${API_PORT}`,
      cwd: "..",
      url: `http://127.0.0.1:${API_PORT}/api/health`,
      reuseExistingServer: false,
      env: { ACCOUNTABLE_DB: TEST_DB, ACCOUNTABLE_TODAY: TODAY, SUPABASE_URL },
    },
    {
      command: `npm run dev -w frontend -- --host 127.0.0.1 --port ${WEB_PORT} --strictPort --bypass-lock`,
      cwd: "..",
      url: `http://127.0.0.1:${WEB_PORT}`,
      reuseExistingServer: false,
      env: { ACCOUNTABLE_API: `http://127.0.0.1:${API_PORT}`, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY: "e2e" },
    },
  ],
});
