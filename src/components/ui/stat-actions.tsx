"use client"

/**
 * 互动计数栏: 一组 "图标 + 文字 + 数字" 的按钮 (赞同, 评论, 收藏, 分享). 文章流条目和文末横排 (row), 阅读页右侧竖排 (rail).
 *
 *   <StatActions
 *     items={[
 *       { key: "up", icon: <ChevronUpIcon />, label: "赞同", count: 6, pressed: up, onPressedChange: setUp },
 *       { key: "talk", icon: <MessageSquareIcon />, label: "群里", count: 14, unit: "条", href: "#talk" },
 *       { key: "share", icon: <Share2Icon />, label: "分享", onClick: share },
 *     ]}
 *   />
 *
 * 每项只能是三种之一 (类型上互斥): 可切换 (pressed + onPressedChange, button aria-pressed), 链接 (href, <a>), 动作 (onClick, button).
 * 可访问名含数字: "赞同, 6"; 可切换项读屏再念 "已按下". 组件只受控显示, 乐观更新由调用方做.
 * 按下态只换图标填充和文字颜色 (--hx-stat-actions-pressed-fg, 默认 foreground), 不用彩色; 未按下 muted-foreground.
 * 数字变化只淡入 (opacity, 200ms), 首次渲染不动, 减弱动效时直接换.
 * rail: 竖排 toolbar, 图标在上数字在下, ↑ ↓ Home End 在项间移动焦点 (roving tabindex, 整栏一个 Tab 位).
 * row: 每项都是普通 Tab 位 (放在 ArticleRow 里时键盘可依次到达).
 * 默认格式化 formatCount (stat-actions-model.ts, 服务端安全): 999 / 1 万 / 1.2 万 / 3.4 亿.
 */

import * as React from "react"
import { cn } from "@/lib/utils"
import { formatCount, statLabel, COUNT_LOCALE } from "@/components/ui/stat-actions-model"

export { formatCount, statLabel, COUNT_LOCALE } from "@/components/ui/stat-actions-model"

interface StatActionBase {
  key: string
  icon?: React.ReactNode
  /** 名字, 也是可访问名的开头; row 里显示在图标右边, rail 里没有数字时显示在图标下面 */
  label: string
  /** 数字; 不给就只显示名字 */
  count?: number
  /** 数字后的单位, 如 "条": 显示 "群里 14 条", 读 "群里, 14 条" */
  unit?: string
  disabled?: boolean
  /** 鼠标悬停提示 (title); 默认不加 */
  title?: string
}

/** 可切换: button aria-pressed */
export interface StatActionToggle extends StatActionBase {
  pressed: boolean
  onPressedChange: (pressed: boolean) => void
  href?: undefined
  onClick?: undefined
}

/** 链接: <a href> */
export interface StatActionLink extends StatActionBase {
  href: string
  target?: React.HTMLAttributeAnchorTarget
  rel?: string
  pressed?: undefined
  onPressedChange?: undefined
  onClick?: undefined
}

/** 动作: 普通按钮 */
export interface StatActionButton extends StatActionBase {
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void
  pressed?: undefined
  onPressedChange?: undefined
  href?: undefined
}

/** 一项: 可切换 | 链接 | 动作, 三选一 */
export type StatActionItem = StatActionToggle | StatActionLink | StatActionButton

export type StatActionsLayout = "row" | "rail"

export interface StatActionsProps extends Omit<React.ComponentProps<"div">, "children"> {
  items: StatActionItem[]
  /** row: 横排 (默认); rail: 竖排, 图标在上数字在下, ↑ ↓ 移动焦点 */
  layout?: StatActionsLayout
  /** 数字格式化; 默认 formatCount(n, locale) */
  format?: (n: number) => string
  /** 默认格式化用的 locale, 默认 "zh-CN" (万 / 亿); 其他 locale 走 Intl compact */
  locale?: string
  /** count 为 0 时不显示数字 (只显示名字), 默认 true */
  hideZero?: boolean
  /** 整栏的可访问名; rail 默认 "互动" */
  "aria-label"?: string
}

const isToggle = (it: StatActionItem): it is StatActionToggle => it.pressed !== undefined
const isLink = (it: StatActionItem): it is StatActionLink => it.href !== undefined

const NAV_KEYS = ["ArrowDown", "ArrowUp", "Home", "End"]

/** 数字: 值变了才淡入 (首次渲染不动) */
function Count({ text, className }: { text: string; className?: string }) {
  // 第一次的值不动画; 一旦变过, 之后每个新值 (新 key 的 span) 挂载时淡入
  const initial = React.useRef<string | null>(text)
  if (initial.current !== null && initial.current !== text) initial.current = null
  const changed = initial.current === null
  return (
    <span
      key={text}
      aria-hidden
      data-slot="stat-actions-count"
      className={cn("tabular-nums", changed && "animate-in fade-in-0 duration-200 motion-reduce:animate-none", className)}
    >
      {text}
    </span>
  )
}

