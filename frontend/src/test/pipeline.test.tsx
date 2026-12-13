import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fakeApi, openApp } from "./fakeApi";

const column = (stage: string) =>
  within(screen.getByRole("region", { name: `${stage} column` }));

test("shows each deal in its column with the totals", async () => {
  fakeApi();
  openApp("/pipeline");

  expect(
    await screen.findByRole("link", { name: "Big rollout" }),
  ).toBeInTheDocument();
  expect(column("Proposal").getByText("Late")).toBeInTheDocument();
  expect(column("Proposal").getByText("$24,000 USD")).toBeInTheDocument();
  expect(column("Won").getByText("Needs contact")).toBeInTheDocument();
  expect(column("Won").queryByText("Expected")).not.toBeInTheDocument();
});

test("adds a deal from a column at that stage", async () => {
  const sent = fakeApi();
  openApp("/pipeline");
  await screen.findByRole("link", { name: "Big rollout" });

  await userEvent.click(
    column("Qualified").getByRole("button", { name: "Add deal" }),
  );
  const panel = within(
    screen.getByRole("dialog", { name: "Add deal to Qualified" }),
  );
  expect(panel.getByLabelText("Stage")).toBeDisabled();
  await userEvent.keyboard("Pilot");
  await userEvent.selectOptions(panel.getByLabelText("Organization"), "1");
  await userEvent.type(panel.getByLabelText("Value (USD)"), "500");
  await userEvent.click(panel.getByRole("button", { name: "Save" }));

  expect(sent).toMatchObject([
    { method: "POST", url: "/api/deals", body: { stage: "Qualified" } },
  ]);
});

test("adds a deal from the header at any stage", async () => {
  fakeApi();
  openApp("/pipeline");
  await screen.findByRole("link", { name: "Big rollout" });

  await userEvent.click(screen.getAllByRole("button", { name: "Add deal" })[0]);

  expect(
    within(screen.getByRole("dialog", { name: "Add deal" })).getByLabelText(
      "Stage",
    ),
  ).toBeEnabled();
});

describe("moving a card with the keyboard", () => {
  // jsdom has no layout: put the columns side by side with their cards stacked.
  beforeEach(() => {
    const stages = [
      "New",
      "Qualified",
      "Proposal",
      "Negotiation",
      "Won",
      "Lost",
    ];
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        // the card in the drag overlay starts where the picked-up card (in Proposal) is
        if (
          this.matches(".overlay-card") ||
          this.querySelector(":scope > .overlay-card")
        )
          return new DOMRect(410, 100, 180, 90);
        const col = this.closest("section[aria-label$=' column']");
        if (!col) return new DOMRect(0, 0, 1200, 800);
        const x =
          stages.indexOf(
            col.getAttribute("aria-label")!.replace(" column", ""),
          ) * 200;
        const isCard = this.classList.contains("deal-card");
        return isCard
          ? new DOMRect(x + 10, 100, 180, 90)
          : new DOMRect(x, 90, 200, 110);
      },
    );
  });

  const press = async (key: string) => {
    await userEvent.keyboard(key);
    await act(() => new Promise((done) => setTimeout(done, 20)));
  };

  async function moveRight(name: string) {
    const card = (
      await screen.findByRole("link", { name })
    ).closest<HTMLElement>(".deal-card")!;
    act(() => card.focus());
    await press("[Space]");
    await press("[ArrowRight]");
    await press("[Space]");
  }

  test("changes its stage", async () => {
    const sent = fakeApi();
    openApp("/pipeline");

    await moveRight("Big rollout");

    expect(sent).toEqual([
      {
        method: "POST",
        url: "/api/deals/100/move",
        body: { stage: "Negotiation", position: 0 },
      },
    ]);
  });

  test("puts it back and says why when the server refuses", async () => {
    fakeApi({ "POST /api/deals/100/move": 500 });
    openApp("/pipeline");

    await moveRight("Big rollout");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The deal could not be moved. The server said no",
    );
    expect(
      column("Proposal").getByRole("link", { name: "Big rollout" }),
    ).toBeInTheDocument();
  });

  test("does nothing when it is cancelled", async () => {
    const sent = fakeApi();
    openApp("/pipeline");
    const card = (
      await screen.findByRole("link", { name: "Big rollout" })
    ).closest<HTMLElement>(".deal-card")!;

    act(() => card.focus());
    await press("[Space]");
    await press("[ArrowRight]");
    await press("[Escape]");

    expect(sent).toEqual([]);
  });
});
