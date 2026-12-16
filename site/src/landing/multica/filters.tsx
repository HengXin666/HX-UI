// Registry of the issue filter fields: values offered in the menu and the test each value applies
import * as React from "react";
import { Bot, CalendarClock, CalendarDays, CircleDot, CircleUser, Eye, Folder, FolderKanban, GitFork, SignalHigh, Tag, UserPen, Users } from "lucide-react";
import { ActorAvatar, PriorityIcon, StatusIcon } from "./icons";
import { PRIORITY_LABEL, STATUS_LABEL } from "./meta";
import { PRIORITIES, STATUSES, type Issue, type Workspace } from "./types";

export interface FilterValue {
  value: string;
  label: string;
  icon?: React.ReactNode;
}

export interface FilterField {
  key: string;
  label: string;
  icon: React.ReactNode;
  values: (w: Workspace) => FilterValue[];
  test: (w: Workspace, i: Issue, value: string) => boolean;
}

const DAY = 86_400_000;
const actorKey = (i: Issue) => (i.assignee ? `${i.assignee.kind}:${i.assignee.id}` : "none");

export const FIELDS: FilterField[] = [
  {
    key: "type", label: "负责人类型", icon: <Users />,
    values: () => [{ value: "member", label: "成员" }, { value: "agent", label: "智能体" }, { value: "none", label: "未指派" }],
    test: (_, i, v) => (i.assignee?.kind ?? "none") === v,
  },
  {
    key: "status", label: "状态", icon: <CircleDot />,
    values: () => STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s], icon: <StatusIcon status={s} /> })),
    test: (_, i, v) => i.status === v,
  },
  {
    key: "agent", label: "智能体状态", icon: <Bot />,
    values: () => [{ value: "online", label: "在线" }, { value: "offline", label: "离线" }],
    test: (w, i, v) => i.assignee?.kind === "agent" && (w.agents.find((g) => g.id === i.assignee!.id)?.online ? "online" : "offline") === v,
  },
  {
    key: "read", label: "阅读状态", icon: <Eye />,
    values: () => [{ value: "unread", label: "未读" }, { value: "read", label: "已读" }],
    test: (w, i, v) => (w.inbox.some((n) => n.issueId === i.id && !n.read && !n.archived) ? "unread" : "read") === v,
  },
  {
    key: "priority", label: "优先级", icon: <SignalHigh />,
    values: () => PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABEL[p], icon: <PriorityIcon priority={p} /> })),
    test: (_, i, v) => i.priority === v,
  },
  {
    key: "updated", label: "日期", icon: <CalendarDays />,
    values: () => [{ value: "day", label: "24 小时内更新" }, { value: "week", label: "7 天内更新" }, { value: "older", label: "更早" }],
    test: (_, i, v) => {
      const age = Date.now() - i.updatedAt;
      return v === "day" ? age < DAY : v === "week" ? age < 7 * DAY : age >= 7 * DAY;
    },
  },
  {
    key: "assignee", label: "负责人", icon: <CircleUser />,
    values: (w) => [
      { value: "me", label: "我", icon: <ActorAvatar w={w} actor={{ kind: "member", id: w.me }} size={16} /> },
      { value: "none", label: "未指派", icon: <ActorAvatar w={w} actor={null} size={16} /> },
      ...w.agents.map((g) => ({ value: `agent:${g.id}`, label: g.name, icon: <ActorAvatar w={w} actor={{ kind: "agent", id: g.id }} size={16} /> })),
      ...w.members.filter((m) => m.id !== w.me).map((m) => ({ value: `member:${m.id}`, label: m.name, icon: <ActorAvatar w={w} actor={{ kind: "member", id: m.id }} size={16} /> })),
    ],
    test: (w, i, v) => v === actorKey(i) || (v === "me" && i.assignee?.kind === "member" && i.assignee.id === w.me),
  },
  {
    key: "creator", label: "创建者", icon: <UserPen />,
    values: (w) => w.members.map((m) => ({ value: m.id, label: m.name, icon: <ActorAvatar w={w} actor={{ kind: "member", id: m.id }} size={16} /> })),
    test: (_, i, v) => i.creator.id === v,
  },
  {
    key: "relation", label: "任务关系", icon: <GitFork />,
    values: () => [{ value: "parent", label: "有子任务" }, { value: "child", label: "是子任务" }, { value: "single", label: "独立任务" }],
    test: (w, i, v) => {
      const parent = w.issues.some((x) => x.parentId === i.id);
      return v === "parent" ? parent : v === "child" ? !!i.parentId : !parent && !i.parentId;
    },
  },
  {
    key: "project", label: "项目", icon: <Folder />,
    values: (w) => [{ value: "none", label: "无项目", icon: <Folder /> }, ...w.projects.map((p) => ({ value: p.id, label: p.name, icon: <span className="w-4 text-center text-xs">{p.icon}</span> }))],
    test: (_, i, v) => (i.projectId ?? "none") === v,
  },
  {
    key: "pstatus", label: "项目状态", icon: <FolderKanban />,
    values: () => STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s], icon: <StatusIcon status={s} /> })),
    test: (w, i, v) => w.projects.find((p) => p.id === i.projectId)?.status === v,
  },
  {
    key: "label", label: "标签", icon: <Tag />,
    values: (w) => w.labels.map((l) => ({ value: l.id, label: l.name, icon: <span className="mx-[3px] size-2.5 rounded-full" style={{ background: l.color }} /> })),
    test: (_, i, v) => i.labelIds.includes(v),
  },
  {
    key: "due", label: "截止日期", icon: <CalendarClock />,
    values: () => [{ value: "set", label: "已设置" }, { value: "unset", label: "未设置" }],
    test: (_, i, v) => (i.due ? "set" : "unset") === v,
  },
];

/** Selected values per field key, read from and written to the url query */
export type Filters = Record<string, string[]>;

export function parseFilters(q: URLSearchParams): Filters {
  return Object.fromEntries(FIELDS.map((f) => [f.key, (q.get(f.key) ?? "").split(",").filter(Boolean)]));
}

export function writeFilters(q: URLSearchParams, f: Filters): URLSearchParams {
  const next = new URLSearchParams(q);
  for (const { key } of FIELDS) {
    if (f[key]?.length) next.set(key, f[key].join(","));
    else next.delete(key);
  }
  return next;
}

export const NO_FILTERS: Filters = Object.fromEntries(FIELDS.map((f) => [f.key, []]));
export const filterCount = (f: Filters) => FIELDS.reduce((n, x) => n + (f[x.key]?.length ?? 0), 0);

/** Values of one field are OR-ed, fields are AND-ed */
export const matches = (w: Workspace, i: Issue, f: Filters) => FIELDS.every((x) => !f[x.key]?.length || f[x.key].some((v) => x.test(w, i, v)));
