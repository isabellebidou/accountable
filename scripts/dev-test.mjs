// The app on a stand-in for Supabase Auth and its own SQLite file. Nothing here touches the internet.
// Sign in with test.user@example.com and the password accountable-test.
import { spawn } from "node:child_process";
import { resolve } from "node:path";

const AUTH_PORT = 8768;
const API_PORT = 8001;
const WEB_PORT = 5174;
const root = resolve(import.meta.dirname, "..");
const shared = {
  ...process.env,
  SUPABASE_URL: `http://127.0.0.1:${AUTH_PORT}`,
  SUPABASE_PUBLISHABLE_KEY: "stand-in-publishable-key",
  ACCOUNTABLE_DB: resolve(root, "data/dev-test.db"),
  ACCOUNTABLE_API: `http://127.0.0.1:${API_PORT}`,
};
delete shared.DATABASE_URL;

const commands = [
  ["uv", "run", "uvicorn", "backend.tests.auth_stand_in:app", "--host", "127.0.0.1", "--port", AUTH_PORT],
  ["uv", "run", "uvicorn", "backend.main:app", "--host", "127.0.0.1", "--port", API_PORT],
  ["npm", "run", "dev", "-w", "frontend", "--", "--host", "127.0.0.1", "--port", WEB_PORT, "--strictPort"],
];

const children = commands.map(([cmd, ...args]) =>
  spawn(cmd, args.map(String), {
    cwd: root,
    env: shared,
    stdio: "inherit",
    shell: process.platform === "win32", // uv and npm are .cmd files there
  }),
);

const stop = () => children.forEach((child) => child.kill());
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
children.forEach((child) => child.on("exit", stop));
console.log(`Open http://127.0.0.1:${WEB_PORT}`);
