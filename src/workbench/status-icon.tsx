// Issue status glyphs shared by the panel, the board and the pickers
import { cn } from "@/lib/utils";

/** Issue workflow states the workbench draws; the order is the board's column order */
export type IssueStatus = "backlog" | "todo" | "in_progress" | "in_review" | "done" | "blocked" | "cancelled";

export const ISSUE_STATUS_LABEL: Record<IssueStatus, string> = {
  backlog: "Backlog",
  todo: "Todo",
  in_progress: "In Progress",
  in_review: "In Review",
  done: "Done",
  blocked: "Blocked",
  cancelled: "Cancelled",
};

const TONE: Record<IssueStatus, string> = {
  backlog: "text-muted-foreground",
  todo: "text-muted-foreground",
  in_progress: "text-warning",
  in_review: "text-success",
  done: "text-brand",
  blocked: "text-destructive",
  cancelled: "text-muted-foreground",
};

/** Filled part inside the ring: in progress is half, in review three quarters, both drawn from 12 o'clock clockwise */
const PIE: Partial<Record<IssueStatus, string>> = {
  in_progress: "M7 3.6a3.4 3.4 0 0 1 0 6.8Z",
  in_review: "M7 3.6a3.4 3.4 0 1 1-3.4 3.4H7Z",
};

export interface IssueStatusIconProps {
  status: IssueStatus;
  /** Edge in px, 14 in panel rows and board headers */
  size?: number;
  className?: string;
}

/** The status glyph of an issue: ring + fill on a 14 unit grid, tinted by the state's role color */
export function IssueStatusIcon({ status, size = 14, className }: IssueStatusIconProps) {
  const pie = PIE[status];
  return (
    <svg viewBox="0 0 14 14" width={size} height={size} fill="none" aria-hidden="true" className={cn("shrink-0", TONE[status], className)}>
      {status === "done" ? (
        <>
          <circle cx="7" cy="7" r="6.25" fill="currentColor" />
          <path d="m4.4 7.1 1.8 1.8 3.5-3.6" stroke="var(--background)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <circle cx="7" cy="7" r="5.75" stroke="currentColor" strokeWidth="1.5" strokeDasharray={status === "backlog" ? "1.4 1.6" : undefined} />
      )}
      {pie && <path d={pie} fill="currentColor" />}
      {status === "blocked" && <path d="m3.2 10.8 7.6-7.6" stroke="currentColor" strokeWidth="1.5" />}
      {status === "cancelled" && <path d="m5 5 4 4m0-4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />}
    </svg>
  );
}
