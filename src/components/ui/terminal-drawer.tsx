"use client"

/**
 * 多标签终端 (TerminalTabs) 与底部终端抽屉 (TerminalDrawer). 标签的增删与每个标签里放什么由使用方决定, 这里只管排布.
 *
 *   <TerminalDrawer
 *     open={open} onOpenChange={setOpen}
 *     tabs={sessions.map((s) => ({ id: s.id, title: s.title, exited: s.exited }))}
 *     value={current} onValueChange={setCurrent}
 *     onAdd={openSession} onCloseTab={closeSession}
 *     defaultHeight={saved} onHeightChange={save}
 *     renderTab={(tab, active) => <Terminal active={active} autoFocus ... />}
 *   />
 *
 * - 隐藏的标签与收起的抽屉都只是藏起来, 不卸载, xterm 实例与回滚缓冲都在; 第一次打开前不挂载
 * - 上沿拖动改高度 (也可聚焦后用方向键), 松手时 onHeightChange 回调给外部存
 * - 窄屏 (< 768px): 没给 height 时按视口高度的 mobileHeight 比例; 拖动条加高方便手指; 软键盘弹出时整个抽屉抬到键盘上方
 * - 没有标签时显示空态, unavailable 时显示不可用的说明 (例如主机没开 PTY)
 */

