"use client"

/**
 * 代码编辑框: VS Code 式的等宽输入, 语法高亮 (shiki, 按需加载), 行号, 模板占位符装饰, 与原文对比.
 *
 *   <CodeEditor value={text} onValueChange={setText} language="markdown" decorations={TEMPLATE_DECORATIONS} />
 *   <CodeEditor multiline={false} value={expr} onValueChange={setExpr} language="js" onEnter={run} />
 *   <CodeEditor readOnly value={json} language="json" height={240} />
 *   <CodeEditor original={before} value={after} diff="split" language="markdown" />
 *
 * 输入层是一个透明文字的原生 textarea (光标, 选区, 输入法, 撤销都是原生的), 叠在同排版的高亮层上;
 * textarea 自己从不滚动, 高度始终等于内容, 由外面一层限高并滚动, 两层一起原生滚, 不会错位.
 */

import * as React from "react"
import { cn } from "@/lib/utils"
import { ONE_AUTO } from "@/lib/code/highlight"
import { useHighlight } from "@/lib/code/use-highlight"
import { useFieldControl } from "@/components/ui/field"
import { CodeLines, lineVars } from "@/components/ui/code-lines"
import { CodeDiff, type CodeDiffMode } from "@/components/ui/code-diff"
import { applyEdit, EDITOR_VARS, indent, singleLine, type CodeDecoration, type TextEdit } from "@/components/ui/code-editor-model"

export { TEMPLATE_DECORATIONS, type CodeDecoration } from "@/components/ui/code-editor-model"
export type { CodeDiffMode } from "@/components/ui/code-diff"

const LINE = 22
/** 上下内边距: 单行时与 Input 同高 (36px 含边框) */
const PAD_Y = { single: 6, multi: 7 }
const LN_PAD = "0.75rem"

export interface CodeEditorProps extends Omit<React.ComponentProps<"textarea">, "value" | "defaultValue" | "onChange" | "children" | "wrap" | "rows"> {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** shiki 语言名或别名 (markdown, md, json, ts ...); 不认识或 "plaintext" 时不高亮 */
  language?: string
  /** false: 单行输入, 换行压成空格, Enter 调 onEnter, 不显示行号 */
  multiline?: boolean
  /** 默认多行时显示 */
  lineNumbers?: boolean
  /** "auto" (默认): 随内容长高, 在 minLines 与 maxLines 之间, 超出滚动; 数字: 固定像素高度, 超出滚动 */
  height?: "auto" | number
  minLines?: number
  maxLines?: number
  /** 长行折行 (默认 false, 横向滚动) */
  wrap?: boolean
  /** 只读: 可选中复制, 不能改 */
  readOnly?: boolean
  /** 文字装饰, 如 TEMPLATE_DECORATIONS 标出 {{变量}} 与 {{#if}} */
  decorations?: readonly CodeDecoration[]
  /** 底色高亮的行号 */
  highlightLines?: Iterable<number>
  startLine?: number
  /** Tab 插入的空格数 (默认 2); Esc 之后的一次 Tab 照常移走焦点 */
  tabSize?: number
  /** 单行形态按 Enter */
  onEnter?: (value: string) => void
  /** 给了就显示与它的差异 (只读) */
  original?: string
  /** diff 的排法, 默认 "inline" */
  diff?: CodeDiffMode
  /** diff 只留改动上下几行 */
  diffContext?: number
  /** diff 两边一样时的说明 */
  diffEmptyText?: string
}

