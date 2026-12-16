"use client";
/**
 * Messages in the DSH 0.3 conversation layout: the user bubble with its clock and copy, the assistant turn (process header, process rows and groups, reply, changed files, actions) and MessageList.
 * A closed turn opens with "已完成，用时 30秒", which folds the turn's process; replies, pinned calls and errors stay visible. While the turn runs its rows stay flat and "深度求索中" closes it.
 * Multi-agent: with agents in AgentProvider, MessageList renders the main thread only; sub-agent messages live in the orchestra block and agent threads.
 * Copy, retry, edit, feedback and share are callbacks; components never touch data.
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { AgentParts, Notice } from "./agent-parts";
import { ChangedFiles } from "./changed-files";
import { TurnUsage } from "./meter";
import { threadMessages } from "./model/agents";
import { changedFiles } from "./model/process";
import type { AgentMessage, AgentPart } from "./model/types";
import { textOfParts } from "./model/text";
import { turnChrome } from "./model/follow";
import { useAgentSession } from "./orchestra/session-context";
import { DshIcon, type DshGlyph } from "./parts/dsh-icons";
import { RunningStatus, TurnHeader } from "./turn";
import { useAgentUI, type ActivityMode } from "./tool/context";

const pad2 = (n: number) => String(n).padStart(2, "0");

/** "HH:mm" today, "M月D日 HH:mm" this year, "Y年M月D日 HH:mm" before */
export function messageClock(at: number, now = Date.now()): string {
  const d = new Date(at);
  const n = new Date(now);
  const clock = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  if (d.toDateString() === n.toDateString()) return clock;
  const md = `${d.getMonth() + 1}月${d.getDate()}日`;
  return `${d.getFullYear() === n.getFullYear() ? md : `${d.getFullYear()}年${md}`} ${clock}`;
}

/** One 28px icon action of the message actions row */
export function ActionButton({ glyph, label, onClick, pressed }: { glyph: DshGlyph; label: string; onClick?: () => void; pressed?: boolean }) {
  return (
    <button type="button" className="hx-action" aria-label={label} title={label} aria-pressed={pressed} onClick={onClick}>
      <DshIcon glyph={glyph} />
    </button>
  );
}

function CopyAction({ text }: { text: string }) {
  const [copied, setCopied] = React.useState(false);
  React.useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(t);
  }, [copied]);
  return <ActionButton glyph={copied ? "check-outline" : "copy-outline"} label={copied ? "已复制" : "复制"} onClick={() => navigator.clipboard?.writeText(text).then(() => setCopied(true), () => {})} />;
}

/* ---------------- 用户 ---------------- */

export interface UserMessageProps {
  message: AgentMessage;
  onEdit?: (message: AgentMessage) => void;
  /** Extra buttons after copy and edit (ActionButton fits); or (message) => node, kept stable while streaming */
  actions?: React.ReactNode | ((message: AgentMessage) => React.ReactNode);
  className?: string;
}

export const UserMessage = React.memo(function UserMessage({ message, onEdit, actions, className }: UserMessageProps) {
  const text = textOfParts(message.parts);
  const files = message.parts.filter((p): p is Extract<AgentPart, { type: "file" }> => p.type === "file");
  return (
    <div data-slot="user-message" className={cn("hx-user", className)}>
      <div className="hx-user-stack">
        {files.length > 0 && (
          <div className="flex flex-wrap justify-end gap-1.5">
            {files.map((f) =>
              f.mediaType?.startsWith("image/") && f.url ? (
                <img key={f.id} src={f.url} alt={f.name} className="size-20 rounded-lg border object-cover" />
              ) : (
                <span key={f.id} className="rounded-md border bg-muted/50 px-2 py-1 text-xs">{f.name}</span>
              ),
            )}
          </div>
        )}
        {text && <div className="hx-bubble">{text}</div>}
      </div>
      <div className="hx-actions" data-clock="start">
        {message.createdAt != null && <span className="hx-actions-time-start">{messageClock(message.createdAt)}</span>}
        <CopyAction text={text} />
        {onEdit && <ActionButton glyph="edit-outline" label="编辑" onClick={() => onEdit(message)} />}
        {typeof actions === "function" ? actions(message) : actions}
      </div>
    </div>
  );
});

/* ---------------- 助手 ---------------- */

export type MessageFeedback = "like" | "dislike";

export interface AssistantMessageProps {
  message: AgentMessage;
  mode?: ActivityMode;
  onRetry?: (message: AgentMessage) => void;
  /** 👍 / 👎; the buttons show when given */
  onFeedback?: (message: AgentMessage, value: MessageFeedback | null) => void;
  /** Branch into a new conversation from this turn (DSH "在新对话中分支"); the button shows when given */
  onBranch?: (message: AgentMessage) => void;
  /** Share; the button shows when given */
  onShare?: (message: AgentMessage) => void;
  /** Extra buttons in the actions row */
  actions?: React.ReactNode;
  /** Usage pill and clock (default true) */
  showMeta?: boolean;
  /** A closed turn starts with its process folded (MessageList sets it on earlier turns) */
  defaultFolded?: boolean;
  /** Kept for callers; the DSH turn always has one header */
  singleTitle?: boolean;
  /** Changed files card at the end of a closed turn (default true) */
  showChanges?: boolean;
  className?: string;
}

/** "本轮运行失败" and the error text */
function TurnError({ detail }: { detail?: string }) {
  return (
    <div data-slot="turn-error" role="alert" className="hx-turn-error">
      <div className="hx-turn-error-head">
        <span className="hx-dot" data-state="error" style={{ width: 10, height: 10 }} aria-hidden="true" />
        本轮运行失败
      </div>
      {detail && <div className="hx-turn-error-detail">{detail}</div>}
    </div>
  );
}

