"use client"

/**
 * 树选择: 下拉里放一棵 Tree, 选目录, 分类, 部门.
 *
 *   <TreeSelect nodes={folders} value={target} onChange={setTarget} placeholder="选择目标目录" />
 *
 * 单选: 点行选中并收起, 箭头 (或左右键) 只开合; 选中值显示为路径 "文档 / 2024".
 * 多选 (multiple): 级联勾选, 同 Tree 的 checkboxes; 触发器只列最上层勾选的节点.
 * 懒加载, 禁用原因, 加载失败重试都由 Tree 提供; 展开状态在下拉关闭后保留.
 */
import * as React from "react"
import { ChevronDownIcon, XIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { useFieldControl } from "@/components/ui/field"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tree } from "@/components/ui/tree"
import { indexTree, textOf, type TreeNode } from "@/components/ui/tree-model"
import type { TreeProps } from "@/components/ui/tree-types"

type TreePassThrough<T> = Pick<TreeProps<T>, "nodes" | "loadChildren" | "defaultExpanded" | "lines" | "indent" | "size" | "loading" | "empty" | "renderLabel" | "animation">

interface TreeSelectBase<T> extends TreePassThrough<T> {
  placeholder?: string
  disabled?: boolean
  /** 触发器右侧出现清空按钮 */
  clearable?: boolean
  /** 同时显示在触发器上的最多几个 (多选), 默认 2, 其余显示 +N */
  maxTags?: number
  /** 下拉面板的 class, 默认与触发器同宽, 最高 320px 内滚动 */
  contentClassName?: string
  className?: string
  id?: string
  "aria-label"?: string
  "aria-labelledby"?: string
  "aria-describedby"?: string
  "aria-invalid"?: boolean
  "aria-required"?: boolean
}

export interface TreeSelectSingleProps<T = unknown> extends TreeSelectBase<T> {
  multiple?: false
  value?: string | null
  defaultValue?: string | null
  onChange?: (value: string | null, node: TreeNode<T> | null) => void
}

export interface TreeSelectMultipleProps<T = unknown> extends TreeSelectBase<T> {
  multiple: true
  value?: readonly string[]
  defaultValue?: readonly string[]
  onChange?: (value: string[]) => void
}

export type TreeSelectProps<T = unknown> = TreeSelectSingleProps<T> | TreeSelectMultipleProps<T>

const asList = (v: string | null | undefined | readonly string[]): readonly string[] => (v == null ? [] : typeof v === "string" ? [v] : v)

