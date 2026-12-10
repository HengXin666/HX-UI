"use client"

// Tree 的行内部件: 复选框, 连接线, 拖放落点标记, 就地改名输入框, 以及 rowProps 的合并
import * as React from "react"
import { CheckIcon, MinusIcon, RotateCwIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { CheckState, DropPosition, TreeRow } from "@/components/ui/tree-model"
import type { TreeRowProps } from "@/components/ui/tree-types"

/** 行首留白 (px), 连接线的横坐标从这里算 */
export const PAD = 6
/** 箭头热区边长 (px), 与参考的目录树一致 (size-5); 缩进比它窄时会盖住上一级图标的左半, 正好让箭头落在父级图标下方 */
export const CHEVRON = 20
/** 行间距 (px, 对应 gap-0.5); 连接线与插入线要跨过它 */
export const ROW_GAP = 2
/** 箭头图标在热区里的左边距 (px): (20 - 14) / 2 */
const CHEVRON_INSET = 3
/** 行内元素间距 (px, 对应 gap-1.5), 懒加载提示与子行图标对齐用 */
export const ITEM_GAP = 6
const SKELETON_ROWS = [72, 56, 64, 44]
const NO_IDS: readonly string[] = []
/** 要渲染的一条: 树行, 或懒加载时跟在枝后面的 "加载中" / "加载失败" 提示 */
export type Line<T> = { kind: "row" | "loading" | "error"; row: TreeRow<T> }
// 提示行的 key 后缀用节点 id 里不会有的字符
export const lineKey = (line: Line<unknown>) => (line.kind === "row" ? line.row.node.id : `${line.row.node.id}\u0000${line.kind}`)

/** 懒加载失败: 原因 + 重试, 只给鼠标; 读屏从枝的 aria-description 读到原因, 键盘在枝上按 Enter 重试 */
export function TreeLoadError({ reason, onRetry, left, exiting, ref }: { reason: string; onRetry: () => void; left: number; exiting: boolean; ref: React.Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} aria-hidden inert={exiting || undefined} data-slot="tree-error" className="flex items-center gap-2 py-1 text-xs text-destructive" style={{ paddingLeft: left }}>
      <span className="min-w-0 truncate">{reason}</span>
      <button
        type="button"
        tabIndex={-1}
        onClick={onRetry}
        className="inline-flex shrink-0 items-center gap-1 rounded px-1 text-muted-foreground transition-colors hover:text-foreground"
      >
        <RotateCwIcon className="size-3" />
        重试
      </button>
    </div>
  )
}

/** 禁用原因的悬停提示; 没有原因时原样返回子元素. 需要外层 TooltipProvider (Tree 根部有一个) */
export function ReasonTip({ reason, children }: { reason?: string; children: React.ReactElement }) {
  if (!reason) return children
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="right">{reason}</TooltipContent>
    </Tooltip>
  )
}

/** 受控 / 非受控的 string[] 状态 */
export function useIdList(value: readonly string[] | undefined, initial: readonly string[] | undefined) {
  const [inner, setInner] = React.useState<readonly string[]>(initial ?? NO_IDS)
  return [value ?? inner, setInner] as const
}

/** 整棵树在加载: 骨架行 */
export function TreeSkeleton({ rowClass, indent, className, style }: { rowClass: string; indent: number; className?: string; style?: React.CSSProperties }) {
  return (
    <div data-slot="tree" aria-busy="true" className={cn("grid gap-0.5", className)} style={style}>
      {SKELETON_ROWS.map((w, i) => (
        <div key={i} className={cn("flex items-center gap-1.5", rowClass)} style={{ paddingLeft: PAD + CHEVRON + ITEM_GAP + (i % 2) * indent }}>
          <Skeleton className="size-4 rounded" />
          <Skeleton className="h-3 rounded" style={{ width: `${w}%` }} />
        </div>
      ))}
    </div>
  )
}

export function TreeCheck({ state }: { state: CheckState }) {
  const on = state !== false
  return (
    <span
      aria-hidden
      data-state={state === "indeterminate" ? "indeterminate" : on ? "checked" : "unchecked"}
      className={cn(
        "grid size-3.5 shrink-0 place-items-center rounded-[4px] border border-input transition-colors duration-150",
        on && "border-primary bg-primary text-primary-foreground"
      )}
    >
      {state === "indeterminate" ? <MinusIcon className="size-3" strokeWidth={3} /> : on ? <CheckIcon className="size-3" strokeWidth={3} /> : null}
    </span>
  )
}

