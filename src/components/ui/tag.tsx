import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

/**
 * 标签: 提交类型, 分区, 状态这类短文字的淡色小块. 和 Badge 的区别: 默认就是淡底 + 同色字, 有语义色调, 方角更小,
 * 适合在列表行里密集出现而不抢眼.
 *
 *   <Tag tone="brand">feat</Tag>
 *   <Tag tone="success" dot>clean</Tag>
 *   <Tag tone="neutral" variant="outline" mono>a1b2c3d</Tag>
 */
const tagVariants = cva(
  "inline-flex w-fit shrink-0 items-center gap-1 rounded-[5px] border font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-brand/20 [&>svg]:pointer-events-none [&>svg]:shrink-0 [a&]:hover:brightness-95 dark:[a&]:hover:brightness-110",
  {
    variants: {
      tone: {
        neutral: "[--tag:var(--muted-foreground)]",
        brand: "[--tag:var(--brand)]",
        success: "[--tag:var(--success)]",
        warning: "[--tag:color-mix(in_oklch,var(--warning)_70%,var(--foreground))] dark:[--tag:var(--warning)]",
        destructive: "[--tag:var(--destructive)]",
        info: "[--tag:var(--info)]",
      },
      variant: {
        soft: "border-transparent bg-[color-mix(in_oklch,var(--tag)_12%,transparent)] text-[var(--tag)] dark:bg-[color-mix(in_oklch,var(--tag)_18%,transparent)]",
        outline: "border-[color-mix(in_oklch,var(--tag)_35%,transparent)] bg-transparent text-[var(--tag)]",
        solid: "border-transparent bg-[var(--tag)] text-background",
      },
      size: {
        sm: "h-[18px] px-1.5 text-[11px] [&>svg]:size-3",
        default: "h-5 px-1.5 text-xs [&>svg]:size-3.5",
        lg: "h-6 px-2 text-xs [&>svg]:size-3.5",
      },
    },
    compoundVariants: [{ tone: "neutral", variant: "soft", className: "bg-muted text-muted-foreground dark:bg-muted" }],
    defaultVariants: { tone: "neutral", variant: "soft", size: "default" },
  }
)

export interface TagProps extends React.ComponentProps<"span">, VariantProps<typeof tagVariants> {
  asChild?: boolean
  /** 前置色点, 颜色同色调 */
  dot?: boolean
  /** 等宽字体: 哈希, 版本号, 路径 */
  mono?: boolean
}

function Tag({ className, tone, variant, size, asChild = false, dot = false, mono = false, children, ...props }: TagProps) {
  const Comp = asChild ? Slot.Root : "span"
  return (
    <Comp
      data-slot="tag"
      data-tone={tone ?? "neutral"}
      className={cn(tagVariants({ tone, variant, size }), mono && "font-mono tracking-tight", className)}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {dot && <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-[var(--tag)]" />}
          {children}
        </>
      )}
    </Comp>
  )
}

export { Tag, tagVariants }
