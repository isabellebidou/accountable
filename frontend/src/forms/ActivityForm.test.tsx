import { WHO } from "../test/fixtures";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Activity } from "../types";
import ActivityForm from "./ActivityForm";

const onDeal: Activity = {
  id: 1,
  ...WHO,
  type: "call",
  contact_id: null,
  deal_id: 7,
  deal_name: "Deal",
  description: "Call",
  occurred_at: "2027-01-10",
  follow_up_date: "2027-01-12",
  done: true,
  overdue: false,
};

async function edit(change: () => Promise<unknown>) {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  render(
    <ActivityForm
      initial={onDeal}
      today="2027-01-15"
      onSubmit={onSubmit}
      onCancel={() => {}}
    />,
  );
  await change();
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  return onSubmit.mock.calls[0][0];
}

test("an edit keeps the entry on its deal and keeps a finished follow-up done", async () => {
  const body = await edit(() =>
    userEvent.type(screen.getByLabelText("Description"), " back"),
  );
  expect(body).toMatchObject({ deal_id: 7, contact_id: null, done: true });
});

test("a new follow-up date reopens the follow-up", async () => {
  const body = await edit(async () => {
    await userEvent.clear(screen.getByLabelText("Follow-up date"));
    await userEvent.type(screen.getByLabelText("Follow-up date"), "2027-02-01");
  });
  expect(body).toMatchObject({ follow_up_date: "2027-02-01", done: false });
});
