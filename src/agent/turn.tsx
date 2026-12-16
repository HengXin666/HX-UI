"use client";
/**
 * Turn chrome of the DSH 0.3 conversation: the process header of a closed turn, process groups with verb titles, context injection rows and the running status.
 * Ported from @deepseek-ai/dsh-client-ui-chat (TurnProcessNodeView, ChatGroupSeat, ContextInjectionRow, RunningStatus); Copyright (c) DeepSeek, MIT License
 */
import * as React from "react";
import type { AgentPart } from "./model/types";
import { liveProcessTitle, processLead, processTitle, summarizeProcess, type ProcessActivity } from "./model/process";
import { Disclosure } from "./parts/disclosure";
import { DshIcon, type DshGlyph } from "./parts/dsh-icons";
import { TextShimmer } from "./parts/text-shimmer";

/** "30秒", "1分5秒", "1小时2分3秒" as number and unit pieces */
export function runDuration(ms: number): { text: string; numeric: boolean }[] {
  const total = Math.max(0, Math.floor(ms / 1000));
  const parts: { text: string; numeric: boolean }[] = [];
  const h = Math.floor(total / 3600);
  if (h > 0) parts.push({ text: String(h), numeric: true }, { text: "小时", numeric: false });
  if (total >= 60) parts.push({ text: String(Math.floor(total / 60) % 60), numeric: true }, { text: "分", numeric: false });
  parts.push({ text: String(total % 60), numeric: true }, { text: "秒", numeric: false });
  return parts;
}

export interface TurnHeaderProps {
  /** How the turn ended */
  status: "done" | "error" | "stopped";
  startedAt?: number;
  endedAt?: number;
  open: boolean;
  /** Without process to hide the header takes no clicks */
  foldable?: boolean;
  onOpenChange: (open: boolean) => void;
}

/** "已完成，用时 30秒 ⌃" above a closed turn; folds the turn's process */
export function TurnHeader({ status, startedAt, endedAt, open, foldable = true, onOpenChange }: TurnHeaderProps) {
  const ms = startedAt != null && endedAt != null ? Math.max(1000, endedAt - startedAt) : undefined;
  const duration = status === "done" && ms != null ? runDuration(ms) : undefined;
  const label = status === "stopped" ? "已停止" : status === "error" ? "处理失败" : duration ? "已完成，用时 " : "已完成";
  return (
    <button type="button" data-slot="turn-header" className="hx-turn-header" disabled={!foldable} aria-expanded={foldable ? open : undefined} onClick={() => onOpenChange(!open)}>
      <span className="hx-turn-header-label">
        {label}
        {duration?.map((p, i) => (
          <span key={i} className={p.numeric ? "hx-turn-header-num" : undefined}>
            {p.text}
          </span>
        ))}
      </span>
      {foldable && <DshIcon glyph="chevron-down-outline" />}
    </button>
  );
}

const GROUP_GLYPH: Record<ProcessActivity | "thinking", [DshGlyph, number?]> = {
  thinking: ["think-outline"],
  read: ["browse-outline", 14],
  readImage: ["browse-outline", 14],
  search: ["search-outline", 14],
  edit: ["edit-outline", 14],
  write: ["edit-outline", 14],
  commands: ["api-outline"],
  code: ["code-outline", 14],
  webSearch: ["globe-outline"],
  webFetch: ["browse-outline", 14],
  subagents: ["agents-outline", 14],
  plan: ["plan-outline"],
  questions: ["question-outline"],
  tools: ["sparkle", 14],
  context: ["context-injection-outline", 14],
};

/** Shortest time a live group title stays before the next one replaces it */
const TITLE_MIN_MS = 150;

function useSteadyTitle(title: string, live: boolean): string {
  const [shown, setShown] = React.useState(title);
  const at = React.useRef(0);
  React.useEffect(() => {
    if (!live || title === shown) return;
    const wait = TITLE_MIN_MS - (Date.now() - at.current);
    const commit = () => {
      at.current = Date.now();
      setShown(title);
    };
    if (wait <= 0) return commit();
    const t = setTimeout(commit, wait);
    return () => clearTimeout(t);
  }, [title, live, shown]);
  return live ? shown : title;
}

