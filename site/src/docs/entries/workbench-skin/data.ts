// Demo data of the workbench showcase: the Northwind Labs workspace the baseline screenshots show
import type { IssuePriority, IssueStatus } from "@/workbench";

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

/** Issues of the list and board views, in board order */
export interface DemoBoardIssue extends DemoIssue {
  priority: IssuePriority;
  assignee?: { name: string; kind: "member" | "agent" };
  project?: string;
  due?: string;
  labels?: readonly string[];
  description?: string;
}

export const ISSUES: readonly DemoBoardIssue[] = [
  { id: "NW-36", title: "Record motion capture for the PR", status: "todo", priority: "medium", assignee: { name: "Mira Chen", kind: "member" }, project: "Desktop 2.0" },
  { id: "NW-31", title: "Onboarding checklist copy review", status: "in_review", priority: "low", assignee: { name: "Nova", kind: "agent" }, labels: ["copy"], due: "Dec 18" },
  { id: "NW-35", title: "Pin flex-basis for board columns", status: "in_progress", priority: "high", assignee: { name: "Atlas", kind: "agent" }, project: "Desktop 2.0", due: "Dec 16" },
  { id: "NW-33", title: "Tabs lose their scroll position after switching workspaces", status: "in_progress", priority: "urgent", assignee: { name: "Atlas", kind: "agent" }, project: "Desktop 2.0", description: "Repro: open two workspaces, scroll the list, switch back." },
  { id: "NW-27", title: "p95 claim latency above 9s on cloud-pool-b", status: "in_progress", priority: "urgent", assignee: { name: "Juno", kind: "agent" }, labels: ["infra"], due: "Dec 15" },
  { id: "NW-20", title: "Board columns jump when a card is dragged across groups", status: "in_progress", priority: "medium", assignee: { name: "Leo Park", kind: "member" }, project: "Desktop 2.0" },
  { id: "NW-12", title: "Retry webhook deliveries with exponential backoff", status: "in_review", priority: "high", assignee: { name: "Nova", kind: "agent" }, labels: ["api"] },
  { id: "NW-8", title: "Slow claims on cloud-pool-b", status: "in_review", priority: "medium", assignee: { name: "Atlas", kind: "agent" }, labels: ["infra"] },
  { id: "NW-41", title: "Keyboard shortcut sheet for the inbox", status: "todo", priority: "low" },
  { id: "NW-44", title: "Export a view as CSV", status: "backlog", priority: "none", project: "Desktop 2.0" },
  { id: "NW-45", title: "Dark mode contrast pass on charts", status: "backlog", priority: "low", assignee: { name: "Mira Chen", kind: "member" } },
  { id: "NW-5", title: "Self-hosted runtime health check", status: "done", priority: "high", assignee: { name: "Juno", kind: "agent" }, labels: ["infra"] },
];

export const BOARD_STATUSES = ["backlog", "todo", "in_progress", "in_review", "done"] as const;
