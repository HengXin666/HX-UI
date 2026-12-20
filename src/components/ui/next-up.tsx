"use client";
/**
 * 文末 "接着读": 下一篇的卡片 (标签, 标题, 两行摘要, 元信息, 右侧缩略图). 卡片是链接 (href) 或按钮 (onEnter).
 *
 *   <NextUp title="年底装机三套配置" summary="..." meta="价格观察 · 昨天 · 10 分钟读完" href="/feed/a2" />
 *   <NextUp title="..." onEnter={() => open("a2")} pullToEnter pullThreshold={120} />
 *
 * pullToEnter: 滚动容器到底后继续往下滚 (滚轮 / 触摸), 超出的量累计到 pullThreshold 就进入下一篇;
 * 不到阈值停手 (滚轮停 180ms 或手指抬起) 就回弹. 卡片跟着往上走一点, 下面一条线显示拉了多少 (都只动 transform).
 * 拉动只是附加手势, 卡片本身永远可以点 / 回车进入. 减弱动效: 不跟手位移, 到阈值直接进入.
 * 没有 title 时不渲染.
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/motion/use-reduced-motion";
import { joinMeta } from "./byline";
import { measureScrollProgress, resolveScroller, type ScrollContainerLike } from "@/hooks/use-scroll-progress";
import { useReaderLayout } from "./reader-context";

export interface NextUpProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  /** 卡片上方的小标签 */
  label?: React.ReactNode;
  /** 下一篇标题; 没有就不渲染 */
  title?: React.ReactNode;
  /** 摘要, 最多两行 */
  summary?: React.ReactNode;
  /** 元信息; 数组用 " · " 连接 */
  meta?: React.ReactNode | React.ReactNode[];
  /** 右侧缩略图 (img 或任意节点) */
  thumb?: React.ReactNode;
  /** 链接地址: 卡片是 <a> */
  href?: string;
  /** 进入下一篇. 只给它时卡片是 <button>; 和 href 一起给时点击链接也会调用 (调用方可以 preventDefault 走自己的路由) */
  onEnter?: (via: "click" | "pull", event?: React.MouseEvent) => void;
  /** 滚到底继续往下拉进入 */
  pullToEnter?: boolean;
  /** 拉多远进入 (px, 按滚动量折算) */
  pullThreshold?: number;
  /** 拉动提示 */
  hint?: React.ReactNode;
  /** 触摸拉到阈值, 还没松手时的提示 (滚轮到阈值直接进入) */
  enterHint?: React.ReactNode;
  /** 滚动容器; 不给则自动找, 在 ArticleReader 里取阅读页的 */
  scrollContainer?: ScrollContainerLike;
  /** 链接打开方式 (href 时) */
  target?: string;
}

/** 滚轮一格按行算时换成 px */
const LINE = 16;
/** 拉动阻尼: 滚过的量 * 它 = 拉动距离 */
const RESIST = 0.5;
/** 停手多久算松手 (滚轮没有抬起事件) */
const IDLE = 180;
/** 到底后要先停一下 (或等这么久) 才开始累计, 免得把滚到底的惯性算进去 */
const ARM_GAP = 100;
const ARM_WAIT = 600;

