import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fakeApi, openApp } from "./fakeApi";

const screens = ["/", "/organizations", "/contacts", "/deals", "/pipeline"];
const recordScreens = ["/organizations/1", "/contacts/10", "/deals/100"];

test.each([...screens, ...recordScreens])(
  "%s says when its data cannot be loaded",
  async (path) => {
    const failing = [
      "dashboard",
      "organizations",
      "contacts",
      "deals",
      "organizations/1",
      "contacts/10",
      "deals/100",
    ];
    fakeApi(Object.fromEntries(failing.map((url) => [`GET /api/${url}`, 500])));
    openApp(path);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load",
    );
  },
);

test.each([
  ["/organizations/9", "This organization no longer exists."],
  ["/contacts/9", "This contact no longer exists."],
  ["/deals/9", "This deal no longer exists."],
  ["/nowhere", "Page not found."],
])("%s says %s", async (path, message) => {
  fakeApi();
  openApp(path);

  expect(await screen.findByText(message)).toBeInTheDocument();
});

test("a rejected field is named in the form", async () => {
  fakeApi();
  vi.stubGlobal("fetch", async (_url: string, init: { method: string }) =>
    init.method === "GET"
      ? Response.json([])
      : Response.json(
          { detail: [{ loc: ["body", "name"], msg: "Field required" }] },
          { status: 422 },
        ),
  );
  openApp("/organizations");

  await userEvent.click(
    await screen.findByRole("button", { name: "Add organization" }),
  );
  await userEvent.keyboard("Acme");
  await userEvent.click(screen.getByRole("button", { name: "Save" }));

  expect(await screen.findByText("name: Field required")).toBeInTheDocument();
});
