import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ThemeToggle from "./ThemeToggle";

const theme = () => document.documentElement.dataset.theme;
const button = (mode: "dark" | "light") =>
  screen.getByRole("button", { name: `Switch to ${mode} mode` });

beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

test("is light when nothing is saved", () => {
  render(<ThemeToggle />);
  expect(theme()).toBe("light");
  expect(button("dark")).toBeInTheDocument();
});

test("a click switches to dark and saves it, and another goes back", async () => {
  render(<ThemeToggle />);
  await userEvent.click(button("dark"));
  expect(theme()).toBe("dark");
  expect(localStorage.getItem("accountable-theme")).toBe("dark");

  await userEvent.click(button("light"));
  expect(theme()).toBe("light");
  expect(localStorage.getItem("accountable-theme")).toBe("light");
});

test("applies a saved dark mode on load", () => {
  localStorage.setItem("accountable-theme", "dark");
  render(<ThemeToggle />);
  expect(theme()).toBe("dark");
  expect(button("light")).toBeInTheDocument();
});

test("treats an unknown saved value as light", () => {
  localStorage.setItem("accountable-theme", "purple");
  render(<ThemeToggle />);
  expect(theme()).toBe("light");
});