function CodeEditor({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  language = "plaintext",
  multiline = true,
  lineNumbers: lineNumbersProp,
  height = "auto",
  minLines,
  maxLines,
  wrap = false,
  readOnly = false,
  decorations,
  highlightLines,
  startLine = 1,
  tabSize = 2,
  onEnter,
  original,
  diff = "inline",
  diffContext,
  diffEmptyText = "没有改动",
  className,
  style,
  ref,
  onKeyDown,
  onFocus,
  onBlur,
  placeholder,
  ...rest
}: CodeEditorProps) {
  const field = useFieldControl(rest)
  const [inner, setInner] = React.useState(defaultValue)
  const value = valueProp ?? inner
  const setValue = (v: string) => {
    if (valueProp === undefined) setInner(v)
    onValueChange?.(v)
  }
  const [typing, setTyping] = React.useState(false)
  const tabEscape = React.useRef(false)
  const ta = React.useRef<HTMLTextAreaElement | null>(null)
  const setRef = React.useCallback(
    (el: HTMLTextAreaElement | null) => {
      ta.current = el
      if (typeof ref === "function") ref(el)
      else if (ref) ref.current = el
    },
    [ref],
  )

  const isDiff = original !== undefined
  const editable = !readOnly && !isDiff
  const lineNumbers = multiline && (lineNumbersProp ?? true)
  const { lines } = useHighlight(value, language, ONE_AUTO, editable && typing)
  const hl = React.useMemo(() => new Set(highlightLines ?? []), [highlightLines])
  const fold = multiline && wrap

  const padY = multiline ? PAD_Y.multi : PAD_Y.single
  const box = (n: number) => n * LINE + padY * 2
  const scroll: React.CSSProperties = !multiline
    ? { height: box(1) }
    : typeof height === "number"
      ? { height }
      : { minHeight: box(minLines ?? (isDiff || readOnly ? 1 : 3)), maxHeight: maxLines ? box(maxLines) : undefined }

  const edit = (e: TextEdit) => {
    const el = ta.current
    if (!el) return
    el.setSelectionRange(e.from, e.to)
    // execCommand 保住原生撤销栈; 不支持时直接改值
    const ok = document.execCommand?.("insertText", false, e.text)
    if (!ok) setValue(applyEdit(value, e))
    requestAnimationFrame(() => el.setSelectionRange(e.start, e.end))
  }

  const keyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    onKeyDown?.(e)
    if (e.defaultPrevented || e.nativeEvent.isComposing || e.keyCode === 229) return
    const el = e.currentTarget
    if (e.key === "Escape") tabEscape.current = true
    else if (e.key === "Tab" && multiline && !tabEscape.current && !e.ctrlKey && !e.altKey && !e.metaKey) {
      e.preventDefault()
      const next = indent(el.value, el.selectionStart, el.selectionEnd, " ".repeat(tabSize), e.shiftKey)
      if (next) edit(next)
    } else if (e.key === "Enter" && !multiline) {
      e.preventDefault()
      onEnter?.(el.value)
    }
    if (e.key !== "Escape") tabEscape.current = false
  }

  const body = isDiff ? (
    <div className="py-[var(--hx-pad-y)] font-mono text-[13px] leading-[22px]">
      <CodeDiff original={original} value={value} language={language} mode={diff} context={diffContext} lineNumbers={lineNumbers} wrap={wrap} decorations={decorations} emptyText={diffEmptyText} />
    </div>
  ) : (
    <div className={cn("relative", fold ? "min-w-0" : "w-max min-w-full")} style={lineVars(lines.length, startLine, LN_PAD)}>
      <pre aria-hidden={editable || undefined} className="m-0 py-[var(--hx-pad-y)] font-mono text-[13px] leading-[22px]" style={{ tabSize }}>
        <code className="block">
          <CodeLines lines={lines} startLine={startLine} lineNumbers={lineNumbers} highlight={hl} wrap={fold} decorations={decorations} textClassName="pr-3" />
        </code>
      </pre>
      {editable && (
        <textarea
          {...field}
          ref={setRef}
          value={value}
          placeholder={placeholder}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          wrap={fold ? "soft" : "off"}
          rows={1}
          onChange={(e) => setValue(multiline ? e.target.value : singleLine(e.target.value))}
          onKeyDown={keyDown}
          onFocus={(e) => {
            setTyping(true)
            onFocus?.(e)
          }}
          onBlur={(e) => {
            setTyping(false)
            onBlur?.(e)
          }}
          className={cn(
            "absolute inset-y-0 right-0 m-0 resize-none overflow-hidden border-0 bg-transparent py-[var(--hx-pad-y)] pr-3 font-mono text-[13px] leading-[22px] text-transparent caret-[var(--hx-code-fg)] outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed",
            fold ? "whitespace-pre-wrap break-words" : "whitespace-pre",
          )}
          style={{ left: lineNumbers ? "var(--hx-gutter)" : 0, paddingLeft: lineNumbers ? 0 : "var(--hx-ln-pad)", tabSize }}
        />
      )}
    </div>
  )

  return (
    <div
      data-slot="code-editor"
      data-readonly={!editable || undefined}
      data-disabled={field.disabled || undefined}
      className={cn(
        "relative w-full min-w-0 overflow-hidden rounded-md border border-input bg-transparent text-[var(--hx-code-fg)] shadow-xs transition-[color,box-shadow] dark:bg-input/30",
        "focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 has-[textarea[aria-invalid=true]]:border-destructive has-[textarea[aria-invalid=true]]:ring-destructive/20 dark:has-[textarea[aria-invalid=true]]:ring-destructive/40",
        "data-[disabled]:opacity-50 [&_::selection]:bg-[color-mix(in_oklab,var(--info)_28%,transparent)] [&_[data-tk]]:[color:var(--shiki-light)] dark:[&_[data-tk]]:[color:var(--shiki-dark)]",
        className,
      )}
      style={{ ...EDITOR_VARS, ["--hx-pad-y" as string]: `${padY}px`, ...style } as React.CSSProperties}
    >
      <div
        className={cn("scrollbar-thin overflow-auto overscroll-contain", !multiline && "overflow-y-hidden")}
        style={scroll}
        tabIndex={editable ? undefined : 0}
        role={editable ? undefined : "region"}
        aria-label={editable ? undefined : (rest["aria-label"] ?? (isDiff ? "差异" : "代码"))}
      >
        {body}
      </div>
    </div>
  )
}

export { CodeEditor }
