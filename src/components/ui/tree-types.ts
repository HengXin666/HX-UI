/** Tree 的公开类型: 组件 props 与行状态. 不带 "use client", 类型从这里或 tree.tsx 引都行 */
import type * as React from "react"
import type { ContextMenuEntry } from "@/components/ui/context-menu"
import type { CheckState, DropPosition, TreeNode } from "@/components/ui/tree-model"
import type { UnfoldOptions, UnfoldType } from "@/motion/unfold"

export type TreeSelectionMode = "none" | "single" | "multiple"

/** 展开 / 收起动画: 类型名, 或带时长 / 交错 / 封顶 / 缓动的对象 (见 UnfoldOptions) */
export type TreeAnimation = UnfoldType | UnfoldOptions

/** 自定义渲染时拿到的行状态 */
export interface TreeItemState {
  depth: number
  branch: boolean
  expanded: boolean
  selected: boolean
  /** 级联勾选时的勾选态 */
  checked: CheckState
  focused: boolean
  loading: boolean
  /** 正在就地改名 */
  editing: boolean
}

export interface TreeProps<T = unknown> {
  nodes: readonly TreeNode<T>[]
  /** 受控展开集; 与 onExpandedChange 配合 */
  expanded?: readonly string[]
  defaultExpanded?: readonly string[]
  onExpandedChange?: (ids: string[], change: { id: string; expanded: boolean }) => void
  /** 选中方式, 默认 single */
  selectionMode?: TreeSelectionMode
  /** 受控选中集 (单选时最多一个) */
  selected?: readonly string[]
  defaultSelected?: readonly string[]
  onSelectedChange?: (ids: string[]) => void
  /** 多选时显示复选框并级联: 勾枝 = 勾它和全部后代, 部分后代勾上时枝显示半选 */
  checkboxes?: boolean
  /** 打开 / 执行: 叶子上按 Enter 或双击 */
  onAction?: (node: TreeNode<T>) => void
  /** 懒加载: 展开一个 hasChildren 且还没有 children 的枝时调用; 加载完由调用方把 children 填进 nodes */
  loadChildren?: (node: TreeNode<T>) => Promise<void> | void
  /** 点整行就展开收起枝 (默认 true); false 时只有箭头和键盘能开合 */
  expandOnClick?: boolean
  /** 连接线 */
  lines?: boolean
  /** 每级缩进 px, 默认 16 */
  indent?: number
  /**
   * 展开 / 收起动画, 默认 "slide" (下方让位 + 子行自上而下淡入并轻微下移); "fade" 原地淡入; "none" 关闭.
   * 对象形式可调 duration (每行 ms, 默认 220), stagger (每多一行加的 ms, 默认 14), maxDuration (封顶 ms, 默认 380), easing.
   * 减弱动效 (prefers-reduced-motion) 时总是直接显示.
   */
  animation?: TreeAnimation
  size?: "sm" | "default"
  /** 整棵树在加载: 显示骨架行 */
  loading?: boolean
  /** 没有节点时显示 */
  empty?: React.ReactNode
  /** 换掉默认的 标签 部分 (图标 / 附加内容 / 箭头 / 复选框照旧) */
  renderLabel?: (node: TreeNode<T>, state: TreeItemState) => React.ReactNode
  className?: string
  style?: React.CSSProperties
  id?: string
  "aria-label"?: string
  "aria-labelledby"?: string
  /** 可拖动: true 全部, 或按节点判断; 配合 onMove. 鼠标拖整行, 触屏不拖 (用菜单里的移动); 键盘 Alt+方向键 等价 */
  draggable?: boolean | ((node: TreeNode<T>) => boolean)
  /**
   * 拖放或 Alt+方向键 落下时调用: 把 dragId 放到 targetId 之前 / 之后 / 里面 (作为最后一个孩子).
   * 树不改 nodes, 由调用方更新 (可直接用 moveNode); 撤销 / 重做同理由调用方保存前后两棵树
   */
  onMove?: (dragId: string, targetId: string, position: DropPosition) => void
  /** 额外限制落点; 放到自己或后代上, 叶子放入, 原地不动这几种已经内置排除 */
  canDrop?: (dragId: string, targetId: string, position: DropPosition) => boolean
  /** 右键 / 触屏长按 / ContextMenu 键 / Shift+F10 在行上弹出的菜单; 返回空数组时不弹 (右键交还浏览器) */
  contextMenu?: (node: TreeNode<T>, actions: TreeMenuActions) => readonly ContextMenuEntry[]
  /** 受控: 正在改名的节点 id */
  editing?: string | null
  onEditingChange?: (id: string | null) => void
  /** 给了就能就地改名: F2 进入, Enter / 失焦保存, Esc 取消; name 为 null 表示没改 (Esc, 空名, 与原名相同) */
  onRename?: (id: string, name: string | null) => void
  /** 每行附加的属性 (data-*, className, 事件); 事件先于树自己的处理, 调 preventDefault 可拦下树的处理 */
  rowProps?: (node: TreeNode<T>, state: TreeItemState) => TreeRowProps
}

/** 菜单项里可调用的树操作 */
export interface TreeMenuActions {
  /** 在菜单关闭后进入就地改名 */
  rename: () => void
}

export type TreeRowProps = React.HTMLAttributes<HTMLDivElement> & { [data: `data-${string}`]: string | number | boolean | undefined }
