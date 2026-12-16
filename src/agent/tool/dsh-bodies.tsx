"use client";
/**
 * Expanded tool bodies and row pieces in DSH 0.3 form: the input / output card, the terminal card, the to-do diff card, the inspect pill and the file target link.
 * Ported from @deepseek-ai/dsh-client-ui-tool (ToolRow, ToolDetails, todo-diff-model) and dsh-client-ui-primitives (TerminalBlock, InspectButton); Copyright (c) DeepSeek, MIT License
 */
import * as React from "react";
import type { ToolCallData } from "../model/types";
import { StateDot } from "../parts/state-dot";
import { DshIcon } from "../parts/dsh-icons";
import { COMMAND_KEYS, PATH_KEYS, resultText, shortPath, str } from "./args";
import { useAgentUI } from "./context";
import { exitCodeOf, terminalOutput, todosOf, type TodoItem } from "./views/data";

/** A workspace path the row opens; dotted underline */
export function PathTarget({ path, line }: { path: string; line?: number }) {
  const { actions, cwd } = useAgentUI();
  const label = shortPath(path, cwd);
  if (!actions.onOpenFile) return <span className="hx-path-link">{label}</span>;
  const open = (e: React.SyntheticEvent) => {
    e.stopPropagation();
    e.preventDefault();
    actions.onOpenFile!(path, line);
  };
  return (
    <span role="link" tabIndex={0} className="hx-path-link" onClick={open} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && open(e)}>
      {label}
    </span>
  );
}

/** "查看": jumps to the call's record through onInspect, revealed on hover */
export function InspectButton({ call }: { call: ToolCallData }) {
  const { actions } = useAgentUI();
  if (!actions.onInspect) return null;
  return (
    <button type="button" className="hx-inspect" onClick={() => actions.onInspect!(call)}>
      <DshIcon glyph="inspect-outline" size={12} />
      查看
    </button>
  );
}

/** Output text of a finished call; the error when it failed */
export function outputOf(call: ToolCallData): string | null {
  if (call.error) return call.error;
  const text = call.output ?? (call.result !== undefined ? resultText(call.result) : "");
  return text === "" ? null : text.replace(/\n$/, "");
}

/** Input / output card: a caption column ("输入", "输出") beside monospace text */
export function IoCard({ input, output, error, capped = true }: { input?: string | null; output?: string | null; error?: boolean; capped?: boolean }) {
  if (input == null && output == null) return null;
  return (
    <div className="hx-io" data-capped={capped || undefined}>
      {input != null && (
        <div className="hx-io-section">
          <span className="hx-io-label">输入</span>
          <span className="hx-io-text">{input}</span>
        </div>
      )}
      {input != null && output != null && <span className="hx-io-divider" aria-hidden="true" />}
      {output != null && (
        <div className="hx-io-section">
          <span className="hx-io-label">输出</span>
          <span className="hx-io-text" data-error={error || undefined}>
            {output}
          </span>
        </div>
      )}
    </div>
  );
}

/** The usual expanded body: the output card, then the inspect pill */
export function OutputBody({ call }: { call: ToolCallData }) {
  return (
    <div className="hx-tool-body">
      <IoCard output={outputOf(call)} error={call.status === "error"} />
      <InspectButton call={call} />
    </div>
  );
}

/** A read's window of the file: the whole output, not capped */
export function ReadOutputBody({ call }: { call: ToolCallData }) {
  return (
    <div className="hx-tool-body">
      <IoCard output={outputOf(call)} error={call.status === "error"} capped={false} />
      <InspectButton call={call} />
    </div>
  );
}

function useCopy(text: string) {
  const [copied, setCopied] = React.useState(false);
  React.useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(t);
  }, [copied]);
  return { copied, copy: () => navigator.clipboard?.writeText(text).then(() => setCopied(true), () => {}) };
}

const promptLabel = (cwd: string) => cwd.replace(/[/\\]+$/, "").split(/[/\\]/).pop() || cwd;

/** Terminal card: run state dot, cwd, the command and a copy control, then the output lines */
export function TerminalCard({ call }: { call: ToolCallData }) {
  const { cwd: hostCwd } = useAgentUI();
  const command = str(call.args, ...COMMAND_KEYS) ?? "";
  const cwd = str(call.args, "cwd", "workdir", "working_directory") ?? hostCwd;
  const output = terminalOutput(call) || call.error || "";
  const lines = output.replace(/\n$/, "").split("\n");
  const running = call.status === "running" || call.status === "preparing";
  const code = exitCodeOf(call);
  const failed = !running && (call.status === "error" || (code != null && code !== 0));
  const empty = output.trim() === "";
  const body = !running || !empty;
  const { copied, copy } = useCopy(output || command);
  return (
    <div className="hx-tool-body">
      <div className="hx-term" data-body={body || undefined}>
        <div className="hx-term-head">
          <div className="hx-term-prompt">
            <StateDot state={running ? "ongoing" : failed ? "error" : "done"} className="hx-term-state" />
            <span className="hx-term-cwd">{cwd ? promptLabel(cwd) : "$"}</span>
            <span className="hx-term-command">{command}</span>
          </div>
          {failed && code != null && <span className="hx-term-status">退出码 {code}</span>}
          <button type="button" className="hx-term-copy" onClick={copy}>
            {copied ? "已复制" : "复制"}
          </button>
        </div>
        {body && (
          <div className="hx-term-out">
            {empty ? (
              <div className="hx-term-line text-[var(--hx-agent-label-tertiary)]">无输出</div>
            ) : (
              lines.map((l, i) => (
                <div key={i} className="hx-term-line">
                  {l}
                </div>
              ))
            )}
          </div>
        )}
      </div>
      <InspectButton call={call} />
    </div>
  );
}

