import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

export type TimelineTone = "default" | "success" | "warning" | "destructive" | "info" | "muted"

export interface TimelineItem {
  /** 列表键; 不给时用下标 */
  key?: string
  title: React.ReactNode
  /** 正文, 次文字 */
  text?: React.ReactNode
  /** 时间, 已格式化 */
  time?: React.ReactNode
  /** 谁做的, 跟在标题后 */
  who?: React.ReactNode
  tone?: TimelineTone
  /** 节点换成图标 (16px) */
  icon?: React.ReactNode
  /** 进行中: 节点外圈脉冲 */
  live?: boolean
}

const timelineVariants = cva("relative flex flex-col", {
  variants: {
    density: {
      default: "gap-0 [&_[data-slot=timeline-body]]:pb-5",
      compact: "gap-0 [&_[data-slot=timeline-body]]:pb-3",
    },
  },
  defaultVariants: { density: "default" },
})

const DOT: Record<TimelineTone, string> = {
  default: "bg-[color:var(--hx-timeline-dot,var(--brand))]",
  success: "bg-success",
  warning: "bg-warning",
  destructive: "bg-destructive",
  info: "bg-info",
  muted: "bg-muted-foreground",
}

const ICON: Record<TimelineTone, string> = {
  default: "text-foreground",
  success: "text-success",
  warning: "text-warning",
  destructive: "text-destructive",
  info: "text-info",
  muted: "text-muted-foreground",
}

const TONE_LABEL: Record<TimelineTone, string> = { default: "", success: "成功", warning: "注意", destructive: "失败", info: "提示", muted: "" }

export interface TimelineProps extends React.ComponentProps<"ol">, VariantProps<typeof timelineVariants> {
  items: TimelineItem[]
  /** 时间放在标题行尾 (end, 默认) 或节点左侧一列 (start, 日志式) */
  timePosition?: "end" | "start"
  /** 读屏念的语气文字 */
  toneLabels?: Partial<Record<TimelineTone, string>>
}

/**
 * 时间线: 竖排节点 + 连线, 每项 标题 / 谁 / 时间 / 正文, 语气只染节点. 最后一项不画连线.
 * 进行中的节点外圈脉冲 (减弱动效时不动). 颜色只走令牌, 连线读 --hx-timeline-rail (缺省 --border). 无状态, server-safe.
 */
export function Timeline({ items, density, timePosition = "end", toneLabels, className, ...props }: TimelineProps) {
  const labels = { ...TONE_LABEL, ...toneLabels }
  return (
    <ol data-slot="timeline" data-time={timePosition} className={cn(timelineVariants({ density }), className)} {...props}>
      {items.map((it, i) => {
        const tone = it.tone ?? "default"
        const last = i === items.length - 1
        return (
          <li key={it.key ?? i} data-slot="timeline-item" data-tone={tone} data-live={it.live || undefined} className="relative flex min-w-0 gap-3">
            {timePosition === "start" && (
              <div className="w-14 shrink-0 pt-px text-right text-xs leading-5 text-muted-foreground tabular-nums">{it.time}</div>
            )}
            <div aria-hidden className="relative flex w-4 shrink-0 flex-col items-center">
              {it.icon ? (
                <span className={cn("flex size-5 -translate-y-px items-center justify-center rounded-full bg-background ring-1 ring-border [&>svg]:size-3", ICON[tone])}>{it.icon}</span>
              ) : (
                <span className="relative mt-[7px] flex size-2">
                  {it.live && <span className={cn("absolute inset-0 animate-pulse-ring rounded-full", DOT[tone])} />}
                  <span className={cn("relative size-2 rounded-full", DOT[tone])} />
                </span>
              )}
              {!last && <span data-slot="timeline-rail" className="mt-1 -mb-[3px] w-px flex-1 bg-[color:var(--hx-timeline-rail,var(--border))]" />}
            </div>
            <div data-slot="timeline-body" className="min-w-0 flex-1">
              <div className="flex min-w-0 items-baseline gap-2">
                <span className="min-w-0 truncate text-sm leading-5 font-medium">
                  {it.title}
                  {labels[tone] && <span className="sr-only">, {labels[tone]}</span>}
                  {it.live && <span className="sr-only">, 进行中</span>}
                </span>
                {it.who != null && <span className="shrink-0 truncate text-xs text-muted-foreground">{it.who}</span>}
                {timePosition === "end" && it.time != null && <span className="ml-auto shrink-0 text-xs text-muted-foreground tabular-nums">{it.time}</span>}
              </div>
              {it.text != null && <div className="mt-0.5 text-sm text-muted-foreground">{it.text}</div>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

export { timelineVariants }
