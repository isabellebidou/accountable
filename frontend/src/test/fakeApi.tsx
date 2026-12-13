import { render } from "@testing-library/react";
import App from "../App";
import {
  contacts,
  dashboard,
  deals,
  organizations,
  timeline,
  TODAY,
} from "./fixtures";

export interface Sent {
  method: string;
  url: string;
  body: unknown;
}

/** Answers by "METHOD /path". A number is an error status, anything else is the response body. */
type Answers = Record<string, unknown>;

function standardAnswers(): Answers {
  const answers: Answers = {
    "GET /api/health": { today: TODAY },
    "GET /api/dashboard": dashboard,
    "GET /api/organizations": organizations,
    "GET /api/contacts": contacts,
    "GET /api/deals": deals,
    "GET /api/contacts/10/timeline": timeline,
    "GET /api/deals/100/timeline": timeline,
    "GET /api/organizations/1/impact": { name: "Acme", contacts: 1, deals: 1 },
    "GET /api/contacts/10/impact": {
      name: "Ana Silva",
      activities: 2,
      deals: 1,
    },
    "GET /api/deals/100/impact": { name: "Big rollout", activities: 4 },
    "GET /api/activities/1/impact": { name: "Send the terms" },
  };
  for (const [resource, records] of Object.entries({
    organizations,
    contacts,
    deals,
  }))
    for (const record of records)
      answers[`GET /api/${resource}/${record.id}`] = record;
  return answers;
}

/** Replace fetch with a fake API, and return the changes the app sends to it. */
export function fakeApi(overrides: Answers = {}): Sent[] {
  const answers = { ...standardAnswers(), ...overrides };
  const sent: Sent[] = [];
  vi.stubGlobal(
    "fetch",
    async (url: string, init: { method: string; body?: string }) => {
      const { method, body } = init;
      if (method !== "GET")
        sent.push({ method, url, body: body && JSON.parse(body) });
      const answer =
        answers[`${method} ${url}`] ?? (method === "GET" ? 404 : {});
      if (typeof answer === "number")
        return Response.json(
          { detail: "The server said no" },
          { status: answer },
        );
      if (method === "DELETE") return new Response(null, { status: 204 });
      return Response.json(answer);
    },
  );
  return sent;
}

export function openApp(path: string) {
  window.history.pushState({}, "", path);
  return render(<App />);
}
