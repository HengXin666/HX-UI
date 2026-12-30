"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { SearchIcon } from "lucide-react"
import { Toolbar as ToolbarPrimitive } from "radix-ui"
import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/button"
import { toggleVariants } from "@/components/ui/toggle"

/**
 * 工具条: WAI-ARIA toolbar, 整条一个 Tab 位, ← → (竖排 ↑ ↓) / Home / End 在按钮, 链接和分段之间移动焦点 (Radix Toolbar).
 * 搜索框不参与方向键 (左右要移动光标), 自己一个 Tab 位. 组件只排版, 颜色走令牌; 容器底色读 --hx-toolbar-bg.
 *
 *   <Toolbar aria-label="待办">
 *     <ToolbarToggleGroup type="single" value={view} onValueChange={setView}>...</ToolbarToggleGroup>
 *     <ToolbarSeparator />
 *     <ToolbarSearch placeholder="搜索" />
 *     <ToolbarSpacer />
 *     <ToolbarButton variant="default">新建</ToolbarButton>
 *   </Toolbar>
 */
const toolbarVariants = cva("flex min-w-0 flex-wrap items-center gap-1 data-[orientation=vertical]:flex-col data-[orientation=vertical]:flex-nowrap data-[orientation=vertical]:items-stretch", {
  variants: {
    variant: {
      default: "",
      outline: "rounded-lg border bg-[color:var(--hx-toolbar-bg,var(--background))] p-1",
      muted: "rounded-lg bg-[color:var(--hx-toolbar-bg,var(--muted))] p-1",
    },
  },
  defaultVariants: { variant: "default" },
})

function Toolbar({ className, variant, ...props }: React.ComponentProps<typeof ToolbarPrimitive.Root> & VariantProps<typeof toolbarVariants>) {
  return <ToolbarPrimitive.Root data-slot="toolbar" data-variant={variant ?? "default"} className={cn(toolbarVariants({ variant }), className)} {...props} />
}

/** 一组相关操作, 只排版 (role=group) */
function ToolbarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return <div role="group" data-slot="toolbar-group" className={cn("flex items-center gap-1 in-data-[orientation=vertical]:flex-col", className)} {...props} />
}

/** 按钮: Button 的变体与尺寸, 默认 ghost / sm */
function ToolbarButton({ className, variant = "ghost", size = "sm", ...props }: React.ComponentProps<typeof ToolbarPrimitive.Button> & VariantProps<typeof buttonVariants>) {
  return <ToolbarPrimitive.Button data-slot="toolbar-button" data-variant={variant} className={cn(buttonVariants({ variant, size }), className)} {...props} />
}

function ToolbarLink({ className, ...props }: React.ComponentProps<typeof ToolbarPrimitive.Link>) {
  return <ToolbarPrimitive.Link data-slot="toolbar-link" className={cn(buttonVariants({ variant: "link", size: "sm" }), className)} {...props} />
}

/** 分段 / 开关组: 参与工具条的方向键 */
function ToolbarToggleGroup({ className, ...props }: React.ComponentProps<typeof ToolbarPrimitive.ToggleGroup>) {
  return <ToolbarPrimitive.ToggleGroup data-slot="toolbar-toggle-group" className={cn("flex items-center gap-0.5", className)} {...props} />
}

function ToolbarToggleItem({ className, variant, size = "sm", ...props }: React.ComponentProps<typeof ToolbarPrimitive.ToggleItem> & VariantProps<typeof toggleVariants>) {
  return <ToolbarPrimitive.ToggleItem data-slot="toolbar-toggle-item" className={cn(toggleVariants({ variant, size }), className)} {...props} />
}

function ToolbarSeparator({ className, ...props }: React.ComponentProps<typeof ToolbarPrimitive.Separator>) {
  return (
    <ToolbarPrimitive.Separator
      data-slot="toolbar-separator"
      className={cn("mx-1 h-5 w-px shrink-0 bg-border in-data-[orientation=vertical]:mx-0 in-data-[orientation=vertical]:my-1 in-data-[orientation=vertical]:h-px in-data-[orientation=vertical]:w-auto", className)}
      {...props}
    />
  )
}

/** 撑开剩余空间, 把后面的项推到尾部 */
function ToolbarSpacer({ className, ...props }: React.ComponentProps<"div">) {
  return <div aria-hidden data-slot="toolbar-spacer" className={cn("flex-1", className)} {...props} />
}

/** 搜索框: 小号输入框 + 放大镜; 不参与方向键 */
function ToolbarSearch({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <label data-slot="toolbar-search" className={cn("relative flex h-8 min-w-0 items-center", className)}>
      <SearchIcon aria-hidden className="pointer-events-none absolute left-2 size-3.5 text-muted-foreground" />
      <input
        type="search"
        className="h-8 w-full min-w-0 rounded-md border border-input bg-transparent pr-2 pl-7 text-sm outline-none transition-[color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30"
        {...props}
      />
    </label>
  )
}

export { Toolbar, ToolbarGroup, ToolbarButton, ToolbarLink, ToolbarToggleGroup, ToolbarToggleItem, ToolbarSeparator, ToolbarSpacer, ToolbarSearch, toolbarVariants }
