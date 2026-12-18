"use client";

import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { graphAdjacency, type Lineage } from "../lineage";
import { buildCullIndex, cullRect, rectInside, visibleFlags, type CullIndex } from "./cull";
import type { BlueprintEditor, Viewport } from "./editor";

/**
 * Large-graph painting, all direct DOM (React never re-renders for it):
 *
 * - Culling: nodes and wires outside the viewport (+ `margin` screens on each side) get
 *   `data-cull` (display: none in blueprint.css), so they cost no layout or paint. Re-checked on
 *   pan / zoom only when the view leaves the band computed last time, and only items whose
 *   visibility flips are touched.
 * - Focus: wires touching a selected node get `data-near` (the others dim while something is selected).
 * - Trace: nodes and wires on the lineage of the traced nodes get `data-chain` (root / up / down /
 *   both), the root gets `data-trace`; CSS dims the rest. Updates touch only the old and the new
 *   chain (O(chain)), adjacency is precomputed per graph.
 */

export interface BoardPaintOptions {
  /** Cull off-screen items. */
  readonly cull: boolean;
  /** Extra band kept rendered around the view, in screen sizes per side. Default 0.5. */
  readonly margin?: number;
}

interface DomIndex {
  graph: unknown;
  nodes: Map<string, HTMLElement>;
  edges: Map<string, SVGGElement>;
  cull: CullIndex | undefined;
  nodeFlags: Uint8Array | undefined;
  edgeFlags: Uint8Array | undefined;
  /** Band (graph units) the flags were computed for, and the zoom then. */
  band: [number, number, number, number] | undefined;
  bandZ: number;
  chain: Lineage | undefined;
  /** Wires marked `data-near` (touching a selected node), and the selection they were painted for. */
  near: Set<string>;
  nearFor: readonly string[] | undefined;
  size: { w: number; h: number } | undefined;
}

const setAttr = (el: Element | undefined, name: string, value: string | undefined) => {
  if (!el) return;
  if (value === undefined) { if (el.hasAttribute(name)) el.removeAttribute(name); }
  else if (el.getAttribute(name) !== value) el.setAttribute(name, value);
};

