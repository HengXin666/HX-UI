"use client";
/**
 * 文章目录: 跟随滚动高亮当前节, 点击滚到那节 (让出粘顶页头) 并更新 hash, 带 hash 打开时定位过去.
 *
 *   <Toc items={[{ id: "why", label: "这次为什么涨" }, ...]} offset={56} />
 *   <Toc source={articleRef} levels={[2]} />          // 从容器里带 id 的标题收集, 内容变了自动重收
 *   <Toc source={articleRef} variant="drawer" />      // 窄屏: 一个按钮, 点开是 Sheet 抽屉
 *
 * - 当前节: IntersectionObserver, root = 滚动容器, rootMargin 顶部让出 offset, 取视口上部那一带;
 *   带里没有标题时沿用最后一个滚过去的; 滚到底时是最后一项. 可受控 (activeId / onActiveChange)
 * - 列表项是链接, 当前项 aria-current="location", 左侧 1px 指示线滑动跟随 (--hx-toc-indicator)
 * - 减弱动效: 点击直接跳, 指示线不滑动, 抽屉直接出现
 * - 少于 2 项不渲染; 不生成标题 id (由 Markdown 或调用方给)
 * - 在 ArticleReader 里时, variant / 滚动容器 / offset 默认取阅读页的 (窄屏自动变抽屉)
 */
