"use client";
/**
 * Reasoning row: "思考 · <first line>", drawn by DeepSeek Harness's own ReasoningRow (src/agent/dsh/chat, ported from @deepseek-ai/dsh-client-ui-chat).
 * The expanded body is HX-UI's Markdown at the small size.
 */
import * as React from "react";
import { Markdown, type MarkdownProps } from "./markdown/markdown";
import { ReasoningRow, type UsePresentation } from "./dsh/chat/ReasoningRow";
import { disclosureFrom } from "./dsh/chat/use-disclosure";
import { t } from "./dsh/locale";
import { STANDARD_POLICY } from "./turn";

export interface ReasoningProps {
  text: string;
  streaming?: boolean;
  startedAt?: number;
  endedAt?: number;
  /** Open while streaming (default false: the collapsed row previews the latest line) */
  openWhileStreaming?: boolean;
  defaultOpen?: boolean;
  markdown?: Omit<MarkdownProps, "children" | "streaming">;
  className?: string;
}

const usePresentation: UsePresentation = (select) => select(STANDARD_POLICY);

export const Reasoning = React.memo(function Reasoning({ text, streaming = false, openWhileStreaming = false, defaultOpen = false, markdown, className }: ReasoningProps) {
  const initial = streaming ? openWhileStreaming : defaultOpen;
  const useDisclosure = React.useMemo(() => disclosureFrom(initial), [initial]);
  const renderSlot = React.useCallback(
    (_slot: "conversation.chat.reasoning.body", body: { text: string; running: boolean }) => (
      <Markdown size="sm" streaming={body.running} animated={false} {...markdown}>
        {body.text}
      </Markdown>
    ),
    [markdown],
  );
  return (
    <div data-slot="reasoning" className={className}>
      <ReasoningRow text={text} running={streaming} usePresentation={usePresentation} useDisclosure={useDisclosure} renderSlot={renderSlot} t={t} />
    </div>
  );
});
