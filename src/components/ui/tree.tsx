"use client"

/**
 * 树: 文件树, 目录, 组织架构, 分类筛选. 多级嵌套, 可折叠, 单选 / 多选 / 级联勾选, 懒加载, 连接线, 键盘导航,
 * 拖放移动, 行上右键菜单, 就地改名.
 *
 *   <Tree aria-label="文件" nodes={nodes} defaultExpanded={["src"]} onAction={(n) => open(n.id)} />
 *
 * 结构: 摊平成可见行 (见 tree-model.ts), 一个 role="tree" 下排 role="treeitem" (带 data-id),
 * 层级与位置用 aria-level / aria-setsize / aria-posinset 表达; 折叠的子树不进 DOM.
 * 焦点是 roving tabindex: 整棵树只占一个 Tab 位, 进来落在上次聚焦 (或第一个选中) 的行.
 * 键盘 (WAI-ARIA treeview): 上下 行, 右 展开 / 进第一个孩子, 左 收起 / 回父, Home / End 首尾,
 * Enter 展开收起枝 / 触发 onAction, Space 选中 (多选时切换), * 展开同级, 打字 跳到以它开头的行,
 * 多选另有 Shift+上下 / Shift+点击 连选, Ctrl/⌘+点击 切换, Ctrl/⌘+A 全选;
 * F2 改名, Alt+方向键 移动, ContextMenu 键 / Shift+F10 打开菜单.
 * 外观与 HX-CF-Drive 的目录树 (FolderTree) 和 hxoa 面板的工作区树一致: 行高 32px, 行间留 2px, 圆角行,
 * 悬停 accent/60, 选中 accent 底 + 1px border 描边, 20px 的箭头热区 (悬停变前景色), 每级缩进 16px, 默认无连接线.
 * 动效 (animation, 默认 "slide"): 展开时下方的行平滑让位, 子行随让出的空间自上而下依次淡入; 收起反过来, 播完才移除.
 * 由通用的 useUnfold (src/motion/use-unfold.ts) 驱动, 只动 transform / opacity; 收起中的行 inert + aria-hidden,
 * 不可聚焦也不被读屏读到, 键盘与选中逻辑只看真实的可见行. 箭头旋转 150ms. 减弱动效时全部直接到位.
 */