export function NextUp({
  label = "接着读",
  title,
  summary,
  meta,
  thumb,
  href,
  onEnter,
  pullToEnter = false,
  pullThreshold = 120,
  hint = "滚到底继续往下, 直接进入下一篇",
  enterHint = "松手进入下一篇",
  scrollContainer,
  target,
  className,
  ...rest
}: NextUpProps) {
  const reader = useReaderLayout();
  const reduced = useReducedMotion();
  const root = React.useRef<HTMLDivElement>(null);
  const card = React.useRef<HTMLDivElement>(null);
  const line = React.useRef<HTMLSpanElement>(null);
  const [phase, setPhase] = React.useState<"idle" | "pulling" | "ready" | "entering">("idle");
  const container = scrollContainer ?? reader?.scrollContainer;

  const enterRef = React.useRef<(via: "pull") => void>(() => {});
  enterRef.current = () => {
    if (onEnter) onEnter("pull");
    else if (href) {
      if (target === "_blank") window.open(href, "_blank", "noopener");
      else window.location.assign(href);
    }
  };

  React.useEffect(() => {
    if (!pullToEnter || title == null) return;
    const scroller = resolveScroller(container, root.current);
    const el: HTMLElement | Window = scroller;
    let pull = 0;
    let fired = false;
    let idle = 0;
    let endSince = 0;
    let lastWheel = 0;
    let armed = false;
    let touchY: number | null = null;
    let touchBase: number | null = null;

    const paint = (animate: boolean) => {
      const ratio = Math.min(1, pull / pullThreshold);
      const c = card.current;
      const l = line.current;
      if (c) {
        c.style.transition = animate ? "transform 200ms cubic-bezier(0.22, 1, 0.36, 1)" : "none";
        c.style.transform = reduced || !pull ? "" : `translateY(${-Math.min(pull, pullThreshold) * 0.3}px)`;
      }
      if (l) {
        l.style.transition = animate && !reduced ? "transform 200ms cubic-bezier(0.22, 1, 0.36, 1)" : "none";
        l.style.transform = `scaleX(${ratio})`;
      }
    };
    const reset = () => {
      pull = 0;
      armed = false;
      touchBase = null;
      paint(true);
      if (!fired) setPhase("idle");
    };
    const fire = () => {
      if (fired) return;
      fired = true;
      setPhase("entering");
      enterRef.current("pull");
      window.setTimeout(() => {
        fired = false;
        pull = 0;
        paint(true);
        setPhase("idle");
      }, 600);
    };
    const add = (d: number) => {
      pull = Math.max(0, pull + d);
      if (pull >= pullThreshold) {
        pull = pullThreshold;
        paint(false);
        if (reduced) return fire();
        setPhase("ready");
        return;
      }
      paint(false);
      setPhase(pull > 0 ? "pulling" : "idle");
    };
    const atEnd = () => measureScrollProgress(scroller, null).atEnd;

    const onWheel = (e: WheelEvent) => {
      if (fired) return;
      const now = performance.now();
      const gap = now - lastWheel;
      lastWheel = now;
      if (e.deltaY <= 0 || !atEnd()) {
        endSince = 0;
        if (pull) reset();
        return;
      }
      if (!endSince) endSince = now;
      if (!armed) armed = gap > ARM_GAP || now - endSince > ARM_WAIT;
      if (!armed) return;
      add(e.deltaY * (e.deltaMode === 1 ? LINE : e.deltaMode === 2 ? 400 : 1) * RESIST);
      window.clearTimeout(idle);
      // 滚轮没有松手: 到阈值直接进入, 不到阈值停手就回弹
      if (pull >= pullThreshold) fire();
      else idle = window.setTimeout(reset, IDLE);
    };
    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches[0]?.clientY ?? null;
      touchBase = null;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (fired || touchY == null) return;
      const y = e.touches[0]?.clientY ?? touchY;
      if (!atEnd()) {
        touchBase = null;
        return;
      }
      if (touchBase == null) touchBase = y; // 从到底那一刻的手指位置开始算
      const d = (touchBase - y) * RESIST;
      if (d <= 0) {
        if (pull) {
          pull = 0;
          paint(false);
          setPhase("idle");
        }
        return;
      }
      if (e.cancelable) e.preventDefault(); // 拉动时不让浏览器回弹
      pull = 0;
      add(d);
    };
    const onTouchEnd = () => {
      touchY = null;
      if (fired) return;
      if (pull >= pullThreshold) fire();
      else if (pull) reset();
    };

    el.addEventListener("wheel", onWheel as EventListener, { passive: true });
    el.addEventListener("touchstart", onTouchStart as EventListener, { passive: true });
    el.addEventListener("touchmove", onTouchMove as EventListener, { passive: false });
    el.addEventListener("touchend", onTouchEnd as EventListener, { passive: true });
    el.addEventListener("touchcancel", onTouchEnd as EventListener, { passive: true });
    return () => {
      window.clearTimeout(idle);
      el.removeEventListener("wheel", onWheel as EventListener);
      el.removeEventListener("touchstart", onTouchStart as EventListener);
      el.removeEventListener("touchmove", onTouchMove as EventListener);
      el.removeEventListener("touchend", onTouchEnd as EventListener);
      el.removeEventListener("touchcancel", onTouchEnd as EventListener);
    };
  }, [pullToEnter, pullThreshold, container, reduced, title]);

  if (title == null || title === "") return null;

  const body = (
    <>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {label != null ? <span className="text-xs text-muted-foreground">{label}</span> : null}
        <span className="line-clamp-2 text-base leading-snug font-semibold text-foreground">{title}</span>
        {summary != null ? <span className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{summary}</span> : null}
        {meta != null ? <span className="truncate text-xs text-muted-foreground">{joinMeta(meta)}</span> : null}
      </div>
      {thumb ? <span className="w-24 shrink-0 self-center overflow-hidden rounded-lg border bg-muted sm:w-28 [&>img]:aspect-[4/3] [&>img]:size-full [&>img]:object-cover">{thumb}</span> : null}
    </>
  );
  const cardClass =
    "group/next flex w-full items-start gap-4 rounded-xl border p-4 text-left outline-none transition-colors duration-200 bg-[var(--hx-next-up-bg,var(--card))] hover:bg-[var(--hx-next-up-bg-hover,var(--accent))] focus-visible:ring-[3px] focus-visible:ring-ring/50";

  return (
    <div ref={root} data-slot="next-up" data-phase={phase} className={cn("flex flex-col gap-3", className)} {...rest}>
      <div ref={card} className="will-change-transform">
        {href ? (
          <a href={href} target={target} rel={target === "_blank" ? "noopener noreferrer" : undefined} onClick={(e) => onEnter?.("click", e)} className={cardClass}>
            {body}
          </a>
        ) : (
          <button type="button" onClick={(e) => onEnter?.("click", e)} className={cardClass}>
            {body}
          </button>
        )}
      </div>
      {pullToEnter ? (
        <div className="flex flex-col items-center gap-2" aria-hidden>
          <span className="relative h-px w-24 overflow-hidden" style={{ background: "var(--hx-next-up-track, var(--border))" }}>
            <span ref={line} className="absolute inset-0 origin-left" style={{ transform: "scaleX(0)", background: "var(--hx-next-up-pull, var(--foreground))" }} />
          </span>
          <span className={cn("text-xs transition-opacity duration-200", phase === "idle" ? "text-muted-foreground" : "text-foreground")}>
            {phase === "ready" || phase === "entering" ? enterHint : hint}
          </span>
        </div>
      ) : null}
    </div>
  );
}
