import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { fakeApi, openApp } from "./fakeApi";
import { dashboard } from "./fixtures";

// jsdom has no layout, so give the charts a fixed size to draw into.
vi.mock("recharts", async (importOriginal) => {
  const { cloneElement } = await import("react");
  return {
    ...(await importOriginal<typeof import("recharts")>()),
    ResponsiveContainer: ({
      children,
    }: {
      children: ReactElement<{ width: number; height: number }>;
    }) => cloneElement(children, { width: 600, height: 260 }),
  };
});

const panel = (title: string) =>
  within(screen.getByRole("heading", { name: title }).closest("section")!);

test("shows the figures, follow-ups, activity and deals needing a contact", async () => {
  fakeApi();
  openApp("/");

  expect(await screen.findByText("Friday 15 January 2027")).toBeInTheDocument();
  expect(screen.getByText("$24,000 USD")).toBeInTheDocument();
  expect(screen.getByText("1 open deal")).toBeInTheDocument();
  expect(panel("Follow-ups").getByText("3 days overdue")).toBeInTheDocument();
  expect(panel("Follow-ups").getByText("Today")).toBeInTheDocument();
  expect(panel("Follow-ups").getByText("20 Jan")).toBeInTheDocument();
  expect(
    panel("Follow-ups").getByRole("link", { name: "Ana Silva" }),
  ).toHaveAttribute("href", "/contacts/10");
  expect(
    panel("Recent activity").getByText("Logged earlier"),
  ).toBeInTheDocument();
  expect(
    panel("Needs contact").getByRole("link", { name: "Old renewal" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("img", { name: /Line chart/ })).toHaveTextContent(
    "$5k",
  );
  expect(screen.getByRole("img", { name: /Sales funnel/ })).toHaveTextContent(
    "$57k",
  );
});

test("marks a follow-up done", async () => {
  const sent = fakeApi();
  openApp("/");

  await userEvent.click(
    (await screen.findAllByRole("button", { name: "Mark done" }))[0],
  );

  expect(sent).toEqual([
    { method: "PATCH", url: "/api/activities/1/done", body: { done: true } },
  ]);
});

test("says when a follow-up cannot be marked done", async () => {
  fakeApi({ "PATCH /api/activities/1/done": 500 });
  openApp("/");

  await userEvent.click(
    (await screen.findAllByRole("button", { name: "Mark done" }))[0],
  );

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Could not update the follow-up",
  );
});

test("says so when there is nothing to follow up or show", async () => {
  fakeApi({
    "GET /api/dashboard": {
      ...dashboard,
      follow_ups: [],
      recent_activity: [],
      needs_contact: [],
    },
  });
  openApp("/");

  expect(await screen.findByText("No follow-ups waiting.")).toBeInTheDocument();
  expect(screen.getByText("Nothing logged yet.")).toBeInTheDocument();
  expect(
    screen.queryByRole("heading", { name: "Needs contact" }),
  ).not.toBeInTheDocument();
});
