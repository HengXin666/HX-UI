// In-memory store of the landing page: one Workspace value, changed only through dispatch
import * as React from "react";
import { seed } from "./seed";
import type { ActorRef, Issue, PriorityId, StatusId, Workspace } from "./types";
import { PRIORITY_LABEL, STATUS_LABEL, actorName } from "./meta";

export type Action =
  | { type: "create"; draft: Pick<Issue, "title" | "description" | "status" | "priority" | "assignee" | "projectId" | "labelIds" | "parentId"> }
  | { type: "update"; id: string; patch: Partial<Pick<Issue, "title" | "description" | "priority" | "assignee" | "projectId" | "labelIds" | "due" | "checklist">> }
  | { type: "move"; id: string; status: StatusId; before: string | null }
  | { type: "delete"; id: string }
  | { type: "comment"; id: string; text: string }
  | { type: "inbox"; id: string; read?: boolean; archived?: boolean }
  | { type: "inboxAll"; read?: boolean; archived?: boolean }
  | { type: "pin"; key: string }
  | { type: "autopilot"; id: string; enabled: boolean }
  | { type: "chat"; id: string; text: string }
  | { type: "newChat"; agentId: string; text: string; chatId: string }
  | { type: "agent"; id: string; patch: { description?: string; instructions?: string } }
  | { type: "member"; id: string; patch: { name?: string } }
  | { type: "view"; id: string; name: string; query: string }
  | { type: "reset" };

const me = (w: Workspace): ActorRef => ({ kind: "member", id: w.me });
let seq = 0;
const uid = (p: string) => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`;

function log(w: Workspace, issueId: string, kind: Workspace["activity"][number]["kind"], text: string): Workspace["activity"] {
  return [...w.activity, { id: uid("ac"), issueId, actor: me(w), kind, text, at: Date.now() }];
}

function patchIssue(w: Workspace, id: string, f: (i: Issue) => Issue): Issue[] {
  return w.issues.map((i) => (i.id === id ? { ...f(i), updatedAt: Date.now() } : i));
}

export function reduce(w: Workspace, act: Action): Workspace {
  switch (act.type) {
    case "create": {
      const num = Math.max(0, ...w.issues.map((i) => i.num)) + 1;
      const id = `${w.prefix}-${num}`;
      const rank = Math.min(0, ...w.issues.filter((i) => i.status === act.draft.status).map((i) => i.rank)) - 1;
      const now = Date.now();
      const issue: Issue = { ...act.draft, id, num, due: null, creator: me(w), createdAt: now, updatedAt: now, checklist: [], rank };
      return { ...w, issues: [...w.issues, issue], activity: log(w, id, "created", "创建了这个任务") };
    }
    case "update": {
      const old = w.issues.find((i) => i.id === act.id);
      if (!old) return w;
      let activity = w.activity;
      if (act.patch.priority && act.patch.priority !== old.priority)
        activity = log({ ...w, activity }, act.id, "priority", `优先级从 ${PRIORITY_LABEL[old.priority]} 改为 ${PRIORITY_LABEL[act.patch.priority]}`);
      if ("assignee" in act.patch)
        activity = log({ ...w, activity }, act.id, "assignee", act.patch.assignee ? `指派给 ${actorName(w, act.patch.assignee)}` : "取消了指派");
      return { ...w, issues: patchIssue(w, act.id, (i) => ({ ...i, ...act.patch })), activity };
    }
    case "move": {
      const old = w.issues.find((i) => i.id === act.id);
      if (!old) return w;
      const col = w.issues.filter((i) => i.status === act.status && i.id !== act.id).sort((x, y) => x.rank - y.rank);
      const at = act.before ? col.findIndex((i) => i.id === act.before) : -1;
      const prev = at === -1 ? col[col.length - 1] : col[at - 1];
      const next = at === -1 ? undefined : col[at];
      const rank = prev && next ? (prev.rank + next.rank) / 2 : prev ? prev.rank + 1 : next ? next.rank - 1 : 0;
      const activity = old.status === act.status ? w.activity : log(w, act.id, "status", `状态从 ${STATUS_LABEL[old.status]} 改为 ${STATUS_LABEL[act.status]}`);
      return { ...w, issues: patchIssue(w, act.id, (i) => ({ ...i, status: act.status, rank })), activity };
    }
    case "delete":
      return { ...w, issues: w.issues.filter((i) => i.id !== act.id), pinned: w.pinned.filter((p) => p !== act.id) };
    case "comment":
      return { ...w, activity: log(w, act.id, "comment", act.text), issues: patchIssue(w, act.id, (i) => i) };
    case "inbox":
      return { ...w, inbox: w.inbox.map((n) => (n.id === act.id ? { ...n, ...(act.read !== undefined && { read: act.read }), ...(act.archived !== undefined && { archived: act.archived }) } : n)) };
    case "inboxAll":
      return { ...w, inbox: w.inbox.map((n) => ({ ...n, ...(act.read !== undefined && { read: act.read }), ...(act.archived !== undefined && { archived: act.archived }) })) };
    case "pin":
      return { ...w, pinned: w.pinned.includes(act.key) ? w.pinned.filter((p) => p !== act.key) : [...w.pinned, act.key] };
    case "autopilot":
      return { ...w, autopilots: w.autopilots.map((p) => (p.id === act.id ? { ...p, enabled: act.enabled } : p)) };
    case "chat":
      return { ...w, chats: w.chats.map((c) => (c.id === act.id ? { ...c, messages: [...c.messages, { from: me(w), text: act.text, at: Date.now() }] } : c)) };
    case "newChat":
      return { ...w, chats: [{ id: act.chatId, title: act.text.slice(0, 24), agentId: act.agentId, messages: [{ from: me(w), text: act.text, at: Date.now() }] }, ...w.chats] };
    case "agent":
      return { ...w, agents: w.agents.map((g) => (g.id === act.id ? { ...g, ...act.patch } : g)) };
    case "member":
      return { ...w, members: w.members.map((x) => (x.id === act.id ? { ...x, ...act.patch } : x)) };
    case "view":
      return { ...w, views: [...w.views, { id: act.id, name: act.name, icon: "layers", query: act.query }] };
    case "reset":
      return seed();
  }
}

let state: Workspace = seed();
const subs = new Set<() => void>();

export function dispatch(act: Action) {
  state = reduce(state, act);
  subs.forEach((f) => f());
}

export const getState = () => state;
const subscribe = (f: () => void) => (subs.add(f), () => void subs.delete(f));

/** The whole workspace; components pick what they need */
export function useWorkspace(): Workspace {
  return React.useSyncExternalStore(subscribe, getState, getState);
}

export const newId = uid;
export type { PriorityId };
