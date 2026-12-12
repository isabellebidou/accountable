import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const api = process.env.ACCOUNTABLE_API ?? "http://127.0.0.1:8000";

export default defineConfig({
  plugins: [react()],
  server: { proxy: { "/api": api } },
  test: { environment: "jsdom", globals: true, setupFiles: ["./src/setupTests.ts"] },
});
