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
import { messageClock } from "./model/clock";
import { changedFiles } from "./model/process";
import type { AgentMessage, AgentPart } from "./model/types";
import { textOfParts } from "./model/text";
import { turnChrome } from "./model/follow";
import { useAgentSession } from "./orchestra/session-context";
import { DshIcon, type DshGlyph } from "./parts/dsh-icons";
import { RunningStatus, TurnHeader } from "./turn";
import { useAgentUI, type ActivityMode } from "./tool/context";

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
  /** Bubble color: neutral (default) or brand (ChatGPT's blue tint) */
  tone?: "neutral" | "brand";
  /** Actions row size: sm (default, 28px) or md (32px buttons, 18px icons) */
  actionSize?: "sm" | "md";
  /** Edit in place: the bubble becomes an editor with cancel / send */
  editing?: boolean;
  onEditSubmit?: (text: string) => void;
  onEditCancel?: () => void;
  className?: string;
}

/** In-place editor of a user message: grows with the text, Enter sends, Shift+Enter breaks the line, Esc cancels */
function UserMessageEditor({ initial, onSubmit, onCancel }: { initial: string; onSubmit?: (text: string) => void; onCancel?: () => void }) {
  const [text, setText] = React.useState(initial);
  const ref = React.useRef<HTMLTextAreaElement>(null);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 320)}px`;
  }, [text]);
  React.useEffect(() => {
    const el = ref.current;
    el?.focus();
    el?.setSelectionRange(el.value.length, el.value.length);
  }, []);
  const send = () => text.trim() && onSubmit?.(text.trim());
  return (
    <div data-slot="user-message-editor" className="w-full rounded-3xl bg-secondary px-3 py-3 text-secondary-foreground">
      <textarea
        ref={ref}
        value={text}
        rows={1}
        aria-label="编辑消息"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || e.keyCode === 229) return;
          if (e.key === "Escape") return (e.preventDefault(), onCancel?.());
          if (e.key === "Enter" && !e.shiftKey) return (e.preventDefault(), send());
        }}
        className="block w-full resize-none bg-transparent px-2 text-[15px] leading-7 outline-none scrollbar-thin"
      />
      <div className="mt-2 flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="h-9 rounded-full bg-background px-3.5 text-sm font-medium text-foreground transition-colors duration-150 hover:bg-background/70">
          取消
        </button>
        <button type="button" onClick={send} disabled={!text.trim()} className="h-9 rounded-full bg-foreground px-3.5 text-sm font-medium text-background transition-opacity duration-150 hover:opacity-80 disabled:opacity-40">
          发送
        </button>
      </div>
    </div>
  );
}

const ACTIONS_MD = "[&_.hx-action]:size-8 [&_.hx-action]:rounded-lg [&_.hx-action_svg]:size-[18px]";

export const UserMessage = React.memo(function UserMessage({ message, onEdit, actions, tone = "neutral", actionSize = "sm", editing, onEditSubmit, onEditCancel, className }: UserMessageProps) {
  const text = textOfParts(message.parts);
  const files = message.parts.filter((p): p is Extract<AgentPart, { type: "file" }> => p.type === "file");
  return (
    <div data-slot="user-message" data-tone={tone} className={cn("hx-user", className)}>
      <div className={cn("hx-user-stack", editing && "w-full max-w-full")}>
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
        {editing ? (
          <UserMessageEditor initial={text} onSubmit={onEditSubmit} onCancel={onEditCancel} />
        ) : (
          text && <div className={cn("hx-bubble", tone === "brand" && "bg-brand-soft text-brand")}>{text}</div>
        )}
      </div>
      {!editing && <div className={cn("hx-actions", actionSize === "md" && ACTIONS_MD)} data-clock="start">
        {message.createdAt != null && <span className="hx-actions-time-start">{messageClock(message.createdAt)}</span>}
        <CopyAction text={text} />
        {onEdit && <ActionButton glyph="edit-outline" label="编辑" onClick={() => onEdit(message)} />}
        {typeof actions === "function" ? actions(message) : actions}
      </div>}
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
  /** Actions row size: sm (default, 28px) or md (32px buttons, 18px icons) */
  actionSize?: "sm" | "md";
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

export const AssistantMessage = React.memo(function AssistantMessage({ message, mode, onRetry, onFeedback, onBranch, onShare, actions, showMeta = true, defaultFolded = false, singleTitle = false, showChanges = true, actionSize = "sm", className }: AssistantMessageProps) {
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
        <div data-slot="turn-actions" className={cn("hx-actions", actionSize === "md" && ACTIONS_MD)} data-clock="end">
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
