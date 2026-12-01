import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"
import { LiveDot } from "@/effects/live-dot"

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-[color,box-shadow] focus-visible:border-brand/70 focus-visible:ring-[3px] focus-visible:ring-brand/20 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground [a&]:hover:bg-primary/90",
        secondary:
          "bg-secondary text-secondary-foreground [a&]:hover:bg-secondary/90",
        destructive:
          "bg-destructive text-white focus-visible:ring-destructive/20 dark:bg-destructive/60 dark:focus-visible:ring-destructive/40 [a&]:hover:bg-destructive/90",
        outline:
          "border-border text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground",
        ghost: "[a&]:hover:bg-accent [a&]:hover:text-accent-foreground",
        link: "text-primary underline-offset-4 [a&]:hover:underline",
        brand: "bg-brand text-brand-foreground [a&]:hover:bg-brand/90",
        soft: "bg-brand-soft text-brand dark:text-foreground [a&]:hover:bg-brand/20",
        success: "bg-success/12 text-success dark:bg-success/18",
        warning: "bg-warning/15 text-[color-mix(in_oklch,var(--warning)_65%,var(--foreground))] dark:text-warning",
        info: "bg-info/12 text-info dark:bg-info/18",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  asChild = false,
  dot,
  live = false,
  children,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & {
    asChild?: boolean
    /** 前置状态点; 颜色读主题令牌, 只是辅助, 文字仍要说清状态 */
    dot?: "success" | "warning" | "destructive" | "info" | "muted"
    /** 状态点外圈脉冲, 表示实时 */
    live?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    >
      {/* asChild 时 Slot 只接受一个子元素, 状态点不渲染 */}
      {asChild ? (
        children
      ) : (
        <>
          {dot && <LiveDot tone={dot} live={live} className="size-1.5 [&>span]:size-1.5" />}
          {children}
        </>
      )}
    </Comp>
  )
}

export { Badge, badgeVariants }
