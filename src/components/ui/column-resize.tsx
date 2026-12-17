"use client"

/**
 * 列宽拖拽: 网格的每一列拖表头右边缘改宽, 双击自适应, 方向键微调, 宽度按浏览器存起来, 一键重置.
 *
 * 用法: 容器挂 rootRef 和 style (带 --hx-cols 变量), 每一行 (表头也是一行) 写
 * grid-template-columns: var(--hx-cols), 所以多层缩进的树也共用同一套列; 每个格子标 data-col={id}
 * (双击自适应按它找这一列的格子); 表头格子 position: relative, 里面放 <ColumnResizeHandle {...cols.handle(id)} />.
 *
 * 拖动时用 pointer capture + rAF 直接改容器上的变量, 行不重渲染; 松手才写回状态和存储.
 * 双击: 临时把这一列换成 max-content, 量 data-col 格子里最宽的一个, 再设成它. 纯逻辑见 column-resize-model.ts.
 */
import * as React from "react"
import { cn } from "@/lib/utils"
import {
  COLS_VAR,
  clampWidth,
  columnTemplate,
  keyWidth,
  parseWidths,
  withWidth,
  type ColumnSpec,
  type ColumnWidths,
} from "./column-resize-model"

export type { ColumnSpec, ColumnWidths } from "./column-resize-model"

/** 持久化存储, 默认 localStorage */
export interface ColumnStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export interface UseColumnWidthsOptions {
  columns: readonly ColumnSpec[]
  /** 给了就存 (每个浏览器一份); 不给只在内存 */
  storageKey?: string
  storage?: ColumnStorage
}

export interface ColumnResizeHandleProps {
  spec: ColumnSpec
  width: () => number
  onPreview: (w: number) => void
  onCommit: (w: number | undefined) => void
  onAutoFit: () => void
  label?: string
  /** 列间距 (px), 把手居中在间隙里; 默认 12 */
  gap?: number
  className?: string
}

export interface ColumnWidthsApi {
  template: string
  widths: ColumnWidths
  /** 有拖过的列 (可以显示 重置列宽) */
  custom: boolean
  setWidth: (id: string, w: number | undefined) => void
  reset: () => void
  rootRef: React.RefObject<HTMLDivElement | null>
  style: React.CSSProperties
  handle: (id: string, label?: string) => ColumnResizeHandleProps
}

function store(o: UseColumnWidthsOptions): ColumnStorage | undefined {
  if (!o.storageKey || typeof window === "undefined") return undefined
  try {
    return o.storage ?? window.localStorage
  } catch {
    return undefined
  }
}

export function useColumnWidths(options: UseColumnWidthsOptions): ColumnWidthsApi {
  const { columns, storageKey } = options
  const rootRef = React.useRef<HTMLDivElement | null>(null)
  const [widths, setWidths] = React.useState<ColumnWidths>(() => parseWidths(storageKey ? store(options)?.getItem(storageKey) : null, columns))
  const template = columnTemplate(columns, widths)
  const live = React.useRef({ columns, widths, options })
  live.current = { columns, widths, options }

  const save = React.useCallback((next: ColumnWidths) => {
    const o = live.current.options
    const s = store(o)
    if (s && o.storageKey) {
      try {
        if (Object.keys(next).length) s.setItem(o.storageKey, JSON.stringify(next))
        else s.removeItem(o.storageKey)
      } catch {
        /* 存储满了或被禁用: 只在内存 */
      }
    }
  }, [])

  const setWidth = React.useCallback(
    (id: string, w: number | undefined) => {
      const spec = live.current.columns.find((c) => c.id === id)
      if (!spec) return
      const next = withWidth(live.current.widths, spec, w)
      setWidths(next)
      save(next)
    },
    [save],
  )

  const reset = React.useCallback(() => {
    setWidths({})
    save({})
  }, [save])

  /** 这一列现在的像素宽: 拖过的取存的, 否则量第一个格子 */
  const current = React.useCallback((spec: ColumnSpec) => {
    const w = live.current.widths[spec.id]
    if (w !== undefined) return w
    const cell = rootRef.current?.querySelector<HTMLElement>(`[data-col="${CSS.escape(spec.id)}"]`)
    return clampWidth(spec, cell ? cell.getBoundingClientRect().width : (spec.width ?? spec.min))
  }, [])

  const preview = React.useCallback((spec: ColumnSpec, w: number) => {
    const { columns: cs, widths: ws } = live.current
    rootRef.current?.style.setProperty(COLS_VAR, columnTemplate(cs, withWidth(ws, spec, w)))
  }, [])

  const autoFit = React.useCallback(
    (spec: ColumnSpec) => {
      const root = rootRef.current
      if (!root) return
      const { columns: cs, widths: ws } = live.current
      root.style.setProperty(COLS_VAR, columnTemplate(cs, ws, spec.id))
      let max = 0
      root.querySelectorAll<HTMLElement>(`[data-col="${CSS.escape(spec.id)}"]`).forEach((el) => {
        max = Math.max(max, el.getBoundingClientRect().width)
      })
      root.style.setProperty(COLS_VAR, columnTemplate(cs, ws))
      if (max > 0) setWidth(spec.id, Math.ceil(max) + 1)
    },
    [setWidth],
  )

  const handle = (id: string, label?: string): ColumnResizeHandleProps => {
    const spec = columns.find((c) => c.id === id)
    if (!spec) throw new Error(`useColumnWidths: 没有列 ${id}`)
    return {
      spec,
      label,
      width: () => current(spec),
      onPreview: (w) => preview(spec, w),
      onCommit: (w) => setWidth(id, w),
      onAutoFit: () => autoFit(spec),
    }
  }

  return {
    template,
    widths,
    custom: Object.keys(widths).length > 0,
    setWidth,
    reset,
    rootRef,
    style: { [COLS_VAR]: template } as React.CSSProperties,
    handle,
  }
}

