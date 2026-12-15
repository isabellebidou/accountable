import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fakeApi, openApp } from "./fakeApi";

const results = {
  organizations: [{ id: 1, name: "Acme" }],
  contacts: [{ id: 10, name: "Ana Silva" }],
  deals: [{ id: 100, name: "Big rollout" }],
};
const none = { organizations: [], contacts: [], deals: [] };

async function openSearch(answers = {}) {
  fakeApi({
    "GET /api/search?q=a": results,
    "GET /api/search?q=zzz": none,
    ...answers,
  });
  openApp("/pipeline");
  return screen.findByRole("combobox", { name: "Search" });
}

test("results are grouped by type", async () => {
  const box = await openSearch();
  await userEvent.type(box, "a");

  for (const group of ["Organizations", "Contacts", "Deals"])
    expect(await screen.findByRole("group", { name: group })).toBeVisible();
  expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
    "Acme",
    "Ana Silva",
    "Big rollout",
  ]);
});

test("arrow keys pick a result and Enter opens it", async () => {
  const box = await openSearch();
  await userEvent.type(box, "a");
  await screen.findAllByRole("option");

  await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");

  expect(
    await screen.findByRole("heading", { name: "Big rollout" }),
  ).toBeInTheDocument();
  expect(window.location.pathname).toBe("/deals/100");
  expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
});

test("Enter opens the first result when no arrow was pressed", async () => {
  const box = await openSearch();
  await userEvent.type(box, "a");
  await screen.findAllByRole("option");
  await userEvent.keyboard("{Enter}");

  expect(await screen.findByRole("heading", { name: "Acme" })).toBeVisible();
  expect(window.location.pathname).toBe("/organizations/1");
});

test("clicking a result opens it", async () => {
  const box = await openSearch();
  await userEvent.type(box, "a");
  await userEvent.click(
    await screen.findByRole("option", { name: "Ana Silva" }),
  );

  expect(window.location.pathname).toBe("/contacts/10");
});

test("Escape closes the results", async () => {
  const box = await openSearch();
  await userEvent.type(box, "a");
  await screen.findByRole("listbox");

  await userEvent.keyboard("{Escape}");

  expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
});

test("clicking outside closes the results", async () => {
  const box = await openSearch();
  await userEvent.type(box, "a");
  await screen.findByRole("listbox");

  await userEvent.click(document.body);

  expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
});

test("says so when nothing matches", async () => {
  const box = await openSearch();
  await userEvent.type(box, "zzz");

  expect(
    await screen.findByText("No matches. Try another part of the name."),
  ).toBeInTheDocument();
});
