"use client";

// Board view of the workbench: a horizontal run of status columns holding issue cards
import * as React from "react";
import { cn } from "@/lib/utils";
import { IssuePriorityIcon, ISSUE_PRIORITY_LABEL, type IssuePriority } from "./priority-icon";

/** The scrolling strip of columns; columns keep a fixed basis, the strip scrolls sideways */
export function Board({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="board" className={cn("flex min-h-0 flex-1 gap-3 overflow-x-auto p-2 pt-0", className)} {...props} />;
}

export interface BoardColumnProps extends Omit<React.ComponentProps<"section">, "title"> {
  title: React.ReactNode;
  /** Glyph before the title; a status column passes IssueStatusIcon */
  icon?: React.ReactNode;
  count?: number;
  /** Header buttons at the right ("+", "...") */
  actions?: React.ReactNode;
  /** Column width in px; 280 by default */
  width?: number;
  /** Shown in place of cards when the column has none */
  empty?: React.ReactNode;
}

/** One status column: a header with icon, title and a count pill, over a scrolling stack of cards on a 40% muted ground */
export function BoardColumn({ title, icon, count, actions, width = 280, empty, className, style, children, ...props }: BoardColumnProps) {
  const hasCards = React.Children.count(children) > 0;
  return (
    <section
      data-slot="board-column"
      className={cn("flex min-h-0 shrink-0 flex-col rounded-[var(--wb-radius-xl)] bg-muted/40 p-2", className)}
      style={{ width, ...style }}
      {...props}
    >
      <header className="mb-2 flex items-center justify-between gap-2 px-1.5">
        <div className="flex min-w-0 items-center gap-2">
          {icon}
          <h3 className="truncate text-wb-body font-medium">{title}</h3>
          {count !== undefined && <span className="shrink-0 rounded-full bg-background px-1.5 py-0.5 text-wb-micro font-medium tabular-nums text-muted-foreground">{count}</span>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-0.5">{actions}</div>}
      </header>
      <div role="list" className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-1">
        {hasCards ? children : <p className="py-8 text-center text-wb-caption text-muted-foreground">{empty ?? "No issues"}</p>}
      </div>
    </section>
  );
}

export interface BoardCardProps extends Omit<React.ComponentProps<"article">, "title"> {
  identifier: string;
  title: React.ReactNode;
  priority?: IssuePriority;
  /** One muted line under the title */
  description?: React.ReactNode;
  /** PropertyChip pills under the title */
  chips?: React.ReactNode;
  /** Bottom-left, usually ActorAvatar with the assignee's name */
  assignee?: React.ReactNode;
  /** Bottom-right, dates or counts in caption type */
  meta?: React.ReactNode;
  /** Top-right of the first line, such as an agent-working indicator */
  badge?: React.ReactNode;
  href?: string;
  onOpen?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  selected?: boolean;
}

/** An issue card: identifier and priority, a two-line title, chips, then assignee and meta; 0.5px surface border with the surface shadow */
export function BoardCard({ identifier, title, priority, description, chips, assignee, meta, badge, href, onOpen, selected, className, ...props }: BoardCardProps) {
  return (
    <article
      role="listitem"
      data-slot="board-card"
      data-selected={selected || undefined}
      className={cn(
        "group/card relative rounded-[var(--wb-radius-lg)] border-[0.5px] border-wb-surface-border bg-wb-surface px-2.5 py-3 text-wb-surface-foreground shadow-wb-surface transition-colors duration-[var(--wb-dur-fast)] hover:border-foreground/15 hover:bg-wb-surface-hover data-[selected]:ring-2 data-[selected]:ring-brand/50",
        className,
      )}
      {...props}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          {priority && (
            <span title={ISSUE_PRIORITY_LABEL[priority]} className="inline-flex size-5 shrink-0 items-center justify-center">
              <IssuePriorityIcon priority={priority} />
            </span>
          )}
          <span className="truncate text-wb-caption tabular-nums text-muted-foreground">{identifier}</span>
        </div>
        {badge}
      </div>
      <p className="mt-1 line-clamp-2 text-wb-body font-medium leading-snug">
        {href ? (
          <a href={href} onClick={onOpen} className="outline-none after:absolute after:inset-0 after:rounded-[var(--wb-radius-lg)] focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50">
            {title}
          </a>
        ) : (
          title
        )}
      </p>
      {description && <p className="mt-1 line-clamp-1 text-wb-caption text-muted-foreground">{description}</p>}
      {chips && <div className="mt-1.5 flex flex-wrap items-center gap-1.5">{chips}</div>}
      {(assignee || meta) && (
        <div className="mt-2 flex items-center justify-between gap-2">
          <div className="relative z-10 flex min-w-0 flex-1 items-center gap-1.5 text-wb-caption [&>:last-child]:truncate">{assignee}</div>
          {meta && <div className="relative z-10 ml-auto flex shrink-0 items-center gap-2 text-wb-caption tabular-nums text-muted-foreground">{meta}</div>}
        </div>
      )}
    </article>
  );
}