export interface ProcessGroupProps {
  parts: readonly AgentPart[];
  /** Group still receiving rows: live title and shimmer */
  live?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}

/** A run of process rows behind one header: "已读取文件，执行了命令，运行了代码等" */
export function ProcessGroup({ parts, live = false, open, defaultOpen, onOpenChange, children }: ProcessGroupProps) {
  const summary = React.useMemo(() => summarizeProcess(parts), [parts]);
  const title = useSteadyTitle(live ? liveProcessTitle(summary) : processTitle(summary), live);
  const [glyph, size] = GROUP_GLYPH[processLead(summary)];
  const [inner, setInner] = React.useState(defaultOpen ?? false);
  const isOpen = open ?? inner;
  const body = React.useRef<HTMLDivElement>(null);
  const toggle = (v: boolean) => {
    if (v && body.current === null) requestAnimationFrame(() => body.current && live && (body.current.scrollTop = body.current.scrollHeight));
    if (open === undefined) setInner(v);
    onOpenChange?.(v);
  };
  return (
    <Disclosure data-slot="process-group" size="group" flush icon={<DshIcon glyph={glyph} size={size} />} title={title} running={live} open={isOpen} onOpenChange={toggle}>
      <div ref={body} className="hx-flow-scroll scrollbar-thin">
        <div className="flex flex-col gap-1">{children}</div>
      </div>
    </Disclosure>
  );
}

/** "上下文注入 · runtime-context"; opens to the injected text when there is one */
export function ContextRow({ label, text }: { label: string; text?: string }) {
  return (
    <Disclosure data-slot="context" icon={<DshIcon glyph="context-injection-outline" size={14} />} title="上下文注入" summary={label} expandable={!!text}>
      {text ? <div className="hx-io-text whitespace-pre-wrap text-[12px] leading-5">{text}</div> : null}
    </Disclosure>
  );
}

const WHALE = "M8.844 13.742C8.967 12.328 8.45 10.4 8.45 9.65C8.45 8.94 8.88 8.43 9.6 8.43C11.285 8.43 12.106 8.281 12.685 8.104C13.71 7.791 14.585 6.768 15.055 5.945C15.137 5.803 14.99 5.641 14.829 5.671C13.829 5.86 12.828 5.376 11.827 4.978C10.659 4.514 9.491 4.707 8.935 4.876C8.805 4.915 8.658 4.819 8.636 4.686C8.468 3.643 7.405 2.615 5.498 2.238C4.54 2.048 3.748 1.574 3.347 1.202C3.252 1.113 3.088 1.125 3.03 1.242C2.628 2.059 2.168 3.82 5.248 6.115C5.82 6.494 6.31 6.785 6.574 7.637C6.72 8.104 6.157 9.168 6.061 9.368C5.157 11.27 5.089 12.19 4.926 13.742";

/** "深度求索中，用时 8秒 ···" at the end of a running turn */
export function RunningStatus({ startedAt, label }: { startedAt?: number; label?: string }) {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    if (startedAt == null) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [startedAt]);
  const text = label ?? (startedAt == null ? "深度求索中" : `深度求索中，用时 ${runDuration(Math.max(1000, now - startedAt)).map((p) => p.text).join("")} ···`);
  return (
    <div data-slot="running-status" className="hx-running">
      <span role="status" aria-live="polite" className="sr-only">
        深度求索中
      </span>
      <span className="hx-running-content">
        <span className="hx-running-icon" aria-hidden="true">
          <svg width="100%" height="100%" viewBox="0 0 16 16" fill="none">
            <path d={WHALE} stroke="currentColor" strokeWidth={1} />
          </svg>
        </span>
        <TextShimmer active className="hx-running-text">
          {text}
        </TextShimmer>
      </span>
    </div>
  );
}
