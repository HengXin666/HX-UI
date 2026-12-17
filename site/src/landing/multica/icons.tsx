// Status, priority and actor marks of the landing page, drawn for this page
import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import type { ActorRef, PriorityId, StatusId, Workspace } from "./types";

const STATUS_COLOR: Record<StatusId, string> = {
  backlog: "text-muted-foreground",
  todo: "text-muted-foreground",
  in_progress: "text-(--mz-warning)",
  in_review: "text-(--mz-success)",
  blocked: "text-destructive",
  done: "text-(--mz-info)",
  cancelled: "text-muted-foreground",
};

export function StatusIcon({ status, className }: { status: StatusId; className?: string }) {
  const c = cn("size-3.5 shrink-0", STATUS_COLOR[status], className);
  const ring = <circle cx="7" cy="7" r="5.75" fill="none" stroke="currentColor" strokeWidth="1.5" />;
  switch (status) {
    case "backlog":
      return (
        <svg viewBox="0 0 14 14" className={c} aria-hidden>
          <circle cx="7" cy="7" r="5.75" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="1.4 1.6" />
        </svg>
      );
    case "todo":
      return <svg viewBox="0 0 14 14" className={c} aria-hidden>{ring}</svg>;
    case "in_progress":
      return (
        <svg viewBox="0 0 14 14" className={c} aria-hidden>
          {ring}
          <path d="M7 3.5a3.5 3.5 0 0 1 0 7Z" fill="currentColor" />
        </svg>
      );
    case "in_review":
      return (
        <svg viewBox="0 0 14 14" className={c} aria-hidden>
          {ring}
          <path d="M7 3.5a3.5 3.5 0 1 1-3.5 3.5H7Z" fill="currentColor" />
        </svg>
      );
    case "done":
      return (
        <svg viewBox="0 0 14 14" className={c} aria-hidden>
          <circle cx="7" cy="7" r="6.5" fill="currentColor" />
          <path d="m4.4 7.2 1.8 1.8 3.4-3.6" fill="none" stroke="var(--background)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "blocked":
      return (
        <svg viewBox="0 0 14 14" className={c} aria-hidden>
          {ring}
          <path d="m3 3 8 8" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case "cancelled":
      return (
        <svg viewBox="0 0 14 14" className={c} aria-hidden>
          {ring}
          <path d="m5 5 4 4m0-4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
  }
}

const BAR_COLOR: Record<PriorityId, string> = {
  urgent: "text-destructive",
  high: "text-(--mz-priority-high)",
  medium: "text-(--mz-warning)",
  low: "text-(--mz-info)",
  none: "text-muted-foreground",
};
const FILLED: Record<PriorityId, number> = { urgent: 3, high: 3, medium: 2, low: 1, none: 0 };

export function PriorityIcon({ priority, className }: { priority: PriorityId; className?: string }) {
  const c = cn("size-3.5 shrink-0", BAR_COLOR[priority], className);
  if (priority === "urgent")
    return (
      <svg viewBox="0 0 14 14" className={c} aria-hidden>
        <rect x="1" y="1" width="12" height="12" rx="3" fill="currentColor" />
        <path d="M7 3.8v4" stroke="white" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="7" cy="10.2" r="0.95" fill="white" />
      </svg>
    );
  if (priority === "none")
    return (
      <svg viewBox="0 0 14 14" className={c} aria-hidden>
        <path d="M3 7h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  return (
    <svg viewBox="0 0 14 14" className={c} aria-hidden>
      {[0, 1, 2].map((n) => (
        <rect key={n} x={1.5 + n * 4} y={9 - n * 3} width="3" height={3.5 + n * 3} rx="0.75" fill="currentColor" opacity={n < FILLED[priority] ? 1 : 0.25} />
      ))}
    </svg>
  );
}

/** A robot face on the agent's own hue */
export function AgentFace({ hue, size = 20 }: { hue: number; size?: number }) {
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} className="mz-agent-face shrink-0 rounded-full" style={{ "--mz-hue": String(hue) } as CSSProperties} aria-hidden>
      <circle cx="10" cy="10" r="10" className="fill-(--mz-agent-face-bg)" />
      <rect x="4.5" y="6" width="11" height="8.5" rx="3" className="fill-(--mz-agent-face-ink)" />
      <circle cx="8" cy="10.2" r="1.35" className="fill-(--mz-agent-face-eye)" />
      <circle cx="12" cy="10.2" r="1.35" className="fill-(--mz-agent-face-eye)" />
      <path d="M10 3.2V6" className="stroke-(--mz-agent-face-ink)" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="10" cy="3" r="1" className="fill-(--mz-agent-face-ink)" />
    </svg>
  );
}

export function MemberFace({ initials, size = 20 }: { initials: string; size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-muted font-medium text-muted-foreground"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.45) }}
    >
      {initials}
    </span>
  );
}

export function ActorAvatar({ w, actor, size = 20 }: { w: Workspace; actor: ActorRef | null; size?: number }) {
  if (!actor)
    return <span className="inline-block shrink-0 rounded-full border border-dashed border-(--mz-faint)" style={{ width: size - 2, height: size - 2 }} aria-hidden />;
  if (actor.kind === "agent") {
    const g = w.agents.find((x) => x.id === actor.id);
    return <AgentFace hue={g?.hue ?? 250} size={size} />;
  }
  const mem = w.members.find((x) => x.id === actor.id);
  return <MemberFace initials={mem?.initials ?? "?"} size={size} />;
}

/** The page's own six-spoke mark used beside the assistant entry */
export function SparkMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={cn("size-4 shrink-0", className)} aria-hidden>
      <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <path d="M8 1.75v12.5M2.6 4.9l10.8 6.2M2.6 11.1l10.8-6.2" />
      </g>
    </svg>
  );
}