import * as React from "react"
import { ChevronRightIcon, LoaderCircleIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { ContextMenuPopup, useContextMenuTrigger, type ContextMenuEntry, type ContextMenuPoint } from "@/components/ui/context-menu"
import { useUnfold } from "@/motion/use-unfold"
import {
  TREE_KEYS, TREE_MOVE_KEYS, canMoveTo, checkState, flattenVisible, indexTree, isBranch, moveByKey, moveFocus, rangeIds,
  setExpanded, textOf, toggleCascade, toggleOne, typeahead, type DropPosition, type TreeNode, type TreeRow,
} from "@/components/ui/tree-model"
import { CHEVRON, DropMark, Guides, ITEM_GAP, PAD, ReasonTip, TreeCheck, TreeLoadError, TreeRenameInput, TreeSkeleton, lineKey, mergeRowProps, useIdList, type Line } from "@/components/ui/tree-parts"
import { useTreeDrag } from "@/components/ui/tree-drag"
import { useTreeLoad } from "@/components/ui/tree-load"
import { TooltipProvider } from "@/components/ui/tooltip"
import type { TreeItemState, TreeProps, TreeRowProps } from "@/components/ui/tree-types"

export type { TreeNode, TreeRow, CheckState, DropPosition, TreeMoveTarget } from "@/components/ui/tree-model"
export type { TreeAnimation, TreeItemState, TreeMenuActions, TreeProps, TreeRowProps, TreeSelectionMode } from "@/components/ui/tree-types"
export { flattenVisible, branchIds, subtreeIds, checkState, canMoveTo, moveNode, moveByKey } from "@/components/ui/tree-model"

const DEFAULT_INDENT = 16
/** 连按字母时, 两次按键间隔超过它就重新开始拼 */
const TYPEAHEAD_MS = 500
const ROW_SELECTOR = "[role=treeitem][data-id]"

/** 打开着的菜单: 哪一行, 弹出点, 打开时算好的菜单项 */
type OpenMenu = { id: string; at: ContextMenuPoint; items: readonly ContextMenuEntry[] }
const NO_ITEMS: readonly ContextMenuEntry[] = []

function Tree<T = unknown>({
  nodes,
  expanded: expandedProp,
  defaultExpanded,
  onExpandedChange,
  selectionMode = "single",
  selected: selectedProp,
  defaultSelected,
  onSelectedChange,
  checkboxes = false,
  onAction,
  loadChildren,
  expandOnClick = true,
  lines = false,
  indent = DEFAULT_INDENT,
  animation = "slide",
  size = "default",
  loading = false,
  empty = "暂无内容",
  renderLabel,
  draggable,
  onMove,
  canDrop,
  contextMenu,
  editing: editingProp,
  onEditingChange,
  onRename,
  rowProps,
  className,
  style,
  ...aria
}: TreeProps<T>) {
  const [expandedList, setExpandedInner] = useIdList(expandedProp, defaultExpanded)
  const [selectedList, setSelectedInner] = useIdList(selectedProp, defaultSelected)
  const { pending, failed, load } = useTreeLoad(loadChildren)
  const [focusId, setFocusId] = React.useState<string | null>(null)
  const anchor = React.useRef<string | null>(null)
  const typed = React.useRef({ text: "", at: 0 })
  const rowEls = React.useRef(new Map<string, HTMLDivElement>())
  const wantFocus = React.useRef(false)
  const [editingInner, setEditingInner] = React.useState<string | null>(null)
  const editing = editingProp !== undefined ? editingProp : editingInner
  const [menu, setMenu] = React.useState<OpenMenu | null>(null)
  const pendingRename = React.useRef<string | null>(null)

  const expandedSet = React.useMemo(() => new Set(expandedList), [expandedList])
  const selectedSet = React.useMemo(() => new Set(selectedList), [selectedList])
  const rows = React.useMemo(() => flattenVisible(nodes, expandedSet), [nodes, expandedSet])
  const index = React.useMemo(() => indexTree(nodes), [nodes])
  const multiple = selectionMode === "multiple"
  const cascade = multiple && checkboxes
  const display = React.useMemo(
    () =>
      rows.flatMap((row): Line<T>[] => {
        const hint = !row.expanded || row.node.children?.length ? null : pending.has(row.node.id) ? "loading" : failed.has(row.node.id) ? "error" : null
        return hint ? [{ kind: "row", row }, { kind: hint, row }] : [{ kind: "row", row }]
      }),
    [rows, pending, failed]
  )
  const unfold = useUnfold<Line<T>>(display, lineKey, animation)

  // 当前 Tab 停靠的行: 记住的焦点; 它被折进去了就落到最近的可见祖先; 都没有就第一个选中, 再没有就第一行
  const visible = React.useMemo(() => new Set(rows.map((r) => r.node.id)), [rows])
  const tabId = React.useMemo(() => {
    for (let id = focusId; id; id = index.parentOf.get(id) ?? null) if (visible.has(id)) return id
    return rows.find((r) => selectedSet.has(r.node.id))?.node.id ?? rows[0]?.node.id ?? null
  }, [focusId, index, visible, rows, selectedSet])

  React.useEffect(() => {
    if (!wantFocus.current || !tabId) return
    wantFocus.current = false
    rowEls.current.get(tabId)?.focus()
  }, [tabId])

  const focusRow = (id: string) => {
    wantFocus.current = true
    setFocusId(id)
    // 同一行 (tabId 不变) 时 effect 不会再跑, 直接聚焦
    if (id === tabId) rowEls.current.get(id)?.focus()
  }

  const commitExpanded = (ids: readonly string[], open: boolean) => {
    const next = setExpanded(expandedList, ids, open)
    setExpandedInner(next)
    for (const id of ids) onExpandedChange?.(next, { id, expanded: open })
  }

  const toggle = (node: TreeNode<T>, open = !expandedSet.has(node.id)) => {
    if (node.disabled || !isBranch(node)) return
    if (open) load(node)
    commitExpanded([node.id], open)
  }

  const setEditing = (id: string | null) => {
    setEditingInner(id)
    onEditingChange?.(id)
  }
  const startRename = (node: TreeNode<T>) => {
    if (!onRename || node.disabled) return
    // 改名中的行不能拖, 否则在输入框里拖选文字会拖走整行
    rowEls.current.get(node.id)?.setAttribute("draggable", "false")
    setEditing(node.id)
  }
  const finishRename = (id: string, name: string | null, refocus: boolean) => {
    setEditing(null)
    onRename?.(id, name)
    if (refocus) focusRow(id)
  }

  const canDragNode = (node: TreeNode<T>) =>
    Boolean(onMove) && !node.disabled && node.id !== editing && (typeof draggable === "function" ? draggable(node) : Boolean(draggable))
  const allowed = (dragId: string, targetId: string, position: DropPosition) =>
    canMoveTo(nodes, dragId, targetId, position) && (canDrop?.(dragId, targetId, position) ?? true)
  const drag = useTreeDrag<T>({
    canDrag: (row) => canDragNode(row.node),
    allowed,
    onDrop: (dragId, targetId, position) => {
      onMove?.(dragId, targetId, position)
      focusRow(dragId)
    },
    onHoverExpand: (id) => {
      const node = index.byId.get(id)
      if (node) toggle(node, true)
    },
  })

  const menuOpen = React.useRef(false)
  menuOpen.current = menu !== null
  const menuTrigger = useContextMenuTrigger<HTMLDivElement>((at, target) => {
    const el = target.closest<HTMLElement>(ROW_SELECTOR)
    const node = el && index.byId.get(el.dataset.id ?? "")
    if (!contextMenu || !el || !node || node.id === editing) return false
    const id = node.id
    const items = contextMenu(node, { rename: () => (menuOpen.current ? (pendingRename.current = id) : startRename(node)) })
    if (!items.length) return false
    focusRow(id)
    setMenu({ id, at: { ...at, returnFocus: el }, items })
  })
  const commitSelected = (next: string[]) => {
    setSelectedInner(next)
    onSelectedChange?.(next)
  }

  type Pick = { toggle?: boolean; range?: boolean }
  const select = (node: TreeNode<T>, how: Pick = {}) => {
    if (selectionMode === "none" || node.disabled) return
    if (!multiple) {
      if (!(selectedList.length === 1 && selectedList[0] === node.id)) commitSelected([node.id])
      anchor.current = node.id
      return
    }
    if (how.range && anchor.current) {
      const span = rangeIds(rows, anchor.current, node.id)
      commitSelected(how.toggle ? [...new Set([...selectedList, ...span])] : span)
      return
    }
    anchor.current = node.id
    if (cascade) commitSelected(toggleCascade(nodes, selectedList, node.id))
    else if (how.toggle) commitSelected(toggleOne(selectedList, node.id))
    else commitSelected([node.id])
  }

  const onRowClick = (e: React.MouseEvent, row: TreeRow<T>) => {
    const { node } = row
    focusRow(node.id)
    if (node.disabled) return
    const mod = e.metaKey || e.ctrlKey
    if (row.branch && expandOnClick && !mod && !e.shiftKey) toggle(node)
    // 级联勾选时, 枝的整行点击只开合 (勾选交给复选框), 叶子的整行点击切换勾选
    if (cascade && row.branch && expandOnClick) return
    select(node, { toggle: mod, range: e.shiftKey })
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const row = rows.find((r) => r.node.id === tabId)
    if (!row) return
    const { node } = row
    const mod = e.metaKey || e.ctrlKey
    if (contextMenu) {
      menuTrigger.onKeyDown(e)
      if (e.defaultPrevented) return
    }
    if (e.key === "F2" && onRename && !mod && !e.altKey) {
      e.preventDefault()
      startRename(node)
      return
    }
    if (e.altKey && !mod && (TREE_MOVE_KEYS as readonly string[]).includes(e.key) && canDragNode(node)) {
      const to = moveByKey(nodes, node.id, e.key)
      if (!to || !allowed(node.id, to.targetId, to.position)) return
      e.preventDefault()
      if (to.position === "inside") {
        const target = index.byId.get(to.targetId)
        if (target) toggle(target, true)
      }
      onMove?.(node.id, to.targetId, to.position)
      focusRow(node.id)
      return
    }
    if ((TREE_KEYS as readonly string[]).includes(e.key) && !mod && !e.altKey) {
      const move = moveFocus(rows, tabId, e.key)
      if (move.kind === "none") return
      e.preventDefault()
      if (move.kind === "focus") {
        focusRow(move.id)
        const target = index.byId.get(move.id)
        if (multiple && e.shiftKey && target && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
          if (!target.disabled && !selectedSet.has(move.id)) commitSelected([...selectedList, move.id])
        }
      } else if (move.kind === "expand" || move.kind === "collapse") {
        toggle(node, move.kind === "expand")
      } else if (move.kind === "expandSiblings") {
        for (const id of move.ids) {
          const n = index.byId.get(id)
          if (n) load(n)
        }
        commitExpanded(move.ids, true)
      }
      return
    }
    if (e.key === "Enter") {
      e.preventDefault()
      if (row.expanded && failed.has(node.id) && !node.disabled) load(node)
      else if (row.branch) toggle(node)
      else {
        if (!cascade) select(node)
        if (!node.disabled) onAction?.(node)
      }
      return
    }
    if (e.key === " ") {
      e.preventDefault()
      select(node, { toggle: multiple, range: multiple && e.shiftKey })
      return
    }
    if (multiple && mod && e.key.toLowerCase() === "a") {
      e.preventDefault()
      commitSelected(rows.filter((r) => !r.node.disabled).map((r) => r.node.id))
      return
    }
    if (e.key.length === 1 && !mod && !e.altKey && /\S/.test(e.key)) {
      const now = e.timeStamp
      const text = now - typed.current.at > TYPEAHEAD_MS ? e.key : typed.current.text + e.key
      typed.current = { text, at: now }
      const hit = typeahead(rows, tabId, text)
      if (hit) {
        e.preventDefault()
        focusRow(hit)
      }
    }
  }

  const rowH = size === "sm" ? "h-7 text-[13px]" : "h-8 text-sm"

  if (loading) return <TreeSkeleton rowClass={rowH} indent={indent} className={className} style={style} />
  const touch = contextMenu ? menuTrigger : undefined

  if (!nodes.length) {
    return (
      <div data-slot="tree" data-empty="" className={cn("grid place-items-center py-8 text-sm text-muted-foreground", className)} style={style}>
        {empty}
      </div>
    )
  }

  return (
    <TooltipProvider delayDuration={300}>
    <div
      data-slot="tree"
      role="tree"
      aria-multiselectable={multiple || undefined}
      aria-busy={pending.size > 0 || undefined}
      onKeyDown={onKeyDown}
      onContextMenu={touch?.onContextMenu}
      onTouchStart={touch?.onTouchStart}
      onTouchMove={touch?.onTouchMove}
      onTouchEnd={touch?.onTouchEnd}
      onTouchCancel={touch?.onTouchCancel}
      className={cn("grid min-w-0 content-start gap-0.5", contextMenu && "[-webkit-touch-callout:none]", className)}
      style={style}
      {...aria}
    >
      {unfold.entries.map(({ key, item, exiting }) => {
        const { row } = item
        const { node, depth, branch, expanded } = row
        const hintLeft = PAD + (depth + 1) * indent + CHEVRON + ITEM_GAP
        if (item.kind === "error") return <TreeLoadError key={key} ref={unfold.ref(key)} exiting={exiting} reason={failed.get(node.id) ?? ""} left={hintLeft} onRetry={() => load(node)} />
        if (item.kind === "loading") {
          return (
            <div key={key} ref={unfold.ref(key)} aria-hidden className="py-1 text-xs text-muted-foreground" style={{ paddingLeft: hintLeft }}>
              加载中…
            </div>
          )
        }
        const isSelected = selectionMode !== "none" && (cascade ? checkState(node, selectedSet) === true : selectedSet.has(node.id))
        const checked = cascade ? checkState(node, selectedSet) : isSelected
        const busy = pending.has(node.id)
        const isEditing = editing === node.id
        const state: TreeItemState = { depth, branch, expanded, selected: isSelected, checked, focused: node.id === tabId, loading: busy, editing: isEditing }
        const icon = expanded && node.iconExpanded ? node.iconExpanded : node.icon
        const unfoldRef = unfold.ref(key)
        const drop = drag.over?.id === node.id ? drag.over.position : undefined
        const own: TreeRowProps = {
          // 收起动画中的行: 不可聚焦, 不可点, 不被读屏读到
          inert: exiting || undefined,
          "aria-hidden": exiting || undefined,
          "data-exiting": exiting ? "" : undefined,
          "data-id": node.id,
          role: "treeitem",
          "aria-level": depth + 1,
          "aria-setsize": row.size,
          "aria-posinset": row.pos,
          "aria-expanded": branch ? expanded : undefined,
          "aria-selected": selectionMode === "none" ? undefined : isSelected,
          "aria-checked": cascade ? (checked === "indeterminate" ? "mixed" : checked) : undefined,
          "aria-disabled": node.disabled || undefined,
          "aria-busy": busy || undefined,
          "aria-label": typeof node.label === "string" ? undefined : textOf(node),
          "aria-description": (node.disabled && node.disabledReason) || (expanded && failed.has(node.id) && !busy ? `${failed.get(node.id)}, 按 Enter 重试` : undefined),
          tabIndex: !exiting && node.id === tabId ? 0 : -1,
          "data-state": branch ? (expanded ? "open" : "closed") : undefined,
          "data-selected": isSelected && !cascade ? "" : undefined,
          "data-menu-open": menu?.id === node.id ? "" : undefined,
          "data-dragging": drag.dragId === node.id ? "" : undefined,
          "data-drop": drop,
          "data-editing": isEditing ? "" : undefined,
          onClick: (e) => onRowClick(e, row),
          onDoubleClick: () => {
            if (node.disabled) return
            // 枝: 关掉整行点击开合时, 双击开合 (同参考的目录树); 叶子: 打开
            if (branch) {
              if (!expandOnClick) toggle(node)
            } else onAction?.(node)
          },
          onFocus: (e) => e.target === e.currentTarget && setFocusId(node.id),
          ...(onMove ? drag.rowHandlers(row) : null),
          className: cn(
            "group/tree-item relative flex min-w-0 cursor-pointer items-center gap-1.5 rounded-md pr-2 outline-none select-none pointer-coarse:h-10",
            "transition-colors duration-150 not-data-selected:hover:bg-accent/60 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset",
            // 选中底色只给单选 / 普通多选; 级联勾选靠复选框表达, 不再整片铺底
            "data-selected:bg-accent data-selected:text-accent-foreground data-selected:ring-1 data-selected:ring-border",
            "data-menu-open:bg-accent/60 data-dragging:opacity-50",
            "aria-disabled:cursor-not-allowed aria-disabled:opacity-40",
            rowH
          ),
          style: { paddingLeft: PAD + depth * indent },
        }
        return (
          <ReasonTip key={key} reason={node.disabled ? node.disabledReason : undefined}>
            <div
              ref={(el) => {
                unfoldRef(el)
                // 收起中的行不登记: 焦点只会落到真实的可见行上
                if (el && !exiting) rowEls.current.set(node.id, el)
                else rowEls.current.delete(node.id)
              }}
              {...mergeRowProps(own, rowProps?.(node, state))}
            >
              {drop && <DropMark position={drop} left={PAD + depth * indent + CHEVRON} />}
              {lines && <Guides row={row as TreeRow<unknown>} indent={indent} />}
              <span
                aria-hidden
                className={cn(
                  "grid size-5 shrink-0 place-items-center rounded text-muted-foreground",
                  branch && !node.disabled && "transition-colors duration-150 hover:text-foreground"
                )}
                onClick={(e) => {
                  if (!branch || node.disabled) return
                  // 箭头只开合, 不改选中
                  e.stopPropagation()
                  focusRow(node.id)
                  toggle(node)
                }}
              >
                {busy ? (
                  <LoaderCircleIcon className="size-3.5 animate-spin motion-reduce:animate-none" />
                ) : branch ? (
                  <ChevronRightIcon className={cn("size-3.5 transition-transform duration-150 ease-out motion-reduce:transition-none", expanded && "rotate-90")} />
                ) : null}
              </span>
              {cascade && (
                <span
                  className="grid shrink-0 place-items-center"
                  onClick={(e) => {
                    e.stopPropagation()
                    focusRow(node.id)
                    select(node)
                  }}
                >
                  <TreeCheck state={checked} />
                </span>
              )}
              {icon && <span aria-hidden className="grid size-4 shrink-0 place-items-center text-muted-foreground [&>svg]:size-4">{icon}</span>}
              {isEditing ? (
                <span className="min-w-0 flex-1">
                  <TreeRenameInput value={textOf(node)} onDone={(name, refocus) => finishRename(node.id, name, refocus)} />
                </span>
              ) : (
                <span className="min-w-0 flex-1 truncate">{renderLabel ? renderLabel(node, state) : node.label}</span>
              )}
              {node.trailing != null && !isEditing && <span className="ml-auto shrink-0 pl-2 text-xs text-muted-foreground tabular">{node.trailing}</span>}
            </div>
          </ReasonTip>
        )
      })}
      {contextMenu && (
        <ContextMenuPopup
          at={menu?.at ?? null}
          items={menu?.items ?? NO_ITEMS}
          onClose={() => setMenu(null)}
          onClosed={() => {
            const id = pendingRename.current
            pendingRename.current = null
            const node = id ? index.byId.get(id) : undefined
            if (node) startRename(node)
          }}
        />
      )}
    </div>
    </TooltipProvider>
  )
}

export { Tree }
