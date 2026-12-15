import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AuthGate from "../auth/AuthGate";
import { state } from "../test/fakeAuth";
import UserMenu from "./UserMenu";

let dark = false;
let listeners: (() => void)[] = [];

beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  dark = false;
  listeners = [];
  vi.stubGlobal("matchMedia", () => ({
    get matches() {
      return dark;
    },
    addEventListener: (_: string, l: () => void) => listeners.push(l),
    removeEventListener: (_: string, l: () => void) => {
      listeners = listeners.filter((x) => x !== l);
    },
  }));
});

const shown = () => document.documentElement.dataset.theme;

async function openMenu() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthGate>
        <UserMenu />
      </AuthGate>
    </QueryClientProvider>,
  );
  await userEvent.click(
    await screen.findByRole("button", { name: "ana@example.com" }),
  );
}

const choose = (name: string) =>
  userEvent.click(screen.getByRole("menuitemradio", { name }));

test("the button shows the initials and is labelled with the email", async () => {
  await openMenu();
  expect(
    screen.getByRole("button", { name: "ana@example.com" }),
  ).toHaveTextContent("A");
});

test("offers Light, Dark and System, with Light chosen at first", async () => {
  await openMenu();
  const items = screen.getAllByRole("menuitemradio");
  expect(items.map((i) => i.textContent)).toEqual(["Light", "Dark", "System"]);
  expect(screen.getByRole("menuitemradio", { name: "Light" })).toBeChecked();
});

test("a choice is applied and remembered", async () => {
  await openMenu();
  await choose("Dark");
  expect(shown()).toBe("dark");
  expect(localStorage.getItem("accountable-theme")).toBe("dark");
  await choose("Light");
  expect(shown()).toBe("light");
  expect(localStorage.getItem("accountable-theme")).toBe("light");
});

test("System follows a change on the device", async () => {
  await openMenu();
  await choose("System");
  expect(shown()).toBe("light");
  dark = true;
  listeners.forEach((l) => l());
  expect(shown()).toBe("dark");
});

test("Escape closes the menu", async () => {
  await openMenu();
  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();
});

test("clicking outside closes the menu", async () => {
  await openMenu();
  await userEvent.click(document.body);
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();
});

test("Sign out ends the session", async () => {
  await openMenu();
  await userEvent.click(screen.getByRole("menuitem", { name: "Sign out" }));
  expect(state.session).toBeNull();
  expect(await screen.findByLabelText("Email")).toBeInTheDocument();
});
