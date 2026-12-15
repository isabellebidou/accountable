export const STAGES = [
  "New",
  "Qualified",
  "Proposal",
  "Negotiation",
  "Won",
  "Lost",
] as const;
export type Stage = (typeof STAGES)[number];
export const OPEN_STAGES: Stage[] = [
  "New",
  "Qualified",
  "Proposal",
  "Negotiation",
];

export interface Organization extends Who {
  id: number;
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
  contact_count: number;
  open_deal_count: number;
}

export interface Who {
  created_by: string;
  updated_by: string;
}

export type Impact = Record<string, number | string>;

export type Status = "lead" | "qualified" | "customer";
export const STATUSES: Status[] = ["lead", "qualified", "customer"];

export interface Contact extends Who {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  status: Status;
  organization_id: number | null;
  organization_name: string | null;
}

export interface Deal extends Who {
  id: number;
  name: string;
  organization_id: number | null;
  organization_name: string | null;
  contact_id: number | null;
  contact_name: string | null;
  stage: Stage;
  value: number;
  probability: number;
  close_date: string | null;
  position: number;
  late: boolean;
  needs_contact: boolean;
}

export type ActivityType = "note" | "call" | "email" | "stage_change";

export interface Activity extends Who {
  id: number;
  type: ActivityType;
  contact_id: number | null;
  deal_id: number | null;
  deal_name: string | null;
  description: string;
  occurred_at: string;
  follow_up_date: string | null;
  done: boolean;
  overdue: boolean;
}

export const STAGE_PROBABILITY: Record<Stage, number> = {
  New: 10,
  Qualified: 25,
  Proposal: 50,
  Negotiation: 75,
  Won: 100,
  Lost: 0,
};

export interface MonthFigures {
  month: string; // YYYY-MM
  revenue: number;
  deals: number;
}

export interface StageFigures {
  stage: Stage;
  value: number;
  count: number;
}

export interface FeedItem {
  id: number;
  type: ActivityType;
  description: string;
  occurred_at: string;
  follow_up_date: string | null;
  done: boolean;
  overdue: boolean;
  record: { kind: "contact" | "deal"; id: number; name: string | null };
}

export interface Dashboard {
  today: string;
  revenue_won: number;
  deals_won: number;
  open_deals: number;
  open_pipeline: number;
  expected_revenue: number;
  months: MonthFigures[];
  by_stage: StageFigures[];
  funnel: StageFigures[];
  follow_ups: FeedItem[];
  recent_activity: FeedItem[];
  needs_contact: {
    id: number;
    name: string;
    organization_name: string | null;
    stage: Stage;
    value: number;
  }[];
}

export interface SearchHit {
  id: number;
  name: string;
}

export interface SearchResults {
  organizations: SearchHit[];
  contacts: SearchHit[];
  deals: SearchHit[];
}
