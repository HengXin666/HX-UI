/**
 * Process vocabulary of the DSH 0.3 conversation (pure): what a tool call counts as, process group titles, program call titles and the turn's changed files.
 * Ported from @deepseek-ai/dsh-client-ui-chat process-activity.ts and step-process.ts and @deepseek-ai/dsh-client-ui-tool sub-call-activity.ts; Copyright (c) DeepSeek, MIT License
 */
import { TOOL_DONE, type AgentPart, type ToolCallData } from "./types";

/** What a group member counts as in a group title */
export type ProcessActivity = "read" | "readImage" | "search" | "write" | "edit" | "commands" | "code" | "webSearch" | "webFetch" | "subagents" | "plan" | "questions" | "tools" | "context";

const DONE: Record<ProcessActivity | "thinking", string> = {
  thinking: "已完成分析",
  read: "已读取文件",
  readImage: "已读取图片",
  write: "已写入文件",
  search: "已搜索代码",
  edit: "修改了文件",
  commands: "执行了命令",
  code: "运行了代码",
  webSearch: "已搜索网页",
  webFetch: "已访问网页",
  subagents: "已协调子智能体",
  plan: "更新了计划",
  questions: "向用户提出了问题",
  tools: "已调用工具",
  context: "已注入上下文",
};

const RUNNING: Record<Exclude<ProcessActivity, "context">, string> = {
  read: "正在读取文件",
  readImage: "正在读取图片",
  write: "正在写入文件",
  search: "正在搜索代码",
  edit: "正在编辑文件",
  commands: "正在运行命令",
  code: "正在运行代码",
  webSearch: "正在搜索网页",
  webFetch: "正在访问网页",
  subagents: "正在协调子智能体",
  plan: "正在更新计划",
  questions: "等待你的操作",
  tools: "正在调用工具",
};

const bare = (name: string) => name.toLowerCase().replace(/^mcp__[^_]+(?:_[^_]+)*?__/, "");

export function processActivity(name: string): Exclude<ProcessActivity, "context"> {
  const n = bare(name);
  if (n === "read" || n === "read_file" || n === "view") return "read";
  if (n === "read_image" || n === "view_image") return "readImage";
  if (n === "grep" || n === "glob" || n.endsWith("_inspect") || n === "search" || n === "ls" || n === "list_dir") return "search";
  if (n === "write" || n === "write_file" || n === "create_file") return "write";
  if (n === "edit" || n === "apply_patch" || n === "edit_file" || n === "multiedit" || n === "str_replace_editor") return "edit";
  if (["bash", "pwsh", "shell", "exec_command", "write_stdin"].includes(n) || n.startsWith("terminal_")) return "commands";
  if (n === "run_code" || n === "cua_run_code") return "code";
  if (n === "web_search") return "webSearch";
  if (n === "web_fetch" || n === "fetch") return "webFetch";
  if (n === "subagent" || n.startsWith("subagent_") || n === "task" || n === "agent") return "subagents";
  if (["todo_write", "todowrite", "update_plan", "create_goal", "update_goal", "get_goal"].includes(n)) return "plan";
  if (n === "ask_user_question" || n === "request_user_input" || n === "ask_user") return "questions";
  return "tools";
}

export const isProgramCall = (call: ToolCallData) => processActivity(call.name) === "code";

export interface ProcessSummary {
  /** Activities by distinct call count, ties in first appearance order */
  counts: { kind: ProcessActivity; count: number }[];
  /** The latest call still running, if any */
  running?: { kind: Exclude<ProcessActivity, "context">; preparing: boolean; detail: string };
}

const DETAIL_KEYS = ["title", "description", "objective", "task", "name", "question", "prompt", "message", "command", "cmd", "query", "pattern", "url", "file_path", "path", "target", "action", "status"];

function liveDetail(call: ToolCallData): string {
  for (const k of DETAIL_KEYS) {
    const v = call.args?.[k];
    if (typeof v === "string" && v.trim()) return v.replace(/\s+/g, " ").trim();
  }
  return "";
}

