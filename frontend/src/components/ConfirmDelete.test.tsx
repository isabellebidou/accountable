import { render, screen } from "@testing-library/react";
import ConfirmDelete, { consequences } from "./ConfirmDelete";

const noop = async () => {};

test("organization message names the counts", () => {
  render(
    <ConfirmDelete
      kind="organization"
      name="Acme"
      impact={{ contacts: 3, deals: 2 }}
      onConfirm={noop}
      onCancel={() => {}}
    />,
  );
  expect(
    screen.getByText(
      "3 contacts and 2 deals will be kept but no longer belong to an organization.",
    ),
  ).toBeInTheDocument();
  expect(screen.getByText('Delete "Acme"?')).toBeInTheDocument();
});

test("singular and plural read correctly", () => {
  expect(consequences("organization", { contacts: 1, deals: 1 })).toEqual([
    "1 contact and 1 deal will be kept but no longer belong to an organization.",
  ]);
  expect(consequences("organization", { contacts: 0, deals: 2 })).toEqual([
    "2 deals will be kept but no longer belong to an organization.",
  ]);
  expect(consequences("contact", { activities: 1, deals: 2 })).toEqual([
    "1 activity will be deleted with it.",
    '2 deals will be kept with no main contact, and flagged "Needs contact" until a new one is assigned.',
  ]);
  expect(consequences("deal", { activities: 4 })).toEqual([
    "4 activities will be deleted with it.",
  ]);
});

test("nothing linked says so", () => {
  expect(consequences("organization", { contacts: 0, deals: 0 })).toEqual([
    "No contacts or deals are linked to it.",
  ]);
  expect(consequences("deal", { activities: 0 })).toEqual([
    "Nothing else is linked to it.",
  ]);
});

test("delete stays disabled until the counts are known", () => {
  render(
    <ConfirmDelete
      kind="deal"
      name="D"
      impact={undefined}
      onConfirm={noop}
      onCancel={() => {}}
    />,
  );
  expect(screen.getByRole("button", { name: "Delete" })).toBeDisabled();
});
