"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

/**
 * 活动栏: 窗口最左侧的一列图标导航 (像 VS Code 的 Activity Bar). 选中项左侧一道强调色竖条, 图标变前景色;
 * 悬停出提示; 可带计数角标. 上下方向键在项之间移动焦点.
 *
 *   <ActivityBar aria-label="视图">
 *     <ActivityBarItem label="Changes" active icon={<GitCommitIcon />} asChild><a href="/changes" /></ActivityBarItem>
 *     <ActivityBarItem label="Uncommitted" badge={3} icon={<FileDiffIcon />} />
 *   </ActivityBar>
 */
function ActivityBar({ className, onKeyDown, ...props }: React.ComponentProps<"nav">) {
  const onKey = (e: React.KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(e)
    if (e.defaultPrevented || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("[data-slot=activity-bar-item]"))
    const at = items.indexOf(document.activeElement as HTMLElement)
    items[(at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus()
    e.preventDefault()
  }
  return (
    <nav
      data-slot="activity-bar"
      onKeyDown={onKey}
      className={cn("flex w-12 shrink-0 flex-col items-center gap-1 border-r bg-sidebar py-2", className)}
      {...props}
    />
  )
}

export interface ActivityBarItemProps extends React.ComponentProps<"button"> {
  /** 提示文字, 也是无障碍名 */
  label: string
  icon: React.ReactNode
  active?: boolean
  /** 计数角标; 0 或空不显示 */
  badge?: number | string
  /** 快捷键, 显示在提示里 */
  shortcut?: React.ReactNode
  asChild?: boolean
}

function ActivityBarItem({ label, icon, active = false, badge, shortcut, asChild = false, className, children, ...props }: ActivityBarItemProps) {
  const Comp = asChild ? Slot.Root : "button"
  const inner = (
    <>
      {icon}
      {badge != null && badge !== 0 && badge !== "" && (
        <span className="absolute top-1 right-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-brand px-1 text-[10px] leading-none font-semibold text-brand-foreground tabular-nums">
          {badge}
        </span>
      )}
    </>
  )
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Comp
          data-slot="activity-bar-item"
          data-active={active || undefined}
          aria-label={label}
          aria-current={active ? "page" : undefined}
          {...(asChild ? {} : { type: "button" as const })}
          className={cn(
            "relative flex size-10 items-center justify-center rounded-lg text-muted-foreground transition-colors outline-none [&_svg:not([class*='size-'])]:size-5",
            "hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-brand/40",
            "before:absolute before:top-2 before:bottom-2 before:-left-1 before:w-0.5 before:rounded-full before:bg-brand before:opacity-0 before:transition-opacity",
            "data-[active]:bg-brand-soft data-[active]:text-brand data-[active]:before:opacity-100 dark:data-[active]:text-foreground",
            className
          )}
          {...props}
        >
          {asChild && React.isValidElement(children)
            ? React.cloneElement(children as React.ReactElement<{ children?: React.ReactNode }>, undefined, inner)
            : inner}
        </Comp>
      </TooltipTrigger>
      <TooltipContent side="right" className="flex items-center gap-2">
        {label}
        {shortcut}
      </TooltipContent>
    </Tooltip>
  )
}

function ActivityBarSpacer({ className, ...props }: React.ComponentProps<"div">) {
  return <div aria-hidden data-slot="activity-bar-spacer" className={cn("flex-1", className)} {...props} />
}

export { ActivityBar, ActivityBarItem, ActivityBarSpacer }
