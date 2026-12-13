import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fakeApi, openApp } from "./fakeApi";

const click = (name: string | RegExp) =>
  userEvent.click(screen.getByRole("button", { name }));
const panel = () => within(screen.getByRole("dialog"));

test("adds an organization, starting in the name field", async () => {
  const sent = fakeApi();
  openApp("/organizations");
  await screen.findByRole("link", { name: "Acme" });

  await click("Add organization");
  expect(panel().getByLabelText("Name")).toHaveFocus();
  await userEvent.keyboard("Initech");
  await click("Save");

  expect(sent).toMatchObject([
    { method: "POST", url: "/api/organizations", body: { name: "Initech" } },
  ]);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("edits and deletes an organization from the table", async () => {
  const sent = fakeApi();
  openApp("/organizations");
  await screen.findByRole("link", { name: "Acme" });

  await userEvent.click(
    screen.getAllByRole("button", { name: "Edit organization" })[0],
  );
  await click("Save");
  await userEvent.click(
    screen.getAllByRole("button", { name: "Delete organization" })[0],
  );
  expect(
    await screen.findByText(/1 contact and 1 deal will be kept/),
  ).toBeInTheDocument();
  await click("Delete");

  expect(sent.map((s) => `${s.method} ${s.url}`)).toEqual([
    "PUT /api/organizations/1",
    "DELETE /api/organizations/1",
  ]);
});

test("Escape and a click outside close a panel without saving", async () => {
  const sent = fakeApi();
  const { container } = openApp("/organizations");
  await screen.findByRole("link", { name: "Acme" });

  await click("Add organization");
  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  await click("Add organization");
  await userEvent.click(container.querySelector(".overlay")!);

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(sent).toEqual([]);
});

test("clicking a row opens the record", async () => {
  fakeApi();
  openApp("/organizations");

  await userEvent.click(await screen.findByRole("cell", { name: "Retail" }));

  expect(
    await screen.findByRole("heading", { name: "Acme" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /Ana Silva/ })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /Big rollout/ })).toBeInTheDocument();
});

test("edits and deletes an organization from its page", async () => {
  const sent = fakeApi();
  openApp("/organizations/1");
  await screen.findByRole("heading", { name: "Acme" });

  await click(/Edit/);
  await click("Save");
  await click(/Delete/);
  await screen.findByText(/will be kept/);
  await userEvent.click(
    within(screen.getByRole("alertdialog")).getByRole("button", {
      name: "Delete",
    }),
  );

  expect(
    await screen.findByRole("heading", { name: "Organizations" }),
  ).toBeInTheDocument();
  expect(sent.map((s) => s.method)).toEqual(["PUT", "DELETE"]);
});

test("filters contacts by status, then adds, edits and deletes", async () => {
  const sent = fakeApi();
  openApp("/contacts");
  await screen.findByRole("link", { name: "Ana Silva" });

  await userEvent.selectOptions(
    screen.getByLabelText("Filter by status"),
    "lead",
  );
  expect(
    screen.queryByRole("link", { name: "Ana Silva" }),
  ).not.toBeInTheDocument();
  await click("Add contact");
  await userEvent.keyboard("Cy");
  await click("Save");
  await click("Edit contact");
  await click("Save");
  await userEvent.selectOptions(screen.getByLabelText("Filter by status"), "");
  await userEvent.click(
    screen.getAllByRole("button", { name: "Delete contact" })[0],
  );
  await screen.findByText(/2 activities will be deleted/);
  await click("Delete");

  expect(sent.map((s) => `${s.method} ${s.url}`)).toEqual([
    "POST /api/contacts",
    "PUT /api/contacts/11",
    "DELETE /api/contacts/10",
  ]);
});

test("edits and deletes a contact from its page", async () => {
  const sent = fakeApi();
  openApp("/contacts/10");
  await screen.findByRole("heading", { name: "Ana Silva" });

  await click(/^Edit$/);
  await click("Save");
  await userEvent.click(screen.getAllByRole("button", { name: /^Delete$/ })[0]);
  await screen.findByText(/will be deleted with it/);
  await userEvent.click(
    within(screen.getByRole("alertdialog")).getByRole("button", {
      name: "Delete",
    }),
  );

  expect(
    await screen.findByRole("heading", { name: "Contacts" }),
  ).toBeInTheDocument();
  expect(sent.map((s) => s.method)).toEqual(["PUT", "DELETE"]);
});

