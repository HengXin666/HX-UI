"use client"

/**
 * CodeEditor 的 diff 形态 (只读): 原文 vs 现在的文字, 逐行 (Myers), 两边各自语法高亮.
 * inline: 一栏, 旧 / 新两列行号 + 增删号; split: 左旧右新并排, 连续的删与加配成一行, 长行总是折行以便两边对齐.
 */

import * as React from "react"
import { cn } from "@/lib/utils"
import { diffLines, withContext, type DiffRow } from "@/lib/code/diff"
import { ONE_AUTO } from "@/lib/code/highlight"
import { useHighlight } from "@/lib/code/use-highlight"
import { decorateLine, pairRows, type CodeDecoration } from "@/components/ui/code-editor-model"
import { CodeSegments } from "@/components/ui/code-lines"

export type CodeDiffMode = "inline" | "split"

export interface CodeDiffProps {
  original: string
  value: string
  language: string
  mode: CodeDiffMode
  /** 只留改动上下这么多行, 其余折成一行; 不给就全部显示 */
  context?: number
  lineNumbers: boolean
  wrap: boolean
  decorations?: readonly CodeDecoration[]
  /** 没有改动时的说明 */
  emptyText: string
}

const ROW_BG: Record<DiffRow["kind"], string> = { ctx: "", hunk: "", add: "bg-[var(--hx-code-add)]", del: "bg-[var(--hx-code-del)]" }
const SIGN: Record<DiffRow["kind"], string> = { ctx: "", hunk: "", add: "+", del: "-" }
const SIGN_FG: Record<DiffRow["kind"], string> = { ctx: "", hunk: "", add: "text-[var(--hx-code-add-fg)]", del: "text-[var(--hx-code-del-fg)]" }
const SR: Record<DiffRow["kind"], string> = { ctx: "", hunk: "", add: "新增: ", del: "删除: " }

function Hunk({ text }: { text: string }) {
  return <div className="px-3 text-[var(--hx-code-muted)] italic select-none">{text}</div>
}

export function CodeDiff({ original, value, language, mode, context, lineNumbers, wrap, decorations, emptyText }: CodeDiffProps) {
  const rows = React.useMemo(() => {
    const all = diffLines(original, value)
    return context == null ? all : withContext(all, context)
  }, [original, value, context])
  const before = useHighlight(original, language, ONE_AUTO).lines
  const after = useHighlight(value, language, ONE_AUTO).lines
  const w = String(Math.max(before.length, after.length)).length
  const folds = wrap || mode === "split"

  if (!rows.some((r) => r.kind === "add" || r.kind === "del")) return <div className="px-3 text-[var(--hx-code-muted)]">{emptyText}</div>

  const line = (r: DiffRow, nums: (number | undefined)[]) => {
    const src = r.kind === "del" ? before[(r.oldNo ?? 0) - 1] : after[(r.newNo ?? 0) - 1]
    const segs = decorateLine(r.text, src && src.text === r.text ? src.tokens : null, decorations)
    return (
      <div className={cn("flex min-w-0", ROW_BG[r.kind])}>
        {lineNumbers &&
          nums.map((n, i) => (
            <span key={i} aria-hidden className="shrink-0 pl-2 text-right text-[var(--hx-code-ln)] select-none tabular" style={{ width: `${w + 1}ch` }}>
              {n ?? ""}
            </span>
          ))}
        <span aria-hidden className={cn("w-5 shrink-0 text-center select-none", SIGN_FG[r.kind])}>
          {SIGN[r.kind]}
        </span>
        <span className={cn("min-w-0 flex-1 pr-4", folds ? "whitespace-pre-wrap break-words" : "whitespace-pre")}>
          {SR[r.kind] && <span className="sr-only">{SR[r.kind]}</span>}
          <CodeSegments segs={segs} />
          {r.text === "" && "\u200b"}
        </span>
      </div>
    )
  }

  if (mode === "split")
    return (
      <div>
        {pairRows(rows).map((p, i) =>
          p.kind === "hunk" ? (
            <Hunk key={i} text={p.text} />
          ) : (
            <div key={i} className="grid grid-cols-2 divide-x divide-[var(--hx-code-border)]">
              {p.left ? line(p.left, [p.left.oldNo]) : <div className="bg-[var(--hx-code-muted)]/6" />}
              {p.right ? line(p.right, [p.right.newNo]) : <div className="bg-[var(--hx-code-muted)]/6" />}
            </div>
          ),
        )}
      </div>
    )

  return (
    <div className={folds ? undefined : "w-max min-w-full"}>
      {rows.map((r, i) => (r.kind === "hunk" ? <Hunk key={i} text={r.text} /> : <React.Fragment key={i}>{line(r, [r.oldNo, r.newNo])}</React.Fragment>))}
    </div>
  )
}
