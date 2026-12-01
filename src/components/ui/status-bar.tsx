import * as React from "react"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

/**
 * 状态栏: 应用窗口顶部或底部的一条细栏, 放连接状态, 最后刷新时间, 计数, 快捷键提示.
 *
 *   <StatusBar>
 *     <StatusBarItem><LiveDot tone="success" live /> Live</StatusBarItem>
 *     <StatusBarSpacer />
 *     <StatusBarItem asChild><button onClick={refresh}>Refreshed 3s ago</button></StatusBarItem>
 *   </StatusBar>
 */
export interface StatusBarProps extends React.ComponentProps<"div"> {
  /** 分隔线在哪一侧: 顶栏用 bottom, 底栏用 top */
  edge?: "top" | "bottom" | "none"
}

function StatusBar({ className, edge = "top", ...props }: StatusBarProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      data-slot="status-bar"
      className={cn(
        "flex h-7 shrink-0 items-center gap-0.5 bg-sidebar px-2 text-xs text-muted-foreground",
        edge === "top" && "border-t",
        edge === "bottom" && "border-b",
        className
      )}
      {...props}
    />
  )
}

function StatusBarItem({ className, asChild = false, ...props }: React.ComponentProps<"span"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"
  return (
    <Comp
      data-slot="status-bar-item"
      className={cn(
        "inline-flex h-5 items-center gap-1.5 rounded-sm px-1.5 whitespace-nowrap tabular-nums outline-none [&_svg:not([class*='size-'])]:size-3.5",
        "[button&]:transition-colors [button&]:hover:bg-accent [button&]:hover:text-foreground [a&]:hover:bg-accent [a&]:hover:text-foreground focus-visible:ring-2 focus-visible:ring-brand/30",
        className
      )}
      {...props}
    />
  )
}

function StatusBarSpacer({ className, ...props }: React.ComponentProps<"div">) {
  return <div aria-hidden data-slot="status-bar-spacer" className={cn("flex-1", className)} {...props} />
}

function StatusBarSeparator({ className, ...props }: React.ComponentProps<"div">) {
  return <div aria-hidden data-slot="status-bar-separator" className={cn("mx-1 h-3 w-px bg-border", className)} {...props} />
}

export { StatusBar, StatusBarItem, StatusBarSpacer, StatusBarSeparator }
