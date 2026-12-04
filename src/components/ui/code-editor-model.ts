/**
 * 代码编辑框 (CodeEditor) 的纯逻辑: 装饰区间切 token, 并排 diff 配对, 缩进, 主题变量.
 * 不带 "use client": 组件与自检脚本共用, 服务端也能 import.
 */

import type { HighlightToken } from "@/lib/code/highlight"
import type { DiffRow } from "@/lib/code/diff"

/** 一条装饰: pattern 命中的文字套上 className (颜色, 底色); 不要改字重字号, 否则与输入层错位 */
export interface CodeDecoration {
  pattern: RegExp
  className: string
}

/** 画出来的一段: 带 shiki 颜色, 或带装饰类 (装饰盖过语法色) */
export interface CodeSegment {
  content: string
  style?: Record<string, string>
  fontStyle?: number
  className?: string
}

/** 模板占位符: {{变量}} 用品牌色, {{#if x}} / {{/if}} / {{else}} 这类控制块用 info 色 */
export const TEMPLATE_DECORATIONS: readonly CodeDecoration[] = [
  { pattern: /\{\{\s*(?:[#/^]|else\b)[^{}]*\}\}/g, className: "rounded-[3px] bg-info/12 text-info" },
  { pattern: /\{\{(?!\s*(?:[#/^]|else\b))[^{}]*\}\}/g, className: "rounded-[3px] bg-brand/12 text-brand" },
]

/** 一行里各装饰命中的区间 [start, end, className], 按起点排, 先到先得, 重叠的后者丢弃 */
export function decorationRanges(text: string, decorations: readonly CodeDecoration[]): [number, number, string][] {
  const out: [number, number, string][] = []
  for (const d of decorations) {
    const re = new RegExp(d.pattern.source, d.pattern.flags.includes("g") ? d.pattern.flags : `${d.pattern.flags}g`)
    for (const m of text.matchAll(re)) if (m[0]) out.push([m.index, m.index + m[0].length, d.className])
  }
  out.sort((a, b) => a[0] - b[0] || b[1] - a[1])
  const kept: [number, number, string][] = []
  for (const r of out) if (!kept.length || r[0] >= kept[kept.length - 1][1]) kept.push(r)
  return kept
}

/** 把一行切成段: tokens 为 null (还没高亮) 时整行一段; 装饰区间把 token 拆开, 区间内的段带装饰类 */
export function decorateLine(text: string, tokens: readonly HighlightToken[] | null, decorations: readonly CodeDecoration[] = []): CodeSegment[] {
  const base: CodeSegment[] = tokens ? tokens.map((t) => ({ content: t.content, style: t.style, fontStyle: t.fontStyle })) : text ? [{ content: text }] : []
  const ranges = decorations.length ? decorationRanges(text, decorations) : []
  if (!ranges.length) return base
  const out: CodeSegment[] = []
  let pos = 0
  for (const seg of base) {
    const end = pos + seg.content.length
    let at = pos
    while (at < end) {
      const r = ranges.find((x) => x[1] > at && x[0] < end)
      if (!r) break
      if (r[0] > at) out.push({ ...seg, content: text.slice(at, r[0]) })
      const stop = Math.min(r[1], end)
      const from = Math.max(r[0], at)
      out.push({ content: text.slice(from, stop), className: r[2] })
      at = stop
    }
    if (at < end) out.push({ ...seg, content: text.slice(at, end) })
    pos = end
  }
  return out
}

/** 并排 diff 的一行: 左旧右新; 连续的删与加按顺序配成对, 多出来的一边留空 */
export type SplitRow = { kind: "hunk"; text: string } | { kind: "pair"; left?: DiffRow; right?: DiffRow }

export function pairRows(rows: readonly DiffRow[]): SplitRow[] {
  const out: SplitRow[] = []
  let dels: DiffRow[] = []
  let adds: DiffRow[] = []
  const flush = () => {
    for (let i = 0; i < Math.max(dels.length, adds.length); i++) out.push({ kind: "pair", left: dels[i], right: adds[i] })
    dels = []
    adds = []
  }
  for (const r of rows) {
    if (r.kind === "del") {
      if (adds.length) flush()
      dels.push(r)
    } else if (r.kind === "add") adds.push(r)
    else {
      flush()
      out.push(r.kind === "hunk" ? { kind: "hunk", text: r.text } : { kind: "pair", left: r, right: r })
    }
  }
  flush()
  return out
}

/** 一次文本替换: 把 [from, to) 换成 text, 之后选区落在 [start, end) */
export interface TextEdit {
  from: number
  to: number
  text: string
  start: number
  end: number
}

export const applyEdit = (value: string, e: TextEdit) => value.slice(0, e.from) + e.text + value.slice(e.to)

/** Tab / Shift+Tab: 选区跨行或反缩进时整行处理, 否则在光标处插入 unit; 没有可改的返回 null */
export function indent(value: string, start: number, end: number, unit: string, outdent: boolean): TextEdit | null {
  const multi = value.slice(start, end).includes("\n")
  if (!multi && !outdent) return { from: start, to: end, text: unit, start: start + unit.length, end: start + unit.length }
  const from = value.lastIndexOf("\n", start - 1) + 1
  const to = end > start && value[end - 1] === "\n" ? end - 1 : end
  const lineEnd = value.indexOf("\n", to)
  const stop = multi ? to : lineEnd < 0 ? value.length : lineEnd
  const lines = value.slice(from, stop).split("\n")
  const cuts = lines.map((l) => (outdent ? Math.min(unit.length, l.match(/^[ \t]*/)![0].length) : -unit.length))
  if (outdent && cuts.every((c) => c === 0)) return null
  const text = lines.map((l, i) => (outdent ? l.slice(cuts[i]) : unit + l)).join("\n")
  const total = cuts.reduce((a, c) => a + c, 0)
  return { from, to: stop, text, start: Math.max(from, start - cuts[0]), end: Math.max(from, end - total) }
}

/** 单行形态: 换行压成空格 (粘贴进来的多行文字) */
export const singleLine = (v: string) => v.replace(/\r?\n/g, " ")

/** 颜色变量, 全部取 HX-UI 令牌, 亮暗跟随主题; 语法色另由 shiki 的 One Light / One Dark Pro 给 */
export const EDITOR_VARS: Record<string, string> = {
  "--hx-code-fg": "var(--foreground)",
  "--hx-code-muted": "var(--muted-foreground)",
  "--hx-code-ln": "color-mix(in oklab, var(--muted-foreground) 70%, transparent)",
  "--hx-code-border": "var(--border)",
  "--hx-code-hl": "color-mix(in oklab, var(--brand) 9%, transparent)",
  "--hx-code-hl-bar": "var(--brand)",
  "--hx-code-add": "color-mix(in oklab, var(--success) 14%, transparent)",
  "--hx-code-del": "color-mix(in oklab, var(--destructive) 14%, transparent)",
  "--hx-code-add-fg": "var(--success)",
  "--hx-code-del-fg": "var(--destructive)",
}
