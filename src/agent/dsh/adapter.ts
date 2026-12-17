// Projects HX-UI's agent model (AgentPart, ToolCallData) onto the DSH shapes the ported rows read
import { summarizeProcess } from "../model/process";
import { TOOL_DONE, type AgentPart, type ToolCallData } from "../model/types";
import { resultText } from "../tool/args";
import type { ProcessActivitySummary, ProcessGroupData, ToolArgs, ToolCallBlock, ToolContentBlock } from "./types";

class CallArgs implements ToolArgs {
  constructor(
    private readonly args: Record<string, unknown> | undefined,
    private readonly streaming: boolean,
  ) {}
  text(key: string): string | undefined {
    const v = this.args?.[key];
    return typeof v === "string" ? v : undefined;
  }
  complete(key: string): boolean {
    return !this.streaming && this.args !== undefined && key in this.args;
  }
}

/** Result text of a settled call: its output, structured result or error */
function outputText(call: ToolCallData): string {
  if (call.output) return call.output;
  if (call.result !== undefined) return resultText(call.result);
  return call.error ?? "";
}

const blocks = new WeakMap<ToolCallData, ToolCallBlock>();

/**
 * One HX call as a DSH Tool call block, sub-calls included; memoized per call object so unchanged calls keep their identity.
 * `nameOf` maps HX's tool name aliases onto DSH's wire names.
 * awaiting-approval counts as started, interrupted settles as DSH's `interrupted` error and denied as a failure.
 */
export function toDshBlock(call: ToolCallData, parentCallId?: string, nameOf: (name: string) => string = (name) => name): ToolCallBlock {
  const hit = blocks.get(call);
  if (hit) return hit;
  const name = nameOf(call.name);
  const argsRaw = call.argsText ?? (call.args ? JSON.stringify(call.args) : "");
  const args = new CallArgs(call.args, call.status === "preparing");
  const subCalls = (call.subCalls ?? []).map((c) => toDshBlock(c, call.id, nameOf));
  const time = call.startedAt ?? 0;
  let block: ToolCallBlock;
  if (!TOOL_DONE.has(call.status)) {
    block = { phase: call.status === "preparing" ? "preparing" : "start", callId: call.id, parentCallId, name, argsRaw, args, time, subCalls, hx: call };
  } else {
    const text = outputText(call).replace(/\n$/, "");
    const content: ToolContentBlock[] = text === "" ? [] : [{ type: "text", text }];
    const error =
      call.status === "interrupted" ? { name: "ToolInterrupted", code: "interrupted" } : call.status === "denied" ? { name: "ToolDenied", code: "denied" } : call.status === "error" ? { name: "ToolError", code: "error" } : undefined;
    block = {
      kind: "tool-result",
      callId: call.id,
      parentCallId,
      name,
      args,
      time: call.endedAt ?? time,
      call: { name, argsRaw },
      callTime: call.startedAt ?? null,
      content,
      isError: call.status !== "success",
      error,
      meta: call.meta,
      subCalls,
      hx: call,
    };
  }
  blocks.set(call, block);
  return block;
}

/** Process-group facts of a run of parts (DSH ProcessGroupData) */
export function processGroupData(parts: readonly AgentPart[], live: boolean): ProcessGroupData {
  const s = summarizeProcess(parts);
  const summary: ProcessActivitySummary = {
    counts: s.counts,
    running: s.running?.kind,
    runningDetail: s.running?.detail ?? "",
    ...(s.running?.preparing ? { preparing: true as const } : {}),
  };
  return { closed: !live, summary };
}

/** Context part as the fields of a DSH context node: its text is the model-facing content, a summary makes it a `notice` */
export function contextNode(part: Extract<AgentPart, { type: "context" }>) {
  return {
    content: part.text ? [{ type: "text" as const, text: part.text }] : [],
    source: part.summary ? { kind: "context", summary: part.summary } : { kind: "context" },
    producer: { role: "context", label: part.label || null },
    form: part.summary ? ("notice" as const) : null,
  };
}
