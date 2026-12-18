import type { Registry } from "../registry";
import type { BlueprintGraph, BlueprintNode } from "../types";
import { layoutNode, pinPos, wirePath } from "./geometry";

/**
 * Wire bundles, framework-free (drawn by wires.tsx): every wire between two groups (lanes, columns,
 * clusters, whatever `key` returns) folds into one path with a count. A board with thousands of
 * wires reads as a handful of strokes when nothing is traced.
 *
 * A bundle leaves the right edge of its source group at the mean height of its source pins and
 * enters the left edge of its target group at the mean height of its target pins. Wires inside one
 * group, and nodes whose key is undefined, are left out. The count sits on the curve in a free
 * strip between two groups (not under a card), one label per spot.
 */

export interface WireBundle {
  /** `${from}->${to}` */
  readonly id: string;
  readonly from: string;
  readonly to: string;
  /** Wires folded into this bundle. */
  readonly count: number;
  /** Path in graph units (the same curve shape as a wire). */
  readonly d: string;
  /** Where the count goes: on the curve, in a free strip between groups when there is one. */
  readonly mid: { readonly x: number; readonly y: number };
}

/** O(nodes + wires). Bundles come out sorted by id, so the result is deterministic. */
export function wireBundles(
  graph: BlueprintGraph, registry: Registry, key: (node: BlueprintNode) => string | undefined,
): WireBundle[] {
  const keyOf = new Map<string, string>();
  const box = new Map<string, { x0: number; x1: number }>();
  const byId = new Map<string, BlueprintNode>();
  for (const n of graph.nodes) {
    byId.set(n.id, n);
    const k = key(n);
    if (k === undefined) continue;
    keyOf.set(n.id, k);
    const w = layoutNode(n, registry, graph).w;
    const b = box.get(k);
    if (b) { b.x0 = Math.min(b.x0, n.x); b.x1 = Math.max(b.x1, n.x + w); }
    else box.set(k, { x0: n.x, x1: n.x + w });
  }
  const acc = new Map<string, { from: string; to: string; n: number; y1: number; y2: number }>();
  for (const e of graph.edges) {
    const ka = keyOf.get(e.from.node), kb = keyOf.get(e.to.node);
    if (ka === undefined || kb === undefined || ka === kb) continue;
    const p1 = pinPos(byId.get(e.from.node)!, "out", e.from.pin, registry, graph);
    const p2 = pinPos(byId.get(e.to.node)!, "in", e.to.pin, registry, graph);
    if (!p1 || !p2) continue;
    const id = `${ka}->${kb}`;
    const a = acc.get(id);
    if (a) { a.n++; a.y1 += p1.y; a.y2 += p2.y; }
    else acc.set(id, { from: ka, to: kb, n: 1, y1: p1.y, y2: p2.y });
  }
  // free vertical strips between groups (sorted by left edge): where a count label covers no card
  const cols = [...box.values()].sort((a, b) => a.x0 - b.x0);
  const gaps: [number, number][] = [];
  let right = -Infinity;
  for (const c of cols) {
    if (right > -Infinity && c.x0 > right) gaps.push([right, c.x0]);
    right = Math.max(right, c.x1);
  }
  const made = [...acc].map(([id, a]) => {
    const x1 = box.get(a.from)!.x1, x2 = box.get(a.to)!.x0;
    const y1 = a.y1 / a.n, y2 = a.y2 / a.n;
    return { id, a, d: wirePath(x1, y1, x2, y2) };
  });
  // labels: the biggest bundles first, each in the gap nearest its source end that has no label
  // close by; with every gap taken, the spot farthest from the others; with no gap, the midpoint
  const placed: { gap: number; y: number }[] = [];
  const mids = new Map<string, { x: number; y: number }>();
  for (const m of [...made].sort((p, q) => q.a.n - p.a.n || (p.id < q.id ? -1 : 1))) {
    const c = m.d.match(/-?[\d.]+/g)!.map(Number);
    const at = (t: number) => {
      const u = 1 - t;
      return {
        x: u * u * u * c[0]! + 3 * u * u * t * c[2]! + 3 * u * t * t * c[4]! + t * t * t * c[6]!,
        y: u * u * u * c[1]! + 3 * u * u * t * c[3]! + 3 * u * t * t * c[5]! + t * t * t * c[7]!,
      };
    };
    const best = new Map<number, { x: number; y: number; t: number; off: number }>();
    for (let i = 0; i <= 48; i++) {
      const p = at(i / 48);
      const g = gaps.findIndex(([l, r]) => p.x > l && p.x < r);
      if (g < 0) continue;
      const off = Math.abs(p.x - (gaps[g]![0] + gaps[g]![1]) / 2);
      const cur = best.get(g);
      if (!cur || off < cur.off) best.set(g, { ...p, t: i / 48, off });
    }
    const cands = [...best].sort(([, p], [, q]) => p.t - q.t);
    const room = (g: number, y: number) => Math.min(Infinity, ...placed.filter((q) => q.gap === g).map((q) => Math.abs(q.y - y)));
    const pick = cands.find(([g, p]) => room(g, p.y) >= LABEL_ROOM) ?? [...cands].sort(([g, p], [h, q]) => room(h, q.y) - room(g, p.y))[0];
    if (pick) placed.push({ gap: pick[0], y: pick[1].y });
    mids.set(m.id, pick ? { x: pick[1].x, y: pick[1].y } : at(0.5));
  }
  return made.sort((p, q) => (p.id < q.id ? -1 : p.id > q.id ? 1 : 0))
    .map(({ id, a, d }) => ({ id, from: a.from, to: a.to, count: a.n, d, mid: mids.get(id)! }));
}

/** Vertical room one count label needs from another in the same gap, graph units. */
const LABEL_ROOM = 64;
