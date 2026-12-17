"use client";
/**
 * Turn chrome of the conversation, drawn by DeepSeek Harness's own components (src/agent/dsh/chat, ported from @deepseek-ai/dsh-client-ui-chat) through the adapter:
 * the closed turn's process header, process groups, context injection rows and the running status.
 */
import * as React from "react";
import type { AgentPart } from "./model/types";
import { contextNode, processGroupData } from "./dsh/adapter";
import { ChatGroupSeat } from "./dsh/chat/ChatGroupSeat";
import { ContextInjectionRow } from "./dsh/chat/ContextInjectionRow";
import { RunningStatus as DshRunningStatus } from "./dsh/chat/RunningStatus";
import { TurnProcessNodeView } from "./dsh/chat/TurnProcessNodeView";
import { t } from "./dsh/locale";
import type { PresentationPolicy } from "./dsh/types";

/** DSH's Standard work details: live group titles name the running task, settled reasoning keeps its preview */
export const STANDARD_POLICY: PresentationPolicy = { liveProcessDetail: true, settledReasoningPreview: true, programCallsOpen: false };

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

const END_REASON = { done: "completed", error: "error", stopped: "aborted" } as const;

/** "已完成，用时 30秒 ⌃" above a closed turn; folds the turn's process (DSH TurnProcessNodeView) */
export function TurnHeader({ status, startedAt, endedAt, open, foldable = true, onOpenChange }: TurnHeaderProps) {
  const node = React.useMemo(
    () => ({
      data: { turn: 0, messageCount: 0, toolCallCount: 0, subagentCount: 0 },
      location: {
        kind: "turn" as const,
        turn: {
          status: "closed" as const,
          ...(startedAt != null ? { start: { time: startedAt } } : {}),
          ...(endedAt != null ? { end: { time: endedAt, data: { reason: { kind: END_REASON[status] } } } } : status !== "done" ? { end: { time: 0, data: { reason: { kind: END_REASON[status] } } } } : {}),
        },
      },
    }),
    [status, startedAt, endedAt],
  );
  const turnProcess = React.useMemo(() => ({ foldable: true, open, hasContent: foldable, setOpen: onOpenChange }), [open, foldable, onOpenChange]);
  return (
    <div data-slot="turn-header">
      <TurnProcessNodeView node={node} turnProcess={turnProcess} t={t} />
    </div>
  );
}

export interface ProcessGroupProps {
  parts: readonly AgentPart[];
  /** Group still receiving rows: live title and shimmer */
  live?: boolean;
  /** Opens the group at first */
  open?: boolean;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

/** A run of process rows behind one header: "已读取文件，执行了命令，运行了代码等" (DSH ChatGroupSeat) */
export function ProcessGroup({ parts, live = false, open, defaultOpen, children }: ProcessGroupProps) {
  const data = React.useMemo(() => processGroupData(parts, live), [parts, live]);
  return (
    <div data-slot="process-group">
      <ChatGroupSeat data={data} policy={STANDARD_POLICY} t={t} defaultOpen={open ?? defaultOpen ?? false}>
        {children}
      </ChatGroupSeat>
    </div>
  );
}

/** "上下文注入 · runtime-context · <summary>"; opens to the injected text (DSH ContextInjectionRow) */
export function ContextRow({ label, text, summary }: { label: string; text?: string; summary?: string }) {
  const node = React.useMemo(() => contextNode({ type: "context", id: "", label, text, summary }), [label, text, summary]);
  return (
    <div data-slot="context">
      <ContextInjectionRow {...node} t={t} />
    </div>
  );
}

/** "深度求索中，用时 8秒 ···" at the end of a running turn (DSH RunningStatus) */
export function RunningStatus({ startedAt }: { startedAt?: number }) {
  return (
    <div data-slot="running-status">
      <DshRunningStatus startTime={startedAt} paused={false} t={t} />
    </div>
  );
}
