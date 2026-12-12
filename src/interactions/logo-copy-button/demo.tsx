"use client";

import { Asterisk, Box, Sparkles } from "lucide-react";
import type { ControlValues } from "../types";
import { LogoCopyButton, type LogoCopyTrigger } from "./index";

const LOGOS = [
  {
    label: "Claude Code",
    icon: <Asterisk className="text-[oklch(0.65_0.13_40)]" strokeWidth={2.6} />,
  },
  { label: "Cursor", icon: <Box strokeWidth={2.2} /> },
  { label: "Codex", icon: <Sparkles strokeWidth={2.2} /> },
];

export default function LogoCopyButtonDemo({
  values,
}: {
  values: ControlValues;
}) {
  return (
    <div className="flex flex-col items-center gap-3">
      <LogoCopyButton
        logos={LOGOS}
        value="Add rate limiting to the /api/upload route: 20 requests per minute per user, return 429 with Retry-After."
        trigger={values.trigger as LogoCopyTrigger}
        size={Number(values.size)}
        speed={Number(values.speed)}
      />
      <p className="text-xs text-muted-foreground">
        把提示词交给你的编码 Agent
      </p>
    </div>
  );
}
