"use client";
/**
 * One tool call in the conversation: DeepSeek Harness's own Tool call tree (src/agent/dsh/tool, ported from @deepseek-ai/dsh-client-ui-tool), fed through the adapter.
 * A program call (run_code) is "工具调用 ×N · <description>" over its source row and sub-calls; other calls are "<verb> · <target>".
 * The expanded body comes from the HX tool view registered for the name (views/index.ts); tools without one keep DSH's input and output card.
 * Pinned views (questions) render their body alone; a call awaiting approval gets the approval bar under its row.
 */
import * as React from "react";
import type { ToolCallData } from "../model/types";
import { toDshBlock } from "../dsh/adapter";
import { disclosureFrom, useDisclosure } from "../dsh/chat/use-disclosure";
import { t } from "../dsh/locale";
import { ToolCallTree } from "../dsh/tool/ToolCallTree";
import type { ToolCallBlock } from "../dsh/types";
import { useAgentUI, type ToolView } from "./context";
import { ApprovalBar } from "./views/interactive";
import { defaultToolViews, genericView, imageView, questionView, readView, resolveToolView, searchView, subagentView, terminalView, todoView, webFetchView, webSearchView, writeView, editView } from "./views";

export interface ToolCallProps {
  call: ToolCallData;
  /** 直接指定视图 (不按名字找) */
  view?: ToolView;
  defaultOpen?: boolean;
  className?: string;
}

/** DSH's wire name for each built-in HX view, so HX's tool name aliases get DSH's titles and icons */
const DSH_NAMES = new Map<ToolView, string>([
  [terminalView, "bash"],
  [readView, "read"],
  [writeView, "write"],
  [editView, "edit"],
  [searchView, "grep"],
  [webFetchView, "web_fetch"],
  [webSearchView, "web_search"],
  [imageView, "read_image"],
  [todoView, "todo_write"],
  [questionView, "ask_user_question"],
  [subagentView, "subagent"],
]);

/** DSH name of a call: the built-in view its name resolves to, else its own name */
const dshName = (name: string): string => DSH_NAMES.get(resolveToolView(name, defaultToolViews)) ?? name;

export const ToolCall = React.memo(function ToolCall({ call, view: viewProp, defaultOpen, className }: ToolCallProps) {
  const { toolViews, actions, cwd, display } = useAgentUI();
  const view = viewProp ?? resolveToolView(call.name, toolViews);
  const block = React.useMemo(() => toDshBlock(call, undefined, dshName), [call]);
  const open = defaultOpen ?? (call.status === "awaiting-approval" || (view.defaultOpen?.(call) ?? false));
  const disclosure = React.useMemo(() => (open ? disclosureFrom(true) : useDisclosure), [open]);
  const renderBody = React.useCallback(
    (b: ToolCallBlock) => {
      if (b.hx.subCalls?.length || b.name === "run_code" || b.name === "cua_run_code") return null;
      const v = b.hx === call && viewProp ? viewProp : resolveToolView(b.hx.name, toolViews);
      return v === genericView || !v.Body ? null : <v.Body call={b.hx} />;
    },
    [call, viewProp, toolViews],
  );
  const openFile = React.useCallback((path: string, options?: { line?: number }) => actions.onOpenFile?.(path, options?.line), [actions]);
  const inspectCall = React.useMemo(() => {
    const onInspect = actions.onInspect;
    if (!onInspect) return undefined;
    const find = (c: ToolCallData, id: string): ToolCallData | undefined => (c.id === id ? c : c.subCalls?.map((s) => find(s, id)).find(Boolean));
    return (id: string) => {
      const hit = find(call, id);
      if (hit) onInspect(hit);
    };
  }, [actions, call]);
  const node = React.useMemo(() => ({ data: { root: block } }), [block]);

  if (view.pinned?.(call) && view.Body) {
    return (
      <div data-slot="tool-call" data-tool={call.name} data-status={call.status} className={className}>
        <view.Body call={call} />
      </div>
    );
  }

  return (
    <div data-slot="tool-call" data-tool={call.name} data-status={call.status} className={className}>
      <ToolCallTree node={node} cwd={cwd} openFile={openFile} inspectCall={inspectCall} useDisclosure={disclosure} t={t} programCallsOpen={display?.programCallsOpen ?? false} renderBody={renderBody} />
      {call.status === "awaiting-approval" && <ApprovalBar call={call} />}
    </div>
  );
});