const STATUS_LABEL: Record<string, string> = { completed: "已完成", in_progress: "进行中", pending: "待处理", cancelled: "已取消" };

/** Previous to-do list of each to-do call in a turn, keyed by call id; null for the first list */
export const TodoBaselineContext = React.createContext<ReadonlyMap<string, readonly TodoItem[] | null>>(new Map());

export interface TodoDiff {
  caption: string;
  summary: string;
  items: { item: TodoItem; change?: "added" | "removed" | "updated"; previous?: string }[];
  unchanged: TodoItem[];
}

/** The to-do list against the previous one: added, status changes and removals; the rest folds under "N 项未变化" */
export function todoDiff(current: readonly TodoItem[], previous: readonly TodoItem[] | null): TodoDiff {
  const before = new Map((previous ?? []).map((t) => [t.content, t]));
  const items: TodoDiff["items"] = [];
  const unchanged: TodoItem[] = [];
  let added = 0;
  let updated = 0;
  for (const item of current) {
    const prev = before.get(item.content);
    before.delete(item.content);
    if (!prev) {
      added++;
      items.push({ item, change: "added" });
    } else if (prev.status !== item.status) {
      updated++;
      items.push({ item, change: "updated", previous: STATUS_LABEL[prev.status] });
    } else unchanged.push(item);
  }
  for (const item of before.values()) items.push({ item, change: "removed" });
  const summary = [added ? `新增 ${added}` : "", updated ? `更新 ${updated}` : "", before.size ? `移除 ${before.size}` : ""].filter(Boolean).join(" · ");
  return { caption: previous === null ? "首次记录" : "与上次清单相比", summary: summary || "清单没有变化", items, unchanged };
}

function StatusMark({ status, change }: { status: string; change?: string }) {
  if (change === "added") return <>+</>;
  if (change === "removed") return <>−</>;
  if (status === "completed") return <DshIcon glyph="check-outline" size={14} />;
  if (status === "in_progress") return <DshIcon glyph="play-outline" size={14} />;
  return <span className="hx-details-pending" />;
}

function DiffItem({ item, change, previous }: TodoDiff["items"][number]) {
  return (
    <li className="hx-details-item" data-change={change}>
      <div className="hx-details-heading">
        <span className="hx-details-mark" aria-hidden="true">
          <StatusMark status={item.status} change={change} />
        </span>
        <span className="hx-details-text">{item.content}</span>
        <span className="hx-details-status">
          {previous && (
            <>
              <span className="hx-details-previous">{previous}</span>
              <span> → </span>
            </>
          )}
          <span>{STATUS_LABEL[item.status] ?? item.status}</span>
        </span>
      </div>
    </li>
  );
}

/** The to-do card of an expanded "更新任务清单" row */
export function TodoDiffBody({ call }: { call: ToolCallData }) {
  const baselines = React.useContext(TodoBaselineContext);
  const diff = todoDiff(todosOf(call), baselines.get(call.id) ?? null);
  return (
    <div className="hx-tool-body" data-details="">
      <div className="hx-details">
        <div className="hx-details-caption">{diff.caption}</div>
        <ul className="hx-details-list">
          {diff.items.map((d, i) => (
            <DiffItem key={i} {...d} />
          ))}
        </ul>
        {diff.unchanged.length > 0 && (
          <details className="hx-details-unchanged">
            <summary>
              <DshIcon glyph="chevron-right-outline" />
              {diff.unchanged.length} 项未变化
            </summary>
            <ul className="hx-details-list">
              {diff.unchanged.map((item, i) => (
                <DiffItem key={i} item={item} />
              ))}
            </ul>
          </details>
        )}
      </div>
      <InspectButton call={call} />
    </div>
  );
}

/** "新增 3", "更新 2": what a to-do call changed against the previous list */
export function TodoDiffSummary({ call }: { call: ToolCallData }) {
  const baselines = React.useContext(TodoBaselineContext);
  const todos = todosOf(call);
  return todos.length ? <>{todoDiff(todos, baselines.get(call.id) ?? null).summary}</> : null;
}

/** Sizes the content a file call writes: "1KB" */
export function contentSize(call: ToolCallData): string | null {
  const keys = ["content", "old_string", "new_string"].filter((k) => typeof call.args?.[k] === "string");
  if (!keys.length) return null;
  const chars = keys.reduce((n, k) => n + (call.args![k] as string).length, 0);
  return `${Math.max(1, Math.ceil(chars / 1024))}KB`;
}

export const pathOf = (call: ToolCallData) => str(call.args, ...PATH_KEYS);
