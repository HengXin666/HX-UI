"use client";
/**
 * Flow row shared by reasoning, tool calls, notices and activity groups, DSH 0.3 DisclosureRow geometry:
 *   [icon, the chevron on hover] title · summary              [suffix]
 * A running row sweeps one shimmer across its whole header; the body sits under the title, or flush.
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { useHxEffects } from "@/effects/working";
import { FLOW_MOTION } from "./flow-motion";
import { StateDot, type StateDotState } from "./state-dot";
import { TextShimmer } from "./text-shimmer";
import "../agent.css";

/* Chevron artwork from @deepseek-ai/dsh-client-ui-primitives (MIT), so the leading slot swaps glyph for glyph */
const CHEVRON = {
  down: "M4 6L7.29289 9.29289C7.68342 9.68342 8.31658 9.68342 8.70711 9.29289L12 6",
  up: "M12 10L8.70711 6.70711C8.31658 6.31658 7.68342 6.31658 7.29289 6.70711L4 10",
} as const;

function Chevron({ dir, preview }: { dir: keyof typeof CHEVRON; preview?: boolean }) {
  return (
    <svg viewBox="1 1 14 14" width={14} height={14} fill="none" strokeWidth={1} className="hx-flow-chevron" data-preview={preview || undefined} aria-hidden="true">
      <path vectorEffect="non-scaling-stroke" d={CHEVRON[dir]} stroke="currentColor" />
    </svg>
  );
}

/** The 2x2 dot between a row's title and its target; it follows the shimmer while the row runs */
export function FlowSeparator({ className }: { className?: string }) {
  return <span aria-hidden="true" data-shimmer-decoration="" className={cn("hx-flow-sep", className)} />;
}

/** Mounted while open plus the fade-out after closing */
function usePresence(open: boolean): boolean {
  const [shown, setShown] = React.useState(open);
  React.useEffect(() => {
    if (open) return setShown(true);
    const t = setTimeout(() => setShown(false), FLOW_MOTION.fadeOutMs);
    return () => clearTimeout(t);
  }, [open]);
  return open || shown;
}

const filled = (v: React.ReactNode) => v != null && v !== "" && v !== false;

export interface DisclosureProps {
  /** Leading glyph, drawn 14px in a 16px box */
  icon?: React.ReactNode;
  /** Empty draws only the summary */
  title?: React.ReactNode;
  /** Target after the separator dot, truncated with an ellipsis */
  summary?: React.ReactNode;
  /** A word of the title in caption ink right after it, a program call's "×3" */
  count?: React.ReactNode;
  /** Kept whole after the summary: a size, the diff totals */
  summarySuffix?: React.ReactNode;
  /** Trailing slot at the far right: elapsed time, state */
  suffix?: React.ReactNode;
  /** Shimmer across title and summary */
  running?: boolean;
  /** Title ink for failed, interrupted or denied rows */
  tone?: "default" | "error" | "warning";
  /** group: a process group header, 14px title, open header pads 8px below */
  size?: "row" | "group";
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Without expandable content the row takes no clicks and never shows a chevron */
  expandable?: boolean;
  children?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  /** Body starts at the row's left edge instead of under the title */
  flush?: boolean;
  /** Body sits right under the row with no padding of its own; tool rows, whose cards bring their own margins */
  bare?: boolean;
  "data-slot"?: string;
}

export function Disclosure({ icon, title, summary, count, summarySuffix, suffix, running = false, tone = "default", size = "row", open: openProp, defaultOpen = false, onOpenChange, expandable = true, children, className, bodyClassName, flush, bare, ...rest }: DisclosureProps) {
  const [inner, setInner] = React.useState(defaultOpen);
  const open = openProp ?? inner;
  const setOpen = (v: boolean) => {
    if (openProp === undefined) setInner(v);
    onOpenChange?.(v);
  };
  const id = React.useId();
  const { working } = useHxEffects();
  const can = expandable && children != null;
  const present = usePresence(can && open);
  const hasTitle = filled(title);
  const hasSummary = filled(summary);
  const leading = can && open ? <Chevron dir="up" /> : (
    <>
      {icon != null && <span className="hx-flow-icon">{icon}</span>}
      {can && <Chevron dir="down" preview />}
    </>
  );
  const text = (
    <>
      {hasTitle && <TextShimmer className={cn("hx-flow-title", tone !== "default" && `hx-flow-tone-${tone}`)}>{title}</TextShimmer>}
      {filled(count) && <TextShimmer className="hx-flow-count">{count}</TextShimmer>}
      {hasTitle && hasSummary && <FlowSeparator />}
      {hasSummary && (
        <span className="hx-flow-summary" data-fit={filled(summarySuffix) || undefined}>
          <span className="hx-flow-summary-text">
            <TextShimmer>{summary}</TextShimmer>
          </span>
        </span>
      )}
      {filled(summarySuffix) && <TextShimmer className="hx-flow-summary-suffix">{summarySuffix}</TextShimmer>}
    </>
  );
  const head = (
    <>
      {(icon != null || can) && <span className="hx-flow-leading">{leading}</span>}
      {running && working ? working({ children: text, className: "hx-flow-text" }) : <TextShimmer active={running}>{text}</TextShimmer>}
      {filled(suffix) && <span className="hx-flow-suffix">{suffix}</span>}
    </>
  );
  return (
    <div data-slot={rest["data-slot"] ?? "disclosure"} data-state={open ? "open" : "closed"} data-size={size} data-bare={bare || undefined} className={cn("hx-flow", className)}>
      {can ? (
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="hx-flow-row group/row">
          {head}
        </button>
      ) : (
        <div className="hx-flow-row group/row">{head}</div>
      )}
      {can && present && (
        <div id={id} data-flush={flush || bare || undefined} data-closing={!open || undefined} className={cn("hx-flow-body", bodyClassName)}>
          {children}
        </div>
      )}
    </div>
  );
}

const PILL_STATE: Record<"error" | "warning" | "muted" | "success", StateDotState> = { error: "error", warning: "warning", muted: "idle", success: "done" };

/** Small state capsule: exit code, denied, interrupted */
export function StatusPill({ tone, children }: { tone: "error" | "warning" | "muted" | "success"; children: React.ReactNode }) {
  return (
    <span className="inline-flex h-5 items-center gap-0.5 rounded-full border pl-0.5 pr-1.5 text-[11px] leading-none text-muted-foreground">
      <StateDot state={PILL_STATE[tone]} />
      {children}
    </span>
  );
}
