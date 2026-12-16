"use client";
/**
 * One tool call as a DSH 0.3 tool row: "<verb> · <target>" with the expanded body under it; a program call (run_code) as "工具调用 ×N · <description>" over its sub-call tree.
 * Views come from the tool name (views/index.ts); unknown tools use the generic row.
 * - running: the header shimmers; failed: the failure line replaces the target in error ink; interrupted: "已停止" in warning ink
 * - awaiting-approval: opens with the approval bar under it
 */
import * as React from "react";
import type { ToolCallData } from "../model/types";
import { isProgramCall } from "../model/process";
import { Disclosure, StatusPill } from "../parts/disclosure";
import { useAgentUI, type ToolView } from "./context";
import { ApprovalBar } from "./views/interactive";
import { resolveToolView } from "./views";
import { ProgramCall } from "./program-call";

export interface ToolCallProps {
  call: ToolCallData;
  /** 直接指定视图 (不按名字找) */
  view?: ToolView;
  defaultOpen?: boolean;
  className?: string;
}

export const RUNNING = new Set(["preparing", "running"]);

/** The failure line of a failed call, the warning of an interrupted one */
export function failureSummary(call: ToolCallData): React.ReactNode {
  if (call.status === "error") return <span className="hx-flow-summary-error">{(call.error ?? "失败").split("\n")[0]}</span>;
  if (call.status === "interrupted") return <span className="hx-flow-summary-stopped">已停止</span>;
  if (call.status === "denied") return <span className="hx-flow-summary-stopped">已拒绝</span>;
  return null;
}

export const ToolCall = React.memo(function ToolCall({ call, view: viewProp, defaultOpen, className }: ToolCallProps) {
  const { toolViews } = useAgentUI();
  const program = !viewProp && isProgramCall(call);
  const view = viewProp ?? resolveToolView(call.name, toolViews);
  const [touched, setTouched] = React.useState<boolean | null>(null);
  const auto = defaultOpen ?? (call.status === "awaiting-approval" || (view.defaultOpen?.(call) ?? false));
  const open = touched ?? auto;
  if (program) return <ProgramCall call={call} className={className} />;
  const icon = typeof view.icon === "function" ? view.icon(call) : view.icon;
  const Body = view.Body;
  const failure = failureSummary(call);
  const extra = view.suffix?.(call);

  if (view.pinned?.(call) && Body) {
    return (
      <div data-slot="tool-call" data-tool={call.name} data-status={call.status} className={className}>
        <Body call={call} />
      </div>
    );
  }

  return (
    <div data-slot="tool-call" data-tool={call.name} data-status={call.status} className={className} data-chat-call-id={call.id}>
      <Disclosure
        bare
        icon={icon}
        title={view.title?.(call) ?? call.name}
        summary={failure ?? view.summary?.(call)}
        summarySuffix={failure ? null : view.summarySuffix?.(call)}
        suffix={
          <>
            {extra}
            {call.status === "awaiting-approval" && <StatusPill tone="warning">等待批准</StatusPill>}
          </>
        }
        running={RUNNING.has(call.status)}
        open={open}
        onOpenChange={setTouched}
        expandable={call.status !== "preparing" && !!Body}
      >
        {Body ? <Body call={call} /> : null}
      </Disclosure>
      {call.status === "awaiting-approval" && <ApprovalBar call={call} />}
    </div>
  );
});
