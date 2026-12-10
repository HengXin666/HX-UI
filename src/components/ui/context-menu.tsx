"use client"

// 右键菜单: 与 DropdownMenu 同一套子组件与样式, 由 Trigger 区域的右键 (触屏长按) 在指针位置打开;
// 另有数据驱动的 ContextMenuPopup + useContextMenuTrigger: 菜单项是数据, 键盘 (ContextMenu 键, Shift+F10) 也能打开, 关闭后焦点回到触发处
import * as React from "react"
import { cn } from "@/lib/utils"
import { CheckIcon, ChevronRightIcon, CircleIcon } from "lucide-react"
import { ContextMenu as ContextMenuPrimitive, DropdownMenu as DropdownMenuPrimitive } from "radix-ui"
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu"

function ContextMenu({
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.Root>) {
  return <ContextMenuPrimitive.Root data-slot="context-menu" {...props} />
}

function ContextMenuPortal({
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.Portal>) {
  return (
    <ContextMenuPrimitive.Portal data-slot="context-menu-portal" {...props} />
  )
}

function ContextMenuTrigger({
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.Trigger>) {
  return (
    <ContextMenuPrimitive.Trigger
      data-slot="context-menu-trigger"
      {...props}
    />
  )
}

function ContextMenuContent({
  className,
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.Content>) {
  return (
    <ContextMenuPrimitive.Portal>
      <ContextMenuPrimitive.Content
        data-slot="context-menu-content"
        className={cn(
          "z-50 max-h-(--radix-context-menu-content-available-height) min-w-[8rem] origin-(--radix-context-menu-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
          className
        )}
        {...props}
      />
    </ContextMenuPrimitive.Portal>
  )
}

function ContextMenuGroup({
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.Group>) {
  return (
    <ContextMenuPrimitive.Group data-slot="context-menu-group" {...props} />
  )
}

function ContextMenuItem({
  className,
  inset,
  variant = "default",
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.Item> & {
  inset?: boolean
  variant?: "default" | "destructive"
}) {
  return (
    <ContextMenuPrimitive.Item
      data-slot="context-menu-item"
      data-inset={inset}
      data-variant={variant}
      className={cn(
        "relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[inset]:pl-8 data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground data-[variant=destructive]:*:[svg]:text-destructive!",
        className
      )}
      {...props}
    />
  )
}

function ContextMenuCheckboxItem({
  className,
  children,
  checked,
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.CheckboxItem>) {
  return (
    <ContextMenuPrimitive.CheckboxItem
      data-slot="context-menu-checkbox-item"
      className={cn(
        "relative flex cursor-default items-center gap-2 rounded-sm py-1.5 pr-2 pl-8 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      checked={checked}
      {...props}
    >
      <span className="pointer-events-none absolute left-2 flex size-3.5 items-center justify-center">
        <ContextMenuPrimitive.ItemIndicator>
          <CheckIcon className="size-4" />
        </ContextMenuPrimitive.ItemIndicator>
      </span>
      {children}
    </ContextMenuPrimitive.CheckboxItem>
  )
}

function ContextMenuRadioGroup({
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.RadioGroup>) {
  return (
    <ContextMenuPrimitive.RadioGroup
      data-slot="context-menu-radio-group"
      {...props}
    />
  )
}

function ContextMenuRadioItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.RadioItem>) {
  return (
    <ContextMenuPrimitive.RadioItem
      data-slot="context-menu-radio-item"
      className={cn(
        "relative flex cursor-default items-center gap-2 rounded-sm py-1.5 pr-2 pl-8 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <span className="pointer-events-none absolute left-2 flex size-3.5 items-center justify-center">
        <ContextMenuPrimitive.ItemIndicator>
          <CircleIcon className="size-2 fill-current" />
        </ContextMenuPrimitive.ItemIndicator>
      </span>
      {children}
    </ContextMenuPrimitive.RadioItem>
  )
}

function ContextMenuLabel({
  className,
  inset,
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.Label> & {
  inset?: boolean
}) {
  return (
    <ContextMenuPrimitive.Label
      data-slot="context-menu-label"
      data-inset={inset}
      className={cn(
        "px-2 py-1.5 text-sm font-medium data-[inset]:pl-8",
        className
      )}
      {...props}
    />
  )
}

function ContextMenuSeparator({
  className,
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.Separator>) {
  return (
    <ContextMenuPrimitive.Separator
      data-slot="context-menu-separator"
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  )
}

function ContextMenuShortcut({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="context-menu-shortcut"
      className={cn(
        "ml-auto text-xs tracking-widest text-muted-foreground",
        className
      )}
      {...props}
    />
  )
}

function ContextMenuSub({
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.Sub>) {
  return <ContextMenuPrimitive.Sub data-slot="context-menu-sub" {...props} />
}

function ContextMenuSubTrigger({
  className,
  inset,
  children,
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.SubTrigger> & {
  inset?: boolean
}) {
  return (
    <ContextMenuPrimitive.SubTrigger
      data-slot="context-menu-sub-trigger"
      data-inset={inset}
      className={cn(
        "flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-[inset]:pl-8 data-[state=open]:bg-accent data-[state=open]:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground",
        className
      )}
      {...props}
    >
      {children}
      <ChevronRightIcon className="ml-auto size-4" />
    </ContextMenuPrimitive.SubTrigger>
  )
}

function ContextMenuSubContent({
  className,
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.SubContent>) {
  return (
    <ContextMenuPrimitive.SubContent
      data-slot="context-menu-sub-content"
      className={cn(
        "z-50 min-w-[8rem] origin-(--radix-context-menu-content-transform-origin) overflow-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-lg data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
        className
      )}
      {...props}
    />
  )
}

/** 数据形式的菜单项; 有 children 的是二级菜单 */
export interface ContextMenuEntry {
  id: string
  label: React.ReactNode
  icon?: React.ReactNode
  /** 快捷键提示, 如 "F2" */
  shortcut?: string
  disabled?: boolean
  /** 危险操作, 标红 */
  destructive?: boolean
  /** 在它前面画分隔线 */
  separatorBefore?: boolean
  children?: readonly ContextMenuEntry[]
  /** 选中时调用; 返回函数时, 它在菜单关闭并交还焦点之后才跑 (比如让改名输入框拿到焦点) */
  onSelect?: () => unknown
}

/** 菜单的弹出点 (视口坐标), 以及关闭后焦点回到哪 */
export interface ContextMenuPoint {
  x: number
  y: number
  returnFocus?: HTMLElement | null
}

type AfterClose = void | (() => void)

function ContextMenuEntries({ items, onPick }: { items: readonly ContextMenuEntry[]; onPick: (entry: ContextMenuEntry) => void }) {
  return items.map((it) => (
    <React.Fragment key={it.id}>
      {it.separatorBefore && <DropdownMenuSeparator />}
      {it.children ? (
        <DropdownMenuSub>
          <DropdownMenuSubTrigger disabled={it.disabled} data-entry={it.id}>
            {it.icon}
            {it.label}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="max-h-80 min-w-44 overflow-y-auto">
            <ContextMenuEntries items={it.children} onPick={onPick} />
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      ) : (
        <DropdownMenuItem disabled={it.disabled} variant={it.destructive ? "destructive" : "default"} data-entry={it.id} onSelect={() => onPick(it)}>
          {it.icon}
          {it.label}
          {it.shortcut && <DropdownMenuShortcut>{it.shortcut}</DropdownMenuShortcut>}
        </DropdownMenuItem>
      )}
    </React.Fragment>
  ))
}

export interface ContextMenuPopupProps {
  /** 弹出点; null 时关闭 */
  at: ContextMenuPoint | null
  items: readonly ContextMenuEntry[]
  onClose: () => void
  /** 菜单关闭并交还焦点之后调用 */
  onClosed?: () => void
  className?: string
  "aria-label"?: string
}

/** 在一个点上弹出的数据驱动菜单: 方向键选择, → 进二级菜单, Esc 关闭; 关闭后焦点回到 at.returnFocus */
function ContextMenuPopup({ at, items, onClose, onClosed, className, "aria-label": ariaLabel = "操作" }: ContextMenuPopupProps) {
  const after = React.useRef<AfterClose>(undefined)
  // 关闭动画期间沿用最后一次的位置与菜单项, 不闪空
  const last = React.useRef({ at, items })
  if (at) last.current = { at, items }
  const shown = last.current
  return (
    <DropdownMenuPrimitive.Root open={at !== null} onOpenChange={(open) => !open && onClose()}>
      <DropdownMenuPrimitive.Trigger asChild>
        <span aria-hidden tabIndex={-1} className="pointer-events-none fixed size-0" style={{ left: shown.at?.x ?? 0, top: shown.at?.y ?? 0 }} />
      </DropdownMenuPrimitive.Trigger>
      <DropdownMenuContent
        data-slot="context-menu-content"
        side="bottom"
        align="start"
        sideOffset={0}
        aria-label={ariaLabel}
        className={cn("min-w-48", className)}
        onCloseAutoFocus={(e) => {
          e.preventDefault()
          const run = after.current
          after.current = undefined
          if (run) run()
          else shown.at?.returnFocus?.focus()
          onClosed?.()
        }}
      >
        <ContextMenuEntries
          items={shown.items}
          onPick={(entry) => {
            const next = entry.onSelect?.()
            after.current = typeof next === "function" ? (next as () => void) : undefined
          }}
        />
      </DropdownMenuContent>
    </DropdownMenuPrimitive.Root>
  )
}

const LONG_PRESS_MS = 500
const PRESS_SLOP = 8
/** 长按或键盘刚打开过菜单的这段时间里, 浏览器随后补发的 contextmenu 事件不再打开一次 */
const DEDUPE_MS = 800

export interface ContextMenuTriggerHandlers<E extends Element = HTMLElement> {
  onContextMenu: React.MouseEventHandler<E>
  onKeyDown: React.KeyboardEventHandler<E>
  onTouchStart: React.TouchEventHandler<E>
  onTouchMove: React.TouchEventHandler<E>
  onTouchEnd: React.TouchEventHandler<E>
  onTouchCancel: React.TouchEventHandler<E>
}

/**
 * 给任意元素加上 打开菜单 的三种方式: 右键, 触屏长按, 键盘 (ContextMenu 键 / Shift+F10, 在聚焦元素下方弹出).
 * open 收到弹出点 (returnFocus 默认是聚焦的那个元素或绑定处理器的元素) 与事件目标, 返回 false 表示这里没有菜单 (右键交还浏览器)
 */
function useContextMenuTrigger<E extends HTMLElement = HTMLElement>(
  open: (point: ContextMenuPoint, target: Element) => boolean | void,
  { longPressMs = LONG_PRESS_MS }: { longPressMs?: number } = {}
): ContextMenuTriggerHandlers<E> {
  const press = React.useRef<{ x: number; y: number; timer: ReturnType<typeof setTimeout> } | null>(null)
  const openedAt = React.useRef(0)
  const fired = React.useRef(false)
  const cancel = () => {
    if (press.current) clearTimeout(press.current.timer)
    press.current = null
  }
  React.useEffect(() => cancel, [])
  const fire = (point: ContextMenuPoint, target: Element) => {
    const ok = open(point, target) !== false
    if (ok) openedAt.current = Date.now()
    return ok
  }
  return {
    onContextMenu: (e) => {
      if (Date.now() - openedAt.current < DEDUPE_MS) return e.preventDefault()
      if (fire({ x: e.clientX, y: e.clientY, returnFocus: e.currentTarget }, e.target as Element)) e.preventDefault()
    },
    onKeyDown: (e) => {
      if (e.key !== "ContextMenu" && !(e.shiftKey && e.key === "F10")) return
      const el = e.target as HTMLElement
      const r = el.getBoundingClientRect()
      if (fire({ x: r.left + Math.min(24, r.width / 2), y: r.bottom, returnFocus: el }, el)) e.preventDefault()
    },
    onTouchStart: (e) => {
      cancel()
      fired.current = false
      const t = e.touches[0]
      if (!t || e.touches.length > 1) return
      const target = e.target as Element
      const back = e.currentTarget
      const timer = setTimeout(() => {
        press.current = null
        fired.current = fire({ x: t.clientX, y: t.clientY, returnFocus: back }, target)
      }, longPressMs)
      press.current = { x: t.clientX, y: t.clientY, timer }
    },
    onTouchMove: (e) => {
      const t = e.touches[0]
      if (press.current && t && Math.hypot(t.clientX - press.current.x, t.clientY - press.current.y) > PRESS_SLOP) cancel()
    },
    onTouchEnd: (e) => {
      cancel()
      // 长按已经弹出菜单: 不再把这次抬手当成点击
      if (fired.current) e.preventDefault()
      fired.current = false
    },
    onTouchCancel: cancel,
  }
}

export {
  ContextMenuPopup,
  useContextMenuTrigger,
  ContextMenu,
  ContextMenuPortal,
  ContextMenuTrigger,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuLabel,
  ContextMenuItem,
  ContextMenuCheckboxItem,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubTrigger,
  ContextMenuSubContent,
}
