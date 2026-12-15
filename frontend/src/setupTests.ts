import "@testing-library/jest-dom/vitest";
import { signInAs } from "./test/fakeAuth";

vi.mock("./auth/supabase", async () => ({
  supabase: (await import("./test/fakeAuth")).fakeSupabase,
}));

beforeEach(() => signInAs());

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