export const AssistantMessage = React.memo(function AssistantMessage({ message, mode, onRetry, onFeedback, onBranch, onShare, actions, showMeta = true, defaultFolded = false, singleTitle = false, showChanges = true, className }: AssistantMessageProps) {
  const streaming = message.status === "streaming";
  const text = textOfParts(message.parts);
  const chrome = turnChrome(message, singleTitle);
  const hasProcess = message.parts.some((p) => p.type === "tool" || p.type === "reasoning" || p.type === "context");
  const header = !streaming && hasProcess;
  const [touched, setTouched] = React.useState<boolean | null>(null);
  const open = !header || (touched ?? !defaultFolded);
  const [feedback, setFeedback] = React.useState<MessageFeedback | null>(null);
  const files = React.useMemo(() => (streaming || !showChanges ? [] : changedFiles(message.parts)), [streaming, showChanges, message.parts]);
  const status = message.status === "error" ? "error" : message.status === "stopped" ? "stopped" : "done";
  const vote = (v: MessageFeedback) => {
    const next = feedback === v ? null : v;
    setFeedback(next);
    onFeedback?.(message, next);
  };
  return (
    <div data-slot="assistant-message" data-status={message.status} data-folded={!open || undefined} data-live={streaming || undefined} className={cn("hx-turn group/msg", className)}>
      {header && <TurnHeader status={status} startedAt={message.startedAt} endedAt={message.endedAt} open={open} onOpenChange={setTouched} />}
      <AgentParts parts={message.parts} streaming={streaming} mode={mode} messageId={message.id} ownerAgentId={message.agentId} folded={!open} grouped={!streaming} />
      {streaming && <RunningStatus startedAt={message.startedAt} />}
      {chrome.errorNotice && <TurnError detail={message.error} />}
      {chrome.stoppedNotice && !header && <Notice kind="stopped" text="已停止" />}
      {files.length > 0 && <ChangedFiles files={files} />}
      {!streaming && (
        <div data-slot="turn-actions" className="hx-actions" data-clock="end">
          {text && <CopyAction text={text} />}
          {onFeedback && (
            <>
              <ActionButton glyph="like-outline" label="喜欢" pressed={feedback === "like"} onClick={() => vote("like")} />
              <ActionButton glyph="dislike-outline" label="不喜欢" pressed={feedback === "dislike"} onClick={() => vote("dislike")} />
            </>
          )}
          {onBranch && <ActionButton glyph="branch-outline" label="在新对话中分支" onClick={() => onBranch(message)} />}
          {onShare && <ActionButton glyph="share-outline" label="分享" onClick={() => onShare(message)} />}
          {onRetry && <ActionButton glyph="refresh-outline" label="重试" onClick={() => onRetry(message)} />}
          {actions}
          {showMeta && (message.usage || message.endedAt != null) && (
            <span className="hx-actions-end">
              {message.usage && <TurnUsage message={message} variant="dsh" />}
              {message.endedAt != null && <span className="hx-actions-time">{messageClock(message.endedAt)}</span>}
            </span>
          )}
        </div>
      )}
    </div>
  );
});

/* ---------------- 列表 ---------------- */

export interface MessageListProps {
  messages: AgentMessage[];
  mode?: ActivityMode;
  onRetry?: (message: AgentMessage) => void;
  onEdit?: (message: AgentMessage) => void;
  onFeedback?: AssistantMessageProps["onFeedback"];
  onBranch?: AssistantMessageProps["onBranch"];
  onShare?: AssistantMessageProps["onShare"];
  /** Extra buttons on every user message (after copy and edit); return null for none. Keep it stable with useCallback */
  userActions?: (message: AgentMessage) => React.ReactNode;
  /** Kept for callers (see AssistantMessage.singleTitle) */
  singleTitle?: boolean;
  /** Shown for an empty conversation */
  empty?: React.ReactNode;
  className?: string;
}

/**
 * Renders the whole list; far messages skip layout with content-visibility.
 * With agents in AgentProvider only the main thread renders; closed turns before the latest start folded.
 */
export function MessageList({ messages: all, mode, onRetry, onEdit, onFeedback, onBranch, onShare, userActions, singleTitle, empty, className }: MessageListProps) {
  const { agents } = useAgentSession();
  const { display } = useAgentUI();
  const messages = React.useMemo(() => threadMessages(all, agents), [all, agents]);
  if (!messages.length) return <>{empty}</>;
  let lastUser = -1;
  messages.forEach((m, i) => m.role === "user" && (lastUser = i));
  return (
    <div data-slot="message-list" className={cn("group/list flex flex-col gap-3", className)}>
      {messages.map((m, i) => {
        const far = i < messages.length - 6;
        const style = far ? ({ contentVisibility: "auto", containIntrinsicSize: "auto 240px" } as React.CSSProperties) : undefined;
        return (
          <div key={m.id} data-role={m.role} style={style} className="group/item min-w-0">
            {m.role === "user" ? (
              <UserMessage message={m} onEdit={onEdit} actions={userActions} />
            ) : m.role === "system" ? (
              <Notice kind="info" text={textOfParts(m.parts)} />
            ) : (
              <AssistantMessage message={m} mode={mode} onRetry={onRetry} onFeedback={onFeedback} onBranch={onBranch} onShare={onShare} singleTitle={singleTitle} defaultFolded={display?.collapseWhenDone !== false && i < lastUser} />
            )}
          </div>
        );
      })}
    </div>
  );
}
