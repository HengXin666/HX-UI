"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

/**
 * 工具条: 面板顶部的标题 + 一排操作. role="toolbar", 左右方向键在按钮间移动焦点 (roving), Home / End 到首尾.
 *
 *   <Toolbar aria-label="提交列表">
 *     <ToolbarTitle>Changes</ToolbarTitle>
 *     <ToolbarSpacer />
 *     <ToolbarGroup>
 *       <Button variant="ghost" size="icon-sm"><RefreshCwIcon /></Button>
 *     </ToolbarGroup>
 *   </Toolbar>
 */
const FOCUSABLE = "button:not(:disabled),[href],input:not(:disabled),[tabindex]:not([tabindex='-1'])"

export interface ToolbarProps extends React.ComponentProps<"div"> {
  /** sm 32px, default 40px, lg 48px */
  size?: "sm" | "default" | "lg"
  /** 底部分隔线 */
  bordered?: boolean
}

function Toolbar({ className, size = "default", bordered = true, onKeyDown, ...props }: ToolbarProps) {
  const onKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e)
    if (e.defaultPrevented || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return
    // 输入框里的左右键留给光标
    if ((e.target as HTMLElement).closest("input,textarea,[contenteditable=true]")) return
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE))
    if (!items.length) return
    const at = items.indexOf(document.activeElement as HTMLElement)
    const next = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : (at + (e.key === "ArrowRight" ? 1 : -1) + items.length) % items.length
    items[next]?.focus()
    e.preventDefault()
  }
  return (
    <div
      role="toolbar"
      data-slot="toolbar"
      data-size={size}
      onKeyDown={onKey}
      className={cn(
        "flex shrink-0 items-center gap-1 px-3 data-[size=sm]:h-8 data-[size=default]:h-10 data-[size=lg]:h-12",
        bordered && "border-b",
        className
      )}
      {...props}
    />
  )
}

function ToolbarTitle({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="toolbar-title" className={cn("flex min-w-0 items-center gap-2 truncate text-sm font-semibold tracking-tight", className)} {...props} />
}

function ToolbarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return <div role="group" data-slot="toolbar-group" className={cn("flex items-center gap-0.5", className)} {...props} />
}

function ToolbarSeparator({ className, ...props }: React.ComponentProps<"div">) {
  return <div role="separator" aria-orientation="vertical" data-slot="toolbar-separator" className={cn("mx-1 h-4 w-px shrink-0 bg-border", className)} {...props} />
}

function ToolbarSpacer({ className, ...props }: React.ComponentProps<"div">) {
  return <div aria-hidden data-slot="toolbar-spacer" className={cn("flex-1", className)} {...props} />
}

export { Toolbar, ToolbarTitle, ToolbarGroup, ToolbarSeparator, ToolbarSpacer }
