"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

/**
 * 相对时间: "3 分钟前", 悬停提示绝对时间 (ISO 8601, 带时区偏移). 每分钟自刷新一次 (同页所有实例共用一个计时器).
 *
 *   <RelativeTime date={commit.time * 1000} />
 *   <RelativeTime date="2026-12-01T10:00:00Z" locale="en" />
 */
export interface RelativeTimeProps extends Omit<React.ComponentProps<"time">, "children"> {
  /** 毫秒时间戳, Date 或可被 Date 解析的字符串 */
  date: number | string | Date
  /** Intl 语言, 默认跟随浏览器 */
  locale?: string
  /** 提示里显示的内容, 默认 ISO 8601 本地偏移 */
  title?: string
  /** 关掉悬停提示 */
  tooltip?: boolean
  /** 短格式: "3m", "2h", "5d" */
  short?: boolean
}

const STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["second", 60],
  ["minute", 60],
  ["hour", 24],
  ["day", 30],
  ["month", 12],
  ["year", Infinity],
]
const SHORT: Record<string, string> = { second: "s", minute: "m", hour: "h", day: "d", month: "mo", year: "y" }

/** 纯函数: 相对 now 的描述 */
export function formatRelative(ms: number, now = Date.now(), locale?: string, short = false): string {
  let n = (ms - now) / 1000
  for (const [unit, size] of STEPS) {
    if (Math.abs(n) < size || unit === "year") {
      const v = Math.round(n)
      if (short) return unit === "second" && Math.abs(v) < 10 ? "now" : `${Math.abs(v)}${SHORT[unit]}`
      return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(v, unit)
    }
    n /= size
  }
  return ""
}

/** 纯函数: 带本地偏移的 ISO 8601, 如 2026-12-02T02:14:05+08:00 */
export function toLocalIso(ms: number): string {
  const d = new Date(ms)
  const off = -d.getTimezoneOffset()
  const pad = (v: number) => String(Math.floor(Math.abs(v))).padStart(2, "0")
  const local = new Date(ms + off * 60000).toISOString().slice(0, 19)
  return `${local}${off >= 0 ? "+" : "-"}${pad(off / 60)}:${pad(off % 60)}`
}

const listeners = new Set<() => void>()
let timer: ReturnType<typeof setInterval> | undefined
function subscribe(fn: () => void) {
  listeners.add(fn)
  timer ??= setInterval(() => listeners.forEach((l) => l()), 30_000)
  return () => {
    listeners.delete(fn)
    if (!listeners.size && timer) {
      clearInterval(timer)
      timer = undefined
    }
  }
}
const minuteNow = () => Math.floor(Date.now() / 30_000)

function RelativeTime({ date, locale, title, tooltip = true, short = false, className, ...props }: RelativeTimeProps) {
  const ms = typeof date === "number" ? date : new Date(date).getTime()
  React.useSyncExternalStore(subscribe, minuteNow, minuteNow)
  const iso = toLocalIso(ms)
  const node = (
    <time data-slot="relative-time" dateTime={new Date(ms).toISOString()} className={cn("whitespace-nowrap tabular-nums", className)} {...props}>
      {formatRelative(ms, Date.now(), locale, short)}
    </time>
  )
  if (!tooltip) return node
  return (
    <Tooltip>
      <TooltipTrigger asChild>{node}</TooltipTrigger>
      <TooltipContent className="font-mono text-[11px]">{title ?? iso}</TooltipContent>
    </Tooltip>
  )
}

export { RelativeTime }
