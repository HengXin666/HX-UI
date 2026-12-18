"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import type { BlueprintEditor, Viewport } from "./editor";

/**
 * Pan / zoom never re-render React: every viewport change writes the world transform straight to
 * the DOM. Everything that depends on the zoom level (grid cell size, the `--bp-z` variable that
 * comment titles, headers and overview cards read, the level of detail `data-lod` = full | low |
 * box) is written once the zoom has settled, `ZOOM_SETTLE_MS` after its last change.
 *
 * Why: the world layer is promoted (will-change: transform), so a scale change alone is a
 * compositor-only redraw. Any zoom-dependent style written during the gesture invalidates the paint
 * of every card that reads it, and the whole board is rasterised again each frame (measured on a
 * 153-card board: 75-87 ms per zoom frame, raster threads busy all the time). While zooming the
 * root carries `data-zooming`; the grid keeps its cell size and is scaled by its own transform.
 *
 * `--bp-z` is NOT set on the root: a custom property there is inherited by every element of the
 * canvas (about 55k elements and 350 ms per write on a 2,000-card board). Only the elements that
 * read it get it: comments, pinned bubbles and wire bundle labels inline (a handful), node headers
 * and overview cards through a scoped sheet.
 */
let scopes = 0;
/** How far the `.bp-grid` layer reaches past the top-left of the canvas (blueprint.css), >= the largest major cell (128 x ZOOM.max). */
const GRID_BLEED = 320;
/** Quiet time after the last zoom change before zoom-dependent styles are written. */
const ZOOM_SETTLE_MS = 120;
/** Grid scale relative to its painted cell size beyond which it is repainted mid-gesture (the layer is 2 canvases + bleed large). */
const GRID_RESCALE = [0.6, 1.6] as const;

export function useViewportPaint(
  ed: BlueprintEditor, rootRef: RefObject<HTMLElement | null>, worldRef: RefObject<HTMLElement | null>,
  lod: { readonly low: number; readonly box: number },
) {
  const marks = useRef<() => void>(() => undefined);
  // comments / bubbles / bundle labels mounted by a commit get the settled zoom too
  useLayoutEffect(() => marks.current());
  // a layout effect: the first transform and level of detail are in place before the first frame
  useLayoutEffect(() => {
    const root = rootRef.current;
    const world = worldRef.current;
    if (!root || !world) return;
    const scope = `bp${++scopes}`;
    root.dataset.bpScope = scope;
    const comments = world.getElementsByClassName("bp-comment");
    const notes = world.getElementsByClassName("bp-note");
    const bundles = world.getElementsByClassName("bp-bundles");
    const sheet = document.createElement("style");
    sheet.textContent = `.bp-root[data-bp-scope="${scope}"][data-lod="low"] .bp-head { --bp-z: 1; }\n`
      + `.bp-root[data-bp-scope="${scope}"]:not([data-lod="full"]) .bp-ov { --bp-z: 1; }`;
    document.head.appendChild(sheet);
    const zHead = (sheet.sheet?.cssRules[0] as CSSStyleRule | undefined)?.style;
    const zOv = (sheet.sheet?.cssRules[1] as CSSStyleRule | undefined)?.style;
    const setZ = (el: Element, z: string) => {
      const s = (el as HTMLElement | SVGElement).style;
      if (s.getPropertyValue("--bp-z") !== z) s.setProperty("--bp-z", z);
    };
    const markAll = (z: string) => {
      for (const el of comments) setZ(el, z);
      for (const el of bundles) setZ(el, z);
      for (const el of notes) if ((el as HTMLElement).dataset.pinned !== undefined) setZ(el, z);
    };
    let settledZ = ed.viewport.z;
    marks.current = () => markAll(String(settledZ));
    const grid = root.querySelector<HTMLElement>(":scope > .bp-grid");
    let gridZ = 0;
    let lastSize = "";
    const paintGridSize = (z: number) => {
      gridZ = z;
      const a = 128 * z, b = 16 * z;
      // minor grid lines disappear when they would be closer than ~7px
      const size = z < 0.45 ? `${a}px ${a}px, ${a}px ${a}px, 0 0, 0 0` : `${a}px ${a}px, ${a}px ${a}px, ${b}px ${b}px, ${b}px ${b}px`;
      if (size !== lastSize) {
        lastSize = size;
        (grid ?? root).style.backgroundSize = size;
      }
    };
    const paintGrid = (v: Viewport) => {
      if (!grid) {
        if (gridZ !== v.z) paintGridSize(v.z);
        root.style.backgroundPosition = `${v.x}px ${v.y}px`;
        return;
      }
      let s = v.z / gridZ;
      if (!gridZ || s < GRID_RESCALE[0] || s > GRID_RESCALE[1]) {
        paintGridSize(v.z);
        s = 1;
      }
      // the layer starts GRID_BLEED px above-left of the canvas: shift it by the pan modulo one
      // on-screen major cell, then scale it to the current zoom around its own corner
      const a = 128 * v.z;
      const mod = (n: number) => ((n % a) + a) % a;
      grid.style.transform = `translate(${mod(v.x + GRID_BLEED)}px, ${mod(v.y + GRID_BLEED)}px)${s === 1 ? "" : ` scale(${s})`}`;
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    const settle = () => {
      timer = undefined;
      const v = ed.viewport;
      settledZ = v.z;
      const z = String(v.z);
      const next = v.z < lod.box ? "box" : v.z < lod.low ? "low" : "full";
      markAll(z);
      if (next === "low") zHead?.setProperty("--bp-z", z);
      if (next !== "full") zOv?.setProperty("--bp-z", z);
      if (root.dataset.lod !== next) root.dataset.lod = next;
      if (gridZ !== v.z) paintGridSize(v.z);
      paintGrid(v);
      delete root.dataset.zooming;
    };
    const paint = (v: Viewport) => {
      world.style.transform = `translate(${v.x}px, ${v.y}px) scale(${v.z})`;
      paintGrid(v);
      if (v.z === settledZ && timer === undefined) return;
      if (root.dataset.zooming === undefined) root.dataset.zooming = "";
      if (timer !== undefined) clearTimeout(timer);
      timer = setTimeout(settle, ZOOM_SETTLE_MS);
    };
    world.style.transform = `translate(${ed.viewport.x}px, ${ed.viewport.y}px) scale(${ed.viewport.z})`;
    settle();
    const off = ed.onViewport(paint);
    return () => {
      off();
      if (timer !== undefined) clearTimeout(timer);
      sheet.remove();
      marks.current = () => undefined;
      delete root.dataset.zooming;
      if (root.dataset.bpScope === scope) delete root.dataset.bpScope;
    };
  }, [ed, rootRef, worldRef, lod.low, lod.box]);
}
