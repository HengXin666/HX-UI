// The DSH conversation shapes the ported rows read (dsh-client-ui-conversation ToolCallBlock, dsh-client-ui-chat process groups), narrowed to the fields they use
import type { ToolCallData } from "../model/types";

/** Lazy argument view of one call (DSH PartialArguments) */
export interface ToolArgs {
  /** String value of a key, partial while the call streams */
  text(key: string): string | undefined;
  /** Whether a key's value has fully arrived */
  complete(key: string): boolean;
}

/** One result content block */
export type ToolContentBlock = { type: "text"; text: string } | { type: "image"; attachment: unknown };

interface BlockBase {
  readonly callId: string;
  readonly parentCallId?: string | undefined;
  readonly name: string;
  readonly args: ToolArgs;
  readonly subCalls: readonly ToolCallBlock[];
  /** HX call the block was projected from; its HX view draws the expanded body */
  readonly hx: ToolCallData;
}

/** A call still preparing its arguments or running (DSH RunningToolCall) */
export interface RunningToolCall extends BlockBase {
  readonly phase: "preparing" | "start";
  readonly argsRaw: string;
  readonly time: number;
}

/** A settled call (DSH ToolResultNode) */
export interface ToolResultNode extends BlockBase {
  readonly kind: "tool-result";
  readonly time: number;
  readonly call: { readonly name: string; readonly argsRaw: string } | null;
  readonly callTime: number | null;
  readonly content: readonly ToolContentBlock[];
  readonly isError: boolean;
  readonly error?: { readonly name: string; readonly code: string; readonly reason?: unknown } | undefined;
  readonly meta?: unknown;
}

export type ToolCallBlock = RunningToolCall | ToolResultNode;

/** Open state of one disclosure (DSH UseDisclosure) */
export type UseDisclosure = () => { expanded: boolean; setExpanded: (open: boolean) => void; toggle: () => void };

/** Options of opening a file at a line */
export interface OpenFileOptions {
  line?: number;
}

/** Process-group category ranked by distinct calls; `context` names a group whose members are all Context */
export type ProcessActivity = "read" | "readImage" | "search" | "write" | "edit" | "commands" | "code" | "webSearch" | "webFetch" | "subagents" | "plan" | "questions" | "tools" | "context";

export type RunningProcessActivity = Exclude<ProcessActivity, "context">;

/** Category ranking and the current live task detail (DSH ProcessActivitySummary) */
export interface ProcessActivitySummary {
  readonly counts: readonly { readonly kind: ProcessActivity; readonly count: number }[];
  readonly running: RunningProcessActivity | undefined;
  readonly runningDetail: string;
  readonly preparing?: true;
}

/** Presentation facts of one process group (DSH ProcessGroupData) */
export interface ProcessGroupData {
  readonly closed: boolean;
  readonly summary: ProcessActivitySummary;
}

/** DSH transcript view policy the rows read (presentation-policy.ts) */
export interface PresentationPolicy {
  readonly liveProcessDetail: boolean;
  readonly settledReasoningPreview: boolean;
  readonly programCallsOpen: boolean;
}
