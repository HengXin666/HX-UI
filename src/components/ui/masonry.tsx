"use client";

/**
 * 瀑布流 (按列紧排): 封面墙, 图库, 商品墙, 灵感板.
 *
 *   <Masonry items={items} getKey={(it) => it.id} columns={{ 0: 2, 1024: 3 }} gap={12}
 *     renderItem={(it) => <CoverCard … />} onEndReached={loadMore} loading={loading} />
 *
 * - 一个列表, DOM 顺序 = 追加顺序 (Tab 和读屏不跟着列跳), 每项绝对定位, 纵向位置用 transform
 * - 新条目放进当时最短的一列, 之后不换列; 只有列数变化 (容器宽度跨断点) 才整体重排
 * - 卡片高度变化 (图片加载完) 只移动同一列后面的卡; 每项一个 ResizeObserver 条目
 * - 列数按容器宽度 (不是视口) 算; 列宽用 CSS calc, 服务端也是对的
 * - onEndReached: 最短列的底进入滚动容器 endThreshold 以内时触发一次, 直到 items 变化
 * - 不做虚拟化 (几百条以内), 不做拖拽, 不管数据请求
 * 布局数学在 masonry-model.ts (纯函数, scripts/ui-check.ts 测).
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/motion/use-reduced-motion";
import {
  columnCount,
  columnStyle,
  contentHeight,
  placeNew,
  placeSkeletons,
  positions,
  type MasonryColumns,
  type MasonryKey,
} from "./masonry-model";

export type { MasonryColumns, MasonryKey } from "./masonry-model";

export interface MasonryProps<T> extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  items: readonly T[];
  getKey: (item: T, index: number) => MasonryKey;
  renderItem: (item: T, index: number) => React.ReactNode;
  /** 容器宽度断点 minWidth -> 列数, 或固定列数. 默认 { 0: 2, 1024: 3 } */
  columns?: MasonryColumns;
  /** 列间距与卡片间距 (px), 默认 12 */
  gap?: number;
  /** 最短列的底距滚动容器可视区底部多少 px 以内时触发, 默认 600 */
  endThreshold?: number;
  /** 触发一次后, 直到 items 变化 (换了数组) 才会再触发 */
  onEndReached?: () => void;
  /** 在最短列下方放占位卡 */
  loading?: boolean;
  /** 占位卡数量, 默认等于列数 */
  skeletonCount?: number;
  /** 自定义占位卡 (如 CoverCard.Skeleton); 不给时是 skeletonHeight 高的灰块 */
  renderSkeleton?: (index: number) => React.ReactNode;
  /** 默认占位卡的高度 (px), 默认 240 */
  skeletonHeight?: number;
  /** 滚动容器; 不给时向上找第一个 overflow 为 auto / scroll 的祖先, 都没有就用视口 */
  scrollRoot?: React.RefObject<HTMLElement | null>;
}

const SK = "\u0000hx-masonry-sk:";
const DEFAULT_COLUMNS: MasonryColumns = { 0: 2, 1024: 3 };

function scrollParentOf(el: HTMLElement | null): HTMLElement | null {
  for (let p = el?.parentElement ?? null; p; p = p.parentElement) {
    if (p === document.body || p === document.documentElement) return null;
    const oy = getComputedStyle(p).overflowY;
    if (oy === "auto" || oy === "scroll" || oy === "overlay") return p;
  }
  return null;
}

const sameMap = (a: ReadonlyMap<MasonryKey, number>, b: ReadonlyMap<MasonryKey, number>) => {
  if (a.size !== b.size) return false;
  for (const [k, v] of a) if (b.get(k) !== v) return false;
  return true;
};

