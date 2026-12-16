/**
 * 内置工具视图 (视图对象: 折叠行画什么, 展开体用哪个组件). 不带 "use client": 视图表是可在服务端导入的数据,
 * 里面引用的组件 (PathLink, TerminalBody ...) 各自是客户端组件.
 */
import { DshIcon } from "../../parts/dsh-icons";
import { countDiff } from "@/lib/code/diff";
import { COMMAND_KEYS, DESC_KEYS, firstLine, QUERY_KEYS, str, URL_KEYS } from "../args";
import type { ToolView, ToolViews } from "../context";
import { contentSize, OutputBody, PathTarget, pathOf, ReadOutputBody, TerminalCard, TodoDiffBody, TodoDiffSummary } from "../dsh-bodies";
import { ExternalLink, GenericBody, ImageBody } from "./basic";
import { editFiles, answersOf, questionsOf, todosOf } from "./data";
import { QuestionCard, SubagentBody } from "./interactive";

/* Titles, glyphs and targets follow DSH 0.3 tool rows: "运行命令 · 统计源文件行数", "读取 · src/alpha.ts", "编辑 · src/beta.ts 1KB" */

export const terminalView: ToolView = {
  kind: "command",
  icon: <DshIcon glyph="api-outline" size={14} />,
  title: () => "运行命令",
  summary: (c) => str(c.args, ...DESC_KEYS) ?? firstLine(str(c.args, ...COMMAND_KEYS)),
  Body: TerminalCard,
};

export const readView: ToolView = {
  kind: "read",
  icon: <DshIcon glyph="browse-outline" size={14} />,
  title: () => "读取",
  summary: (c) => {
    const p = pathOf(c);
    return p ? <PathTarget path={p} /> : null;
  },
  Body: ReadOutputBody,
};

const fileSize = (c: Parameters<NonNullable<ToolView["summary"]>>[0]) => (c.status === "error" || c.status === "interrupted" ? null : contentSize(c));

export const writeView: ToolView = {
  kind: "edit",
  icon: <DshIcon glyph="edit-outline" size={14} />,
  title: () => "写入",
  summary: (c) => {
    const p = pathOf(c);
    return p ? <PathTarget path={p} /> : null;
  },
  summarySuffix: fileSize,
  Body: OutputBody,
};

/** Diff totals of an edit whose result carries a patch */
function diffTotals(c: Parameters<NonNullable<ToolView["summary"]>>[0]) {
  const files = editFiles(c);
  if (!files.some((f) => f.rows.length)) return null;
  return files.reduce((acc, f) => {
    const d = countDiff(f.rows);
    return { added: acc.added + d.added, removed: acc.removed + d.removed };
  }, { added: 0, removed: 0 });
}

export const editView: ToolView = {
  kind: "edit",
  icon: <DshIcon glyph="edit-outline" size={14} />,
  title: () => "编辑",
  summary: (c) => {
    const paths = editFiles(c)
      .map((f) => f.path)
      .filter((p): p is string => !!p);
    const p = pathOf(c) ?? paths[0];
    return p ? <PathTarget path={p} /> : null;
  },
  summarySuffix: (c) => {
    const size = fileSize(c);
    if (size || c.status === "error") return size;
    const t = /patch|diff/i.test(c.name) ? diffTotals(c) : null;
    return t ? (
      <span className="hx-diff-stat">
        <span className="hx-diff-added">+{t.added}</span> <span className="hx-diff-removed">-{t.removed}</span>
      </span>
    ) : null;
  },
  Body: OutputBody,
};

export const searchView: ToolView = {
  kind: "search",
  icon: <DshIcon glyph="search-outline" size={14} />,
  title: (c) => (/glob|find|list|ls/i.test(c.name) ? "查找文件" : /grep/i.test(c.name) ? "搜索文件内容" : "搜索"),
  summary: (c) => str(c.args, ...DESC_KEYS) ?? str(c.args, ...QUERY_KEYS),
  Body: OutputBody,
};

export const webFetchView: ToolView = {
  kind: "web",
  icon: <DshIcon glyph="browse-outline" size={14} />,
  title: () => "网页获取",
  summary: (c) => {
    const u = str(c.args, ...URL_KEYS);
    return u ? <ExternalLink url={u} /> : null;
  },
  Body: OutputBody,
};

export const webSearchView: ToolView = {
  kind: "web",
  icon: <DshIcon glyph="globe-outline" size={14} />,
  title: () => "网页搜索",
  summary: (c) => str(c.args, ...QUERY_KEYS),
  Body: OutputBody,
};

export const imageView: ToolView = {
  kind: "image",
  icon: <DshIcon glyph="browse-outline" size={14} />,
  title: () => "读取图片",
  summary: (c) => {
    const p = str(c.args, "file_path", "path", ...URL_KEYS);
    return p ? <PathTarget path={p} /> : null;
  },
  Body: ImageBody,
};

