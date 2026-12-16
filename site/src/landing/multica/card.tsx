// Board card of an issue
import { cn } from "@/lib/utils";
import { ActorAvatar, PriorityIcon } from "./icons";
import { actorName, ago, PRIORITY_LABEL } from "./meta";
import { Chip } from "./page-kit";
import type { Display } from "./issues-model";
import type { Issue, Workspace } from "./types";

function Progress({ done, total }: { done: number; total: number }) {
  const r = 5;
  const c = 2 * Math.PI * r;
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
      <svg viewBox="0 0 14 14" className="size-3.5" aria-hidden>
        <circle cx="7" cy="7" r={r} fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
        <circle cx="7" cy="7" r={r} fill="none" stroke="var(--mz-success)" strokeWidth="1.5" strokeDasharray={`${(done / total) * c} ${c}`} transform="rotate(-90 7 7)" />
      </svg>
      {done}/{total}
    </span>
  );
}

export function IssueCard({ w, issue, d, ghost }: { w: Workspace; issue: Issue; d: Display; ghost?: boolean }) {
  const project = w.projects.find((p) => p.id === issue.projectId);
  const subs = w.issues.filter((i) => i.parentId === issue.id);
  const done = subs.filter((i) => i.status === "done").length;
  const labels = w.labels.filter((l) => issue.labelIds.includes(l.id));
  const showPriority = d.props.priority && issue.priority !== "none";
  const footer = (d.props.assignee && issue.assignee) || (d.props.progress && subs.length > 0);
  return (
    <div
      className={cn(
        "rounded-lg border-[0.5px] border-(--mz-surface-border) bg-card px-2.5 py-3 shadow-(--mz-surface-shadow) transition-colors group-hover/card:border-foreground/15 group-hover/card:bg-(--mz-hover)",
        ghost && "rotate-[1.5deg] border-foreground/15 shadow-(--mz-menu-shadow)",
      )}
    >
      <div className="flex items-center gap-1.5">
        {showPriority && (
          <span className="inline-flex size-5 shrink-0 items-center justify-center" title={PRIORITY_LABEL[issue.priority]}>
            <PriorityIcon priority={issue.priority} />
          </span>
        )}
        <p className={cn("truncate text-xs text-muted-foreground tabular-nums", !showPriority && "leading-5")}>{issue.id}</p>
      </div>
      <p className="mt-1 line-clamp-2 text-sm leading-snug font-medium">{issue.title}</p>
      {d.props.description && issue.description && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{issue.description.replace(/\*\*/g, "")}</p>}
      {((d.props.project && project) || (d.props.labels && labels.length > 0) || (d.props.due && issue.due)) && (
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {d.props.project && project && (
            <Chip>
              <span className="inline-flex size-3.5 shrink-0 items-center justify-center text-xs leading-none">{project.icon}</span>
              <span className="truncate">{project.name}</span>
            </Chip>
          )}
          {d.props.labels &&
            labels.map((l) => (
              <Chip key={l.id}>
                <span className="size-2 rounded-full" style={{ background: l.color }} />
                {l.name}
              </Chip>
            ))}
          {d.props.due && issue.due && <Chip>{issue.due}</Chip>}
        </div>
      )}
      {footer && (
        <div className="mt-2 flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-1.5 text-[13px]">
            {d.props.assignee && issue.assignee && (
              <>
                <ActorAvatar w={w} actor={issue.assignee} size={18} />
                <span className="truncate">{actorName(w, issue.assignee)}</span>
              </>
            )}
          </div>
          {d.props.progress && subs.length > 0 ? <Progress done={done} total={subs.length} /> : <span className="shrink-0 text-xs text-muted-foreground">更新于 {ago(issue.updatedAt)}</span>}
        </div>
      )}
    </div>
  );
}
