import { WHO } from "../test/fixtures";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ContactForm from "./ContactForm";
import DealForm from "./DealForm";
import OrganizationForm from "./OrganizationForm";

test("organization form needs a name", async () => {
  const onSubmit = vi.fn();
  render(<OrganizationForm onSubmit={onSubmit} onCancel={() => {}} />);
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(screen.getByText("Name is required.")).toBeInTheDocument();
  expect(onSubmit).not.toHaveBeenCalled();
});

test("organization form submits the typed values", async () => {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  render(<OrganizationForm onSubmit={onSubmit} onCancel={() => {}} />);
  await userEvent.type(screen.getByLabelText("Name"), "Acme");
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(onSubmit).toHaveBeenCalledWith({
    name: "Acme",
    website: "",
    industry: "",
    notes: "",
  });
});

test("a server error shows in the form", async () => {
  const onSubmit = vi.fn().mockRejectedValue(new Error("name: too long"));
  render(<OrganizationForm onSubmit={onSubmit} onCancel={() => {}} />);
  await userEvent.type(screen.getByLabelText("Name"), "Acme");
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("name: too long")).toBeInTheDocument();
});

const orgs = [
  {
    id: 1,
    ...WHO,
    name: "Acme",
    website: null,
    industry: null,
    notes: null,
    contact_count: 2,
    open_deal_count: 0,
  },
  {
    id: 2,
    ...WHO,
    name: "Globex",
    website: null,
    industry: null,
    notes: null,
    contact_count: 1,
    open_deal_count: 0,
  },
];
const people = [
  {
    id: 10,
    ...WHO,
    name: "Ana",
    email: null,
    phone: null,
    job_title: null,
    status: "lead" as const,
    organization_id: 1,
    organization_name: "Acme",
  },
  {
    id: 11,
    ...WHO,
    name: "Ben",
    email: null,
    phone: null,
    job_title: null,
    status: "lead" as const,
    organization_id: 1,
    organization_name: "Acme",
  },
  {
    id: 12,
    ...WHO,
    name: "Cy",
    email: null,
    phone: null,
    job_title: null,
    status: "lead" as const,
    organization_id: 2,
    organization_name: "Globex",
  },
];

test("contact form needs a name", async () => {
  const onSubmit = vi.fn();
  render(
    <ContactForm
      organizations={orgs}
      onSubmit={onSubmit}
      onCancel={() => {}}
    />,
  );
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(screen.getByText("Name is required.")).toBeInTheDocument();
  expect(onSubmit).not.toHaveBeenCalled();
});

test("deal form blocks saving without name, organization or value", async () => {
  const onSubmit = vi.fn();
  render(
    <DealForm
      organizations={orgs}
      contacts={people}
      onSubmit={onSubmit}
      onCancel={() => {}}
    />,
  );
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(screen.getByText("Name is required.")).toBeInTheDocument();
  expect(screen.getByText("Choose an organization.")).toBeInTheDocument();
  expect(screen.getByText("Value is required.")).toBeInTheDocument();
  expect(onSubmit).not.toHaveBeenCalled();
});

test("deal form rejects a negative value and a probability above 100", async () => {
  const onSubmit = vi.fn();
  render(
    <DealForm
      organizations={orgs}
      contacts={people}
      onSubmit={onSubmit}
      onCancel={() => {}}
    />,
  );
  await userEvent.type(screen.getByLabelText("Name"), "D");
  await userEvent.selectOptions(screen.getByLabelText("Organization"), "Acme");
  await userEvent.type(screen.getByLabelText("Value (USD)"), "-4");
  await userEvent.type(screen.getByLabelText("Probability (%)"), "101");
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(screen.getByText("Value must be zero or more.")).toBeInTheDocument();
  expect(
    screen.getByText("Probability must be between 0 and 100."),
  ).toBeInTheDocument();
  expect(onSubmit).not.toHaveBeenCalled();
});

test("deal form lists only the chosen organization's contacts and clears the contact on change", async () => {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  render(
    <DealForm
      organizations={orgs}
      contacts={people}
      onSubmit={onSubmit}
      onCancel={() => {}}
    />,
  );
  const contact = screen.getByLabelText("Main contact");
  expect(contact).toBeDisabled();

  await userEvent.selectOptions(screen.getByLabelText("Organization"), "Acme");
  expect(
    within(contact)
      .getAllByRole("option")
      .map((o) => o.textContent),
  ).toEqual(["No main contact", "Ana", "Ben"]);
  await userEvent.selectOptions(contact, "Ben");

  await userEvent.selectOptions(
    screen.getByLabelText("Organization"),
    "Globex",
  );
  expect(
    within(contact)
      .getAllByRole("option")
      .map((o) => o.textContent),
  ).toEqual(["No main contact", "Cy"]);
  expect(contact).toHaveValue("");

  await userEvent.type(screen.getByLabelText("Name"), "D");
  await userEvent.type(screen.getByLabelText("Value (USD)"), "500");
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(onSubmit).toHaveBeenCalledWith(
    expect.objectContaining({
      organization_id: 2,
      contact_id: null,
      value: 500,
      stage: "New",
      probability: null,
    }),
  );
});

test("deal form with a fixed stage cannot change it", () => {
  render(
    <DealForm
      organizations={orgs}
      contacts={people}
      fixedStage="Proposal"
      onSubmit={vi.fn()}
      onCancel={() => {}}
    />,
  );
  expect(screen.getByLabelText("Stage")).toHaveValue("Proposal");
  expect(screen.getByLabelText("Stage")).toBeDisabled();
});

test("deal form rejects a probability that is not a number", async () => {
  const onSubmit = vi.fn();
  render(
    <DealForm
      organizations={orgs}
      contacts={people}
      onSubmit={onSubmit}
      onCancel={() => {}}
    />,
  );
  await userEvent.type(screen.getByLabelText("Probability (%)"), "abc");
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(
    screen.getByText("Probability must be between 0 and 100."),
  ).toBeInTheDocument();
  expect(onSubmit).not.toHaveBeenCalled();
});