/** "更新任务清单 · 0/3 已完成 · 并行读取 4 个模块 新增 3"; opens to the list against the previous one */
export const todoView: ToolView = {
  kind: "todo",
  icon: <DshIcon glyph="checklist-outline" />,
  title: () => "更新任务清单",
  summary: (c) => {
    const ts = todosOf(c);
    if (!ts.length) return null;
    const active = ts.filter((t) => t.status === "in_progress");
    const head = `${ts.filter((t) => t.status === "completed").length}/${ts.length} 已完成`;
    return active[0] ? `${head} · ${active[0].content}` : head;
  },
  summarySuffix: (c) => <TodoDiffSummary call={c} />,
  Body: TodoDiffBody,
};

export const questionView: ToolView = {
  kind: "question",
  icon: <DshIcon glyph="question-outline" />,
  title: () => "提问",
  summary: (c) => questionsOf(c)[0]?.question ?? str(c.args, ...DESC_KEYS),
  pinned: (c) => !answersOf(c) && (c.status === "running" || c.status === "awaiting-approval"),
  defaultOpen: () => true,
  Body: QuestionCard,
};

export const subagentView: ToolView = {
  kind: "agent",
  icon: <DshIcon glyph="agents-outline" size={14} />,
  title: (c) => (c.name.toLowerCase().includes("fork") ? "派生子智能体" : "创建子智能体"),
  summary: (c) => str(c.args, ...DESC_KEYS) ?? firstLine(str(c.args, "prompt", "task", "instructions")),
  Body: SubagentBody,
};

/** mcp__linear__create_issue -> { server: "linear", tool: "create_issue" }; server.tool / server:tool 同理 */
export function splitToolName(name: string): { server?: string; tool: string } {
  const mcp = /^mcp__(.+?)__(.+)$/.exec(name);
  if (mcp) return { server: mcp[1], tool: mcp[2] };
  const dotted = /^([\w-]+)[.:/](.+)$/.exec(name);
  return dotted ? { server: dotted[1], tool: dotted[2] } : { tool: name };
}

/** Any other tool: "工具调用 · <tool> · <what it does>" */
export const genericView: ToolView = {
  kind: "other",
  icon: <DshIcon glyph="sparkle" size={14} />,
  title: () => "工具调用",
  summary: (c) => {
    const d = str(c.args, ...DESC_KEYS) ?? (c.args && Object.values(c.args).find((v): v is string => typeof v === "string"));
    return [splitToolName(c.name).tool, d ? firstLine(d, 120) : ""].filter(Boolean).join(" · ");
  },
  Body: GenericBody,
};

const alias = (view: ToolView, names: string[]): ToolViews => Object.fromEntries(names.map((n) => [n, view]));

/**
 * 内置视图按常见工具名注册 (Claude Code, Codex, OpenCode, DSH, Cursor 的叫法都收了; 不区分大小写, 见 resolveToolView).
 * 自己的工具: <AgentProvider toolViews={{ deploy: myDeployView }}> 覆盖或补充.
 */
export const defaultToolViews: ToolViews = {
  ...alias(terminalView, ["bash", "shell", "sh", "pwsh", "powershell", "run_command", "execute_command", "exec_command", "terminal", "run_terminal_cmd", "local_shell", "command"]),
  ...alias(readView, ["read", "read_file", "view", "view_file", "cat", "open_file"]),
  ...alias(writeView, ["write", "write_file", "create_file", "create"]),
  ...alias(editView, ["edit", "edit_file", "multiedit", "multi_edit", "str_replace", "str_replace_editor", "str_replace_based_edit_tool", "apply_patch", "patch", "search_replace", "replace"]),
  ...alias(searchView, ["grep", "glob", "search", "find", "find_files", "file_search", "codebase_search", "grep_search", "list_dir", "ls", "list_files"]),
  ...alias(webFetchView, ["web_fetch", "webfetch", "fetch", "fetch_url", "browse", "open_url"]),
  ...alias(webSearchView, ["web_search", "websearch", "search_web", "google_search"]),
  ...alias(imageView, ["read_image", "view_image", "screenshot", "image"]),
  ...alias(todoView, ["todo_write", "todowrite", "todo", "update_plan", "plan", "update_todos", "write_todos"]),
  ...alias(questionView, ["ask_user", "ask_user_question", "askuserquestion", "question", "ask_followup_question", "request_user_input"]),
  ...alias(subagentView, ["task", "agent", "subagent", "subagent_fork", "spawn_agent", "dispatch_agent", "delegate"]),
};

/** 工具名 -> 视图: 先精确, 再小写, 再去掉 MCP 前缀 (mcp__server__tool, server.tool) */
export function resolveToolView(name: string, views: ToolViews): ToolView {
  const lower = name.toLowerCase();
  const bare = lower.replace(/^mcp__[^_]+(?:_[^_]+)*?__/, "").replace(/^[\w-]+[.:/]/, "");
  return views[name] ?? views[lower] ?? views[bare] ?? genericView;
}