/** Counts every member tool, sub-calls included; a group of only context rows counts as context */
export function summarizeProcess(parts: readonly AgentPart[]): ProcessSummary {
  const counts = new Map<ProcessActivity, number>();
  let running: ProcessSummary["running"];
  const visit = (c: ToolCallData) => {
    const kind = processActivity(c.name);
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
    if (!TOOL_DONE.has(c.status) && c.status !== "awaiting-approval") running = { kind, preparing: c.status === "preparing", detail: liveDetail(c) };
    c.subCalls?.forEach(visit);
  };
  for (const p of parts) if (p.type === "tool") visit(p.call);
  if (parts.length > 0 && parts.every((p) => p.type === "context")) counts.set("context", parts.length);
  return { counts: [...counts].map(([kind, count]) => ({ kind, count })).sort((a, b) => b.count - a.count), running };
}

/** Closed group title from its top three activities: "已读取文件，执行了命令，运行了代码等" */
export function processTitle(summary: ProcessSummary): string {
  const labels = summary.counts.slice(0, 3).map(({ kind }) => DONE[kind]);
  const [first, second] = labels;
  if (first === undefined) return DONE.thinking;
  if (second === undefined) return first;
  if (labels.length === 2) return first.startsWith("已") && second.startsWith("已") ? `${first}并${second.slice(1)}` : `${first}并${second}`;
  const title = labels.join("，");
  return summary.counts.length > 3 ? `${title}等` : title;
}

/** Open group title: the running activity, or the analysis before any work */
export function liveProcessTitle(summary: ProcessSummary): string {
  const r = summary.running;
  if (r) return r.preparing ? RUNNING[r.kind].replace(/^正在/, "准备").replace("等待你的操作", "准备提问") : RUNNING[r.kind];
  const first = summary.counts[0];
  if (first === undefined || first.kind === "context") return "正在分析请求";
  return `${processTitle(summary)}，正在思考下一步`;
}

/** Leading activity of a closed group, picks its glyph */
export const processLead = (summary: ProcessSummary): ProcessActivity | "thinking" => summary.running?.kind ?? summary.counts[0]?.kind ?? "thinking";

/** Activity a program call's sub-calls share, titles the call ("读取文件 ×4") */
export type SubCallActivity = "read" | "search" | "edit" | "commands" | "web" | "agents" | "plan" | "questions";

export const SUB_CALL_TITLE: Record<SubCallActivity, string> = {
  read: "读取文件",
  search: "查找文本",
  edit: "编辑文件",
  commands: "运行命令",
  web: "联网",
  agents: "子智能体",
  plan: "计划",
  questions: "提问",
};

function subCallActivity(name: string): SubCallActivity | undefined {
  switch (processActivity(name)) {
    case "read":
    case "readImage":
      return "read";
    case "search":
      return "search";
    case "write":
    case "edit":
      return "edit";
    case "commands":
    case "code":
      return "commands";
    case "webSearch":
    case "webFetch":
      return "web";
    case "subagents":
      return "agents";
    case "plan":
      return "plan";
    case "questions":
      return "questions";
    default:
      return undefined;
  }
}

export function sharedSubCallActivity(subCalls: readonly ToolCallData[]): SubCallActivity | undefined {
  let shared: SubCallActivity | undefined;
  for (const c of subCalls) {
    const a = subCallActivity(c.name);
    if (a === undefined || (shared !== undefined && a !== shared)) return undefined;
    shared = a;
  }
  return shared;
}

/** One file the turn changed, with its line counts */
export interface ChangedFile {
  path: string;
  added: number;
  removed: number;
}

const lineCount = (s: unknown) => (typeof s === "string" && s !== "" ? s.replace(/\n$/, "").split("\n").length : 0);

/** Files the turn's successful edit and write calls changed, sub-calls included, in first-change order */
export function changedFiles(parts: readonly AgentPart[]): ChangedFile[] {
  const files = new Map<string, ChangedFile>();
  const visit = (c: ToolCallData) => {
    c.subCalls?.forEach(visit);
    const kind = processActivity(c.name);
    if ((kind !== "edit" && kind !== "write") || c.status !== "success") return;
    const path = [c.args?.file_path, c.args?.path, c.args?.filePath].find((v): v is string => typeof v === "string");
    if (!path) return;
    const f = files.get(path) ?? { path, added: 0, removed: 0 };
    if (kind === "write") f.added += lineCount(c.args?.content);
    else {
      f.added += lineCount(c.args?.new_string);
      f.removed += lineCount(c.args?.old_string);
    }
    files.set(path, f);
  };
  for (const p of parts) if (p.type === "tool") visit(p.call);
  return [...files.values()];
}
