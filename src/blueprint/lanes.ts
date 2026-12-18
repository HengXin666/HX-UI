import { findBackEdges, type Positions } from "./layout";
import type { Registry } from "./registry";
import { nodeSize } from "./size";
import type { BlueprintGraph, BlueprintNode } from "./types";

/**
 * Lane layout: nodes sit in fixed, ordered vertical lanes (left to right) chosen by the host, e.g.
 * sources -> evidence -> data -> per-line blueprint -> output. Deterministic, no randomness.
 *
 * Steps: lane per node (`key`) -> inside a lane, sub-columns by longest path over wires that stay
 * in the lane (back edges broken by DFS) -> barycenter sweeps over all columns, alternating
 * direction, keeping the order with the fewest crossings -> spread each column over the tallest
 * one, pull nodes toward the centre of their neighbours without reordering or overlapping. Ties break on node id
 * (code-unit order), so the same graph always gives the same picture.
 */

export interface LaneOptions {
  /** Lane index of a node (0 = leftmost). Non-finite or negative values go to lane 0. */
  readonly key: (node: BlueprintNode) => number;
  /** Number of lanes to reserve even when the last ones are empty. Default: highest index + 1. */
  readonly count?: number;
  /** Horizontal gap between lanes. Default 160. */
  readonly gap?: number;
  /** Minimum lane width. Default: whatever its columns need. */
  readonly width?: number;
  /** Gap between sub-columns inside a lane. Default 56. */
  readonly columnGap?: number;
  /** Vertical gap between nodes in a column. Default 24. */
  readonly nodeGap?: number;
  /** Ordering sweeps. Default 8. */
  readonly iterations?: number;
  /**
   * Most cards stacked in one column. A longer column wraps into a grid (row-major, so the order the
   * sweeps chose still runs top to bottom) instead of one very tall strip. Default: no wrapping.
   */
  readonly wrap?: number;
  /** Horizontal gap between the grid columns of a wrapped column. Default 24. */
  readonly wrapGap?: number;
}

/** Where a lane ended up, for drawing lane bands and titles. All lanes share the same y / h. */
export interface LaneFrame {
  readonly index: number;
  readonly x: number;
  readonly w: number;
  readonly y: number;
  readonly h: number;
  /** Visual columns in the lane: sub-columns, with wrapped ones counted per grid column. */
  readonly columns: number;
  readonly nodes: number;
}

export interface LaneLayoutResult {
  readonly positions: Positions;
  readonly lanes: readonly LaneFrame[];
  /** Wire crossings of the chosen order (counted between column pairs). */
  readonly crossings: number;
}

const byId = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

interface LNode { id: string; w: number; h: number; lane: number; sub: number; col: number; y: number }

