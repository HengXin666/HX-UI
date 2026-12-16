// Issue priority glyphs shared by list rows, board cards, filter chips and pickers
import { cn } from "@/lib/utils";

/** Priorities the workbench draws, most pressing first */
export type IssuePriority = "urgent" | "high" | "medium" | "low" | "none";

export const ISSUE_PRIORITY_LABEL: Record<IssuePriority, string> = {
  urgent: "Urgent",
  high: "High",
  medium: "Medium",
  low: "Low",
  none: "No priority",
};

const TONE: Record<IssuePriority, string> = {
  urgent: "text-destructive",
  high: "text-wb-priority-high",
  medium: "text-warning",
  low: "text-info",
  none: "text-muted-foreground",
};

const BARS: Partial<Record<IssuePriority, number>> = { low: 1, medium: 2, high: 3 };

export interface IssuePriorityIconProps {
  priority: IssuePriority;
  /** Edge in px; 14 in rows and cards, 12 in filter chips */
  size?: number;
  /** Take the parent's text color instead of the priority's role color */
  inheritColor?: boolean;
  className?: string;
}

/**
 * The priority glyph on a 16 unit grid: low / medium / high fill one, two or three of the same three bars, so severity reads as a level;
 * urgent leaves the scale as a filled square with an exclamation mark; no priority is a dash
 */
export function IssuePriorityIcon({ priority, size = 14, inheritColor, className }: IssuePriorityIconProps) {
  const tone = inheritColor ? undefined : TONE[priority];
  const common = { viewBox: "0 0 16 16", width: size, height: size, "aria-hidden": true as const, className: cn("shrink-0", tone, className) };
  if (priority === "none")
    return (
      <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <path d="M3 8h10" />
      </svg>
    );
  if (priority === "urgent")
    return (
      <svg {...common} fill="none">
        <rect x="2" y="2" width="12" height="12" rx="3" fill="currentColor" />
        <path d="M8 5v3.6" stroke="var(--background)" strokeWidth="1.7" strokeLinecap="round" />
        <circle cx="8" cy="11" r="0.95" fill="var(--background)" />
      </svg>
    );
  const filled = BARS[priority] ?? 0;
  return (
    <svg {...common} fill="currentColor">
      {[6, 9, 12].map((h, i) => (
        <rect key={h} x={2 + i * 4.25} y={14 - h} width="3.5" height={h} rx="1" opacity={i < filled ? 1 : 0.25} />
      ))}
    </svg>
  );
}
