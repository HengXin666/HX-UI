/**
 * Masonry 的纯布局逻辑 (无 DOM, 无 hook), scripts/ui-check.ts 直接测.
 *
 * 数据形状: 分配表 Map<key, 列号> + 每个 key 量到的高度 + 每列的累计高度.
 * - 新 key 按追加顺序放进当时最短的一列, 之后不再换列 (placeNew 保留已有分配)
 * - 只有列数变化才整体重排 (relayout = 空表上 placeNew)
 * - 某张卡高度变化只改它所在列后面的卡的 top (positions 按列各自累加)
 */

export type MasonryKey = string | number;

/** 容器宽度断点 (minWidth -> 列数), 或固定列数 */
export type MasonryColumns = number | Record<number, number>;

/** 按容器宽度 (不是视口) 取列数: 不超过 width 的最大断点; 没有命中时取最小断点, 至少 1 列 */
export function columnCount(width: number, columns: MasonryColumns): number {
  if (typeof columns === "number") return Math.max(1, Math.floor(columns));
  const points = Object.keys(columns).map(Number).filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
  if (!points.length) return 1;
  let hit = points[0];
  for (const p of points) if (width >= p) hit = p;
  return Math.max(1, Math.floor(columns[hit]));
}

/** 最短列的下标, 并列取靠左的 */
export function shortestColumn(heights: readonly number[]): number {
  let best = 0;
  for (let i = 1; i < heights.length; i++) if (heights[i] < heights[best]) best = i;
  return best;
}

const heightOf = (heights: ReadonlyMap<MasonryKey, number>, key: MasonryKey, fallback: number) => heights.get(key) ?? fallback;

/**
 * 给还没分配的 key 分列. 已分配的 key 保持原列 (列号越界的视为未分配), keys 里没有的 key 从表里去掉.
 * 累计高度 = 每列 sum(高度 + gap), 按 keys 顺序 (追加顺序) 依次放进当时最短的一列.
 * 返回新表; 什么都没变时返回原表 (调用方可以用 === 判断).
 */
export function placeNew(
  assign: ReadonlyMap<MasonryKey, number>,
  keys: readonly MasonryKey[],
  heights: ReadonlyMap<MasonryKey, number>,
  cols: number,
  gap = 0,
  estimate = 0,
): Map<MasonryKey, number> {
  const out = new Map<MasonryKey, number>();
  const run = new Array<number>(cols).fill(0);
  let changed = assign.size !== keys.length;
  for (const k of keys) {
    const c = assign.get(k);
    if (c !== undefined && c >= 0 && c < cols) {
      out.set(k, c);
      run[c] += heightOf(heights, k, estimate) + gap;
    }
  }
  for (const k of keys) {
    if (out.has(k)) continue;
    const c = shortestColumn(run);
    out.set(k, c);
    run[c] += heightOf(heights, k, estimate) + gap;
    changed = true;
  }
  return changed ? out : (assign as Map<MasonryKey, number>);
}

/** 列数变了: 全部按顺序重新分列 */
export function relayout(keys: readonly MasonryKey[], heights: ReadonlyMap<MasonryKey, number>, cols: number, gap = 0, estimate = 0) {
  return placeNew(new Map(), keys, heights, cols, gap, estimate);
}

export interface MasonryPositions {
  /** 每个已分配 key 的列与 top (px) */
  items: Map<MasonryKey, { col: number; top: number }>;
  /** 每列的累计高度: 最后一张卡的底 + gap (空列为 0) */
  columns: number[];
}

/** 按追加顺序逐列累加 top; 未分配的 key 跳过 */
export function positions(
  keys: readonly MasonryKey[],
  assign: ReadonlyMap<MasonryKey, number>,
  heights: ReadonlyMap<MasonryKey, number>,
  cols: number,
  gap = 0,
  estimate = 0,
): MasonryPositions {
  const columns = new Array<number>(cols).fill(0);
  const items = new Map<MasonryKey, { col: number; top: number }>();
  for (const k of keys) {
    const col = assign.get(k);
    if (col === undefined || col < 0 || col >= cols) continue;
    items.set(k, { col, top: columns[col] });
    columns[col] += heightOf(heights, k, estimate) + gap;
  }
  return { items, columns };
}

/**
 * 加载占位: 依次放进当时最短的一列 (第一张一定在最短列下方). 返回每张占位的列与 top, 以及放完后的列高.
 */
export function placeSkeletons(columns: readonly number[], sizes: readonly number[], gap = 0) {
  const run = [...columns];
  const out = sizes.map((h) => {
    const col = shortestColumn(run);
    const top = run[col];
    run[col] += h + gap;
    return { col, top };
  });
  return { items: out, columns: run };
}

/** 容器高度: 最高一列, 去掉末尾多算的一个 gap */
export function contentHeight(columns: readonly number[], gap = 0): number {
  const max = columns.length ? Math.max(...columns) : 0;
  return max > 0 ? Math.max(0, max - gap) : 0;
}

/** 第 col 列的 left / width (CSS calc, 不依赖 JS 量到的宽度, 服务端也能出对的列宽) */
export function columnStyle(col: number, cols: number, gap: number): { left: string; width: string } {
  const width = `calc((100% - ${(cols - 1) * gap}px) / ${cols})`;
  return { width, left: col === 0 ? "0px" : `calc(${col} * ((100% - ${(cols - 1) * gap}px) / ${cols} + ${gap}px))` };
}