export function laneLayout(graph: BlueprintGraph, registry: Registry, opts: LaneOptions): LaneLayoutResult {
  const gap = opts.gap ?? 160;
  const colGap = opts.columnGap ?? 56;
  const nodeGap = opts.nodeGap ?? 24;
  const iterations = opts.iterations ?? 8;

  const nodes = new Map<string, LNode>();
  for (const n of graph.nodes) {
    const k = Math.floor(opts.key(n));
    nodes.set(n.id, { id: n.id, ...nodeSize(n, registry, graph), lane: Number.isFinite(k) && k > 0 ? k : 0, sub: 0, col: 0, y: 0 });
  }
  const laneCount = Math.max(opts.count ?? 0, ...[...nodes.values()].map((n) => n.lane + 1), 0);
  const edges = graph.edges.filter((e) => e.from.node !== e.to.node && nodes.has(e.from.node) && nodes.has(e.to.node));

  // Sub-columns: longest path over intra-lane wires (cycles broken), per lane.
  const intra = edges.filter((e) => nodes.get(e.from.node)!.lane === nodes.get(e.to.node)!.lane);
  const back = new Set(findBackEdges([...nodes.keys()].sort(byId), intra).map((e) => e.id));
  const isucc = new Map<string, string[]>();
  const indeg = new Map<string, number>();
  for (const e of intra) {
    const [a, b] = back.has(e.id) ? [e.to.node, e.from.node] : [e.from.node, e.to.node];
    (isucc.get(a) ?? isucc.set(a, []).get(a)!).push(b);
    indeg.set(b, (indeg.get(b) ?? 0) + 1);
  }
  const queue = [...nodes.keys()].filter((id) => !indeg.get(id)).sort(byId);
  for (let qi = 0; qi < queue.length; qi++) {
    const u = queue[qi]!;
    for (const v of isucc.get(u) ?? []) {
      const nv = nodes.get(v)!;
      nv.sub = Math.max(nv.sub, nodes.get(u)!.sub + 1);
      indeg.set(v, indeg.get(v)! - 1);
      if (indeg.get(v) === 0) queue.push(v);
    }
  }

  // Columns in global order (lane, sub).
  const subsPerLane = Array.from({ length: laneCount }, () => 0);
  for (const n of nodes.values()) subsPerLane[n.lane] = Math.max(subsPerLane[n.lane]!, n.sub + 1);
  const firstCol: number[] = [];
  let colCount = 0;
  for (let l = 0; l < laneCount; l++) {
    firstCol.push(colCount);
    colCount += subsPerLane[l]!;
  }
  const columns: string[][] = Array.from({ length: colCount }, () => []);
  for (const n of [...nodes.values()].sort((a, b) => byId(a.id, b.id))) {
    n.col = firstCol[n.lane]! + n.sub;
    columns[n.col]!.push(n.id);
  }

  // Neighbours, split by column direction (wires inside one column order nothing).
  const prev = new Map<string, string[]>();
  const next = new Map<string, string[]>();
  for (const e of edges) {
    const a = nodes.get(e.from.node)!;
    const b = nodes.get(e.to.node)!;
    if (a.col === b.col) continue;
    const [lo, hi] = a.col < b.col ? [a, b] : [b, a];
    (next.get(lo.id) ?? next.set(lo.id, []).get(lo.id)!).push(hi.id);
    (prev.get(hi.id) ?? prev.set(hi.id, []).get(hi.id)!).push(lo.id);
  }

  // Normalised rank in column (0..1) so columns of different sizes are comparable.
  const rel = new Map<string, number>();
  const reindex = (c: number) => {
    const col = columns[c]!;
    col.forEach((id, i) => rel.set(id, (i + 0.5) / col.length));
  };
  for (let c = 0; c < colCount; c++) reindex(c);

  const pairs = edges
    .map((e) => [nodes.get(e.from.node)!, nodes.get(e.to.node)!] as const)
    .filter(([a, b]) => a.col !== b.col)
    .map(([a, b]) => (a.col < b.col ? [a, b] : [b, a]) as readonly [LNode, LNode]);
  const crossingsNow = () => countPairCrossings(pairs, rel);

  let best = columns.map((c) => [...c]);
  let bestCross = crossingsNow();
  for (let it = 0; it < iterations && bestCross > 0; it++) {
    const down = it % 2 === 0;
    const order = Array.from({ length: colCount }, (_, i) => (down ? i : colCount - 1 - i));
    for (const c of order) {
      const col = columns[c]!;
      const score = new Map<string, number>();
      for (const id of col) {
        const nb = (down ? prev : next).get(id) ?? [];
        const other = (down ? next : prev).get(id) ?? [];
        // fall back to the other side, then to the current place
        const use = nb.length ? nb : other;
        score.set(id, use.length ? use.reduce((s, o) => s + rel.get(o)!, 0) / use.length : rel.get(id)!);
      }
      col.sort((a, b) => score.get(a)! - score.get(b)! || rel.get(a)! - rel.get(b)! || byId(a, b));
      reindex(c);
    }
    const cross = crossingsNow();
    if (cross < bestCross) {
      bestCross = cross;
      best = columns.map((c) => [...c]);
    }
  }
  for (let c = 0; c < colCount; c++) {
    columns[c] = best[c]!;
    reindex(c);
  }

  // Wrapping: a column longer than `wrap` becomes a grid of `per[c]` columns, row-major.
  const wrap = opts.wrap && opts.wrap > 0 ? Math.floor(opts.wrap) : Infinity;
  const wrapGap = opts.wrapGap ?? 24;
  const per = columns.map((col) => (col.length > wrap ? Math.ceil(col.length / wrap) : 1));
  const cellW = columns.map((col) => Math.max(0, ...col.map((id) => nodes.get(id)!.w)));
  const colW = cellW.map((w, c) => per[c]! * w + (per[c]! - 1) * wrapGap);

  // x: lanes left to right, sub-columns inside a lane.
  const colX: number[] = [];
  const laneX: number[] = [];
  const laneW: number[] = [];
  let cursor = 0;
  for (let l = 0; l < laneCount; l++) {
    const cols = Array.from({ length: subsPerLane[l]! }, (_, i) => firstCol[l]! + i);
    const inner = cols.reduce((s, c, i) => s + colW[c]! + (i ? colGap : 0), 0);
    const w = Math.max(opts.width ?? 0, inner, cols.length ? 0 : opts.width ?? 176);
    let x = cursor + (w - inner) / 2;
    for (const c of cols) {
      colX[c] = x;
      x += colW[c]! + colGap;
    }
    laneX.push(cursor);
    laneW.push(w);
    cursor += w + gap;
  }
  const indexIn = new Map<string, number>();
  columns.forEach((col) => col.forEach((id, i) => indexIn.set(id, i)));
  const xOf = (n: LNode) => {
    const c = n.col;
    const i = indexIn.get(n.id)!;
    return colX[c]! + (i % per[c]!) * (cellW[c]! + wrapGap) + (cellW[c]! - n.w) / 2;
  };

  // y: spread each column over the height of the tallest one (node i of k sits at (i + 0.5) / k, so
  // the normalised orders the sweeps produced line up across lanes of different sizes), then pull
  // toward neighbours (order kept, never overlapping). Wrapped columns spread by grid row.
  const rowH = columns.map((col) => Math.max(0, ...col.map((id) => nodes.get(id)!.h)));
  const rows = columns.map((col, c) => Math.ceil(col.length / per[c]!));
  const colH = columns.map((col, c) => (per[c]! > 1 ? rows[c]! * rowH[c]! + Math.max(0, rows[c]! - 1) * nodeGap
    : col.reduce((s, id, i) => s + nodes.get(id)!.h + (i ? nodeGap : 0), 0)));
  const tallest = Math.max(0, ...colH);
  columns.forEach((col, c) => {
    if (per[c]! > 1) {
      col.forEach((id, i) => {
        const r = Math.floor(i / per[c]!);
        const step = Math.max(rowH[c]! + nodeGap, tallest / rows[c]!);
        nodes.get(id)!.y = r * step + (step - rowH[c]!) / 2;
      });
      return;
    }
    let floor = -Infinity;
    col.forEach((id, i) => {
      const n = nodes.get(id)!;
      n.y = Math.max(floor, ((i + 0.5) / col.length) * tallest - n.h / 2);
      floor = n.y + n.h + nodeGap;
    });
  });
  const nbAll = (id: string) => [...(prev.get(id) ?? []), ...(next.get(id) ?? [])];
  for (let it = 0; it < Math.max(2, Math.min(iterations, 6)); it++) {
    const order = it % 2 === 0 ? columns : [...columns].reverse();
    order.forEach((col) => {
      if (per[nodes.get(col[0] ?? "")?.col ?? 0]! > 1) return; // grids keep their rows
      col.forEach((id, idx) => {
        const n = nodes.get(id)!;
        const nb = nbAll(id);
        if (!nb.length) return;
        const want = nb.reduce((s, o) => s + nodes.get(o)!.y + nodes.get(o)!.h / 2, 0) / nb.length - n.h / 2;
        const p = idx > 0 ? nodes.get(col[idx - 1]!)! : undefined;
        const q = idx < col.length - 1 ? nodes.get(col[idx + 1]!)! : undefined;
        const lo = p ? p.y + p.h + nodeGap : -Infinity;
        const hi = q ? q.y - n.h - nodeGap : Infinity;
        if (lo <= hi) n.y = Math.min(hi, Math.max(lo, want));
      });
    });
  }

  const all = [...nodes.values()];
  const minY = all.length ? Math.min(...all.map((n) => n.y)) : 0;
  const maxY = all.length ? Math.max(...all.map((n) => n.y + n.h)) : 0;
  const positions = new Map<string, { x: number; y: number }>();
  for (const n of graph.nodes) {
    const l = nodes.get(n.id)!;
    positions.set(n.id, { x: Math.round(xOf(l)), y: Math.round(l.y - minY) });
  }
  const lanes: LaneFrame[] = laneX.map((x, i) => ({
    index: i, x, w: laneW[i]!, y: 0, h: Math.round(maxY - minY),
    columns: Array.from({ length: subsPerLane[i]! }, (_, k) => per[firstCol[i]! + k]!).reduce((a, b) => a + b, 0),
    nodes: all.filter((n) => n.lane === i).length,
  }));
  return { positions, lanes, crossings: bestCross };
}

