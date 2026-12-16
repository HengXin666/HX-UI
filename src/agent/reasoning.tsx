"use client";
/**
 * Reasoning row of the DSH 0.3 conversation: "思考 · <first line>"; while streaming the preview is the latest finished paragraph's first line under a right fade.
 * Opens to the full text under the title; a reader's toggle wins over the automatic state.
 * Ported from @deepseek-ai/dsh-client-ui-chat ReasoningRow; Copyright (c) DeepSeek, MIT License
 */
import * as React from "react";
import { Markdown, type MarkdownProps } from "./markdown/markdown";
import { Disclosure } from "./parts/disclosure";
import { DshIcon } from "./parts/dsh-icons";

export interface ReasoningProps {
  text: string;
  streaming?: boolean;
  startedAt?: number;
  endedAt?: number;
  /** Open while streaming (default false: the collapsed row previews the latest line) */
  openWhileStreaming?: boolean;
  defaultOpen?: boolean;
  /** Title, "思考" by default */
  title?: React.ReactNode;
  markdown?: Omit<MarkdownProps, "children" | "streaming">;
  className?: string;
}

const clean = (s: string) => s.replaceAll("**", "").trim();

function firstLine(text: string): string {
  const i = text.indexOf("\n");
  return clean(i < 0 ? text : text.slice(0, i));
}

/** First line of the latest paragraph whose first line has ended; empty until one has */
function latestLine(text: string): string {
  let out = "";
  let start = 0;
  const separator = /\r?\n(?:[\t ]*\r?\n)+/g;
  for (;;) {
    const next = separator.exec(text);
    const end = next === null ? text.length : next.index + next[0].indexOf("\n");
    const nl = text.indexOf("\n", start);
    if (nl !== -1 && nl <= end && text.slice(start, nl).trim()) out = text.slice(start, nl).trim();
    if (next === null) return clean(out);
    start = next.index + next[0].length;
  }
}

export const Reasoning = React.memo(function Reasoning({ text, streaming = false, openWhileStreaming = false, defaultOpen = false, title, markdown, className }: ReasoningProps) {
  const [touched, setTouched] = React.useState<boolean | null>(null);
  const open = touched ?? (streaming ? openWhileStreaming : defaultOpen);
  const preview = open ? undefined : streaming ? latestLine(text) : firstLine(text);
  return (
    <Disclosure
      data-slot="reasoning"
      className={className}
      icon={<DshIcon glyph="think-outline" size={14} />}
      title={title ?? "思考"}
      summary={preview ? <span className="hx-reasoning-preview" data-streaming={streaming || undefined}>{preview}</span> : undefined}
      running={streaming}
      open={open}
      onOpenChange={setTouched}
      expandable={text.trim() !== ""}
    >
      <div className="hx-reasoning-body">
        <Markdown size="sm" streaming={streaming} animated={false} {...markdown}>
          {text}
        </Markdown>
      </div>
    </Disclosure>
  );
});
