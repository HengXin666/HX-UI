/**
 * 代码行: 行号槽 + 高亮后的文字, CodeEditor 与 Agent CodeBlock 共用.
 * 颜色全走 --hx-code-* 变量, 尺寸走 lineVars() 给的 --ln-w / --hx-ln-pad / --hx-gutter, 由外层设置.
 */

import * as React from "react"
import { cn } from "@/lib/utils"
import type { HighlightedLine } from "@/lib/code/use-highlight"
import { decorateLine, type CodeDecoration, type CodeSegment } from "@/components/ui/code-editor-model"

/** 行号槽宽度等变量; 输入层要和文字对齐时也用同一组 */
export function lineVars(lineCount: number, startLine = 1, pad = "1rem"): React.CSSProperties {
  return {
    ["--ln-w" as string]: `${String(startLine + Math.max(lineCount, 1) - 1).length}ch`,
    ["--hx-ln-pad" as string]: pad,
    ["--hx-gutter" as string]: "calc(var(--ln-w) + 2 * var(--hx-ln-pad))",
  }
}

function Segment({ s }: { s: CodeSegment }) {
  if (s.className) return <span className={s.className}>{s.content}</span>
  if (!s.style && !s.fontStyle) return <>{s.content}</>
  const f = s.fontStyle ?? 0
  return (
    <span data-tk="" style={s.style} className={cn(f & 1 && "italic", f & 2 && "font-semibold", f & 4 && "underline")}>
      {s.content}
    </span>
  )
}

/** 一行切好的段 */
export function CodeSegments({ segs }: { segs: readonly CodeSegment[] }) {
  return (
    <>
      {segs.map((s, j) => (
        <Segment key={j} s={s} />
      ))}
    </>
  )
}

export interface CodeLinesProps {
  lines: readonly HighlightedLine[]
  startLine?: number
  lineNumbers?: boolean
  /** 高亮的行号 (按显示的编号) */
  highlight?: ReadonlySet<number>
  wrap?: boolean
  decorations?: readonly CodeDecoration[]
  /** 最后一行末尾画流式光标 */
  caret?: boolean
  /** 文字列的附加类 (右侧留白等) */
  textClassName?: string
}

export function CodeLines({ lines, startLine = 1, lineNumbers = true, highlight, wrap = false, decorations, caret = false, textClassName }: CodeLinesProps) {
  return (
    <>
      {lines.map((l, i) => {
        const n = startLine + i
        const last = i === lines.length - 1
        return (
          <span key={i} data-hl={highlight?.has(n) || undefined} className="hx-code-row flex data-[hl]:bg-[var(--hx-code-hl)] data-[hl]:shadow-[inset_2px_0_0_var(--hx-code-hl-bar)]">
            {lineNumbers && (
              <span aria-hidden className="w-[var(--hx-gutter)] shrink-0 px-[var(--hx-ln-pad)] text-right text-[var(--hx-code-ln)] select-none tabular">
                {n}
              </span>
            )}
            <span className={cn("min-w-0 flex-1", !lineNumbers && "pl-[var(--hx-ln-pad)]", wrap ? "whitespace-pre-wrap break-words" : "whitespace-pre", textClassName)}>
              <CodeSegments segs={decorateLine(l.text, l.tokens, decorations)} />
              {l.text === "" && "\u200b"}
              {last && caret && <span aria-hidden className="hx-caret" />}
            </span>
          </span>
        )
      })}
    </>
  )
}
