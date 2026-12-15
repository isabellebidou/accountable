import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

const api = process.env.ACCOUNTABLE_API ?? "http://127.0.0.1:8000";

/** Exactly the two public values the browser needs. Under Vitest they are fixed fake values. */
function supabaseSettings(mode: string) {
  if (mode === "test")
    return { url: "http://test.invalid", key: "test-publishable-key" };
  const env = loadEnv(mode, resolve(import.meta.dirname, ".."), "");
  return {
    url: env.SUPABASE_URL ?? "",
    key: env.SUPABASE_PUBLISHABLE_KEY ?? "",
  };
}

export default defineConfig(({ mode }) => {
  const supabase = supabaseSettings(mode);
  return {
    plugins: [react()],
    define: {
      __SUPABASE_URL__: JSON.stringify(supabase.url),
      __SUPABASE_PUBLISHABLE_KEY__: JSON.stringify(supabase.key),
    },
    server: { proxy: { "/api": api } },
    test: {
      environment: "jsdom",
      globals: true,
      setupFiles: ["./src/setupTests.ts"],
      coverage: {
        include: ["src/**/*.{ts,tsx}"],
        exclude: ["src/**/*.test.{ts,tsx}", "src/test/**"],
        thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
      },
    },
  };
});
