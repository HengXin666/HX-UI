// What the issues screens show: filters from the url, display prefs, grouping and sorting
import * as React from "react";
import type { ActorRef, Issue, PriorityId, StatusId, Workspace } from "./types";
import { PRIORITIES } from "./types";
import { matches, parseFilters, type Filters } from "./filters";
import { BOARD_STATUSES, PRIORITY_LABEL, STATUS_LABEL, actorName } from "./meta";

export type GroupBy = "status" | "priority" | "assignee";
export type SortBy = "manual" | "updated" | "created" | "priority";
export const CARD_PROPS = ["priority", "description", "assignee", "due", "project", "labels", "progress"] as const;
export type CardProp = (typeof CARD_PROPS)[number];
export const CARD_PROP_LABEL: Record<CardProp, string> = { priority: "优先级", description: "描述", assignee: "负责人", due: "截止日期", project: "项目", labels: "标签", progress: "子任务进度" };
export const GROUP_LABEL: Record<GroupBy, string> = { status: "状态", priority: "优先级", assignee: "负责人" };
export const SORT_LABEL: Record<SortBy, string> = { manual: "手动", updated: "更新时间", created: "创建时间", priority: "优先级" };

export interface Display {
  group: GroupBy;
  sort: SortBy;
  subtasks: boolean;
  hidden: string[];
  props: Record<CardProp, boolean>;
}

const KEY = "mz-landing-display";
const DEFAULT: Display = {
  group: "status",
  sort: "manual",
  subtasks: true,
  hidden: ["cancelled"],
  props: { priority: true, description: false, assignee: true, due: true, project: true, labels: true, progress: true },
};

let display: Display = (() => {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...DEFAULT, ...JSON.parse(raw) } : DEFAULT;
  } catch {
    return DEFAULT;
  }
})();
const subs = new Set<() => void>();

export function setDisplay(patch: Partial<Display>) {
  display = { ...display, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(display));
  } catch {
    /* storage may be unavailable */
  }
  subs.forEach((f) => f());
}

export function useDisplay(): Display {
  return React.useSyncExternalStore(
    (f) => (subs.add(f), () => void subs.delete(f)),
    () => display,
    () => display,
  );
}

export interface Group {
  key: string;
  label: string;
  status?: StatusId;
  priority?: PriorityId;
  actor?: ActorRef | null;
  issues: Issue[];
}

const PRI_ORDER = Object.fromEntries(PRIORITIES.map((p, i) => [p, i])) as Record<PriorityId, number>;

function sorter(sort: SortBy): (x: Issue, y: Issue) => number {
  if (sort === "updated") return (x, y) => y.updatedAt - x.updatedAt || x.rank - y.rank;
  if (sort === "created") return (x, y) => y.createdAt - x.createdAt;
  if (sort === "priority") return (x, y) => PRI_ORDER[x.priority] - PRI_ORDER[y.priority] || x.rank - y.rank;
  return (x, y) => x.rank - y.rank;
}

export const actorKey = (a: ActorRef | null) => (a ? `${a.kind}:${a.id}` : "none");

export function groupIssues(w: Workspace, issues: Issue[], d: Display, withHidden = false): Group[] {
  const sorted = [...issues].sort(sorter(d.sort));
  let groups: Group[];
  if (d.group === "status") groups = [...BOARD_STATUSES, "cancelled" as const].map((s) => ({ key: s, label: STATUS_LABEL[s], status: s, issues: [] }));
  else if (d.group === "priority") groups = PRIORITIES.map((p) => ({ key: p, label: PRIORITY_LABEL[p], priority: p, issues: [] }));
  else {
    const actors: (ActorRef | null)[] = [...w.members.map((m) => ({ kind: "member" as const, id: m.id })), ...w.agents.map((g) => ({ kind: "agent" as const, id: g.id })), null];
    groups = actors.map((a) => ({ key: actorKey(a), label: actorName(w, a), actor: a, issues: [] }));
  }
  const at = new Map(groups.map((g) => [g.key, g]));
  for (const i of sorted) {
    const k = d.group === "status" ? i.status : d.group === "priority" ? i.priority : actorKey(i.assignee);
    at.get(k)?.issues.push(i);
  }
  if (d.group === "assignee") groups = groups.filter((g) => g.issues.length > 0);
  return withHidden ? groups : groups.filter((g) => !d.hidden.includes(g.key));
}

export interface IssueQuery {
  filters: Filters;
  issues: Issue[];
}

/** Issues the url asks for; mine limits them to the signed-in member */
export function queryIssues(w: Workspace, q: URLSearchParams, d: Display, mine = false): IssueQuery {
  const filters = parseFilters(q);
  const issues = w.issues.filter((i) => {
    if (mine && !(i.assignee?.kind === "member" && i.assignee.id === w.me)) return false;
    if (!d.subtasks && i.parentId) return false;
    return matches(w, i, filters);
  });
  return { filters, issues };
}
