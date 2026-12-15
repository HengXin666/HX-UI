"use client";

// List view of the workbench: collapsible status groups with sticky headers over 36px issue rows
import * as React from "react";
import { ChevronRight, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { IssueStatusIcon, type IssueStatus } from "./status-icon";
import { IssuePriorityIcon, ISSUE_PRIORITY_LABEL, type IssuePriority } from "./priority-icon";

/** Scroll area of the list: rows inset 8px from the canvas, groups stacked 4px apart */
export function IssueList({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="issue-list" className={cn("min-h-0 flex-1 overflow-y-auto p-2 pt-0", className)} {...props} />;
}

export interface IssueGroupProps extends Omit<React.ComponentProps<"section">, "title"> {
  /** Group name ("In Progress") */
  title: React.ReactNode;
  /** Glyph before the title; a status group passes IssueStatusIcon */
  icon?: React.ReactNode;
  count?: number;
  /** Called by the hover-only "+" in the header; omit to drop the button */
  onAdd?: () => void;
  addLabel?: string;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Shown in place of rows when the group has none */
  empty?: React.ReactNode;
}

/** A titled group of rows: a 40px header on muted that sticks to the top of the list while its rows scroll under it */
export function IssueGroup({ title, icon, count, onAdd, addLabel = "New issue", defaultOpen = true, open: openProp, onOpenChange, empty, className, children, ...props }: IssueGroupProps) {
  const [inner, setInner] = React.useState(defaultOpen);
  const open = openProp ?? inner;
  const toggle = () => {
    setInner(!open);
    onOpenChange?.(!open);
  };
  const id = React.useId();
  const hasRows = React.Children.count(children) > 0;
  return (
    <section data-slot="issue-group" data-state={open ? "open" : "closed"} className={cn("[&+&]:mt-1", className)} {...props}>
      <div className="sticky top-0 z-[var(--wb-z-sticky)] bg-wb-canvas">
        <div className="group/header flex h-10 items-center rounded-[var(--wb-radius-lg)] bg-muted transition-colors duration-[var(--wb-dur-fast)] hover:bg-accent">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={id}
            onClick={toggle}
            className="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-[var(--wb-radius-lg)] pr-2 pl-4 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <ChevronRight size={14} aria-hidden="true" className={cn("shrink-0 text-muted-foreground transition-transform duration-[var(--wb-dur-fast)] ease-wb-out motion-reduce:transition-none", open && "rotate-90")} />
            {icon}
            <span className="truncate text-wb-body font-medium">{title}</span>
            {count !== undefined && <span className="shrink-0 text-wb-caption tabular-nums text-muted-foreground">{count}</span>}
          </button>
          {onAdd && (
            <button
              type="button"
              aria-label={addLabel}
              onClick={onAdd}
              className="mr-2 flex size-6 shrink-0 items-center justify-center rounded-[var(--wb-radius-md)] text-muted-foreground opacity-0 outline-none transition-opacity duration-[var(--wb-dur-fast)] group-hover/header:opacity-100 hover:bg-wb-surface-hover hover:text-foreground focus-visible:opacity-100 focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <Plus size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      <div id={id} role="list" hidden={!open} className="pt-1">
        {hasRows ? children : <p className="py-6 text-center text-wb-caption text-muted-foreground">{empty ?? "No issues"}</p>}
      </div>
    </section>
  );
}

export interface IssueRowProps extends Omit<React.ComponentProps<"div">, "title"> {
  /** "NW-33"; sits in a 10ch tabular column so titles line up */
  identifier: string;
  title: React.ReactNode;
  status?: IssueStatus;
  priority?: IssuePriority;
  /** The row's link; the whole row is the hit area, controls inside stay clickable above it */
  href?: string;
  onOpen?: (e: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => void;
  selected?: boolean;
  /** Pills after the title (PropertyChip); hidden below 768px */
  chips?: React.ReactNode;
  /** Right-hand cells: IssueRowCell for project, dates, then the assignee */
  trailing?: React.ReactNode;
  /** Extra glyph between status and title, such as an agent-working dot */
  marker?: React.ReactNode;
}

/** One 36px issue row: priority, identifier, status, title with its chips, then fixed-width trailing cells; hover and selection paint the surface roles */
export function IssueRow({ identifier, title, status, priority, href, onOpen, selected, chips, trailing, marker, className, ...props }: IssueRowProps) {
  const hit = "flex min-w-0 flex-1 items-center gap-1.5 text-left outline-none after:absolute after:inset-0 after:rounded-[var(--wb-radius-md)] focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50";
  const label = (
    <>
      <span className="truncate">{title}</span>
      {chips && <span className="ml-1.5 hidden shrink-0 items-center gap-1 overflow-hidden md:inline-flex">{chips}</span>}
    </>
  );
  return (
    <div
      role="listitem"
      data-slot="issue-row"
      data-selected={selected || undefined}
      className={cn(
        "group/row relative isolate flex h-9 items-center gap-2 rounded-[var(--wb-radius-md)] px-4 text-wb-body transition-colors duration-[var(--wb-dur-fast)] ease-wb-out motion-reduce:transition-none hover:bg-wb-surface-hover data-[selected]:bg-wb-surface-selected data-[selected]:text-wb-surface-selected-foreground",
        className,
      )}
      {...props}
    >
      {priority && (
        <span title={ISSUE_PRIORITY_LABEL[priority]} className="flex w-[22px] shrink-0 items-center justify-center">
          <IssuePriorityIcon priority={priority} />
        </span>
      )}
      <span className="min-w-[10ch] shrink-0 whitespace-nowrap text-wb-caption tabular-nums text-muted-foreground">{identifier}</span>
      {status && (
        <span className="flex w-[22px] shrink-0 items-center justify-center">
          <IssueStatusIcon status={status} />
        </span>
      )}
      {marker}
      {href ? (
        <a href={href} onClick={onOpen} className={hit}>{label}</a>
      ) : onOpen ? (
        <button type="button" onClick={onOpen} className={hit}>{label}</button>
      ) : (
        <span className="flex min-w-0 flex-1 items-center gap-1.5">{label}</span>
      )}
      {trailing && <div data-slot="issue-row-trailing" className="relative z-10 flex shrink-0 items-center gap-1.5">{trailing}</div>}
    </div>
  );
}

export interface IssueRowCellProps extends React.ComponentProps<"span"> {
  /** Fixed width keeps the column aligned across rows: 136 project, 78 dates, 26 assignee */
  width?: number;
  /** Hide below this breakpoint so narrow canvases keep the title */
  hideBelow?: "md" | "lg";
}

/** A trailing cell of IssueRow: caption type, tabular figures, right-aligned in a fixed width */
export function IssueRowCell({ width, hideBelow, className, style, ...props }: IssueRowCellProps) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-end gap-1 px-1.5 text-wb-caption whitespace-nowrap tabular-nums text-muted-foreground [&>span]:truncate",
        hideBelow === "md" && "max-md:hidden",
        hideBelow === "lg" && "max-lg:hidden",
        className,
      )}
      style={{ width, ...style }}
      {...props}
    />
  );
}
