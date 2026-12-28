import * as React from "react"
import { cn } from "@/lib/utils"

export interface PageHeaderProps extends Omit<React.ComponentProps<"header">, "title"> {
  title: React.ReactNode
  subtitle?: React.ReactNode
  /** 右侧操作区, 窄屏不换行不压缩 */
  actions?: React.ReactNode
  /** 标题前的元素, 如 SidebarTrigger / 返回按钮 */
  leading?: React.ReactNode
  /** 吸顶 + 毛玻璃 */
  sticky?: boolean
  /** 标题标签, 默认 h1 */
  as?: "h1" | "h2" | "h3"
  /** 窄屏 (<640px) 副标题: 截断成一行或隐藏 */
  subtitleMobile?: "truncate" | "hide"
}

/**
 * 页头: 标题 + 副标题 + 右侧操作. server-safe, 无状态.
 * 主题变量见文档 biz.themeVars.
 */
export function PageHeader({
  title,
  subtitle,
  actions,
  leading,
  sticky = false,
  as: Heading = "h1",
  subtitleMobile = "truncate",
  className,
  ...props
}: PageHeaderProps) {
  return (
    <header
      data-slot="page-header"
      data-sticky={sticky || undefined}
      className={cn(
        "flex min-h-[var(--hx-page-header-height,3.5rem)] w-full min-w-0 items-center gap-3 border-b border-[color:var(--hx-page-header-border,var(--border))] px-3 py-2 sm:px-6",
        sticky
          ? "bg-[color:var(--hx-page-header-bg,color-mix(in_oklab,var(--background)_72%,transparent))]"
          : "bg-[color:var(--hx-page-header-bg,var(--background))]",
        sticky &&
          "sticky top-0 z-[var(--hx-page-header-z,30)] backdrop-blur-[var(--hx-page-header-blur,var(--blur-glass))]",
        className
      )}
      {...props}
    >
      {leading && <div className="flex shrink-0 items-center">{leading}</div>}
      <div className="min-w-0 flex-1">
        <Heading className="truncate text-base leading-6 font-semibold">{title}</Heading>
        {subtitle && (
          <p
            data-slot="page-header-subtitle"
            className={cn(
              "truncate text-xs leading-4 text-muted-foreground",
              subtitleMobile === "hide" && "hidden sm:block"
            )}
          >
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div data-slot="page-header-actions" className="flex shrink-0 items-center gap-2">
          {actions}
        </div>
      )}
    </header>
  )
}