/** 连接线: 祖先层还有后续兄弟的画贯穿竖线, 自己这层画 ├ 或 └; 竖线落在父级箭头的中线上, 上下各伸出 ROW_GAP 跨过行间距 */
export function Guides({ row, indent }: { row: TreeRow<unknown>; indent: number }) {
  if (row.depth === 0) return null
  const x = (level: number) => PAD + level * indent + CHEVRON / 2
  const own = row.depth - 1
  // 横线: 枝连到自己的箭头图标, 叶子 (没有箭头) 连到图标前 4px
  const arm = row.branch ? indent - CHEVRON / 2 + CHEVRON_INSET : indent + CHEVRON / 2 - 4
  return (
    <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0">
      {/* x(level) 这条竖线连着第 level+1 层的兄弟: 路径上那一层的祖先后面还有兄弟才画 */}
      {row.guides.slice(1).map((on, level) =>
        on ? <span key={level} className="absolute w-px bg-border" style={{ left: x(level), top: -ROW_GAP, bottom: -ROW_GAP }} /> : null
      )}
      <span
        className="absolute w-px bg-border"
        style={{ left: x(own), top: -ROW_GAP, ...(row.last ? { height: `calc(50% + ${ROW_GAP}px)` } : { bottom: -ROW_GAP }) }}
      />
      <span className="absolute top-1/2 h-px bg-border" style={{ left: x(own), width: arm }} />
    </span>
  )
}

/** 拖放落点: 之前 / 之后画一条从该层级起的插入线 (落在行间距正中), 放入画整行的框 */
export function DropMark({ position, left }: { position: DropPosition; left: number }) {
  if (position === "inside") {
    return <span aria-hidden data-slot="tree-drop" className="pointer-events-none absolute inset-0 rounded-md bg-primary/10 ring-2 ring-primary/70 ring-inset" />
  }
  return (
    <span
      aria-hidden
      data-slot="tree-drop"
      className="pointer-events-none absolute right-1 h-0.5 rounded-full bg-primary"
      style={{ left, ...(position === "before" ? { top: -ROW_GAP / 2 - 1 } : { bottom: -ROW_GAP / 2 - 1 }) }}
    />
  )
}

/** 就地改名: Enter / 失焦保存, Esc 取消; 按键与点击不冒泡到树 (树会把字母当跳转, 把点击当选中). onDone 的 name 为 null 表示没改 */
export function TreeRenameInput({ value, onDone }: { value: string; onDone: (name: string | null, refocus: boolean) => void }) {
  const [text, setText] = React.useState(value)
  const done = React.useRef(false)
  const finish = (next: string | null, refocus: boolean) => {
    if (done.current) return
    done.current = true
    const name = next?.trim()
    onDone(!name || name === value ? null : name, refocus)
  }
  const stop = (e: React.SyntheticEvent) => e.stopPropagation()
  return (
    <input
      autoFocus
      data-slot="tree-rename"
      aria-label="名称"
      value={text}
      spellCheck={false}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => finish(text, false)}
      onClick={stop}
      onDoubleClick={stop}
      onPointerDown={stop}
      onContextMenu={stop}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.nativeEvent.isComposing) return
        if (e.key === "Enter") {
          e.preventDefault()
          finish(text, true)
        } else if (e.key === "Escape") {
          e.preventDefault()
          finish(null, true)
        }
      }}
      className="h-6 w-full min-w-0 rounded-sm border border-ring bg-background px-1.5 text-inherit outline-none ring-2 ring-ring/30 selection:bg-primary/25"
    />
  )
}

type AnyHandler = (e: React.SyntheticEvent) => void

/** 合并 rowProps 与树自己的行属性: 树的属性优先, className 拼接, style 里树的值优先, 同名事件先调用户的, 用户 preventDefault 就不再调树的 */
export function mergeRowProps(own: TreeRowProps, extra: TreeRowProps | undefined): TreeRowProps {
  if (!extra) return own
  const out: Record<string, unknown> = { ...extra, ...own }
  const ownMap = own as Record<string, unknown>
  for (const [key, value] of Object.entries(extra)) {
    const mine = ownMap[key]
    if (!/^on[A-Z]/.test(key) || typeof value !== "function" || typeof mine !== "function") continue
    out[key] = (e: React.SyntheticEvent) => {
      ;(value as AnyHandler)(e)
      if (!e.defaultPrevented) (mine as AnyHandler)(e)
    }
  }
  out.className = cn(own.className, extra.className)
  out.style = { ...extra.style, ...own.style }
  return out as TreeRowProps
}