const ITEM = [
  "relative inline-flex shrink-0 items-center justify-center rounded-md outline-none select-none",
  "text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground",
  "focus-visible:ring-1 focus-visible:ring-ring",
  "aria-disabled:pointer-events-none aria-disabled:opacity-50 disabled:pointer-events-none disabled:opacity-50",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:transition-[fill] [&_svg]:duration-150",
  // 按下: 图标填充 + 前景色 (可经主题变量换), 不用彩色
  "data-pressed:bg-[color:var(--hx-stat-actions-pressed-bg,transparent)] data-pressed:text-[color:var(--hx-stat-actions-pressed-fg,var(--foreground))] data-pressed:hover:bg-accent data-pressed:[&_svg]:fill-current",
].join(" ")

const LAYOUT: Record<StatActionsLayout, { root: string; item: string; icon: string }> = {
  row: {
    root: "flex flex-wrap items-center gap-[var(--hx-stat-actions-gap,4px)]",
    item: "h-8 gap-1.5 px-2 text-[13px] pointer-coarse:h-10",
    icon: "[&_svg:not([class*='size-'])]:size-4",
  },
  rail: {
    root: "inline-flex flex-col items-stretch gap-[var(--hx-stat-actions-gap,4px)]",
    item: "min-w-12 flex-col gap-1 px-1.5 py-2 text-xs",
    icon: "[&_svg:not([class*='size-'])]:size-5",
  },
}

function StatActions({
  items,
  layout = "row",
  format,
  locale = COUNT_LOCALE,
  hideZero = true,
  className,
  onKeyDown,
  style,
  ...props
}: StatActionsProps) {
  const rail = layout === "rail"
  const L = LAYOUT[layout]
  const fmt = React.useCallback((n: number) => (format ? format(n) : formatCount(n, locale)), [format, locale])
  const enabled = items.map((it) => !it.disabled)
  // rail: 唯一 Tab 位落在最后聚焦的项 (默认第一个可用项)
  const [current, setCurrent] = React.useState<string | null>(null)
  const tabKey = (current != null && items.some((it) => it.key === current && !it.disabled) ? current : null) ?? items.find((_, i) => enabled[i])?.key
  const refs = React.useRef(new Map<string, HTMLElement>())

  const move = (e: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e)
    if (!rail || e.defaultPrevented || !NAV_KEYS.includes(e.key) || e.altKey || e.metaKey || e.ctrlKey) return
    const list = items.filter((it) => !it.disabled).map((it) => it.key)
    if (!list.length) return
    const at = list.indexOf(String((e.target as HTMLElement).closest("[data-stat-key]")?.getAttribute("data-stat-key")))
    let to = 0
    if (e.key === "Home") to = 0
    else if (e.key === "End") to = list.length - 1
    else to = at < 0 ? 0 : (at + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length
    e.preventDefault()
    setCurrent(list[to])
    refs.current.get(list[to])?.focus()
  }

  return (
    <div
      data-slot="stat-actions"
      data-layout={layout}
      role={rail ? "toolbar" : "group"}
      aria-orientation={rail ? "vertical" : undefined}
      aria-label={props["aria-label"] ?? (rail ? "互动" : undefined)}
      className={cn(L.root, className)}
      style={style}
      onKeyDown={move}
      {...props}
    >
      {items.map((it) => {
        const shown = it.count == null || (hideZero && it.count === 0) ? null : fmt(it.count)
        const name = statLabel(it.label, shown, it.unit)
        const roving = rail ? { tabIndex: it.key === tabKey ? 0 : -1, onFocus: () => setCurrent(it.key) } : {}
        const setRef = (el: HTMLElement | null) => {
          if (el) refs.current.set(it.key, el)
          else refs.current.delete(it.key)
        }
        const body = (
          <>
            {it.icon ? <span aria-hidden className={cn("inline-flex", L.icon)}>{it.icon}</span> : null}
            {rail ? (
              // rail: 有数字只显示数字, 没有显示名字
              shown != null ? <Count text={it.unit ? `${shown} ${it.unit}` : shown} /> : <span aria-hidden>{it.label}</span>
            ) : (
              <span aria-hidden className="inline-flex items-baseline gap-1 whitespace-nowrap">
                <span>{it.label}</span>
                {shown != null ? <Count text={shown} /> : null}
                {shown != null && it.unit ? <span>{it.unit}</span> : null}
              </span>
            )}
          </>
        )
        const common = {
          "data-slot": "stat-actions-item",
          "data-stat-key": it.key,
          "aria-label": name,
          title: it.title,
          className: cn(ITEM, L.item),
          ...roving,
        }
        if (isLink(it)) {
          return (
            <a
              key={it.key}
              ref={setRef}
              href={it.disabled ? undefined : it.href}
              target={it.target}
              rel={it.rel ?? (it.target === "_blank" ? "noopener noreferrer" : undefined)}
              aria-disabled={it.disabled || undefined}
              {...common}
            >
              {body}
            </a>
          )
        }
        if (isToggle(it)) {
          return (
            <button
              key={it.key}
              ref={setRef}
              type="button"
              aria-pressed={it.pressed}
              data-pressed={it.pressed ? "" : undefined}
              disabled={it.disabled}
              onClick={() => it.onPressedChange(!it.pressed)}
              {...common}
            >
              {body}
            </button>
          )
        }
        return (
          <button key={it.key} ref={setRef} type="button" disabled={it.disabled} onClick={it.onClick} {...common}>
            {body}
          </button>
        )
      })}
    </div>
  )
}

export { StatActions }
