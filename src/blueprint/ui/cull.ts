import type { Registry } from "../registry";
import type { BlueprintGraph } from "../types";
import type { Viewport } from "./editor";
import { layoutNode, pinPos } from "./geometry";

/**
 * Viewport culling math, framework-free (the DOM side is use-board.ts). Boxes are kept in flat
 * typed arrays: a cull pass over 2,000 nodes and 3,000 wires is a few thousand rectangle tests
 * (tens of microseconds); only the items whose visibility flips touch the DOM.
 */

export interface CullItems {
  readonly ids: readonly string[];
  /** x0, y0, x1, y1 per item, graph units. */
  readonly boxes: Float64Array;
}

export interface CullIndex {
  readonly graph: BlueprintGraph;
  readonly nodes: CullItems;
  readonly edges: CullItems;
}

/** Conservative bounds of the wire drawn by `wirePath` between two pins (control points included). */
export function wireBounds(x1: number, y1: number, x2: number, y2: number): [number, number, number, number] {
  const dx = x2 - x1;
  const c = dx >= 0 ? Math.max(30, dx * 0.5) : Math.min(160, 50 + Math.abs(dx) * 0.4 + Math.abs(y2 - y1) * 0.15);
  const xs = [x1, x2, x1 + c, x2 - c];
  return [Math.min(...xs) - 4, Math.min(y1, y2) - 4, Math.max(...xs) + 4, Math.max(y1, y2) + 4];
}

/** Boxes of every node and wire of `graph`. O(nodes + wires); rebuild on every graph change. */
export function buildCullIndex(graph: BlueprintGraph, registry: Registry): CullIndex {
  const nIds: string[] = [];
  const nBox = new Float64Array(graph.nodes.length * 4);
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  graph.nodes.forEach((n, i) => {
    const l = layoutNode(n, registry, graph);
    nIds.push(n.id);
    nBox.set([n.x, n.y, n.x + l.w, n.y + l.h], i * 4);
  });
  const eIds: string[] = [];
  const eBox: number[] = [];
  for (const e of graph.edges) {
    const a = byId.get(e.from.node);
    const b = byId.get(e.to.node);
    const p1 = a && pinPos(a, "out", e.from.pin, registry, graph);
    const p2 = b && pinPos(b, "in", e.to.pin, registry, graph);
    if (!p1 || !p2) continue;
    eIds.push(e.id);
    eBox.push(...wireBounds(p1.x, p1.y, p2.x, p2.y));
  }
  return { graph, nodes: { ids: nIds, boxes: nBox }, edges: { ids: eIds, boxes: Float64Array.from(eBox) } };
}

/** The graph-space rectangle on screen, grown by `margin` screen widths / heights on each side. */
export function cullRect(v: Viewport, width: number, height: number, margin: number): [number, number, number, number] {
  const mx = width * margin, my = height * margin;
  return [(-v.x - mx) / v.z, (-v.y - my) / v.z, (width - v.x + mx) / v.z, (height - v.y + my) / v.z];
}

/** Indices of the items that intersect `rect`, as a 0 / 1 flag per item. */
export function visibleFlags(items: CullItems, rect: readonly [number, number, number, number], out?: Uint8Array): Uint8Array {
  const n = items.ids.length;
  const flags = out && out.length === n ? out : new Uint8Array(n);
  const b = items.boxes;
  const [x0, y0, x1, y1] = rect;
  for (let i = 0, j = 0; i < n; i++, j += 4) flags[i] = b[j]! <= x1 && b[j + 2]! >= x0 && b[j + 1]! <= y1 && b[j + 3]! >= y0 ? 1 : 0;
  return flags;
}

/** True when `inner` lies inside `outer`. */
export function rectInside(inner: readonly number[], outer: readonly number[]): boolean {
  return inner[0]! >= outer[0]! && inner[1]! >= outer[1]! && inner[2]! <= outer[2]! && inner[3]! <= outer[3]!;
}
