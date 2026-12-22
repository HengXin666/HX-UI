"use client"

/**
 * 文档页框架: 左栏章节导航, 中间正文, 右栏本页目录; 滚动时两栏都高亮读到的位置.
 *
 *   <DocShell sections={[{ id: "why", label: "原因", items: [{ id: "why-1", label: "入口" }] }]} header={<Hero />}>
 *     <section id="why"><h2>原因</h2><h3 id="why-1">入口</h3>...</section>
 *   </DocShell>
 *
 * 为什么按 "最后一个顶边越过 offset 的锚点" 算当前位置, 而不是 IntersectionObserver:
 * 小节很长时没有任何标题在视口里, 观察器给不出答案; 按顶边比较总有确定的结果, 滚到底时取最后一项.
 * 左栏只列章节, 右栏只列当前章节的小节, 两栏不重复.
 * 窄屏 (< lg) 收起两栏, 正文上方换成可横滑的章节条.
 */

import * as React from "react"
import { cn } from "@/lib/utils"

export interface DocShellItem {
  /** 正文里对应元素的 id */
  id: string
  label: React.ReactNode
}

export interface DocShellSection extends DocShellItem {
  /** 右栏目录列出的小节 */
  items?: DocShellItem[]
}

export interface DocShellProps extends React.ComponentProps<"div"> {
  sections: DocShellSection[]
  /** 正文上方通栏 (标题区) */
  header?: React.ReactNode
  /** 左栏标题 */
  navTitle?: React.ReactNode
  /** 右栏标题 */
  tocTitle?: React.ReactNode
  /** 左栏底部 (如 "源码固定到提交") */
  navFooter?: React.ReactNode
  /** 锚点顶边越过视口顶部多少 px 算读到, 也是点击跳转后留出的距离 */
  offset?: number
  /** 导航的 aria-label */
  navLabel?: string
  tocLabel?: string
  /** 正文在自己的滚动容器里时传它 (如文档站舞台); 不给就跟随窗口滚动 */
  scrollContainer?: React.RefObject<HTMLElement | null>
  /** 点击后把地址栏的 hash 换成锚点; 用 hash 路由的页面关掉 */
  updateHash?: boolean
}

type Scroller = React.RefObject<HTMLElement | null> | undefined

/** 滚动根的视口顶边 (窗口为 0) */
const rootTop = (root: HTMLElement | null) => (root ? root.getBoundingClientRect().top : 0)

function useActiveId(ids: string[], offset: number, scroller: Scroller) {
  const [active, setActive] = React.useState(ids[0] ?? "")
  const key = ids.join("\n")
  React.useEffect(() => {
    const root = scroller?.current ?? null
    const target: HTMLElement | Window = root ?? window
    let frame = 0
    const measure = () => {
      frame = 0
      // 只在真的滚过且到底时取最后一项; 内容不够一屏时按顶边算
      const atBottom = root
        ? root.scrollTop > 0 && root.scrollTop + root.clientHeight >= root.scrollHeight - 2
        : window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      const top = rootTop(root)
      let current = ids[0] ?? ""
      for (const id of ids) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top - top - offset <= 1) current = id
      }
      if (atBottom && ids.length) current = ids[ids.length - 1]
      setActive(current)
    }
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(measure)
    }
    measure()
    target.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    return () => {
      target.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      if (frame) window.cancelAnimationFrame(frame)
    }
    // key 代表 ids 的内容, 数组本身每次渲染都是新的
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, offset, scroller])
  return active
}

