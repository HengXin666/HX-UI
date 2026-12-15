// Demo data of the workbench showcase: the Northwind Labs workspace the baseline screenshots show
import type { IssueStatus } from "@/workbench";

export interface DemoIssue {
  id: string;
  title: string;
  status: IssueStatus;
}

export const WORKSPACE = { name: "Northwind Labs", initial: "N" };
export const ACCOUNT = { name: "Mira Chen", initial: "M" };
export const PRODUCT = "Northwind";

export const PINNED: readonly (DemoIssue & { activity?: string })[] = [
  { id: "NW-33", title: "Tabs lose their scroll position after switching workspaces", status: "in_progress", activity: "Atlas finished · 58m ago" },
  { id: "NW-12", title: "Retry webhook deliveries with exponential backoff", status: "in_review", activity: "Nova finished · 58m ago" },
  { id: "NW-8", title: "Slow claims on cloud-pool-b", status: "in_review", activity: "Atlas finished · 56m ago" },
  { id: "NW-27", title: "p95 claim latency above 9s on cloud-pool-b", status: "in_progress", activity: "Atlas finished · 54m ago" },
];
export const PINNED_PROJECT = "Desktop 2.0";

export const INBOX: readonly (DemoIssue & { unread: boolean; age?: string })[] = [
  { id: "NW-20", title: "Board columns jump when a card is dragged across groups", status: "in_progress", unread: false, age: "27m" },
  { id: "NW-36", title: "Record motion capture for the PR", status: "todo", unread: true },
  { id: "NW-35", title: "Pin flex-basis for board columns", status: "in_progress", unread: true },
  { id: "NW-31", title: "Onboarding checklist copy review", status: "in_review", unread: true },
  { id: "NW-27", title: "p95 claim latency above 9s on cloud-pool-b", status: "in_progress", unread: true },
];
export const INBOX_TOTAL = 16;
export const INBOX_MORE = 17;
export const PINNED_MORE = 1;

export const VIEWS = ["All issues", "My work", "Working", "Subscribed", "In review", "Urgent and high"] as const;

export const WORKING_AGENTS = [{ name: "Juno" }] as const;
