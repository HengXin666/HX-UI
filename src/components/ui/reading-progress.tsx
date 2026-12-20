"use client";
/**
 * 阅读进度条: 页头底边一条细线, 随正文滚动从 0 走到 100%.
 *
 *   <ReadingProgress target={articleRef} />                         // 自动找 articleRef 所在的滚动容器
 *   <ReadingProgress target={articleRef} scrollContainer={paneRef} position="sticky" offset={56} />
 *
 * - 进度 = 已滚过正文顶部的距离 / (正文高度 - 视口高度), 夹在 0..1 (useScrollProgress)
 * - 只动 transform: scaleX, 每帧最多写一次, 直接写 DOM 不经 React; aria-valuenow 取整后变了才渲染
 * - 正文短于一屏: short="full" 直接 100%, "hide" 隐藏
 * - 颜色: 进度 --hx-reading-progress-fill, 轨道 --hx-reading-progress-track (默认透明)
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { useScrollProgress, type ElementLike, type ScrollContainerLike } from "@/hooks/use-scroll-progress";
import { useReaderLayout } from "./reader-context";

export interface ReadingProgressProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "role"> {
  /** 正文容器; 不给则按整个滚动容器算 */
  target?: ElementLike;
  /** 滚动容器 (阅读页在内部滚动容器里时); 不给则自动找 target 或自己最近的滚动祖先, 再没有就是 window */
  scrollContainer?: ScrollContainerLike;
  /** sticky: 粘在滚动容器顶部 (占 thickness 高); fixed: 固定在窗口顶部; static: 放在哪就在哪 (例如页头底边) */
  position?: "sticky" | "fixed" | "static";
  /** 粗细 (px) */
  thickness?: number;
  /** sticky / fixed 时离顶部的距离 (px), 例如粘顶页头的高度 */
  offset?: number;
  /** 正文短于一屏时: "full" 显示满格, "hide" 隐藏 */
  short?: "full" | "hide";
  /** 读屏名称 */
  label?: string;
}

export function ReadingProgress({
  target,
  scrollContainer,
  position = "sticky",
  thickness = 2,
  offset,
  short = "full",
  label = "阅读进度",
  className,
  style,
  ...rest
}: ReadingProgressProps) {
  const reader = useReaderLayout();
  const root = React.useRef<HTMLDivElement>(null);
  const fill = React.useRef<HTMLDivElement>(null);
  const [pct, setPct] = React.useState(0);
  const [hidden, setHidden] = React.useState(false);
  const top = offset ?? reader?.offset ?? 0;

  useScrollProgress(
    ({ progress, scrollable }) => {
      if (fill.current) fill.current.style.transform = `scaleX(${progress})`;
      setPct(Math.round(progress * 100));
      setHidden(!scrollable && short === "hide");
    },
    { target: target ?? reader?.body, container: scrollContainer ?? reader?.scrollContainer, anchor: root },
  );

  return (
    <div
      ref={root}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-hidden={hidden || undefined}
      data-slot="reading-progress"
      data-position={position}
      data-hidden={hidden || undefined}
      className={cn(
        "pointer-events-none w-full overflow-hidden transition-opacity duration-200 data-[hidden]:opacity-0 motion-reduce:transition-none",
        position === "sticky" && "sticky z-20",
        position === "fixed" && "fixed inset-x-0 z-50",
        className,
      )}
      style={{ height: thickness, top: position === "static" ? undefined : top, background: "var(--hx-reading-progress-track, transparent)", ...style }}
      {...rest}
    >
      <div
        ref={fill}
        className="h-full w-full origin-left transition-transform duration-150 ease-out will-change-transform motion-reduce:transition-none rtl:origin-right"
        style={{ transform: "scaleX(0)", background: "var(--hx-reading-progress-fill, var(--foreground))" }}
      />
    </div>
  );
}