import * as React from "react"
import { Plus, SquareTerminal, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { useIsMobile } from "@/hooks/use-mobile"
import { clampHeight, TERMINAL_HEIGHT } from "@/components/ui/terminal-model"

export interface TerminalTab {
  id: string
  title: string
  /** 进程已退出: 标签标题划掉 */
  exited?: boolean
}

export interface TerminalUnavailable {
  title: string
  description?: React.ReactNode
  /** 例如 "去开启" 按钮 */
  action?: React.ReactNode
}

export interface TerminalTabsProps {
  tabs: readonly TerminalTab[]
  /** 当前标签 id; 不在 tabs 里时落到最后一个 */
  value?: string | null
  defaultValue?: string
  onValueChange?: (id: string) => void
  /** 给了就出 "新终端" 按钮 */
  onAdd?: () => void
  /** 给了每个标签出关闭按钮, 选中标签按 Delete 也会调 */
  onCloseTab?: (id: string) => void
  /** 每个标签的内容, 一般是 <Terminal active={active} />; 藏起来的标签也一直挂着 */
  renderTab: (tab: TerminalTab, active: boolean) => React.ReactNode
  /** 不可用 (例如主机没开 PTY): 代替标签内容显示 */
  unavailable?: TerminalUnavailable | null
  /** 标签栏右侧的额外按钮 */
  actions?: React.ReactNode
  /** 内容是否在显示 (抽屉收起时为 false), 默认 true; 传给 renderTab 的 active */
  visible?: boolean
  className?: string
  "aria-label"?: string
}

export function TerminalTabs({ tabs, value, defaultValue, onValueChange, onAdd, onCloseTab, renderTab, unavailable, actions, visible = true, className, "aria-label": ariaLabel = "终端" }: TerminalTabsProps) {
  const [inner, setInner] = React.useState(defaultValue)
  const wanted = value !== undefined ? value : inner
  const current = tabs.find((t) => t.id === wanted) ?? tabs[tabs.length - 1]
  const base = React.useId()
  const tabRefs = React.useRef(new Map<string, HTMLButtonElement>())
  // 用 Delete 关掉标签后, 焦点落到接着显示的标签上
  const refocus = React.useRef(false)
  React.useEffect(() => {
    if (!refocus.current) return
    refocus.current = false
    if (current) tabRefs.current.get(current.id)?.focus()
  })
  const select = (id: string, focus = false) => {
    setInner(id)
    onValueChange?.(id)
    if (focus) tabRefs.current.get(id)?.focus()
  }
  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    const n = tabs.length
    const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key]
    if (to !== undefined) {
      e.preventDefault()
      select(tabs[to].id, true)
    } else if (e.key === "Delete" && onCloseTab) {
      e.preventDefault()
      const next = tabs[i + 1] ?? tabs[i - 1]
      refocus.current = true
      if (next && tabs[i].id === current?.id) select(next.id)
      onCloseTab(tabs[i].id)
    }
  }

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <div className="flex h-10 shrink-0 items-center gap-1 border-b px-2">
        <SquareTerminal className="mx-1 size-4 shrink-0 text-muted-foreground" aria-hidden />
        <div role="tablist" aria-label={ariaLabel} className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto [scrollbar-width:none]">
          {!unavailable &&
            tabs.map((t, i) => {
              const on = t.id === current?.id
              return (
                <span key={t.id} className={cn("group/tab flex h-7 shrink-0 items-center rounded-md pl-2.5 text-[13px] transition-colors", onCloseTab ? "pr-1" : "pr-2.5", on ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground")}>
                  <button
                    ref={(el) => void (el ? tabRefs.current.set(t.id, el) : tabRefs.current.delete(t.id))}
                    type="button"
                    role="tab"
                    id={`${base}-tab-${i}`}
                    aria-selected={on}
                    aria-controls={`${base}-panel-${i}`}
                    tabIndex={on ? 0 : -1}
                    onClick={() => select(t.id)}
                    onKeyDown={(e) => onTabKey(e, i)}
                    className={cn("max-w-40 truncate rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50", t.exited && "line-through opacity-70")}
                  >
                    {t.title}
                  </button>
                  {onCloseTab && (
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label={`关闭 ${t.title}`}
                      onClick={() => onCloseTab(t.id)}
                      className="ml-1 grid size-5 place-items-center rounded-sm opacity-60 transition-opacity hover:bg-foreground/10 group-hover/tab:opacity-100 pointer-coarse:size-7 pointer-coarse:opacity-100"
                    >
                      <X className="size-3" />
                    </button>
                  )}
                </span>
              )
            })}
          {onAdd && !unavailable && (
            <Button variant="ghost" size="icon-xs" aria-label="新终端" onClick={onAdd} className="text-muted-foreground pointer-coarse:size-8">
              <Plus />
            </Button>
          )}
        </div>
        {actions}
      </div>
      <div className="relative min-h-0 flex-1">
        {unavailable ? (
          <Empty size="compact" className="h-full">
            <EmptyMedia variant="icon">
              <SquareTerminal />
            </EmptyMedia>
            <EmptyTitle>{unavailable.title}</EmptyTitle>
            {unavailable.description && <EmptyDescription>{unavailable.description}</EmptyDescription>}
            {unavailable.action && <EmptyContent>{unavailable.action}</EmptyContent>}
          </Empty>
        ) : tabs.length === 0 ? (
          <Empty size="compact" className="h-full">
            <EmptyMedia variant="icon">
              <SquareTerminal />
            </EmptyMedia>
            <EmptyTitle>没有打开的终端</EmptyTitle>
            {onAdd && (
              <EmptyContent>
                <Button size="sm" variant="outline" onClick={onAdd}>
                  <Plus />
                  新终端
                </Button>
              </EmptyContent>
            )}
          </Empty>
        ) : null}
        {/* 不可用时也不卸载已有标签, 恢复后接着用 */}
        {tabs.map((t, i) => {
          const on = !unavailable && t.id === current?.id
          return (
            <div key={t.id} role="tabpanel" id={`${base}-panel-${i}`} aria-labelledby={`${base}-tab-${i}`} hidden={!on} className="absolute inset-0 flex flex-col [&>*]:min-h-0 [&>*]:flex-1">
              {renderTab(t, on && visible)}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** 软键盘等遮住布局视口底部的高度, 以及可见高度 */
function useVisualViewport() {
  const [vv, setVv] = React.useState<{ height: number; inset: number } | null>(null)
  React.useEffect(() => {
    const v = window.visualViewport
    const read = () => {
      const next = v ? { height: Math.round(v.height), inset: Math.max(0, Math.round(window.innerHeight - v.height - v.offsetTop)) } : { height: window.innerHeight, inset: 0 }
      setVv((prev) => (prev && prev.height === next.height && prev.inset === next.inset ? prev : next))
    }
    read()
    v?.addEventListener("resize", read)
    v?.addEventListener("scroll", read)
    window.addEventListener("resize", read)
    return () => {
      v?.removeEventListener("resize", read)
      v?.removeEventListener("scroll", read)
      window.removeEventListener("resize", read)
    }
  }, [])
  return vv
}

export interface TerminalDrawerProps extends TerminalTabsProps {
  /** 收起只是藏起来, 不卸载 */
  open: boolean
  /** 点了收起 */
  onOpenChange?: (open: boolean) => void
  /** 受控高度 (px) */
  height?: number
  /** 非受控的初始高度, 默认 280 */
  defaultHeight?: number
  /** 拖动或方向键调完高度后回调 (松手时一次), 用来持久化 */
  onHeightChange?: (height: number) => void
  /** 默认 160 */
  minHeight?: number
  /** 默认 640, 另外不超过可见视口的 85% */
  maxHeight?: number
  /** 窄屏下没给 height 时的高度, 占可见视口的比例, 默认 0.5 */
  mobileHeight?: number
}

export function TerminalDrawer({
  open,
  onOpenChange,
  height,
  defaultHeight = TERMINAL_HEIGHT.initial,
  onHeightChange,
  minHeight = TERMINAL_HEIGHT.min,
  maxHeight = TERMINAL_HEIGHT.max,
  mobileHeight = 0.5,
  className,
  actions,
  "aria-label": ariaLabel = "终端",
  ...tabs
}: TerminalDrawerProps) {
  const [shown, setShown] = React.useState(open)
  if (open && !shown) setShown(true)
  const mobile = useIsMobile()
  const vv = useVisualViewport()
  const [inner, setInner] = React.useState<number | null>(null)
  const [drag, setDrag] = React.useState<number | null>(null)
  const view = vv?.height ?? 800
  const max = Math.max(minHeight, Math.min(maxHeight, view * 0.85))
  const resting = height ?? inner ?? (mobile ? view * mobileHeight : defaultHeight)
  const h = clampHeight(drag ?? resting, minHeight, max)
  const inset = mobile ? (vv?.inset ?? 0) : 0

  const commit = (next: number) => {
    const v = clampHeight(next, minHeight, max)
    setInner(v)
    onHeightChange?.(v)
  }
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    e.preventDefault()
    const y0 = e.clientY
    const h0 = h
    const handle = e.currentTarget
    handle.setPointerCapture(e.pointerId)
    const at = (ev: PointerEvent) => clampHeight(h0 + y0 - ev.clientY, minHeight, max)
    const move = (ev: PointerEvent) => setDrag(at(ev))
    const up = (ev: PointerEvent) => {
      handle.removeEventListener("pointermove", move)
      handle.removeEventListener("pointerup", up)
      handle.removeEventListener("pointercancel", up)
      setDrag(null)
      commit(at(ev))
    }
    handle.addEventListener("pointermove", move)
    handle.addEventListener("pointerup", up)
    handle.addEventListener("pointercancel", up)
  }
  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 64 : 16
    const next = { ArrowUp: h + step, ArrowDown: h - step, Home: minHeight, End: max }[e.key]
    if (next === undefined) return
    e.preventDefault()
    commit(next)
  }

  return (
    <section
      aria-label={ariaLabel}
      hidden={!open}
      data-slot="terminal-drawer"
      className={cn("relative flex w-full shrink-0 flex-col border-t bg-background", className)}
      style={{ height: inset ? Math.min(h, Math.max(minHeight, (vv?.height ?? h) - 8)) : h, transform: inset ? `translateY(-${inset}px)` : undefined }}
    >
      <div
        role="separator"
        aria-orientation="horizontal"
        aria-label="终端高度"
        aria-valuenow={h}
        aria-valuemin={minHeight}
        aria-valuemax={Math.round(max)}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onKeyDown={onKeyDown}
        data-dragging={drag !== null ? "" : undefined}
        className="group/handle absolute inset-x-0 -top-1.5 z-10 flex h-3 cursor-row-resize touch-none justify-center outline-none pointer-coarse:-top-3 pointer-coarse:h-6"
      >
        <span className="mt-[5px] h-0.5 w-full bg-transparent transition-colors group-hover/handle:bg-brand/60 group-focus-visible/handle:bg-ring group-data-[dragging]/handle:bg-brand pointer-coarse:hidden" aria-hidden />
        <span className="mt-3.5 hidden h-1 w-10 rounded-full bg-muted-foreground/40 pointer-coarse:block group-data-[dragging]/handle:bg-brand" aria-hidden />
      </div>
      {shown && (
        <TerminalTabs
          {...tabs}
          aria-label={ariaLabel}
          visible={open}
          className="min-h-0 flex-1"
          actions={
            <>
              {actions}
              <Button variant="ghost" size="icon-xs" aria-label="收起终端" onClick={() => onOpenChange?.(false)} className="text-muted-foreground pointer-coarse:size-8">
                <X />
              </Button>
            </>
          }
        />
      )}
    </section>
  )
}