export function Masonry<T>({
  items,
  getKey,
  renderItem,
  columns = DEFAULT_COLUMNS,
  gap = 12,
  endThreshold = 600,
  onEndReached,
  loading = false,
  skeletonCount,
  renderSkeleton,
  skeletonHeight = 240,
  scrollRoot,
  className,
  style,
  ...rest
}: MasonryProps<T>) {
  const reduced = useReducedMotion();
  const root = React.useRef<HTMLDivElement>(null);
  const sentinel = React.useRef<HTMLDivElement>(null);

  const [layout, setLayout] = React.useState(() => ({ cols: columnCount(0, columns), assign: new Map<MasonryKey, number>() as ReadonlyMap<MasonryKey, number> }));
  const [heights, setHeights] = React.useState<ReadonlyMap<MasonryKey, number>>(() => new Map());
  const heightsRef = React.useRef(heights);
  heightsRef.current = heights;

  const keys = React.useMemo(() => items.map((it, i) => getKey(it, i)), [items, getKey]);
  const { cols, assign } = layout;

  // ---- 每项一个 ResizeObserver 条目: 高度变了才更新 ----
  const els = React.useRef(new Map<MasonryKey, HTMLElement>());
  const keyOf = React.useRef(new WeakMap<Element, MasonryKey>());
  const ro = React.useRef<ResizeObserver | null>(null);
  const observer = () =>
    (ro.current ??= new ResizeObserver((entries) => {
      let next: Map<MasonryKey, number> | null = null;
      for (const e of entries) {
        const k = keyOf.current.get(e.target);
        if (k === undefined) continue;
        const h = (e.target as HTMLElement).offsetHeight;
        const cur = (next ?? heightsRef.current).get(k);
        if (cur === undefined || cur === h) continue; // 没量过的交给布局阶段
        next ??= new Map(heightsRef.current);
        next.set(k, h);
      }
      if (next) setHeights(next);
    }));
  const refCbs = React.useRef(new Map<MasonryKey, (el: HTMLElement | null) => () => void>());
  const refFor = (k: MasonryKey) => {
    let cb = refCbs.current.get(k);
    if (!cb) {
      cb = (el) => {
        if (el) {
          els.current.set(k, el);
          keyOf.current.set(el, k);
          observer().observe(el);
        }
        return () => {
          if (el) {
            ro.current?.unobserve(el);
            if (els.current.get(k) === el) els.current.delete(k);
          }
        };
      };
      refCbs.current.set(k, cb);
    }
    return cb;
  };
  React.useEffect(() => () => ro.current?.disconnect(), []);

  // ---- 列数: 容器宽度 ----
  const columnsKey = typeof columns === "number" ? String(columns) : JSON.stringify(columns);
  const colsRef = React.useRef(columns);
  colsRef.current = columns;
  React.useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const apply = (w: number) => {
      const c = columnCount(w, colsRef.current);
      setLayout((l) => (l.cols === c ? l : { cols: c, assign: new Map() })); // 列数变了: 清空分配, 下面整体重排
    };
    apply(el.clientWidth);
    const obs = new ResizeObserver(() => apply(el.clientWidth));
    obs.observe(el);
    return () => obs.disconnect();
  }, [columnsKey]);

  // ---- 分列: 没分配的 key 先量 (隐藏渲染在列宽上), 再放进最短列; 都在绘制前完成 ----
  React.useLayoutEffect(() => {
    const keySet = new Set(keys);
    const needs = keys.some((k) => !assign.has(k)) || assign.size !== keys.length;
    let nextHeights: Map<MasonryKey, number> | null = null;
    if (needs) {
      for (const k of keys) {
        if (assign.has(k)) continue;
        const el = els.current.get(k);
        if (!el) continue;
        const h = el.offsetHeight;
        if (heights.get(k) !== h) (nextHeights ??= new Map(heights)).set(k, h);
      }
      const h = nextHeights ?? heights;
      const next = placeNew(assign, keys, h, cols, gap, 0);
      if (next !== assign) setLayout((l) => (l.cols === cols && l.assign === assign ? { cols, assign: next } : l));
    }
    for (const k of refCbs.current.keys()) if (!keySet.has(k) && !(typeof k === "string" && k.startsWith(SK))) refCbs.current.delete(k);
    // 去掉已移除条目的高度 (占位卡的除外)
    for (const k of (nextHeights ?? heights).keys()) {
      if (typeof k === "string" && k.startsWith(SK)) continue;
      if (!keySet.has(k)) (nextHeights ??= new Map(heights)).delete(k);
    }
    if (nextHeights && !sameMap(nextHeights, heights)) setHeights(nextHeights);
  }, [keys, assign, cols, gap, heights]);

  // ---- 位置 ----
  const pos = positions(keys, assign, heights, cols, gap);
  const nSk = loading ? Math.max(0, skeletonCount ?? cols) : 0;
  const skKeys = Array.from({ length: nSk }, (_, i) => `${SK}${i}`);
  const sk = placeSkeletons(pos.columns, skKeys.map((k) => heights.get(k) ?? skeletonHeight), gap);
  // 占位卡的高度也走 ResizeObserver; 第一次量在这里补
  React.useLayoutEffect(() => {
    let next: Map<MasonryKey, number> | null = null;
    for (const k of skKeys) {
      const el = els.current.get(k);
      if (!el || heightsRef.current.has(k)) continue;
      (next ??= new Map(heightsRef.current)).set(k, el.offsetHeight);
    }
    if (next) setHeights(next);
  });
  const height = contentHeight(sk.columns, gap);
  const shortest = pos.columns.length ? Math.max(0, Math.min(...pos.columns) - gap) : 0;

  // 上一帧已放好的条目: 只有它们 (列不变时) 才做位移过渡; 新卡和整体重排直接出现
  const placedBefore = React.useRef<{ cols: number; at: ReadonlyMap<MasonryKey, number> }>({ cols, at: new Map() });
  React.useEffect(() => {
    placedBefore.current = { cols, at: assign };
  });
  const animate = (k: MasonryKey, col: number) => !reduced && placedBefore.current.cols === cols && placedBefore.current.at.get(k) === col;

  // ---- 到底: 最短列的底进入可视区 endThreshold 以内 ----
  const latest = React.useRef({ items, onEndReached });
  latest.current = { items, onEndReached };
  const firedFor = React.useRef<readonly T[] | null>(null);
  const hasEnd = !!onEndReached;
  React.useEffect(() => {
    const s = sentinel.current;
    if (!hasEnd || !s || typeof IntersectionObserver === "undefined") return;
    const rootEl = scrollRoot ? scrollRoot.current : scrollParentOf(root.current);
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        const L = latest.current;
        if (!L.items.length || firedFor.current === L.items) return;
        firedFor.current = L.items;
        L.onEndReached?.();
      },
      { root: rootEl, rootMargin: `0px 0px ${endThreshold}px 0px` },
    );
    io.observe(s); // 重新 observe 会立即回调一次: items 变了而底仍在阈值内时接着加载
    return () => io.disconnect();
  }, [hasEnd, items, shortest, endThreshold, scrollRoot]);

  const empty = items.length === 0 && nSk === 0;

  return (
    <div
      ref={root}
      role="list"
      data-slot="masonry"
      data-columns={cols}
      aria-busy={loading || undefined}
      className={cn("relative w-full", className)}
      style={{ height, ...style }}
      {...rest}
    >
      {empty
        ? null
        : items.map((it, i) => {
            const k = keys[i];
            const p = pos.items.get(k);
            const { left, width } = columnStyle(p?.col ?? 0, cols, gap);
            return (
              <div
                key={k}
                ref={refFor(k)}
                role="listitem"
                data-slot="masonry-item"
                className="absolute top-0"
                style={{
                  left,
                  width,
                  transform: `translateY(${p?.top ?? 0}px)`,
                  visibility: p ? undefined : "hidden",
                  transition: p && animate(k, p.col) ? "transform var(--hx-masonry-duration, 200ms) ease-out" : undefined,
                }}
              >
                {renderItem(it, i)}
              </div>
            );
          })}
      {skKeys.map((k, i) => {
        const { left, width } = columnStyle(sk.items[i].col, cols, gap);
        return (
          <div
            key={k}
            ref={refFor(k)}
            aria-hidden
            data-slot="masonry-skeleton"
            className="absolute top-0"
            style={{ left, width, transform: `translateY(${sk.items[i].top}px)` }}
          >
            {renderSkeleton ? (
              renderSkeleton(i)
            ) : (
              <div
                className="animate-pulse motion-reduce:animate-none"
                style={{ height: skeletonHeight, background: "var(--hx-masonry-skeleton-bg, var(--accent))", borderRadius: "var(--hx-masonry-skeleton-radius, var(--radius-xl))" }}
              />
            )}
          </div>
        );
      })}
      {hasEnd && !empty ? (
        <div ref={sentinel} aria-hidden data-slot="masonry-sentinel" className="pointer-events-none absolute inset-x-0 top-0 h-px" style={{ transform: `translateY(${shortest}px)` }} />
      ) : null}
    </div>
  );
}
