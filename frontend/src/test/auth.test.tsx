import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { signedOut, state, TOKEN } from "./fakeAuth";
import { fakeApi, openApp } from "./fakeApi";
import { organizations, timeline } from "./fixtures";

async function signIn(email = "ana@example.com") {
  await userEvent.type(await screen.findByLabelText("Email"), email);
  await userEvent.type(screen.getByLabelText("Password"), "secret");
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

test("signed out, any address shows the sign-in screen and asks for nothing", async () => {
  signedOut();
  const sent = fakeApi();
  const fetchSpy = vi.fn();
  vi.stubGlobal("fetch", fetchSpy);
  openApp("/deals/100");

  expect(await screen.findByLabelText("Email")).toBeInTheDocument();
  expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  expect(fetchSpy).not.toHaveBeenCalled();
  expect(sent).toEqual([]);
});

test("signing in shows the page that was asked for", async () => {
  signedOut();
  fakeApi();
  openApp("/organizations/1");
  await signIn();

  expect(
    await screen.findByRole("heading", { name: "Acme" }),
  ).toBeInTheDocument();
});

test("a wrong password is explained", async () => {
  signedOut();
  fakeApi();
  state.failure = { code: "invalid_credentials" };
  openApp("/");
  await signIn();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Wrong email or password.",
  );
});

test("an unreachable sign-in service is explained", async () => {
  signedOut();
  fakeApi();
  state.failure = { code: "unexpected_failure" };
  openApp("/");
  await signIn();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Could not reach the sign-in service",
  );
});

test("the token goes with every request", async () => {
  fakeApi();
  const inner = fetch;
  const headers: unknown[] = [];
  vi.stubGlobal("fetch", (url: string, init: RequestInit) => {
    headers.push(init.headers);
    return inner(url, init);
  });
  openApp("/organizations");
  await screen.findByText("Acme");

  expect(headers.length).toBeGreaterThan(0);
  for (const h of headers)
    expect(h).toMatchObject({ Authorization: `Bearer ${TOKEN}` });
});

test("a 401 from the server returns to sign-in and forgets the data", async () => {
  fakeApi();
  openApp("/organizations");
  await screen.findByText("Acme");

  fakeApi({ "GET /api/organizations": 401 });
  await userEvent.click(screen.getByRole("link", { name: /contacts/i }));

  expect(await screen.findByLabelText("Email")).toBeInTheDocument();
  expect(screen.queryByText("Acme")).not.toBeInTheDocument();
});

test("record pages say who added and last changed them", async () => {
  fakeApi({
    "GET /api/organizations/1": {
      ...organizations[0],
      created_by: "jane@example.com",
      updated_by: "sam@example.com",
    },
  });
  openApp("/organizations/1");

  expect(
    await screen.findByText(/Added by jane@example.com/),
  ).toHaveTextContent("Last changed by sam@example.com");
});

test.each(["/contacts/10", "/deals/100"])(
  "%s and its timeline show who added them",
  async (path) => {
    fakeApi({
      "GET /api/contacts/10/timeline": [
        { ...timeline[0], created_by: "kim@example.com" },
      ],
      "GET /api/deals/100/timeline": [
        { ...timeline[0], created_by: "kim@example.com" },
      ],
    });
    openApp(path);

    expect(await screen.findByText(/Added by Sample data/)).toBeInTheDocument();
    expect(
      await screen.findByText(/Added by kim@example.com/),
    ).toBeInTheDocument();
  },
);