test("the deals table marks late deals and those needing a contact, and adds, edits and deletes", async () => {
  const sent = fakeApi();
  openApp("/deals");
  await screen.findByRole("link", { name: "Big rollout" });
  expect(screen.getByText("Late")).toBeInTheDocument();
  expect(screen.getByText("Needs contact")).toBeInTheDocument();

  await click("Add deal");
  await userEvent.keyboard("Pilot");
  await userEvent.selectOptions(panel().getByLabelText("Organization"), "1");
  await userEvent.type(panel().getByLabelText("Value (USD)"), "500");
  await click("Save");
  await userEvent.click(
    screen.getAllByRole("button", { name: "Edit deal" })[0],
  );
  await click("Save");
  await userEvent.click(
    screen.getAllByRole("button", { name: "Delete deal" })[0],
  );
  await screen.findByText(/4 activities will be deleted/);
  await click("Delete");

  expect(sent).toMatchObject([
    {
      method: "POST",
      url: "/api/deals",
      body: { name: "Pilot", value: 500, stage: "New" },
    },
    { method: "PUT", url: "/api/deals/100" },
    { method: "DELETE", url: "/api/deals/100" },
  ]);
});

test("edits and deletes a deal from its page", async () => {
  const sent = fakeApi();
  openApp("/deals/100");
  await screen.findByRole("heading", { name: "Big rollout" });
  expect(screen.getByText("2 Jan 2027")).toBeInTheDocument();

  await click(/^Edit$/);
  await click("Save");
  await userEvent.click(screen.getAllByRole("button", { name: /^Delete$/ })[0]);
  await screen.findByText(/will be deleted with it/);
  await userEvent.click(
    within(screen.getByRole("alertdialog")).getByRole("button", {
      name: "Delete",
    }),
  );

  expect(
    await screen.findByRole("heading", { name: "Deals" }),
  ).toBeInTheDocument();
  expect(sent.map((s) => s.method)).toEqual(["PUT", "DELETE"]);
});

test("a closed deal with no organization or contact says so", async () => {
  fakeApi();
  openApp("/deals/101");

  expect(await screen.findByText("No organization")).toBeInTheDocument();
  expect(screen.getByText("Needs contact")).toBeInTheDocument();
  expect(screen.getByText("Not set")).toBeInTheDocument();
});

test("logs, edits, completes and deletes activities on a deal", async () => {
  const sent = fakeApi();
  openApp("/deals/100");
  await screen.findByText("Send the terms");
  expect(screen.getByText("Follow-up done")).toBeInTheDocument();

  await click(/Log activity/);
  expect(panel().getByLabelText("Description")).toHaveFocus();
  await userEvent.keyboard("Called back");
  await click("Save");
  await userEvent.click(
    screen.getAllByRole("button", { name: "Edit activity" })[0],
  );
  await click("Save");
  await click("Reopen");
  await userEvent.click(
    screen.getAllByRole("button", { name: "Mark done" })[0],
  );
  await userEvent.click(
    screen.getAllByRole("button", { name: "Delete activity" })[0],
  );
  await screen.findByText("This entry will be deleted.");
  await userEvent.click(
    within(screen.getByRole("alertdialog")).getByRole("button", {
      name: "Delete",
    }),
  );

  expect(sent).toMatchObject([
    { method: "POST", body: { description: "Called back", deal_id: 100 } },
    { method: "PUT", url: "/api/activities/1" },
    { method: "PATCH", url: "/api/activities/2/done", body: { done: false } },
    { method: "PATCH", url: "/api/activities/1/done", body: { done: true } },
    { method: "DELETE", url: "/api/activities/1" },
  ]);
});

test("a refused delete shows why and keeps the dialog open", async () => {
  fakeApi({ "DELETE /api/organizations/1": 500 });
  openApp("/organizations");
  await screen.findByRole("link", { name: "Acme" });

  await userEvent.click(
    screen.getAllByRole("button", { name: "Delete organization" })[0],
  );
  await screen.findByText(/will be kept/);
  await click("Delete");

  expect(await screen.findByText("The server said no")).toBeInTheDocument();
});
