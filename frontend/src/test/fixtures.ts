import type {
  Activity,
  Contact,
  Dashboard,
  Deal,
  FeedItem,
  Organization,
} from "../types";

export const TODAY = "2027-01-15";
export const WHO = { created_by: "Sample data", updated_by: "Sample data" };

const organization = {
  website: null,
  industry: null,
  notes: null,
  contact_count: 0,
  open_deal_count: 0,
};

export const organizations: Organization[] = [
  {
    ...organization,
    id: 1,
    ...WHO,
    name: "Acme",
    industry: "Retail",
    contact_count: 1,
    open_deal_count: 1,
  },
  {
    ...organization,
    id: 2,
    ...WHO,
    name: "Globex",
    notes: "Met at a trade show.",
  },
];

export const contacts: Contact[] = [
  {
    id: 10,
    ...WHO,
    name: "Ana Silva",
    email: "ana@acme.com",
    phone: null,
    job_title: "Buyer",
    status: "customer",
    organization_id: 1,
    organization_name: "Acme",
  },
  {
    id: 11,
    ...WHO,
    name: "Bo Chen",
    email: null,
    phone: null,
    job_title: null,
    status: "lead",
    organization_id: null,
    organization_name: null,
  },
];

export const deals: Deal[] = [
  {
    id: 100,
    ...WHO,
    name: "Big rollout",
    organization_id: 1,
    organization_name: "Acme",
    contact_id: 10,
    contact_name: "Ana Silva",
    stage: "Proposal",
    value: 48000,
    probability: 50,
    close_date: "2027-01-02",
    position: 0,
    late: true,
    needs_contact: false,
  },
  {
    id: 101,
    ...WHO,
    name: "Old renewal",
    organization_id: null,
    organization_name: null,
    contact_id: null,
    contact_name: null,
    stage: "Won",
    value: 9000,
    probability: 100,
    close_date: null,
    position: 0,
    late: false,
    needs_contact: true,
  },
];

const activity = {
  contact_id: null,
  deal_id: 100,
  deal_name: "Big rollout",
  follow_up_date: null,
  done: false,
};

export const timeline: Activity[] = [
  {
    ...activity,
    id: 1,
    ...WHO,
    type: "note",
    description: "Send the terms",
    occurred_at: "2027-01-10",
    follow_up_date: "2027-01-12",
    overdue: true,
  },
  {
    ...activity,
    id: 2,
    ...WHO,
    type: "call",
    description: "Intro call",
    occurred_at: "2027-01-08",
    follow_up_date: "2027-01-09",
    done: true,
    overdue: false,
  },
  {
    ...activity,
    id: 3,
    ...WHO,
    type: "email",
    description: "Sent pricing",
    occurred_at: "2027-01-07",
    follow_up_date: "2027-01-20",
    overdue: false,
  },
  {
    ...activity,
    id: 4,
    ...WHO,
    type: "stage_change",
    description: "Moved from New to Proposal",
    occurred_at: "2027-01-06",
    overdue: false,
  },
];

const feed = (
  id: number,
  description: string,
  extra: Partial<FeedItem>,
): FeedItem => ({
  id,
  type: "note",
  description,
  occurred_at: "2027-01-10",
  follow_up_date: null,
  done: false,
  overdue: false,
  record: { kind: "deal", id: 100, name: "Big rollout" },
  ...extra,
});

export const dashboard: Dashboard = {
  today: TODAY,
  revenue_won: 9000,
  deals_won: 1,
  open_deals: 1,
  open_pipeline: 48000,
  expected_revenue: 24000,
  months: [
    "2026-08",
    "2026-09",
    "2026-10",
    "2026-11",
    "2026-12",
    "2027-01",
  ].map((month, i) => ({
    month,
    revenue: i * 1000,
    deals: i,
  })),
  by_stage: [
    { stage: "New", value: 0, count: 0 },
    { stage: "Proposal", value: 48000, count: 1 },
  ],
  funnel: [{ stage: "New", value: 57000, count: 2 }],
  follow_ups: [
    feed(1, "Late follow-up", { follow_up_date: "2027-01-12", overdue: true }),
    feed(2, "Due today", { follow_up_date: TODAY }),
    feed(3, "Due later", {
      follow_up_date: "2027-01-20",
      record: { kind: "contact", id: 10, name: "Ana Silva" },
    }),
  ],
  recent_activity: [
    feed(4, "Logged today", { occurred_at: TODAY }),
    feed(5, "Logged earlier", {}),
  ],
  needs_contact: [
    {
      id: 101,
      ...WHO,
      name: "Old renewal",
      organization_name: null,
      stage: "Won",
      value: 9000,
    },
  ],
};
