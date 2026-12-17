"use client";
/** A program call (run_code) on its own: "工具调用 ×N · <description>" over its sub-call tree, drawn by DSH's ProgramCallRow through ToolCall */
import * as React from "react";
import type { ToolCallData } from "../model/types";
import { ToolCall } from "./tool-call";

export interface ProgramCallProps {
  call: ToolCallData;
  defaultOpen?: boolean;
  className?: string;
}

export const ProgramCall = React.memo(function ProgramCall({ call, defaultOpen, className }: ProgramCallProps) {
  return <ToolCall call={call} defaultOpen={defaultOpen} className={className} />;
});
