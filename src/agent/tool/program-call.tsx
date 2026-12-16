"use client";
/**
 * A program call (PTC run_code) as one row over its sub-call tree: "工具调用 ×7 · 并行读取模块并统计行数", or "读取文件 ×4" when every sub-call shares one activity.
 * The tree opens with the program itself ("源代码") and lists each sub-call as its own tool row under a 0.5px guide; sub-calls past 24 fold behind "显示更多".
 * Ported from @deepseek-ai/dsh-client-ui-tool ProgramCallRow and ToolCallTree; Copyright (c) DeepSeek, MIT License
 */
import * as React from "react";
import type { ToolCallData } from "../model/types";
import { sharedSubCallActivity, SUB_CALL_TITLE, type SubCallActivity } from "../model/process";
import { CodeBlock } from "../code/code-block";
import { Disclosure } from "../parts/disclosure";
import { DshIcon, type DshGlyph } from "../parts/dsh-icons";
import { DESC_KEYS, firstLine, str } from "./args";
import { IoCard, InspectButton, outputOf } from "./dsh-bodies";
import { ToolCall, failureSummary, RUNNING } from "./tool-call";

const ACTIVITY_GLYPH: Record<SubCallActivity, DshGlyph> = {
  read: "browse-outline",
  search: "search-outline",
  edit: "edit-outline",
  commands: "api-outline",
  web: "globe-outline",
  agents: "agents-outline",
  plan: "checklist-outline",
  questions: "question-outline",
};

const LIST_LIMIT = 24;
const LIST_INITIAL = 20;

/** "# 源代码": the program, then what it printed */
function SourceCodeRow({ call }: { call: ToolCallData }) {
  const [open, setOpen] = React.useState(false);
  const code = str(call.args, "code", "source", "program");
  const output = outputOf(call);
  return (
    <div data-slot="tool-call" data-tool="source" data-status={call.status}>
      <Disclosure bare icon={<DshIcon glyph="code-outline" size={14} />} title="源代码" open={open} onOpenChange={setOpen} expandable={!RUNNING.has(call.status) || !!code}>
        <div className="hx-tool-body">
          {code && (
            <div className="hx-code-scroll">
              <CodeBlock code={code} language="typescript" theme="auto" lineNumbers={false} hideLanguage className="my-1 ml-1" />
            </div>
          )}
          <IoCard output={output} error={call.status === "error"} />
          <InspectButton call={call} />
        </div>
      </Disclosure>
    </div>
  );
}

function SubCallList({ calls }: { calls: readonly ToolCallData[] }) {
  const [limit, setLimit] = React.useState(LIST_INITIAL);
  const listed = calls.length > LIST_LIMIT ? calls.slice(0, limit) : calls;
  const omitted = calls.length - listed.length;
  return (
    <>
      {listed.map((c) => (
        <ToolCall key={c.id} call={c} />
      ))}
      {omitted > 0 && (
        <div className="hx-tree-more" role="button" tabIndex={0} onClick={() => setLimit((n) => n * 2)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setLimit((n) => n * 2))}>
          <Disclosure icon={<DshIcon glyph="ellipsis-outline" size={14} />} title={`显示更多（已折叠 ${omitted} 项）`} expandable={false} />
        </div>
      )}
    </>
  );
}

export interface ProgramCallProps {
  call: ToolCallData;
  defaultOpen?: boolean;
  className?: string;
}

export const ProgramCall = React.memo(function ProgramCall({ call, defaultOpen = false, className }: ProgramCallProps) {
  const [open, setOpen] = React.useState(defaultOpen);
  const subCalls = call.subCalls ?? [];
  const activity = React.useMemo(() => sharedSubCallActivity(subCalls), [subCalls]);
  const description = str(call.args, ...DESC_KEYS) ?? "";
  let glyph: DshGlyph = "hub-outline";
  let title = "工具调用";
  if (subCalls.length === 0) {
    if (description) title = firstLine(description);
  } else if (activity) {
    glyph = ACTIVITY_GLYPH[activity];
    title = SUB_CALL_TITLE[activity];
  }
  const failure = failureSummary(call);
  const summary = subCalls.length > 0 && description ? description : null;
  const disclosed = call.status !== "preparing";
  return (
    <div data-slot="tool-call" data-program="" data-tool={call.name} data-status={call.status} className={className} data-chat-call-id={call.id}>
      <Disclosure
        bare
        icon={<DshIcon glyph={glyph} size={14} />}
        title={title}
        count={subCalls.length > 1 ? `×${subCalls.length}` : null}
        summary={summary ?? failure}
        summarySuffix={summary && failure ? <>{failure}</> : null}
        running={RUNNING.has(call.status)}
        open={open && disclosed}
        onOpenChange={setOpen}
        expandable={disclosed}
      >
        <div className="hx-tree">
          <SourceCodeRow call={call} />
          <SubCallList calls={subCalls} />
        </div>
      </Disclosure>
    </div>
  );
});