function TreeSelect<T = unknown>(props: TreeSelectProps<T>) {
  const {
    nodes, loadChildren, defaultExpanded, lines, indent, size, loading, empty, renderLabel, animation,
    placeholder = "请选择", clearable = false, maxTags = 2, contentClassName, className, multiple = false,
  } = props
  const field = useFieldControl({
    id: props.id, disabled: props.disabled, "aria-describedby": props["aria-describedby"], "aria-invalid": props["aria-invalid"], "aria-required": props["aria-required"],
  })
  const [open, setOpen] = React.useState(false)
  const [inner, setInner] = React.useState(() => asList(props.defaultValue))
  const selected = props.value !== undefined ? asList(props.value) : inner
  const index = React.useMemo(() => indexTree(nodes), [nodes])

  const pathOf = (id: string) => {
    const out: string[] = []
    for (let at: string | null | undefined = id; at; at = index.parentOf.get(at)) {
      const node = index.byId.get(at)
      out.unshift(node ? textOf(node) : at)
    }
    return out
  }
  // 展开集并上已选节点的祖先; 初始一次, 每次打开再并一次 (值或 nodes 可能在关着时变了), 不动用户已有的展开
  const withAncestors = (base: Iterable<string>) => {
    const ids = new Set(base)
    for (const id of selected) for (let p = index.parentOf.get(id); p; p = index.parentOf.get(p)) ids.add(p)
    return [...ids]
  }
  const [expanded, setExpanded] = React.useState<string[]>(() => withAncestors(defaultExpanded ?? []))
  const onOpenChange = (next: boolean) => {
    if (next) {
      const merged = withAncestors(expanded)
      if (merged.length !== expanded.length) setExpanded(merged)
    }
    setOpen(next)
  }

  const commit = (ids: string[]) => {
    if (props.value === undefined) setInner(ids)
    if (props.multiple) props.onChange?.(ids)
    else props.onChange?.(ids[0] ?? null, (ids[0] && index.byId.get(ids[0])) || null)
  }

  // 多选只列最上层勾选的: 父节点勾上时不再列它的后代
  const shown = multiple ? selected.filter((id) => !selected.includes(index.parentOf.get(id) ?? "")) : selected
  const text = multiple ? shown.slice(0, maxTags).map((id) => pathOf(id).at(-1)) : shown.map((id) => pathOf(id).join(" / "))
  const more = multiple ? shown.length - maxTags : 0

  return (
    <div data-slot="tree-select" className={cn("relative w-full", className)}>
      <Popover open={open} onOpenChange={onOpenChange}>
        <PopoverTrigger asChild>
          <button
            type="button"
            role="combobox"
            aria-expanded={open}
            aria-haspopup="tree"
            aria-label={props["aria-label"]}
            aria-labelledby={props["aria-labelledby"]}
            {...field}
            data-placeholder={shown.length ? undefined : ""}
            className={cn(
              "flex h-9 w-full items-center gap-2 rounded-md border border-input bg-transparent px-3 text-left text-sm shadow-xs transition-[color,box-shadow] outline-none",
              "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50",
              "aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-placeholder:text-muted-foreground dark:bg-input/30 dark:hover:bg-input/50",
              clearable && shown.length > 0 && "pr-14"
            )}
          >
            <span className="flex min-w-0 flex-1 items-center gap-1">
              {shown.length === 0 ? (
                <span className="truncate">{placeholder}</span>
              ) : multiple ? (
                <>
                  {text.map((t, i) => (
                    <span key={shown[i]} className="max-w-32 truncate rounded bg-secondary px-1.5 py-0.5 text-xs text-secondary-foreground">{t}</span>
                  ))}
                  {more > 0 && <span className="shrink-0 text-xs text-muted-foreground tabular-nums">+{more}</span>}
                </>
              ) : (
                <span className="truncate">{text[0]}</span>
              )}
            </span>
            <ChevronDownIcon aria-hidden className={cn("size-4 shrink-0 opacity-50 transition-transform duration-150 motion-reduce:transition-none", open && "rotate-180")} />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" aria-label={props["aria-label"] ?? placeholder} className={cn("max-h-80 w-(--radix-popover-trigger-width) min-w-56 overflow-y-auto p-1.5", contentClassName)}>
          <Tree<T>
            aria-label={props["aria-label"] ?? placeholder}
            nodes={nodes}
            loadChildren={loadChildren}
            expanded={expanded}
            onExpandedChange={setExpanded}
            selectionMode={multiple ? "multiple" : "single"}
            checkboxes={multiple}
            selected={selected}
            onSelectedChange={(ids) => {
              commit(ids)
              if (!multiple) setOpen(false)
            }}
            expandOnClick={multiple}
            lines={lines}
            indent={indent}
            size={size}
            loading={loading}
            empty={empty}
            renderLabel={renderLabel}
            animation={animation}
          />
        </PopoverContent>
      </Popover>
      {clearable && shown.length > 0 && !field.disabled && (
        <button
          type="button"
          aria-label="清空"
          onClick={() => commit([])}
          className="absolute top-1/2 right-8 grid size-5 -translate-y-1/2 place-items-center rounded text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <XIcon className="size-3.5" />
        </button>
      )}
    </div>
  )
}

export { TreeSelect }