import * as React from "react";
import { ListIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/motion/use-reduced-motion";
import { resolveElement, resolveScroller, scrollToElement, useScrollProgress, viewportOf, type ElementLike, type ScrollContainerLike } from "@/hooks/use-scroll-progress";
import { Button } from "./button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "./sheet";
import { useReaderLayout } from "./reader-context";

export interface TocItem {
  /** 目标元素的 id (标题上的 id) */
  id: string;
  label: React.ReactNode;
  /** 标题级别, 2 = H2; 比最小级别深的缩进 */
  level?: number;
}

/** hash 怎么读写. 默认用 location.hash; 文档站这类 hash 路由的宿主自己给 */
export interface TocHashAdapter {
  read: () => string | null | undefined;
  write: (id: string) => void;
}

export interface TocProps extends Omit<React.HTMLAttributes<HTMLElement>, "title" | "children"> {
  /** 目录项; 给了就不从 source 收集 */
  items?: TocItem[];
  /** 从这个容器里收集带 id 的标题 */
  source?: ElementLike;
  /** source 收集哪些级别 */
  levels?: number[];
  /** 当前项 (受控) */
  activeId?: string | null;
  defaultActiveId?: string | null;
  onActiveChange?: (id: string | null) => void;
  /** 滚动容器; 不给则自动找标题所在的滚动祖先, 再没有就是 window */
  scrollContainer?: ScrollContainerLike;
  /** 粘顶页头高度 (px): 跳转时让出, 高亮判定也从它下面算 */
  offset?: number;
  /** rail: 竖排列表 (宽屏侧栏); drawer: 一个按钮, 点开是抽屉 (窄屏) */
  variant?: "rail" | "drawer";
  /** 列表上方的小标题, 也是抽屉标题和按钮文字; null 不显示 */
  title?: React.ReactNode;
  /** nav 的 aria-label */
  label?: string;
  /** 点击时写 hash, 挂载时按 hash 定位. true 用 location.hash, false 关, 或自己给读写 */
  hash?: boolean | TocHashAdapter;
  /** 挂载时定位到这一项 (优先于 hash) */
  initialId?: string | null;
  /** 点了某一项 (跳转之前) */
  onNavigate?: (id: string) => void;
  /** 抽屉从哪边出来 */
  drawerSide?: "left" | "right" | "bottom";
  /** 抽屉按钮的外观 */
  triggerClassName?: string;
  /** 抽屉开关 (受控, 可选) */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const LOCATION_HASH: TocHashAdapter = {
  read: () => decodeURIComponent(window.location.hash.replace(/^#/, "")) || null,
  write: (id) => window.history.replaceState(window.history.state, "", `#${encodeURIComponent(id)}`),
};

function sameItems(a: TocItem[], b: TocItem[]) {
  return a.length === b.length && a.every((x, i) => x.id === b[i].id && x.label === b[i].label && x.level === b[i].level);
}

function collect(root: HTMLElement, levels: number[]): TocItem[] {
  const sel = levels.map((l) => `h${l}[id]`).join(",");
  return [...root.querySelectorAll<HTMLElement>(sel)].map((h) => ({ id: h.id, label: h.textContent?.trim() ?? h.id, level: Number(h.tagName.slice(1)) }));
}

/** 跳转后标题离页头的距离 (px) */
const GAP = 12;

const byId = (id: string) => (typeof document === "undefined" ? null : document.getElementById(id));

export function Toc({
  items: itemsProp,
  source,
  levels = [2],
  activeId: activeProp,
  defaultActiveId = null,
  onActiveChange,
  scrollContainer,
  offset: offsetProp,
  variant: variantProp,
  title = "目录",
  label = "目录",
  hash = true,
  initialId,
  onNavigate,
  drawerSide = "bottom",
  triggerClassName,
  open: openProp,
  onOpenChange,
  className,
  ...rest
}: TocProps) {
  const reader = useReaderLayout();
  const reduced = useReducedMotion();
  const variant = variantProp ?? (reader?.layout === "narrow" ? "drawer" : "rail");
  const offset = offsetProp ?? reader?.offset ?? 0;
  const container = scrollContainer ?? reader?.scrollContainer;
  const levelKey = levels.join(",");
  const src = source ?? reader?.body;

  // 目录项: 给了 items 就用, 否则从 source 收集 (内容变了重收)
  const [collected, setCollected] = React.useState<TocItem[]>([]);
  React.useEffect(() => {
    if (itemsProp) return;
    const root = resolveElement(src);
    if (!root) return;
    const lv = levelKey.split(",").map(Number);
    let frame = 0;
    const update = () => {
      frame = 0;
      const next = collect(root, lv);
      setCollected((prev) => (sameItems(prev, next) ? prev : next));
    };
    update();
    const mo = new MutationObserver(() => {
      if (!frame) frame = requestAnimationFrame(update);
    });
    mo.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["id"] });
    return () => {
      mo.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [itemsProp, src, levelKey]);
  const items = itemsProp ?? collected;
  const ids = items.map((i) => i.id).join("\u0000");

  // 当前项: 受控或内部
  const [activeInner, setActiveInner] = React.useState<string | null>(defaultActiveId);
  const active = activeProp !== undefined ? activeProp : activeInner;
  const activeRef = React.useRef(active);
  activeRef.current = active;
  const changeCb = React.useRef(onActiveChange);
  changeCb.current = onActiveChange;
  const setActive = React.useCallback((id: string | null) => {
    if (id === activeRef.current) return;
    activeRef.current = id;
    setActiveInner(id);
    changeCb.current?.(id);
  }, []);

  // 点击跳转期间锁住高亮, 免得平滑滚动经过的节一闪一闪
  const lock = React.useRef<{ id: string; until: number } | null>(null);
  const atEnd = React.useRef(false);
  const states = React.useRef(new Map<string, "above" | "in" | "below">());
  const pick = React.useCallback(() => {
    if (lock.current && performance.now() < lock.current.until) return;
    lock.current = null;
    const list = ids ? ids.split("\u0000") : [];
    if (!list.length) return;
    if (atEnd.current) return setActive(list[list.length - 1]);
    const inBand = list.find((id) => states.current.get(id) === "in");
    if (inBand) return setActive(inBand);
    const above = list.filter((id) => states.current.get(id) === "above");
    setActive(above.length ? above[above.length - 1] : null);
  }, [ids, setActive]);

  // 滚到底: 最后一节可能永远到不了顶部那一带. 容器在 IO 那里按第一个标题解析出来
  const [scroller, setScroller] = React.useState<HTMLElement | Window | null>(null);
  // IntersectionObserver 只在进出判定带时回调; 一次滚过整节 (拖滚动条, 跳转) 时标题从 below 直接到 above 不会回调,
  // 所以滚动时 (每帧最多一次) 按位置补一下不在带里的标题是在上面还是下面
  const watched = React.useRef<HTMLElement[]>([]);
  useScrollProgress(
    (p, sc) => {
      atEnd.current = p.atEnd && !p.atStart;
      const bandTop = viewportOf(sc).top + offset;
      for (const el of watched.current) {
        if (states.current.get(el.id) === "in") continue;
        states.current.set(el.id, el.getBoundingClientRect().top < bandTop ? "above" : "below");
      }
      pick();
    },
    { container: scroller, enabled: !!scroller && items.length >= 2 },
  );

  React.useEffect(() => {
    const list = ids ? ids.split("\u0000") : [];
    const els = list.map(byId).filter((x): x is HTMLElement => !!x);
    if (els.length < 2 || typeof IntersectionObserver === "undefined") return;
    const scroller = resolveScroller(container, els[0]);
    setScroller(() => scroller);
    const root = scroller instanceof HTMLElement ? scroller : null;
    states.current = new Map();
    // 判定带: 页头下面到视口高度的 35% (rootMargin 不能写 calc, 按容器高度换算成 px)
    const { height } = viewportOf(scroller);
    const bottom = Math.max(0, Math.round(height * 0.65) - offset);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const top = e.rootBounds?.top ?? 0;
          states.current.set(e.target.id, e.isIntersecting ? "in" : e.boundingClientRect.top < top ? "above" : "below");
        }
        pick();
      },
      { root, rootMargin: `-${offset}px 0px -${bottom}px 0px`, threshold: [0, 1] },
    );
    els.forEach((el) => io.observe(el));
    watched.current = els;
    return () => {
      io.disconnect();
      watched.current = [];
    };
  }, [ids, container, offset, pick]);

  // 跳转
  const go = React.useCallback(
    (id: string, opts: { smooth?: boolean; write?: boolean } = {}) => {
      const el = byId(id);
      if (!el) return false;
      const scroller = resolveScroller(container, el);
      const smooth = (opts.smooth ?? true) && !reduced;
      lock.current = { id, until: performance.now() + (smooth ? 900 : 120) };
      activeRef.current = null; // 保证下面一定通知
      setActive(id);
      scrollToElement(scroller, el, offset + GAP, smooth);
      // 焦点跟到那一节, 读屏和 Tab 从这里继续
      if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
      el.focus({ preventScroll: true });
      if (opts.write && hash) (hash === true ? LOCATION_HASH : hash).write(id);
      return true;
    },
    [container, offset, reduced, hash, setActive],
  );

  // 深链接: 挂载后 (目录项到齐时) 定位一次
  const linked = React.useRef(false);
  React.useEffect(() => {
    if (linked.current || !ids) return;
    const want = initialId ?? (hash ? (hash === true ? LOCATION_HASH : hash).read() : null);
    if (!want) {
      linked.current = true;
      return;
    }
    if (!ids.split("\u0000").includes(want)) return; // 可能还没收集到, 等下一次
    linked.current = true;
    requestAnimationFrame(() => go(want, { smooth: false }));
    // 上面的内容 (图片, 代码高亮, 流式正文) 可能随后长高, 把标题顶下去: 用户还没动之前再对齐两次
    const el = byId(want);
    const scroller = el ? resolveScroller(container, el) : null;
    if (!scroller) return;
    let moved = false;
    const stop = () => (moved = true);
    const evs = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    evs.forEach((t) => scroller.addEventListener(t, stop, { passive: true, once: true }));
    // 不在清理里取消: 依赖变了 (例如宿主每次渲染给新的 hash 对象) 也要对齐完; 卸载后 byId 找不到就什么都不做
    [250, 800].forEach((ms) =>
      window.setTimeout(() => {
        const h = byId(want);
        if (moved || !h) return;
        const top = h.getBoundingClientRect().top - viewportOf(scroller).top;
        if (Math.abs(top - offset - GAP) > 2) scrollToElement(scroller, h, offset + GAP, false);
      }, ms),
    );
    window.setTimeout(() => evs.forEach((t) => scroller.removeEventListener(t, stop)), 1000);
  }, [ids, initialId, hash, go, container, offset]);

  // 抽屉
  const [openInner, setOpenInner] = React.useState(false);
  const open = openProp ?? openInner;
  const setOpen = (v: boolean) => {
    setOpenInner(v);
    onOpenChange?.(v);
  };
  const navigated = React.useRef<string | null>(null);

  const onItemClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate?.(id);
    if (variant === "drawer") {
      navigated.current = id;
      setOpen(false);
      return; // 抽屉关上后再跳 (onCloseAutoFocus)
    }
    go(id, { write: true });
  };

  if (items.length < 2) return null;

  const list = <TocList items={items} active={active} onItemClick={onItemClick} reduced={reduced} />;

  if (variant === "drawer") {
    return (
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="sm" data-slot="toc-trigger" className={cn("text-muted-foreground", triggerClassName)} aria-label={typeof title === "string" ? undefined : label}>
            <ListIcon aria-hidden />
            {title ?? label}
          </Button>
        </SheetTrigger>
        <SheetContent
          side={drawerSide}
          className={cn(
            "gap-0 data-[state=closed]:duration-150 data-[state=open]:duration-200 motion-reduce:data-[state=closed]:animate-none motion-reduce:data-[state=open]:animate-none",
            drawerSide === "bottom" ? "max-h-[75dvh] rounded-t-xl" : "w-72",
          )}
          onCloseAutoFocus={(e) => {
            const id = navigated.current;
            navigated.current = null;
            if (id) {
              e.preventDefault();
              go(id, { write: true });
            }
          }}
        >
          <SheetHeader className="border-b px-5 py-3.5">
            <SheetTitle className="text-sm">{title ?? label}</SheetTitle>
            <SheetDescription className="sr-only">点一项跳到那一节</SheetDescription>
          </SheetHeader>
          <nav aria-label={label} data-slot="toc" data-variant="drawer" className={cn("overflow-y-auto px-5 py-3 scrollbar-thin", className)} {...rest}>
            {list}
          </nav>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <nav aria-label={label} data-slot="toc" data-variant="rail" className={cn("min-w-0 text-[13px]", className)} {...rest}>
      {title != null ? <p className="mb-3 text-xs font-medium text-muted-foreground">{title}</p> : null}
      {list}
    </nav>
  );
}

function TocList({
  items,
  active,
  onItemClick,
  reduced,
}: {
  items: TocItem[];
  active: string | null;
  onItemClick: (e: React.MouseEvent<HTMLAnchorElement>, id: string) => void;
  reduced: boolean;
}) {
  const ul = React.useRef<HTMLUListElement>(null);
  const bar = React.useRef<HTMLSpanElement>(null);
  const min = Math.min(...items.map((i) => i.level ?? 2));
  const placed = React.useRef(false);

  // 指示线: 1px 高的竖条, translateY + scaleY 到当前项; 第一次放置不滑动
  React.useLayoutEffect(() => {
    const list = ul.current;
    const b = bar.current;
    if (!list || !b) return;
    const place = () => {
      const a = active ? list.querySelector<HTMLElement>(`[data-toc-id="${CSS.escape(active)}"]`) : null;
      if (!a) {
        b.style.opacity = "0";
        return;
      }
      if (!placed.current) b.style.transitionProperty = "opacity";
      b.style.transform = `translateY(${a.offsetTop}px) scaleY(${a.offsetHeight})`;
      b.style.opacity = "1";
      if (!placed.current) {
        placed.current = true;
        requestAnimationFrame(() => (b.style.transitionProperty = ""));
      }
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(list);
    return () => ro.disconnect();
  }, [active, items]);

  return (
    <ul ref={ul} className="relative flex flex-col" style={{ boxShadow: "inset 1px 0 0 var(--hx-toc-track, var(--border))" }}>
      <span
        ref={bar}
        aria-hidden
        className={cn("pointer-events-none absolute top-0 left-0 h-px w-px origin-top opacity-0", reduced ? "transition-none" : "transition-[transform,opacity] duration-200 ease-out")}
        style={{ background: "var(--hx-toc-indicator, var(--foreground))" }}
      />
      {items.map((it) => {
        const on = it.id === active;
        const depth = Math.max(0, (it.level ?? min) - min);
        return (
          <li key={it.id}>
            <a
              href={`#${encodeURIComponent(it.id)}`}
              data-toc-id={it.id}
              aria-current={on ? "location" : undefined}
              onClick={(e) => onItemClick(e, it.id)}
              className="block rounded-sm py-1.5 pr-2 leading-snug text-muted-foreground outline-none transition-colors duration-200 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 aria-[current=location]:text-foreground"
              style={{ paddingLeft: 12 + depth * 12 }}
            >
              {it.label}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
