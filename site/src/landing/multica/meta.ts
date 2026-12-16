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

export const byRank = (x: Issue, y: Issue) => x.rank - y.rank;
