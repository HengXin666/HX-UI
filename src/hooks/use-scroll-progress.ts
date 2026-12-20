"use client";
/**
 * 滚动进度: 某个目标 (正文) 在一个滚动容器 (window 或元素) 里读了多少. ReadingProgress 画进度条,
 * NextUp 用 atEnd 判断 "滚到底了", Toc 用它在到底时高亮最后一节.
 *
 *   useScrollProgress((p) => { bar.style.transform = `scaleX(${p.progress})` }, { target: articleRef });
 *
 * - 进度 = 目标顶部已滚过视口顶部的距离 / (目标高度 - 视口高度), 夹在 0..1; 不给 target 时按整个容器
 * - scroll / resize / 目标尺寸变化都合并到下一帧 (rAF) 只算一次; 回调不触发 React 渲染, 调用方自己决定写 DOM 还是 setState
 * - 不给 container 时从 target (或 anchor) 往上找最近的滚动祖先, 找不到就是 window
 */
import * as React from "react";

/** 滚动容器: 元素的 ref, 元素本身, 或 window; 不给就自动找 */
export type ScrollContainerLike = React.RefObject<HTMLElement | null> | HTMLElement | Window | null | undefined;
export type ElementLike = React.RefObject<HTMLElement | null> | HTMLElement | null | undefined;

export interface ScrollProgress {
  /** 0..1 */
  progress: number;
  /** 目标比视口高, 需要滚动才能读完; false 时 progress 固定 1 */
  scrollable: boolean;
  /** 容器已滚到顶 */
  atStart: boolean;
  /** 容器已滚到底 (误差 1px) */
  atEnd: boolean;
}

export interface UseScrollProgressOptions {
  /** 正文元素; 不给则按整个滚动容器算 */
  target?: ElementLike;
  /** 滚动容器; 不给则从 target / anchor 往上找最近的滚动祖先, 再没有就是 window */
  container?: ScrollContainerLike;
  /** 自动找容器时的起点 (组件自己的根元素), target 优先 */
  anchor?: ElementLike;
  /** false 时不监听 */
  enabled?: boolean;
}

const isWindow = (x: unknown): x is Window => typeof window !== "undefined" && x === window;

export function resolveElement(x: ElementLike): HTMLElement | null {
  if (!x) return null;
  return x instanceof HTMLElement ? x : x.current;
}

/** 最近的可滚动祖先 (overflow-y 为 auto / scroll / overlay), 没有就是 window */
export function getScrollParent(el: Element | null): HTMLElement | Window {
  for (let p = el?.parentElement ?? null; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
    const oy = getComputedStyle(p).overflowY;
    if (oy === "auto" || oy === "scroll" || oy === "overlay") return p;
  }
  return window;
}

/** 解析出实际的滚动容器 */
export function resolveScroller(container: ScrollContainerLike, from?: Element | null): HTMLElement | Window {
  if (isWindow(container)) return container;
  if (container) {
    const el = container instanceof HTMLElement ? container : container.current;
    if (el) return el;
  }
  return getScrollParent(from ?? null);
}

/** 容器可视区在视口坐标里的上沿和高度 */
export function viewportOf(scroller: HTMLElement | Window): { top: number; height: number } {
  if (isWindow(scroller)) return { top: 0, height: window.innerHeight };
  const r = scroller.getBoundingClientRect();
  return { top: r.top + scroller.clientTop, height: scroller.clientHeight };
}

/** 把 el 滚到容器可视区顶部 (让出 offset). smooth=false 时直接跳 */
export function scrollToElement(scroller: HTMLElement | Window, el: Element, offset = 0, smooth = true) {
  // 不平滑时用 instant, 不受宿主 CSS 的 scroll-behavior: smooth 影响
  const behavior: ScrollBehavior = smooth ? "smooth" : "instant";
  const { top } = viewportOf(scroller);
  const delta = el.getBoundingClientRect().top - top - offset;
  if (isWindow(scroller)) window.scrollTo({ top: window.scrollY + delta, behavior });
  else scroller.scrollTo({ top: scroller.scrollTop + delta, behavior });
}

export function measureScrollProgress(scroller: HTMLElement | Window, target: HTMLElement | null): ScrollProgress {
  const win = isWindow(scroller);
  const scrollTop = win ? window.scrollY : scroller.scrollTop;
  const scrollHeight = win ? document.documentElement.scrollHeight : scroller.scrollHeight;
  const { top, height } = viewportOf(scroller);
  const atStart = scrollTop <= 1;
  const atEnd = scrollTop + height >= scrollHeight - 1;
  let passed: number;
  let total: number;
  if (target) {
    const r = target.getBoundingClientRect();
    passed = top - r.top;
    total = r.height - height;
  } else {
    passed = scrollTop;
    total = scrollHeight - height;
  }
  if (total <= 0) return { progress: 1, scrollable: false, atStart, atEnd };
  const progress = Math.min(1, Math.max(0, passed / total));
  return { progress, scrollable: true, atStart, atEnd };
}

/**
 * 监听滚动进度, 每帧最多回调一次. onChange 每次渲染可以是新函数 (内部存 ref), 第二个参数是解析出的滚动容器.
 * 返回一个 ref, current 是当前解析出的滚动容器 (挂载前为 null).
 */
export function useScrollProgress(
  onChange: (p: ScrollProgress, scroller: HTMLElement | Window) => void,
  { target, container, anchor, enabled = true }: UseScrollProgressOptions = {},
): React.RefObject<HTMLElement | Window | null> {
  const cb = React.useRef(onChange);
  React.useLayoutEffect(() => {
    cb.current = onChange;
  });
  const scrollerRef = React.useRef<HTMLElement | Window | null>(null);

  React.useEffect(() => {
    if (!enabled) return;
    const t = resolveElement(target);
    const scroller = resolveScroller(container, t ?? resolveElement(anchor));
    scrollerRef.current = scroller;
    let frame = 0;
    const run = () => {
      frame = 0;
      cb.current(measureScrollProgress(scroller, resolveElement(target)), scroller);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(run);
    };
    const opts: AddEventListenerOptions = { passive: true };
    scroller.addEventListener("scroll", schedule, opts);
    window.addEventListener("resize", schedule, opts);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    if (ro) {
      if (t) ro.observe(t);
      if (!isWindow(scroller)) ro.observe(scroller);
      // 容器里的内容长高 (图片加载, 流式正文) 也要重算
      const content = isWindow(scroller) ? document.body : scroller.firstElementChild;
      if (content) ro.observe(content);
    }
    run();
    return () => {
      if (frame) cancelAnimationFrame(frame);
      scroller.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      ro?.disconnect();
      scrollerRef.current = null;
    };
    // ref 对象本身稳定; 元素换了由调用方换 key
  }, [target, container, anchor, enabled]);

  return scrollerRef;
}
