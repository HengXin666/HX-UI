"use client"

// Tree 的拖放: 原生 HTML 拖放 (只有鼠标 / 笔按下时才把行设成可拖, 触屏长按留给菜单), 算落点, 停在收起的枝上自动展开
import * as React from "react"
import { dropPosition, textOf, type DropPosition, type TreeRow } from "@/components/ui/tree-model"

/** 拖着停在收起的枝上多久后自动展开 (ms) */
const HOVER_EXPAND_MS = 600
const MIME = "application/x-hx-tree-node"

export interface TreeDrop {
  id: string
  position: DropPosition
}

interface Options<T> {
  /** 这一行现在能不能拖 (未开拖放, 禁用, 改名中都返回 false) */
  canDrag: (row: TreeRow<T>) => boolean
  /** 落点是否允许 (内置规则 + 调用方的 canDrop) */
  allowed: (dragId: string, targetId: string, position: DropPosition) => boolean
  onDrop: (dragId: string, targetId: string, position: DropPosition) => void
  /** 停在收起的枝上够久: 展开它 */
  onHoverExpand: (id: string) => void
}

export function useTreeDrag<T>({ canDrag, allowed, onDrop, onHoverExpand }: Options<T>) {
  const [dragId, setDragId] = React.useState<string | null>(null)
  const [over, setOver] = React.useState<TreeDrop | null>(null)
  const drag = React.useRef<string | null>(null)
  const target = React.useRef<TreeDrop | null>(null)
  const hover = React.useRef<{ id: string; timer: ReturnType<typeof setTimeout> } | null>(null)
  const expandRef = React.useRef(onHoverExpand)
  expandRef.current = onHoverExpand

  const stopHover = () => {
    if (hover.current) clearTimeout(hover.current.timer)
    hover.current = null
  }
  React.useEffect(() => stopHover, [])

  const show = (next: TreeDrop | null) => {
    target.current = next
    setOver((cur) => (cur?.id === next?.id && cur?.position === next?.position ? cur : next))
  }
  const clear = () => {
    drag.current = null
    setDragId(null)
    show(null)
    stopHover()
  }

  const rowHandlers = (row: TreeRow<T>) => {
    const { id } = row.node
    return {
      onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
        e.currentTarget.draggable = e.pointerType !== "touch" && canDrag(row)
      },
      onDragStart: (e: React.DragEvent<HTMLDivElement>) => {
        if (!canDrag(row)) return e.preventDefault()
        e.dataTransfer.setData(MIME, id)
        e.dataTransfer.setData("text/plain", textOf(row.node))
        e.dataTransfer.effectAllowed = "move"
        drag.current = id
        setDragId(id)
      },
      onDragOver: (e: React.DragEvent<HTMLDivElement>) => {
        const from = drag.current
        if (!from) return
        const r = e.currentTarget.getBoundingClientRect()
        const position = dropPosition(row, (e.clientY - r.top) / r.height)
        if (!allowed(from, id, position)) {
          if (target.current?.id === id) show(null)
          stopHover()
          return
        }
        e.preventDefault()
        e.dataTransfer.dropEffect = "move"
        show({ id, position })
        if (position === "inside" && row.branch && !row.expanded) {
          if (hover.current?.id !== id) {
            stopHover()
            hover.current = { id, timer: setTimeout(() => expandRef.current(id), HOVER_EXPAND_MS) }
          }
        } else stopHover()
      },
      onDragLeave: (e: React.DragEvent<HTMLDivElement>) => {
        if (target.current?.id !== id || e.currentTarget.contains(e.relatedTarget as Node | null)) return
        show(null)
        stopHover()
      },
      onDrop: (e: React.DragEvent<HTMLDivElement>) => {
        const from = drag.current
        const to = target.current
        if (!from || !to) return
        e.preventDefault()
        clear()
        onDrop(from, to.id, to.position)
      },
      onDragEnd: clear,
    }
  }

  return { dragId, over, rowHandlers }
}
