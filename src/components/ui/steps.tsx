"use client"

import * as React from "react"
import { CheckIcon, XIcon } from "lucide-react"
import { cn } from "@/lib/utils"

export type StepStatus = "done" | "current" | "todo" | "error"

export interface StepItem {
  /** 受控选中用的键; 不给时用下标 */
  value?: string
  title: React.ReactNode
  description?: React.ReactNode
  /** 尾注, 如时间 */
  meta?: React.ReactNode
  status?: StepStatus
  disabled?: boolean
}

export interface StepsProps extends Omit<React.ComponentProps<"ol">, "onChange"> {
  items: StepItem[]
  /** horizontal 在容器窄于 36rem 时自动转纵向 */
  orientation?: "horizontal" | "vertical"
  /** 选中的步骤 (如右侧正显示哪步详情); 传 onValueChange 时步骤可点 */
  value?: string
  onValueChange?: (value: string) => void
  /** 读屏念的状态文字 */
  statusLabels?: Partial<Record<StepStatus, string>>
}

const LABELS: Record<StepStatus, string> = { done: "已完成", current: "进行中", todo: "未开始", error: "出错" }

const DOT: Record<StepStatus, string> = {
  done: "bg-success text-white",
  current: "bg-primary text-primary-foreground",
  todo: "border bg-background text-muted-foreground",
  error: "bg-destructive text-white",
}

/** 连接线按它前面那一步的状态着色 */
const LINE: Record<StepStatus, string> = {
  done: "bg-success",
  current: "bg-primary/40",
  todo: "bg-border",
  error: "bg-destructive/50",
}

/** 横向的类都带 @xl: 前缀, 窄容器里退回纵向 */
const LAYOUT = {
  list: "@xl:flex-row",
  item: "@xl:flex-1 @xl:flex-col @xl:gap-2",
  track: "@xl:flex-row",
  line: "@xl:mx-2 @xl:my-0 @xl:h-px @xl:min-h-0 @xl:w-auto",
  body: "@xl:pr-4 @xl:pb-0",
}

function Steps({ items, orientation = "horizontal", value, onValueChange, statusLabels, className, ...props }: StepsProps) {
  const h = orientation === "horizontal"
  const labels = { ...LABELS, ...statusLabels }
  return (
    <div data-slot="steps" data-orientation={orientation} className="@container w-full">
      <ol className={cn("flex flex-col", h && LAYOUT.list, className)} {...props}>
        {items.map((item, i) => {
          const status = item.status ?? "todo"
          const key = item.value ?? String(i)
          const selected = onValueChange != null && value === key
          const last = i === items.length - 1
          const title = (
            <>
              {item.title}
              <span className="sr-only">, {labels[status]}</span>
            </>
          )
          return (
            <li
              key={key}
              data-slot="step"
              data-status={status}
              data-selected={selected || undefined}
              aria-current={status === "current" ? "step" : undefined}
              className={cn("relative flex min-w-0 gap-3", h && LAYOUT.item)}
            >
              <div className={cn("flex flex-col items-center", h && LAYOUT.track)}>
                <span
                  aria-hidden
                  className={cn(
                    "relative grid size-7 shrink-0 place-items-center rounded-full text-xs font-medium tabular-nums transition-colors [&_svg]:size-3.5",
                    DOT[status],
                    selected && "ring-2 ring-ring/50 ring-offset-2 ring-offset-background"
                  )}
                >
                  {status === "current" && <span className="absolute -inset-1 animate-pulse rounded-full bg-primary/20 motion-reduce:animate-none" />}
                  <span className="relative">{status === "done" ? <CheckIcon /> : status === "error" ? <XIcon /> : i + 1}</span>
                </span>
                {!last && <span aria-hidden data-slot="step-line" className={cn("my-1 min-h-6 w-px flex-1", h && LAYOUT.line, LINE[status])} />}
              </div>
              <div className={cn("min-w-0 flex-1 pt-1", !last && "pb-6", h && LAYOUT.body)}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                  {onValueChange ? (
                    <button
                      type="button"
                      disabled={item.disabled}
                      aria-pressed={selected}
                      onClick={() => onValueChange(key)}
                      className={cn(
                        "text-left text-sm font-medium outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50",
                        status === "todo" && !selected && "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {title}
                    </button>
                  ) : (
                    <span className={cn("text-sm font-medium", status === "todo" && "text-muted-foreground")}>{title}</span>
                  )}
                  {item.meta != null && <span className="text-xs text-muted-foreground tabular-nums">{item.meta}</span>}
                </div>
                {item.description != null && (
                  <p className={cn("mt-1 text-sm", status === "error" ? "text-destructive" : "text-muted-foreground")}>{item.description}</p>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

export { Steps }
