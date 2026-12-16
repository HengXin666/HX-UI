// Display names and pure helpers over the workspace model
import type { ActorRef, Issue, PriorityId, StatusId, Workspace } from "./types";
import { STATUSES } from "./types";

export const STATUS_LABEL: Record<StatusId, string> = {
  backlog: "待规划",
  todo: "待办",
  in_progress: "进行中",
  in_review: "审核中",
  blocked: "已阻塞",
  done: "已完成",
  cancelled: "已取消",
};

export const PRIORITY_LABEL: Record<PriorityId, string> = {
  urgent: "紧急",
  high: "高",
  medium: "中",
  low: "低",
  none: "无优先级",
};

/** Board columns in Multica's default order; cancelled stays out of the board */
export const BOARD_STATUSES: StatusId[] = STATUSES.filter((s) => s !== "cancelled");

export function actorName(w: Workspace, ref: ActorRef | null): string {
  if (!ref) return "未指派";
  if (ref.kind === "member") return w.members.find((x) => x.id === ref.id)?.name ?? "未知成员";
  return w.agents.find((x) => x.id === ref.id)?.name ?? "未知智能体";
}

export const sameActor = (x: ActorRef | null, y: ActorRef | null) => (!x && !y) || (!!x && !!y && x.kind === y.kind && x.id === y.id);

export function ago(at: number, suffix = true): string {
  const min = Math.max(0, Math.round((Date.now() - at) / 60000));
  const s = suffix ? "前" : "";
  if (min < 1) return "刚刚";
  if (min < 60) return `${min} 分钟${s}`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} 小时${s}`;
  return `${Math.round(h / 24)} 天${s}`;
}

export interface Filters {
  status: StatusId[];
  priority: PriorityId[];
  assignee: string[];
  project: string[];
  label: string[];
}

const KEYS = ["status", "priority", "assignee", "project", "label"] as const;
export type FilterKey = (typeof KEYS)[number];

export function parseFilters(q: URLSearchParams): Filters {
  const list = (k: string) => (q.get(k) ?? "").split(",").filter(Boolean);
  return { status: list("status") as StatusId[], priority: list("priority") as PriorityId[], assignee: list("assignee"), project: list("project"), label: list("label") };
}

export function writeFilters(q: URLSearchParams, f: Filters): URLSearchParams {
  const next = new URLSearchParams(q);
  for (const k of KEYS) {
    if (f[k].length) next.set(k, f[k].join(","));
    else next.delete(k);
  }
  return next;
}

export const filterCount = (f: Filters) => KEYS.reduce((n, k) => n + f[k].length, 0);

/** assignee filter values are "me", "none", "member:<id>" or "agent:<id>" */
export function matches(w: Workspace, i: Issue, f: Filters): boolean {
  if (f.status.length && !f.status.includes(i.status)) return false;
  if (f.priority.length && !f.priority.includes(i.priority)) return false;
  if (f.project.length && !f.project.includes(i.projectId ?? "none")) return false;
  if (f.label.length && !f.label.some((l) => i.labelIds.includes(l))) return false;
  if (f.assignee.length) {
    const key = i.assignee ? `${i.assignee.kind}:${i.assignee.id}` : "none";
    const mine = i.assignee?.kind === "member" && i.assignee.id === w.me;
    if (!f.assignee.some((v) => v === key || (v === "me" && mine))) return false;
  }
  return true;
}

export const byRank = (x: Issue, y: Issue) => x.rank - y.rank;
