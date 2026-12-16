"use client";
/**
 * Code card of the agent reply in DSH 0.3 form (ui-primitives CodeBlock with its CodeToolbar; Copyright (c) DeepSeek, MIT License):
 * a tinted card, the language label at the top left, wrap and copy actions at the top right, the source below without line numbers.
 * Token colors come from the DSH shiki palette (--hx-shiki-* in agent CSS), so light and dark follow the page theme.
 */
import * as React from "react";
import { DSH_CODE } from "@/lib/code/highlight";
import { useHighlight } from "@/lib/code/use-highlight";
import { CodeSegments } from "@/components/ui/code-lines";
import { decorateLine } from "@/components/ui/code-editor-model";
import { DshIcon } from "../parts/dsh-icons";
import { useCopy } from "../parts/copy";
import { normalizeLang } from "../markdown/fence";

export interface DshCodeCardProps {
  code: string;
  /** Fence info language as written (shown in the toolbar) */
  language?: string;
  /** The fence is still streaming */
  incomplete?: boolean;
  className?: string;
}

export const DshCodeCard = React.memo(function DshCodeCard({ code, language = "", incomplete = false, className }: DshCodeCardProps) {
  const lang = normalizeLang(language || "plaintext");
  const { lines } = useHighlight(code, lang, DSH_CODE, incomplete);
  const [wrapped, setWrapped] = React.useState(true);
  const [copied, copy] = useCopy();
  const label = lang === "plaintext" || lang === "text" || language === "" ? "代码块" : language;
  return (
    <figure data-slot="code-block" data-code-theme="dsh" data-code-wrap={wrapped} data-incomplete={incomplete || undefined} className={className ? `hx-code hx-dsh-code ${className}` : "hx-code hx-dsh-code"}>
      <div className="hx-dsh-code-head" data-code-block-banner="">
        <span className="hx-dsh-code-lang">{label}</span>
        <div className="hx-dsh-code-actions">
          <button type="button" className="hx-dsh-code-action" aria-label="自动换行" title={wrapped ? "取消自动换行" : "自动换行"} aria-pressed={wrapped} onClick={() => setWrapped((w) => !w)}>
            <DshIcon glyph={wrapped ? "nowrap-fill" : "wrap-fill"} size={14} />
          </button>
          <button type="button" className="hx-dsh-code-action" aria-label={copied ? "复制成功" : "复制"} title={copied ? "复制成功" : "复制"} onClick={() => copy(code)}>
            <DshIcon glyph={copied ? "check-outline" : "copy-outline"} size={14} />
          </button>
        </div>
      </div>
      <pre className="hx-dsh-code-body" tabIndex={0}>
        <code>
          {lines.map((l, i) => (
            <React.Fragment key={i}>
              {i > 0 && "\n"}
              <span className="line">
                <CodeSegments segs={decorateLine(l.text, l.tokens)} />
              </span>
            </React.Fragment>
          ))}
        </code>
      </pre>
    </figure>
  );
});