/**
 * Crossings between wires that join the same pair of columns, by inversion count (O(E log E)).
 * Wires between different column pairs are not compared: a cheap, monotone proxy that the sweeps
 * can minimise on thousands of wires.
 */
function countPairCrossings(pairs: readonly (readonly [LNode, LNode])[], rel: ReadonlyMap<string, number>): number {
  const groups = new Map<number, [number, number][]>();
  for (const [a, b] of pairs) {
    const k = a.col * 65536 + b.col;
    (groups.get(k) ?? groups.set(k, []).get(k)!).push([rel.get(a.id)!, rel.get(b.id)!]);
  }
  let total = 0;
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    list.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    total += inversions(list.map((p) => p[1]));
  }
  return total;
}

function inversions(a: number[]): number {
  if (a.length < 2) return 0;
  const mid = a.length >> 1;
  const left = a.slice(0, mid);
  const right = a.slice(mid);
  let n = inversions(left) + inversions(right);
  let i = 0, j = 0, k = 0;
  while (i < left.length && j < right.length) {
    if (left[i]! <= right[j]!) a[k++] = left[i++]!;
    else {
      a[k++] = right[j++]!;
      n += left.length - i;
    }
  }
  while (i < left.length) a[k++] = left[i++]!;
  while (j < right.length) a[k++] = right[j++]!;
  return n;
}