function jump(event: React.MouseEvent<HTMLAnchorElement>, id: string, offset: number, scroller: Scroller, hash: boolean) {
  const el = document.getElementById(id)
  if (!el || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
  event.preventDefault()
  const root = scroller?.current ?? null
  const behavior: ScrollBehavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
  const delta = el.getBoundingClientRect().top - rootTop(root) - offset + 1
  if (root) root.scrollTo({ top: root.scrollTop + delta, behavior })
  else window.scrollTo({ top: window.scrollY + delta, behavior })
  if (hash) window.history.replaceState(window.history.state, "", `${window.location.pathname}${window.location.search}#${id}`)
  if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1")
  el.focus({ preventScroll: true })
}

const link =
  "block rounded-md px-3 py-1.5 text-sm text-muted-foreground outline-none transition-colors duration-200 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"

function DocShell({
  sections,
  header,
  navTitle = "章节",
  tocTitle = "本页目录",
  navFooter,
  offset = 80,
  navLabel = "章节导航",
  tocLabel = "本页目录",
  scrollContainer,
  updateHash = true,
  className,
  children,
  ...props
}: DocShellProps) {
  const ids = React.useMemo(() => sections.flatMap((s) => [s.id, ...(s.items ?? []).map((i) => i.id)]), [sections])
  const active = useActiveId(ids, offset, scrollContainer)
  const current = sections.find((s) => s.id === active || s.items?.some((i) => i.id === active)) ?? sections[0]

  return (
    <div data-slot="doc-shell" className={cn("min-h-screen bg-background text-foreground", className)} {...props}>
      {header}
      <div className="mx-auto grid w-full max-w-[var(--hx-doc-shell-max,90rem)] gap-8 px-5 lg:grid-cols-[var(--hx-doc-shell-nav,15rem)_minmax(0,1fr)] xl:grid-cols-[var(--hx-doc-shell-nav,15rem)_minmax(0,1fr)_var(--hx-doc-shell-toc,14rem)]">
        <aside className="hidden lg:block">
          <nav aria-label={navLabel} className="sticky top-[var(--hx-doc-shell-top,0px)] max-h-[calc(100vh-var(--hx-doc-shell-top,0px))] overflow-y-auto py-8">
            <div className="mb-2 px-3 text-xs font-semibold tracking-wide text-muted-foreground">{navTitle}</div>
            <ul className="space-y-0.5">
              {sections.map((s) => {
                const on = s.id === current?.id
                return (
                  <li key={s.id}>
                    <a
                      href={`#${s.id}`}
                      onClick={(e) => jump(e, s.id, offset, scrollContainer, updateHash)}
                      aria-current={on ? "location" : undefined}
                      data-active={on || undefined}
                      className={cn(link, "border-l-2 border-transparent rounded-l-none data-[active]:border-[var(--hx-doc-shell-active,var(--brand))] data-[active]:bg-[var(--hx-doc-shell-active-bg,var(--muted))] data-[active]:font-medium data-[active]:text-foreground")}
                    >
                      {s.label}
                    </a>
                  </li>
                )
              })}
            </ul>
            {navFooter ? <div className="mt-6 px-3 text-xs leading-relaxed text-muted-foreground">{navFooter}</div> : null}
          </nav>
        </aside>

        <div className="min-w-0">
          <nav aria-label={navLabel} className="sticky top-0 z-10 -mx-5 mb-2 flex gap-1 overflow-x-auto border-b bg-background/90 px-5 py-2 backdrop-blur lg:hidden">
            {sections.map((s) => {
              const on = s.id === current?.id
              return (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  onClick={(e) => jump(e, s.id, offset, scrollContainer, updateHash)}
                  aria-current={on ? "location" : undefined}
                  data-active={on || undefined}
                  className={cn(link, "shrink-0 whitespace-nowrap data-[active]:bg-[var(--hx-doc-shell-active-bg,var(--muted))] data-[active]:text-foreground")}
                >
                  {s.label}
                </a>
              )
            })}
          </nav>
          {children}
        </div>

        <aside className="hidden xl:block">
          <nav aria-label={tocLabel} className="sticky top-[var(--hx-doc-shell-top,0px)] max-h-[calc(100vh-var(--hx-doc-shell-top,0px))] overflow-y-auto py-8">
            <div className="mb-2 px-3 text-xs font-semibold tracking-wide text-muted-foreground">{tocTitle}</div>
            {current ? (
              <ul className="space-y-0.5 border-l border-[var(--hx-doc-shell-rail,var(--border))]">
                {[{ id: current.id, label: current.label }, ...(current.items ?? [])].map((it, i) => {
                  const on = it.id === active
                  return (
                    <li key={it.id}>
                      <a
                        href={`#${it.id}`}
                        onClick={(e) => jump(e, it.id, offset, scrollContainer, updateHash)}
                        aria-current={on ? "location" : undefined}
                        data-active={on || undefined}
                        className={cn(link, "-ml-px rounded-none border-l-2 border-transparent py-1 text-[13px] data-[active]:border-[var(--hx-doc-shell-active,var(--brand))] data-[active]:text-[var(--hx-doc-shell-active,var(--brand))]", i === 0 ? "font-medium" : "pl-5")}
                      >
                        {it.label}
                      </a>
                    </li>
                  )
                })}
              </ul>
            ) : null}
          </nav>
        </aside>
      </div>
    </div>
  )
}

export { DocShell }
