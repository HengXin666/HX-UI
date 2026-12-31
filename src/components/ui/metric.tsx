import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { ArrowDownRightIcon, ArrowRightIcon, ArrowUpRightIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { sparkPath, trendTone, TREND_LABEL, type MetricTone, type MetricTrend } from "@/components/ui/metric-model"

export { sparkPath, trendTone, TREND_LABEL, type MetricTone, type MetricTrend } from "@/components/ui/metric-model"

const metricVariants = cva("flex min-w-0 flex-col text-card-foreground", {
  variants: {
    variant: {
      card: "rounded-xl border bg-card",
      plain: "",
    },
    size: {
      sm: "gap-1 [&_[data-slot=metric-value]]:text-lg",
      default: "gap-1.5 [&_[data-slot=metric-value]]:text-2xl",
      lg: "gap-2 [&_[data-slot=metric-value]]:text-3xl",
    },
  },
  compoundVariants: [
    { variant: "card", size: "sm", className: "p-3" },
    { variant: "card", size: "default", className: "p-4" },
    { variant: "card", size: "lg", className: "p-5" },
  ],
  defaultVariants: { variant: "card", size: "default" },
})

const TONE_TEXT: Record<MetricTone, string> = {
  default: "text-foreground",
  success: "text-success",
  warning: "text-warning",
  destructive: "text-destructive",
  info: "text-info",
  muted: "text-muted-foreground",
}

/* 走势线颜色: 默认读 --hx-metric-spark (缺省 --brand), 有语气时跟语气 */
const TONE_SPARK: Record<MetricTone, string> = {
  default: "text-[color:var(--hx-metric-spark,var(--brand))]",
  success: "text-success",
  warning: "text-warning",
  destructive: "text-destructive",
  info: "text-info",
  muted: "text-muted-foreground",
}

const TREND_ICON: Record<MetricTrend, React.ComponentType<{ className?: string }>> = {
  up: ArrowUpRightIcon,
  down: ArrowDownRightIcon,
  flat: ArrowRightIcon,
}

const SPARK_W = 120
const SPARK_H = 32

export interface MetricProps extends Omit<React.ComponentProps<"div">, "children">, VariantProps<typeof metricVariants> {
  label: React.ReactNode
  /** 已格式化的数值 */
  value: React.ReactNode
  /** 单位, 小字跟在数值后 */
  unit?: React.ReactNode
  /** 变化量文字, 如 "+12%" "-3"; 方向由 trend 给 */
  delta?: React.ReactNode
  trend?: MetricTrend
  /** 涨是坏事 (错误数, 耗时) 时设 true, 涨跌的语气互换 */
  invert?: boolean
  /** 变化徽标的语气; 不给时由 trend 推 */
  deltaTone?: MetricTone
  /** 整块语气: 数值颜色与走势线 */
  tone?: MetricTone
  /** 迷你走势线 */
  spark?: readonly number[]
  /** 底部一行说明, 如 "对比上周" */
  hint?: React.ReactNode
  icon?: React.ReactNode
}

/**
 * 指标卡: 名称 / 数值 (等宽) + 单位 + 迷你走势线 / 变化徽标 + 说明, 三行. 颜色只走语义令牌, 换皮肤 / 主题自动跟随.
 * 读屏: 变化徽标念 "上升 +12%", 走势线 aria-hidden. 无状态, server-safe.
 */
export function Metric({ label, value, unit, delta, trend, invert, deltaTone, tone = "default", spark, hint, icon, variant, size, className, ...props }: MetricProps) {
  const path = spark ? sparkPath(spark, SPARK_W, SPARK_H, 2) : null
  const dTone = trendTone(trend, invert, deltaTone)
  const Arrow = trend ? TREND_ICON[trend] : null
  return (
    <div data-slot="metric" data-tone={tone} className={cn(metricVariants({ variant, size }), className)} {...props}>
      <div data-slot="metric-label" className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground [&>svg]:size-3.5 [&>svg]:shrink-0">
        {icon}
        <span className="truncate">{label}</span>
      </div>
      <div className="flex min-w-0 items-end justify-between gap-3">
        <div className="flex min-w-0 items-baseline gap-1 whitespace-nowrap">
          <span data-slot="metric-value" className={cn("font-mono leading-none font-semibold tabular-nums tracking-tight", TONE_TEXT[tone])}>{value}</span>
          {unit != null && <span className="text-xs text-muted-foreground">{unit}</span>}
        </div>
        {path?.line && (
          <svg aria-hidden data-slot="metric-spark" viewBox={`0 0 ${SPARK_W} ${SPARK_H}`} preserveAspectRatio="none" className={cn("h-7 w-full max-w-24 min-w-10 shrink overflow-visible", TONE_SPARK[tone])}>
            <path d={path.area} fill="currentColor" opacity={0.12} />
            <path d={path.line} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
        )}
      </div>
      {(delta != null || hint != null) && (
        <div className="flex min-w-0 items-center gap-1.5 text-xs">
          {delta != null && (
            <span data-slot="metric-delta" data-tone={dTone} className={cn("inline-flex shrink-0 items-center gap-0.5 font-medium tabular-nums", TONE_TEXT[dTone])}>
              {Arrow && <Arrow className="size-3" />}
              {trend && <span className="sr-only">{TREND_LABEL[trend]}</span>}
              {delta}
            </span>
          )}
          {hint != null && <span data-slot="metric-hint" className="min-w-0 truncate text-muted-foreground">{hint}</span>}
        </div>
      )}
    </div>
  )
}

/** 一排指标卡: 自动换行的网格, 最小列宽 --hx-metric-min (默认 10rem) */
export function MetricGroup({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="metric-group" className={cn("grid grid-cols-[repeat(auto-fill,minmax(var(--hx-metric-min,10rem),1fr))] gap-3", className)} {...props} />
}

export { metricVariants }
