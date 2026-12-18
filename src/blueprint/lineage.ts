import type { BlueprintEdge, BlueprintGraph } from "./types";

/**
 * Lineage (trace) of nodes in a graph: everything upstream (ancestors) and / or downstream
 * (descendants) of some root nodes, with the wires on those paths. Pure, framework-free.
 *
 * Adjacency is built once per graph object (graphs are immutable, cached in a WeakMap), so a trace
 * costs O(nodes + wires on the chain), not O(graph). Self-loops are ignored; cycles terminate.
 */

export type TraceDirection = "up" | "down" | "both";
/** Where a node sits relative to the roots. "both" = upstream of one root and downstream of another. */
export type LineageRole = "root" | "up" | "down" | "both";

export interface Adjacency {
  /** Wires leaving each node. */
  readonly out: ReadonlyMap<string, readonly BlueprintEdge[]>;
  /** Wires entering each node. */
  readonly in: ReadonlyMap<string, readonly BlueprintEdge[]>;
  readonly ids: ReadonlySet<string>;
}

export interface Lineage {
  readonly roots: readonly string[];
  readonly direction: TraceDirection;
  /** Every node on the chain (roots included) and its role. */
  readonly nodes: ReadonlyMap<string, LineageRole>;
  /** Every wire on the chain and the direction it was reached in. */
  readonly edges: ReadonlyMap<string, "up" | "down">;
}

const adjCache = new WeakMap<BlueprintGraph, Adjacency>();

/** In / out wires per node, cached per graph object. O(wires) once. */
export function graphAdjacency(graph: BlueprintGraph): Adjacency {
  const hit = adjCache.get(graph);
  if (hit) return hit;
  const out = new Map<string, BlueprintEdge[]>();
  const inn = new Map<string, BlueprintEdge[]>();
  for (const e of graph.edges) {
    if (e.from.node === e.to.node) continue;
    let o = out.get(e.from.node);
    if (!o) out.set(e.from.node, (o = []));
    o.push(e);
    let i = inn.get(e.to.node);
    if (!i) inn.set(e.to.node, (i = []));
    i.push(e);
  }
  const adj: Adjacency = { out, in: inn, ids: new Set(graph.nodes.map((n) => n.id)) };
  adjCache.set(graph, adj);
  return adj;
}

/**
 * Upstream / downstream closure of `roots`. Roots that are not in the graph are ignored; an empty
 * root list gives an empty lineage. Deterministic: wires are walked in graph order.
 */
export function traceLineage(graph: BlueprintGraph, roots: readonly string[], direction: TraceDirection = "both"): Lineage {
  const adj = graphAdjacency(graph);
  const nodes = new Map<string, LineageRole>();
  const edges = new Map<string, "up" | "down">();
  const start = [...new Set(roots)].filter((r) => adj.ids.has(r));
  for (const r of start) nodes.set(r, "root");
  const walk = (dir: "up" | "down") => {
    const seen = new Set<string>(start);
    const stack = [...start];
    while (stack.length) {
      const id = stack.pop()!;
      const list = (dir === "up" ? adj.in : adj.out).get(id);
      if (!list) continue;
      for (const e of list) {
        const next = dir === "up" ? e.from.node : e.to.node;
        if (!edges.has(e.id)) edges.set(e.id, dir);
        if (seen.has(next)) continue;
        seen.add(next);
        stack.push(next);
        const was = nodes.get(next);
        if (was === undefined) nodes.set(next, dir);
        else if (was !== "root" && was !== dir) nodes.set(next, "both");
      }
    }
  };
  if (direction !== "down") walk("up");
  if (direction !== "up") walk("down");
  return { roots: start, direction, nodes, edges };
}