/** 表头格子右边缘的把手. 格子要 position: relative */
export function ColumnResizeHandle({ spec, width, onPreview, onCommit, onAutoFit, label, gap = 12, className }: ColumnResizeHandleProps) {
  const [drag, setDrag] = React.useState(false)
  const [now, setNow] = React.useState<number | undefined>(undefined)
  const raf = React.useRef(0)
  if (spec.resizable === false) return null

  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    e.preventDefault()
    const el = e.currentTarget
    el.setPointerCapture(e.pointerId)
    const x0 = e.clientX
    const w0 = width()
    let w = w0
    setDrag(true)
    const move = (ev: PointerEvent) => {
      w = clampWidth(spec, w0 + ev.clientX - x0)
      cancelAnimationFrame(raf.current)
      raf.current = requestAnimationFrame(() => onPreview(w))
    }
    const up = () => {
      cancelAnimationFrame(raf.current)
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerup", up)
      el.removeEventListener("pointercancel", up)
      setDrag(false)
      if (w !== w0) onCommit(w)
    }
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerup", up)
    el.addEventListener("pointercancel", up)
  }

  const key = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault()
      const w = keyWidth(spec, width(), e.key === "ArrowLeft" ? -1 : 1, e.shiftKey)
      onCommit(w)
      setNow(w)
    } else if (e.key === "Enter") {
      e.preventDefault()
      onAutoFit()
    } else if (e.key === "Home") {
      e.preventDefault()
      onCommit(undefined)
      setNow(undefined)
    }
  }

  const name = label ?? spec.id
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={`调整列宽: ${name}`}
      aria-valuemin={spec.min}
      aria-valuemax={spec.max}
      aria-valuenow={now}
      tabIndex={0}
      title={`拖动改 ${name} 的宽度, 双击自适应`}
      data-slot="column-resize-handle"
      data-dragging={drag || undefined}
      onPointerDown={down}
      onDoubleClick={(e) => {
        e.preventDefault()
        onAutoFit()
      }}
      onKeyDown={key}
      onFocus={() => setNow(width())}
      style={{ right: -(gap / 2 + 8) }}
      className={cn(
        "group/col absolute inset-y-0 z-10 flex w-4 cursor-col-resize touch-none select-none justify-center outline-none",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "h-full w-px rounded-full bg-border opacity-0 motion-safe:transition-[opacity,transform] motion-safe:duration-150",
          "group-hover/col:opacity-100 group-focus-visible/col:w-0.5 group-focus-visible/col:bg-ring group-focus-visible/col:opacity-100",
          "group-data-[dragging]/col:w-0.5 group-data-[dragging]/col:bg-primary group-data-[dragging]/col:opacity-100",
        )}
      />
    </div>
  )
}