export function useBoardPaint(
  ed: BlueprintEditor, rootRef: RefObject<HTMLElement | null>, worldRef: RefObject<HTMLElement | null>, opts: BoardPaintOptions,
) {
  const idx = useRef<DomIndex>({ graph: undefined, nodes: new Map(), edges: new Map(), cull: undefined, nodeFlags: undefined, edgeFlags: undefined, band: undefined, bandZ: 1, chain: undefined, near: new Set(), nearFor: undefined, size: undefined });
  const margin = opts.margin ?? 0.5;
  const cullOn = opts.cull;

  /** `force`: recompute the band now; `diff`: still only touch items whose flag changed (after a hide-all). */
  const paintCull = (force: boolean, diff = false) => {
    const root = rootRef.current;
    const d = idx.current;
    if (!root || !d.cull) return;
    const v: Viewport = ed.viewport;
    // size from the ResizeObserver; before its first report, the window (an upper bound) so this
    // never forces style and layout of a freshly mounted graph
    const w = d.size?.w || window.innerWidth || 800, h = d.size?.h || window.innerHeight || 600;
    const view = cullRect(v, w, h, 0);
    // still inside the band computed last time and not zoomed in a lot: nothing to do
    if (!force && d.band && rectInside(view, d.band) && v.z < d.bandZ * 2) return;
    const band = cullRect(v, w, h, margin);
    d.band = band;
    d.bandZ = v.z;
    const apply = (items: CullIndex["nodes"], prev: Uint8Array | undefined, els: Map<string, Element>) => {
      const next = visibleFlags(items, band);
      for (let i = 0; i < next.length; i++) {
        if ((!force || diff) && prev && prev[i] === next[i]) continue;
        setAttr(els.get(items.ids[i]!), "data-cull", next[i] ? undefined : "");
      }
      return next;
    };
    d.nodeFlags = apply(d.cull.nodes, d.nodeFlags, d.nodes);
    d.edgeFlags = apply(d.cull.edges, d.edgeFlags, d.edges);
  };

  const paintTrace = (force: boolean) => {
    const root = rootRef.current;
    const d = idx.current;
    if (!root || d.graph !== ed.graph) return; // the layout effect repaints after the commit
    const next = ed.lineage;
    const prev = d.chain;
    if (!force && next === prev) return;
    if (prev) {
      for (const id of prev.nodes.keys()) if (!next?.nodes.has(id)) setAttr(d.nodes.get(id), "data-chain", undefined);
      for (const id of prev.edges.keys()) if (!next?.edges.has(id)) setAttr(d.edges.get(id), "data-chain", undefined);
    }
    if (next) {
      for (const [id, role] of next.nodes) setAttr(d.nodes.get(id), "data-chain", role);
      for (const [id, dir] of next.edges) setAttr(d.edges.get(id), "data-chain", dir);
    }
    setAttr(root, "data-trace", next ? ed.traceMode : undefined);
    d.chain = next;
  };

  /** Wires touching the selected nodes get `data-near` (focus dimming in blueprint.css). O(degree). */
  const paintNear = (force: boolean) => {
    const d = idx.current;
    if (d.graph !== ed.graph) return;
    const sel = ed.selection.nodes;
    if (!force && sel === d.nearFor) return;
    d.nearFor = sel;
    const adj = graphAdjacency(ed.graph);
    const next = new Set<string>();
    for (const id of sel) {
      for (const e of adj.out.get(id) ?? []) next.add(e.id);
      for (const e of adj.in.get(id) ?? []) next.add(e.id);
    }
    for (const id of d.near) if (!next.has(id)) setAttr(d.edges.get(id), "data-near", undefined);
    for (const id of next) if (force || !d.near.has(id)) setAttr(d.edges.get(id), "data-near", "");
    d.near = next;
  };

  // After every commit: re-index the DOM when the graph changed, then repaint both from scratch.
  useLayoutEffect(() => {
    const world = worldRef.current;
    const d = idx.current;
    if (!world || d.graph === ed.graph) return;
    d.graph = ed.graph;
    d.nodes = new Map();
    d.edges = new Map();
    for (const el of world.querySelectorAll<HTMLElement>(":scope > [data-node]")) d.nodes.set(el.dataset.node!, el);
    for (const el of world.querySelectorAll<SVGGElement>(":scope > svg > g[data-edge]")) d.edges.set(el.dataset.edge!, el);
    d.chain = undefined;
    for (const el of world.querySelectorAll("[data-chain]")) el.removeAttribute("data-chain");
    d.near = new Set();
    for (const el of world.querySelectorAll("[data-near]")) el.removeAttribute("data-near");
    if (cullOn) {
      d.cull = buildCullIndex(ed.graph, ed.registry);
      d.band = undefined;
      // hide everything first, then show what is in the band: thousands of freshly mounted cards are
      // never styled or laid out
      for (const el of d.nodes.values()) setAttr(el, "data-cull", "");
      for (const el of d.edges.values()) setAttr(el, "data-cull", "");
      d.nodeFlags = new Uint8Array(d.cull.nodes.ids.length);
      d.edgeFlags = new Uint8Array(d.cull.edges.ids.length);
      paintCull(true, true);
    }
    paintTrace(true);
    paintNear(true);
  });

  // Culling switched off: show everything again.
  useLayoutEffect(() => {
    const d = idx.current;
    if (cullOn) {
      if (!d.cull && d.graph === ed.graph) {
        d.cull = buildCullIndex(ed.graph, ed.registry);
        paintCull(true);
      }
      return;
    }
    d.cull = undefined;
    d.nodeFlags = d.edgeFlags = undefined;
    d.band = undefined;
    for (const el of worldRef.current?.querySelectorAll("[data-cull]") ?? []) el.removeAttribute("data-cull");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cullOn, ed]);

  useEffect(() => {
    if (!cullOn) return;
    let raf = 0;
    const off = ed.onViewport(() => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        paintCull(false);
      });
    });
    const root = rootRef.current;
    const ro = root && typeof ResizeObserver !== "undefined" ? new ResizeObserver(([entry]) => {
      const r = entry?.contentRect;
      if (r) idx.current.size = { w: r.width, h: r.height };
      paintCull(true, true);
    }) : undefined;
    if (root) ro?.observe(root);
    return () => {
      off();
      ro?.disconnect();
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ed, cullOn, margin]);

  useEffect(() => {
    const a = ed.subscribe(() => {
      paintTrace(false);
      paintNear(false);
    });
    const b = ed.onTrace(() => paintTrace(false));
    return () => { a(); b(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ed]);
}
